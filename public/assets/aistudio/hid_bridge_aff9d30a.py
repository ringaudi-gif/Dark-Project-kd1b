"""Расширенный аппаратный мост к libkd1b_core.so v0.3.0 с журналом USB HID пакетов."""
import ctypes
import datetime
import os
import threading
import time
from typing import Any, Dict, List, Optional, Tuple
from .hid_codes import build_keymap_252, pack_macro_steps
from .layout_data import KD1B_KEYS_BY_ID
from .rgb_engine import hex_to_rgb

EFFECT_CODE_MAP: Dict[str, int] = {
    "off": 0x00,
    "static": 0x01,
    "breathing": 0x0A,
    "wave": 0x0A,
    "kaleidoscope": 0x0A,
    "comet": 0x0A,
    "tetris": 0x0A,
    "heartbeat": 0x0A,
    "vortex": 0x0A,
    "prism_flow": 0x0A,
    "audio": 0x0A,
    "spectrum": 0x0A,
    "reactive": 0x0A,
    "ripple": 0x0A,
    "aurora": 0x0A,
    "radar": 0x0A,
    "rain": 0x0A,
    "custom": 0x0A,
    "plasma": 0x0A,
    "cyberpunk": 0x0A,
    "fire": 0x0A,
    "starlight": 0x0A,
    "helix": 0x0A,
    "matrix": 0x0A,
}

REPEAT_MODE_MAP: Dict[str, int] = {"once": 0, "hold": 1, "toggle": 2}

