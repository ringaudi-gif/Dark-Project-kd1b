"""Синхронизация подсветки ПК: MSI MAG Z790 (OpenRGB SDK + зоны JRAINBOW/JRGB) и SteelSeries Rival 700 (USB HID)."""
import glob
import os
import socket
import struct
import subprocess
import threading
import time
from typing import Any, Dict, List, Optional, Tuple

OPENRGB_MAGIC = b"ORGB"
PROTOCOL_VERSION = 3

PKT_REQUEST_CONTROLLER_COUNT = 0
PKT_REQUEST_CONTROLLER_DATA = 1
PKT_SET_CLIENT_NAME = 50
PKT_RGBCONTROLLER_UPDATELEDS = 1050
PKT_RGBCONTROLLER_UPDATEZONELEDS = 1051

DEVICE_TYPE_NAMES = {
    0: "Материнская плата",
    1: "Оперативная память (RAM)",
    2: "Видеокарта (GPU)",
    3: "Кулер / СЖО",
    4: "LED-лента / Хаб",
    5: "Клавиатура",
    6: "Игровая мышь",
    7: "Гарнитура",
    10: "Контроллер ПК",
}

def _read_exact(sock: socket.socket, size: int) -> bytes:
    buf = bytearray()
    while len(buf) < size:
        chunk = sock.recv(size - len(buf))
        if not chunk:
            raise ConnectionError("OpenRGB SDK закрыл соединение")
        buf.extend(chunk)
    return bytes(buf)

def _unpack_string(data: bytes, offset: int) -> Tuple[str, int]:
    if offset + 2 > len(data):
        return ("", offset)
    length = struct.unpack_from("<H", data, offset)[0]
    offset += 2
    if length == 0 or offset + length > len(data):
        return ("", offset)
    raw = data[offset : offset + length - 1]
    return (raw.decode("utf-8", errors="ignore"), offset + length)

class SteelSeriesRival700Driver:
    def __init__(self) -> None:
        self.hidraw_path: Optional[str] = None
        self._last_rgb: Optional[Tuple[Tuple[int, int, int], Tuple[int, int, int]]] = None

    def find_device(self) -> Optional[str]:
        candidates = []
        for sys_path in sorted(glob.glob("/sys/class/hidraw/hidraw*")):
            uevent_p = os.path.join(sys_path, "device", "uevent")
            if not os.path.exists(uevent_p):
                continue
            try:
                txt = open(uevent_p, "r", encoding="utf-8", errors="ignore").read()
                if "00001038:00001700" in txt.upper():
                    candidates.append(f"/dev/{os.path.basename(sys_path)}")
            except OSError:
                continue
        self.hidraw_path = candidates[0] if candidates else None
        return self.hidraw_path

    def set_zone_colors(self, logo_rgb: Tuple[int, int, int], wheel_rgb: Tuple[int, int, int]) -> bool:
        if not self.hidraw_path or not os.path.exists(self.hidraw_path):
            if not self.find_device():
                return False
        if self._last_rgb == (logo_rgb, wheel_rgb):
            return True
        try:
            fd = os.open(self.hidraw_path, os.O_WRONLY | os.O_NONBLOCK)
            try:
                for zone_id, (r, g, b) in ((0x00, logo_rgb), (0x01, wheel_rgb)):
                    pkt = bytearray(32)
                    pkt[0] = 0x05
                    pkt[1] = 0x00
                    pkt[2] = zone_id
                    pkt[3] = max(0, min(255, r))
                    pkt[4] = max(0, min(255, g))
                    pkt[5] = max(0, min(255, b))
                    os.write(fd, bytes(pkt))
                self._last_rgb = (logo_rgb, wheel_rgb)
                return True
            finally:
                os.close(fd)
        except OSError:
            return False