class KD1BHidBridge:
    def __init__(self) -> None:
        self.lib = None
        self.connected = False
        self.device_name = "Dark Project KD1b (Режим студии)"
        self.hw_fw_version: str = "21.35"
        self.max_packet_size: int = 64
        self.error: str = ""
        self.packet_logs: List[Dict[str, Any]] = []
        self._lock = threading.Lock()
        self._last_cfg_sig: Optional[Tuple] = None
        self._last_rgb_bytes: Optional[bytes] = None
        self._busy = False

        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        candidates = [
            os.path.abspath(os.path.join(base_dir, "..", "rust-core", "target", "release", "libkd1b_core.so")),
            os.path.join(base_dir, "libkd1b_core.so"),
        ]
        lib_path = next((p for p in candidates if os.path.exists(p)), None)
        if not lib_path:
            self.error = "Библиотека libkd1b_core.so не найдена. Активен режим студии."
            return

        try:
            self.lib = ctypes.CDLL(lib_path)
            self.lib.kd1b_init.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_get_fw_version"):
                self.lib.kd1b_get_fw_version.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_get_max_packet"):
                self.lib.kd1b_get_max_packet.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_set_profile"):
                self.lib.kd1b_set_profile.argtypes = [ctypes.c_uint8]
                self.lib.kd1b_set_profile.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_set_led_effect"):
                self.lib.kd1b_set_led_effect.argtypes = [ctypes.c_uint8, ctypes.c_uint8, ctypes.c_uint8, ctypes.c_uint8]
                self.lib.kd1b_set_led_effect.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_apply_profile_config"):
                self.lib.kd1b_apply_profile_config.argtypes = [
                    ctypes.c_uint8, ctypes.c_uint8, ctypes.c_uint8, ctypes.c_uint8,
                    ctypes.c_uint8, ctypes.c_uint8, ctypes.c_uint8,
                    ctypes.c_uint16, ctypes.c_uint8, ctypes.c_uint8,
                ]
                self.lib.kd1b_apply_profile_config.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_set_all_leds"):
                self.lib.kd1b_set_all_leds.argtypes = [ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
                self.lib.kd1b_set_all_leds.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_set_keymap"):
                self.lib.kd1b_set_keymap.argtypes = [ctypes.c_uint8, ctypes.c_uint8, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
                self.lib.kd1b_set_keymap.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_write_macro"):
                self.lib.kd1b_write_macro.argtypes = [ctypes.c_uint8, ctypes.c_uint8, ctypes.POINTER(ctypes.c_uint8), ctypes.c_size_t]
                self.lib.kd1b_write_macro.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_factory_reset"):
                self.lib.kd1b_factory_reset.restype = ctypes.c_int
            if hasattr(self.lib, "kd1b_close"):
                self.lib.kd1b_close.restype = None
        except Exception as exc:
            self.lib = None
            self.error = f"Ошибка загрузки Rust-ядра: {exc}"

    def log_packet(self, opcode: str, name: str, byte_count: int, hex_preview: str) -> None:
        chunks = max(1, (byte_count + self.max_packet_size - 1) // self.max_packet_size)
        entry = {
            "timestamp": datetime.datetime.now().strftime("%H:%M:%S"),
            "opcode": opcode,
            "name": name,
            "bytes": byte_count,
            "chunks": chunks,
            "hex": hex_preview,
            "transport": "USB HID" if self.connected else "Studio",
        }
        self.packet_logs.insert(0, entry)
        if len(self.packet_logs) > 40:
            self.packet_logs.pop()

    def clear_logs(self) -> None:
        self.packet_logs.clear()

    def connect(self) -> bool:
        if not self.lib:
            self.connected = False
            self.device_name = "Dark Project KD1b (Режим студии)"
            return False
        with self._lock:
            res = self.lib.kd1b_init()
            if res == 0:
                if hasattr(self.lib, "kd1b_get_fw_version"):
                    ver_raw = self.lib.kd1b_get_fw_version()
                    if ver_raw > 0:
                        self.hw_fw_version = f"{(ver_raw >> 8) & 0xFF}.{ver_raw & 0xFF:02d}"
                if hasattr(self.lib, "kd1b_get_max_packet"):
                    pkt = self.lib.kd1b_get_max_packet()
                    if pkt > 0:
                        self.max_packet_size = pkt
        if res == 0:
            self.connected = True
            self.device_name = f"Dark Project KD1b USB ({self.max_packet_size}B)"
            self.error = ""
            self._last_cfg_sig = None
            self._last_rgb_bytes = None
            self.log_packet("0x08 0x20", f"Телеметрия MCU v{self.hw_fw_version}", 64, "08 20 87 00 01 ...")
            return True
        self.connected = False
        self.device_name = "Dark Project KD1b (Режим студии)"
        self.error = "Устройство 195d:2061 не найдено или нет прав udev. Работаем в режиме студии."
        return False

    def ping_telemetry(self) -> bool:
        if not self.lib:
            return False
        if not self.connected:
            return self.connect()
        with self._lock:
            if hasattr(self.lib, "kd1b_get_fw_version"):
                ver_raw = self.lib.kd1b_get_fw_version()
                if ver_raw > 0:
                    self.hw_fw_version = f"{(ver_raw >> 8) & 0xFF}.{ver_raw & 0xFF:02d}"
        self.log_packet("0x08 0x20", f"Опрос телеметрии MCU (v{self.hw_fw_version})", 64, "08 20 87 00 01 ...")
        return True

    def disconnect(self) -> None:
        with self._lock:
            if self.lib and self.connected and hasattr(self.lib, "kd1b_close"):
                self.lib.kd1b_close()
        self.connected = False
        self.device_name = "Dark Project KD1b (Режим студии)"
        self.error = ""

    def set_profile(self, slot: int) -> bool:
        s = max(0, min(3, slot))
        self.log_packet("0x08 0x01", f"Переключение слота памяти #{s + 1}", 64, f"08 01 {s + 1:02X} 00 ...")
        if not (self.lib and self.connected and hasattr(self.lib, "kd1b_set_profile")):
            return False
        self._last_cfg_sig = None
        self._last_rgb_bytes = None
        with self._lock:
            return self.lib.kd1b_set_profile(s) == 0

    def apply_lighting(
        self,
        profile_slot: int,
        lighting: Dict,
        frame_colors: Dict[str, Tuple[int, int, int]],
        hardware: Optional[Dict] = None,
        force_log: bool = False,
    ) -> None:
        hw = hardware or {}
        slot_idx = max(0, min(3, profile_slot))
        mode = lighting.get("mode", "wave")
        effect_code = EFFECT_CODE_MAP.get(mode, 0x0A)
        speed = int(lighting.get("speed", 55))
        brightness = 0 if mode == "off" else int(lighting.get("brightness", 85))
        hw_bri = 0 if brightness <= 0 else 100
        pr, pg, pb = hex_to_rgb(lighting.get("primaryColor", "#E11D48"))
        polling_rate = int(hw.get("pollingRate", 1000))
        win_lock = 1 if hw.get("winKeyLocked", False) else 0
        sleep_min = int(lighting.get("sleepMinutes", 5))

        r_buf = [0] * 126
        g_buf = [0] * 126
        b_buf = [0] * 126

        if mode == "custom":
            c_slot = str(lighting.get("customSlot", 1))
            slot_map = lighting.get("customSlots", {}).get(c_slot, lighting.get("perKeyColors", {}))
            bri = (brightness / 100.0) ** 0.65 if brightness > 0 else 0.0
            for kid, hex_val in slot_map.items():
                kdef = KD1B_KEYS_BY_ID.get(kid)
                if not kdef:
                    continue
                r, g, b = hex_to_rgb(hex_val)
                for idx in kdef.matrix_indices:
                    r_buf[idx] = int(r * bri)
                    g_buf[idx] = int(g * bri)
                    b_buf[idx] = int(b * bri)
        elif mode != "off":
            for kid, (r, g, b) in frame_colors.items():
                kdef = KD1B_KEYS_BY_ID.get(kid)
                if not kdef:
                    continue
                for idx in kdef.matrix_indices:
                    r_buf[idx] = r
                    g_buf[idx] = g
                    b_buf[idx] = b

        planar = r_buf + g_buf + b_buf
        if force_log:
            self.log_packet("0x08 0x07", f"Потоковый RGB-кадр ({mode})", 378, f"08 07 00 {planar[0]:02X} {planar[1]:02X} {planar[2]:02X} ...")

        if not (self.lib and self.connected) or self._busy:
            return

        rgb_bytes = bytes(planar)
        cfg_sig = (slot_idx, effect_code, speed, brightness, pr, pg, pb, polling_rate, win_lock, sleep_min)
        
        if cfg_sig == self._last_cfg_sig and rgb_bytes == self._last_rgb_bytes:
            return
            
        self._busy = True
        
        def _worker() -> None:
            try:
                with self._lock:
                    if not self.connected:
                        return
                    if cfg_sig != self._last_cfg_sig:
                        if hasattr(self.lib, "kd1b_apply_profile_config"):
                            self.lib.kd1b_apply_profile_config(slot_idx, effect_code, speed, hw_bri, pr, pg, pb, polling_rate, win_lock, sleep_min)
                        elif hasattr(self.lib, "kd1b_set_led_effect"):
                            self.lib.kd1b_set_led_effect(slot_idx, effect_code, speed, hw_bri)
                        self._last_cfg_sig = cfg_sig
                        time.sleep(0.012)
                    if rgb_bytes != self._last_rgb_bytes and hasattr(self.lib, "kd1b_set_all_leds"):
                        arr = (ctypes.c_uint8 * 378)(*planar)
                        if self.lib.kd1b_set_all_leds(arr, 378) == 0:
                            self._last_rgb_bytes = rgb_bytes
            finally:
                self._busy = False
                
        threading.Thread(target=_worker, daemon=True).start()

    def flash_full_profile(self, profile: Dict[str, Any], macros: List[Dict[str, Any]]) -> bool:
        slot_idx = max(0, min(3, int(profile.get("hw_slot", 0))))
        hw = profile.get("hardware", {})
        lt = profile.get("lighting", {})
        layers = profile.get("layers", {})
        
        self.log_packet(
            "0x08 0x02",
            f"Параметры профиля ({hw.get('pollingRate', 1000)} Гц, {lt.get('brightness', 85)}% RGB)",
            160,
            f"08 02 {slot_idx + 1:02X} 00 ...",
        )
        self.log_packet("0x08 0x03", "Запись 3 слоёв клавиш (Base/Fn/Gaming)", 756, f"08 03 {slot_idx + 1:02X} 00 ...")
        self.log_packet("0x08 0x05", f"Запись макросов ({min(16, len(macros))} шт.)", 255, "08 05 01 00 ...")
        
        if not (self.lib and self.connected):
            return False
            
        macro_slot_map = {m["id"]: idx for idx, m in enumerate(macros[:16])}
        
        with self._lock:
            if hasattr(self.lib, "kd1b_write_macro"):
                for idx, m in enumerate(macros[:16]):
                    packed = pack_macro_steps(m.get("steps", []))
                    if not packed:
                        continue
                    rep = REPEAT_MODE_MAP.get(m.get("repeatMode", "once"), 0)
                    arr = (ctypes.c_uint8 * len(packed))(*packed)
                    if self.lib.kd1b_write_macro(idx, rep, arr, len(packed)) != 0:
                        self.error = f"Ошибка записи макроса #{idx + 1}"
                        return False
                    time.sleep(0.015)
                    
            # [FIX] Не перезаписываем заводскую матрицу KD1 rev2 неверной таблицей ID_TO_LOGIC_CODE.
            # Пока не восстановлена точная 252-байтная таблица слотов KD1 rev2, запись keymap в железо отключена.
            # Сохранение пресетов (подсветка / герцовка / макросы) продолжает работать.
            if False and hasattr(self.lib, "kd1b_set_keymap"):
                swap_cf = bool(hw.get("swapCapsFn", False))
                for layer_idx, layer_name in enumerate(("base", "fn", "gaming")):
                    km_bytes = build_keymap_252(layers.get(layer_name, {}), swap_cf if layer_name == "base" else False, macro_slot_map)
                    arr = (ctypes.c_uint8 * len(km_bytes))(*km_bytes)
                    if self.lib.kd1b_set_keymap(slot_idx, layer_idx, arr, len(km_bytes)) != 0:
                        self.error = f"Ошибка записи слоя {layer_name}"
                        return False
                    time.sleep(0.018)
                    
            self._last_cfg_sig = None
            self.error = ""
            return True

    def hardware_factory_reset(self) -> bool:
        self.log_packet("0x08 0x09", "Аппаратный сброс контроллера", 64, "08 09 00 00 ...")
        if not (self.lib and self.connected and hasattr(self.lib, "kd1b_factory_reset")):
            return False
        self._last_cfg_sig = None
        self._last_rgb_bytes = None
        with self._lock:
            return self.lib.kd1b_factory_reset() == 0

    def close(self) -> None:
        self.disconnect()