class OpenRgbSyncClient:
    def __init__(self, host: str = "127.0.0.1", port: int = 6742) -> None:
        self.host = host
        self.port = port
        self.sock: Optional[socket.socket] = None
        self.connected = False
        self.error = ""
        self.devices: List[Dict[str, Any]] = []
        self.enabled_indices: set = set()
        self.sync_enabled = True
        self.sync_mode = "mirror"
        self.rival700 = SteelSeriesRival700Driver()
        self._lock = threading.Lock()
        self._busy = False
        self._last_sent: Dict[int, bytes] = {}

    def _send_pkt(self, dev_idx: int, pkt_id: int, payload: bytes = b"") -> None:
        if not self.sock:
            return
        header = struct.pack("<4sIII", OPENRGB_MAGIC, dev_idx, pkt_id, len(payload))
        self.sock.sendall(header + payload)

    def _recv_pkt(self) -> Tuple[int, int, bytes]:
        if not self.sock:
            raise ConnectionError("Нет сокета")
        hdr = _read_exact(self.sock, 16)
        magic, dev_idx, pkt_id, data_len = struct.unpack("<4sIII", hdr)
        if magic != OPENRGB_MAGIC:
            raise ValueError("Неверный заголовок OpenRGB")
        payload = _read_exact(self.sock, data_len) if data_len > 0 else b""
        return (dev_idx, pkt_id, payload)

    def ensure_server_and_connect(self) -> bool:
        if self.connect():
            return True
        try:
            subprocess.Popen(
                ["openrgb", "--server", "--server-port", str(self.port), "--startminimized"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            for _ in range(12):
                time.sleep(0.35)
                if self.connect():
                    return True
        except Exception as exc:
            self.error = f"OpenRGB SDK: {exc}"
        return len(self.devices) > 0

    def connect(self) -> bool:
        self.disconnect()
        found: List[Dict[str, Any]] = []

        r700_dev = self.rival700.find_device()
        if r700_dev:
            found.append({
                "index": 900,
                "kind": "rival700",
                "ctrl_idx": -1,
                "zone_idx": -1,
                "name": "SteelSeries Rival 700 (Логотип + Колесо)",
                "vendor": "SteelSeries",
                "type": f"Игровая мышь · USB HID ({os.path.basename(r700_dev)})",
                "serial": "1038:1700",
                "led_count": 2,
            })

        try:
            s = socket.create_connection((self.host, self.port), timeout=1.2)
            s.settimeout(2.0)
            self.sock = s
            self._send_pkt(0, PKT_SET_CLIENT_NAME, b"Dark Project KD1b Studio\x00")
            self._send_pkt(0, PKT_REQUEST_CONTROLLER_COUNT)
            _, pkt_id, payload = self._recv_pkt()
            if pkt_id == PKT_REQUEST_CONTROLLER_COUNT and len(payload) >= 4:
                count = struct.unpack("<I", payload[:4])[0]
                for idx in range(count):
                    channels = self._fetch_controller_channels(idx)
                    found.extend(channels)
            self.connected = True
            self.error = ""
        except Exception as exc:
            if self.sock:
                try:
                    self.sock.close()
                except Exception:
                    pass
                self.sock = None
            self.connected = len(found) > 0
            self.error = "" if self.connected else f"OpenRGB SDK недоступен ({exc})"

        self.devices = found
        if not self.enabled_indices:
            self.enabled_indices = {d["index"] for d in found}
        self._last_sent.clear()
        return self.connected

    def _fetch_controller_channels(self, idx: int) -> List[Dict[str, Any]]:
        res: List[Dict[str, Any]] = []
        try:
            proto_payload = struct.pack("<I", PROTOCOL_VERSION)
            self._send_pkt(idx, PKT_REQUEST_CONTROLLER_DATA, proto_payload)
            _, pkt_id, data = self._recv_pkt()
            if pkt_id != PKT_REQUEST_CONTROLLER_DATA or len(data) < 12:
                return res

            offset = 4
            dev_type = struct.unpack_from("<i", data, offset)[0]
            offset += 4
            name, offset = _unpack_string(data, offset)
            vendor, offset = _unpack_string(data, offset)
            desc, offset = _unpack_string(data, offset)
            version, offset = _unpack_string(data, offset)
            serial, offset = _unpack_string(data, offset)
            location, offset = _unpack_string(data, offset)

            if "turing" in name.lower() or "195d" in serial.lower():
                return res

            num_modes = struct.unpack_from("<H", data, offset)[0]
            offset += 6

            for _ in range(num_modes):
                _, offset = _unpack_string(data, offset)
                if offset + 50 > len(data):
                    break
                num_m_colors = struct.unpack_from("<H", data, offset + 48)[0]
                offset += 50 + num_m_colors * 4

            num_zones = struct.unpack_from("<H", data, offset)[0]
            offset += 2

            zones_parsed = []
            for z_i in range(num_zones):
                z_name, offset = _unpack_string(data, offset)
                if offset + 16 > len(data):
                    break
                z_leds_count = struct.unpack_from("<I", data, offset + 12)[0]
                mat_len = struct.unpack_from("<H", data, offset + 16)[0] if offset + 18 <= len(data) else 0
                offset += 18 + mat_len
                zones_parsed.append((z_i, z_name or f"Зона {z_i + 1}", max(1, z_leds_count)))

            if len(zones_parsed) > 1:
                for z_i, z_name, z_leds in zones_parsed:
                    res.append({
                    "index": idx * 100,
                    "kind": "openrgb_dev",
                    "ctrl_idx": idx,
                    "zone_idx": -1,
                    "name": name or f"RGB Device #{idx}",
                    "vendor": vendor,
                    "type": DEVICE_TYPE_NAMES.get(dev_type, "RGB Контроллер"),
                    "serial": serial,
                    "led_count": total_leds,
                })
        except Exception:
            pass
        return res

    def set_device_enabled(self, idx: int, enabled: bool) -> None:
        if enabled:
            self.enabled_indices.add(idx)
        else:
            self.enabled_indices.discard(idx)
        self._last_sent.pop(idx, None)

    def _compute_led_array(self, n_leds: int, palette_rgb: List[Tuple[int, int, int]], flash_boost: float) -> List[Tuple[int, int, int]]:
        p_len = len(palette_rgb)
        out: List[Tuple[int, int, int]] = []
        for li in range(n_leds):
            if self.sync_mode == "solid_primary":
                r, g, b = palette_rgb[0]
            elif self.sync_mode == "reactive_flash":
                base_r, base_g, base_b = palette_rgb[li % p_len]
                r = int(base_r * (0.18 + 0.82 * flash_boost))
                g = int(base_g * (0.18 + 0.82 * flash_boost))
                b = int(base_b * (0.18 + 0.82 * flash_boost))
            else:
                pos = (li / max(1, n_leds)) * (p_len - 1) if p_len > 1 else 0.0
                c_i = min(p_len - 2, int(pos)) if p_len > 1 else 0
                frac = pos - c_i if p_len > 1 else 0.0
                c1 = palette_rgb[c_i]
                c2 = palette_rgb[min(p_len - 1, c_i + 1)]
                r = int(c1[0] + (c2[0] - c1[0]) * frac)
                g = int(c1[1] + (c2[1] - c1[1]) * frac)
                b = int(c1[2] + (c2[2] - c1[2]) * frac)
            out.append((max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b))))
        return out

    def push_colors(self, palette_rgb: List[Tuple[int, int, int]], flash_boost: float = 0.0) -> None:
        if not (self.connected and self.sync_enabled and self.devices) or self._busy or not palette_rgb:
            return

        self._busy = True
        def _worker() -> None:
            try:
                with self._lock:
                    for dev in self.devices:
                        idx = dev["index"]
                        if idx not in self.enabled_indices:
                            continue
                        n_leds = dev["led_count"]
                        colors = self._compute_led_array(n_leds, palette_rgb, flash_boost)

                        if dev["kind"] == "rival700":
                            self.rival700.set_zone_colors(colors[0], colors[-1])
                            continue

                        if not self.sock:
                            continue

                        if dev["kind"] == "openrgb_zone":
                            buf = bytearray(4 + 4 + 2 + n_leds * 4)
                            struct.pack_into("<I", buf, 0, len(buf))
                            struct.pack_into("<I", buf, 4, dev["zone_idx"])
                            struct.pack_into("<H", buf, 8, n_leds)
                            for li, (r, g, b) in enumerate(colors):
                                off = 10 + li * 4
                                buf[off], buf[off + 1], buf[off + 2], buf[off + 3] = r, g, b, 0
                            raw = bytes(buf)
                            if self._last_sent.get(idx) != raw:
                                self._send_pkt(dev["ctrl_idx"], PKT_RGBCONTROLLER_UPDATEZONELEDS, raw)
                                self._last_sent[idx] = raw
                        else:
                            buf = bytearray(4 + 2 + n_leds * 4)
                            struct.pack_into("<I", buf, 0, len(buf))
                            struct.pack_into("<H", buf, 4, n_leds)
                            for li, (r, g, b) in enumerate(colors):
                                off = 6 + li * 4
                                buf[off], buf[off + 1], buf[off + 2], buf[off + 3] = r, g, b, 0
                            raw = bytes(buf)
                            if self._last_sent.get(idx) != raw:
                                self._send_pkt(dev["ctrl_idx"], PKT_RGBCONTROLLER_UPDATELEDS, raw)
                                self._last_sent[idx] = raw
            except Exception:
                pass
            finally:
                self._busy = False

        threading.Thread(target=_worker, daemon=True).start()

    def disconnect(self) -> None:
        if self.sock:
            try:
                self.sock.close()
            except Exception:
                pass
        self.sock = None
        self.connected = False
