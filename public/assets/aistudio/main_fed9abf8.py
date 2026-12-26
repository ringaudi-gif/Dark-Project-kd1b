"""Главное окно Dark Project KD1b Studio — единый центр управления клавиатурой и RGB ПК."""
import copy
import json
import os
import struct
import subprocess
import sys
import threading
import time
from typing import Any, Dict, List, Optional

from PyQt6.QtCore import Qt, QTimer, pyqtSignal
from PyQt6.QtGui import QIcon, QKeyEvent
from PyQt6.QtWidgets import (
    QApplication,
    QFrame,
    QHBoxLayout,
    QInputDialog,
    QLabel,
    QMainWindow,
    QPushButton,
    QScrollArea,
    QStackedWidget,
    QVBoxLayout,
    QWidget,
)

from app.firmware_panel import FirmwarePanel
from app.global_keys import GlobalKeyMonitor
from app.hid_bridge import KD1BHidBridge
from app.keyboard_canvas import KeyboardCanvasSection
from app.keymap_panel import KeymapPanel
from app.layout_data import KD1B_KEYS_BY_ID
KD1B_FIRMWARE = {"currentVersion": "21.35"}
from app.lighting_panel import LightingPanel
from app.macros_panel import MacrosPanel
from app.pc_rgb_sync import OpenRgbSyncClient
try:
    from app.presets import INITIAL_PROFILES
except ImportError:
    INITIAL_PROFILES = [{"id": "profile-default", "name": "Стандартный", "hw_slot": 0, "lighting": {"mode": "wave", "brightness": 85, "speed": 55}, "layers": {"base": {}, "fn": {}, "gaming": {}}, "hardware": {"pollingRate": 1000, "debounceMs": 5}}]
try:
    from app.presets import INITIAL_MACROS
except ImportError:
    INITIAL_MACROS = [{"id": "macro-1", "name": "Быстрый отклик", "repeatMode": "once", "repeatCount": 1, "steps": []}]
from app.presets_panel import PresetsPanel
from app.rgb_engine import hex_to_rgb
from app.sync_panel import SyncPanel
from app.theme import DARK_PROJECT_QSS

STATE_DIR = os.path.expanduser("~/.config/kd1b-studio")
STATE_FILE = os.path.join(STATE_DIR, "state.json")

DEFAULT_APP_PRESETS = [
    {
        "id": "preset-1", "slotNumber": 1, "name": "Киберспорт FPS",
        "description": "1000 Гц, SOCD A↔D, блокировка Win, ярко-красный отклик",
        "lighting": {"mode": "reactive", "brightness": 95, "speed": 75, "paletteColors": ["#E11D48", "#F59E0B", "#1E293B"], "primaryColor": "#E11D48", "secondaryColor": "#1E293B"},
        "hardware": {"pollingRate": 1000, "debounceMs": 2, "winKeyLocked": True, "socdEnabled": True},
        "layers": {"base": {}, "fn": {}, "gaming": {}},
    },
    {
        "id": "preset-2", "slotNumber": 2, "name": "Работа и Кодинг",
        "description": "Спокойное северное сияние и быстрый доступ к навигации",
        "lighting": {"mode": "aurora", "brightness": 70, "speed": 40, "paletteColors": ["#10B981", "#06B6D4", "#3B82F6", "#8B5CF6"], "primaryColor": "#10B981", "secondaryColor": "#8B5CF6"},
        "hardware": {"pollingRate": 1000, "debounceMs": 5, "winKeyLocked": False, "socdEnabled": False},
        "layers": {"base": {}, "fn": {}, "gaming": {}},
    },
    {
        "id": "preset-3", "slotNumber": 3, "name": "Призма 14X",
        "description": "Многоцветный перелив спектра по всему корпусу KD1b",
        "lighting": {"mode": "prism_flow", "brightness": 90, "speed": 60, "paletteColors": ["#EF4444", "#F97316", "#EAB308", "#10B981", "#3B82F6", "#A855F7"], "primaryColor": "#EF4444", "secondaryColor": "#A855F7"},
        "hardware": {"pollingRate": 1000, "debounceMs": 4, "winKeyLocked": False, "socdEnabled": False},
        "layers": {"base": {}, "fn": {}, "gaming": {}},
    },
    {
        "id": "preset-4", "slotNumber": 4, "name": "Стрим / Аудио",
        "description": "Живой 23-полосный эквалайзер LIGHTSYNC под музыку",
        "lighting": {"mode": "audio", "brightness": 95, "speed": 65, "paletteColors": ["#E11D48", "#F59E0B", "#06B6D4"], "primaryColor": "#E11D48", "secondaryColor": "#06B6D4"},
        "hardware": {"pollingRate": 1000, "debounceMs": 4, "winKeyLocked": False, "socdEnabled": False},
        "layers": {"base": {}, "fn": {}, "gaming": {}},
    },
    {
        "id": "preset-5", "slotNumber": 5, "name": "Ночной режим",
        "description": "Мягкая минимальная подсветка 25% для работы в темноте",
        "lighting": {"mode": "breathing", "brightness": 25, "speed": 30, "paletteColors": ["#3B82F6", "#1E1B4B"], "primaryColor": "#3B82F6", "secondaryColor": "#1E1B4B"},
        "hardware": {"pollingRate": 500, "debounceMs": 5, "winKeyLocked": False, "socdEnabled": False},
        "layers": {"base": {}, "fn": {}, "gaming": {}},
    },
]

class KD1BStudioWindow(QMainWindow):
    global_key_signal = pyqtSignal(str, bool)

    def __init__(self) -> None:
        super().__init__()
        self.setWindowTitle("Dark Project KD1b Studio")
        self.resize(1380, 880)

        icon_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "kd1b-studio.svg"))
        if os.path.exists(icon_path):
            self.setWindowIcon(QIcon(icon_path))

        self.active_section = "keymap"
        self.active_layer = "base"
        self.selected_key_id = "w"
        self.brush_color = "#E11D48"
        self.paint_brush_mode = True
        self.unsaved_changes = False
        self.sidebar_collapsed = False
        self.mic_active = False
        self._mic_proc = None

        self.profiles: List[Dict[str, Any]] = copy.deepcopy(INITIAL_PROFILES)
        self.active_profile_id: str = self.profiles[0]["id"]
        self.macros: List[Dict[str, Any]] = copy.deepcopy(INITIAL_MACROS)
        self.installed_fw: str = KD1B_FIRMWARE["currentVersion"]
        self.flash_write_count: int = 0
        self.auto_rules: List[Dict[str, Any]] = [
            {"id": "rule-cs2", "appName": "Counter-Strike 2", "processMatch": "cs2", "profileId": "profile-fps", "enabled": True},
            {"id": "rule-code", "appName": "VS Code", "processMatch": "code", "profileId": "profile-work", "enabled": True},
        ]
        self._last_auto_rule_id: str = ""
        self.app_presets: List[Dict[str, Any]] = copy.deepcopy(DEFAULT_APP_PRESETS)
        self.active_preset_id: Optional[str] = None

        self._load_state()

        self.bridge = KD1BHidBridge()
        self.bridge.connect()
        self.pc_sync = OpenRgbSyncClient()

        self._build_ui()
        self._sync_all()

        self.hw_sync_timer = QTimer(self)
        self.hw_sync_timer.setInterval(35)
        self.hw_sync_timer.timeout.connect(self._tick_hw_sync)
        self.hw_sync_timer.start()

        self.proc_watch_timer = QTimer(self)
        self.proc_watch_timer.setInterval(2500)
        self.proc_watch_timer.timeout.connect(self._check_running_processes)
        self.proc_watch_timer.start()

        self.global_key_signal.connect(self._on_global_physical_key)
        self._global_monitor = GlobalKeyMonitor(lambda kid, is_down: self.global_key_signal.emit(kid, is_down))
        self._global_monitor.start()

    def _build_ui(self) -> None:
        root_w = QWidget()
        root_w.setObjectName("RootWindow")
        self.setCentralWidget(root_w)
        main_l = QVBoxLayout(root_w)
        main_l.setContentsMargins(0, 0, 0, 0)
        main_l.setSpacing(0)

        # Верхняя панель
        topbar = QFrame()
        topbar.setObjectName("TopBar")
        topbar.setFixedHeight(52)
        tb_l = QHBoxLayout(topbar)
        tb_l.setContentsMargins(14, 0, 16, 0)
        tb_l.setSpacing(12)

        self.sidebar_toggle_btn = QPushButton("☰")
        self.sidebar_toggle_btn.setObjectName("SecondaryBtn")
        self.sidebar_toggle_btn.setFixedSize(32, 30)
        self.sidebar_toggle_btn.setToolTip("Свернуть / развернуть боковую панель (Ctrl+B)")
        self.sidebar_toggle_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.sidebar_toggle_btn.clicked.connect(self._toggle_sidebar)
        tb_l.addWidget(self.sidebar_toggle_btn)

        brand = QLabel("Dark Project KD1b")
        brand.setObjectName("BrandTitle")
        tb_l.addWidget(brand)

        self.nav_buttons: Dict[str, QPushButton] = {}
        tabs = [
            ("keymap", "Клавиши"),
            ("lighting", "Подсветка"),
            ("macros", "Макросы"),
            ("presets", "Пресеты"),
            ("sync", "Синхронизация ПК"),
            ("firmware", "Прошивка"),
        ]
        for tid, tlabel in tabs:
            btn = QPushButton(tlabel)
            btn.setObjectName("NavTab")
            btn.setProperty("active", tid == self.active_section)
            btn.setCursor(Qt.CursorShape.PointingHandCursor)
            btn.clicked.connect(lambda checked, s=tid: self._switch_section(s))
            tb_l.addWidget(btn)
            self.nav_buttons[tid] = btn

        tb_l.addStretch()

        self.toast_lbl = QLabel("")
        self.toast_lbl.setStyleSheet("color: #10B981; font-size: 12px; font-weight: 600; padding-right: 8px;")
        tb_l.addWidget(self.toast_lbl)

        self.save_btn = QPushButton("✓  Записать в память")
        self.save_btn.setObjectName("SaveButton")
        self.save_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.save_btn.clicked.connect(self._on_save_to_memory)
        tb_l.addWidget(self.save_btn)

        main_l.addWidget(topbar)

        # Основная область: Сайдбар + Рабочий стол
        body_l = QHBoxLayout()
        body_l.setContentsMargins(0, 0, 0, 0)
        body_l.setSpacing(0)

        sidebar = QFrame()
        sidebar.setObjectName("Sidebar")
        sidebar.setFixedWidth(236)
        self.sidebar = sidebar
        self.sidebar.setVisible(not self.sidebar_collapsed)
        sb_l = QVBoxLayout(sidebar)
        sb_l.setContentsMargins(12, 10, 12, 10)
        sb_l.setSpacing(8)

        self.conn_btn = QPushButton("● Режим студии")
        self.conn_btn.setObjectName("SecondaryBtn")
        self.conn_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.conn_btn.clicked.connect(self._on_toggle_usb)
        sb_l.addWidget(self.conn_btn)

        prof_hdr = QHBoxLayout()
        pl = QLabel("Профили памяти")
        pl.setObjectName("MutedLabel")
        add_p_btn = QPushButton("+")
        add_p_btn.setObjectName("SecondaryBtn")
        add_p_btn.setFixedSize(24, 24)
        add_p_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        add_p_btn.clicked.connect(self._on_add_profile)
        prof_hdr.addWidget(pl)
        prof_hdr.addStretch()
        prof_hdr.addWidget(add_p_btn)
        sb_l.addLayout(prof_hdr)

        self.prof_list_layout = QVBoxLayout()
        self.prof_list_layout.setSpacing(6)

        sb_l.addLayout(self.prof_list_layout)
        sb_l.addStretch()
        self.sb_footer = QLabel("KD1b · 195d:2061\nGateron Optical")
        self.sb_footer.setObjectName("DimLabel")
        sb_l.addWidget(self.sb_footer)
        body_l.addWidget(self.sidebar)
        # Правая рабочая область со скроллом
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        work_w = QWidget()
        work_w.setStyleSheet("background-color: transparent;")
        work_l = QVBoxLayout(work_w)
        work_l.setContentsMargins(16, 12, 16, 14)
        work_l.setSpacing(12)
        self.canvas_section = KeyboardCanvasSection()
        self.canvas_section.layer_changed.connect(self._on_layer_changed)
        self.canvas_section.key_selected.connect(self._on_key_selected)
        self.canvas_section.key_painted.connect(self._on_key_painted)
        self.canvas_section.key_erased.connect(self._on_key_erased)
        self.canvas_section.key_reset_requested.connect(self._on_key_reset)
        self.canvas_section.game_lock_toggled.connect(self._on_game_lock_toggled)
        work_l.addWidget(self.canvas_section)
        self.stack = QStackedWidget()
        self.keymap_panel = KeymapPanel()
        self.keymap_panel.action_assigned.connect(self._on_action_assigned)
        self.keymap_panel.key_reset.connect(self._on_key_reset)
        self.keymap_panel.layer_reset.connect(self._on_layer_reset)
        self.keymap_panel.layer_copy_requested.connect(self._on_layer_copy)
        self.stack.addWidget(self.keymap_panel)
        self.lighting_panel = LightingPanel()
        self.lighting_panel.lighting_changed.connect(self._on_lighting_changed)
        self.lighting_panel.brush_color_changed.connect(self._on_brush_color_changed)
        self.lighting_panel.brush_mode_toggled.connect(self._on_brush_mode_toggled)
        self.lighting_panel.group_painted.connect(self._on_group_painted)
        self.lighting_panel.per_key_cleared.connect(self._on_per_key_cleared)
        self.lighting_panel.mic_toggled.connect(self._on_toggle_mic)
        self.lighting_panel.accent_zone_applied.connect(self._on_accent_zone_applied)
        self.lighting_panel.accents_cleared.connect(self._on_accents_cleared)
        self.stack.addWidget(self.lighting_panel)
        self.macros_panel = MacrosPanel()
        self.macros_panel.macro_saved.connect(self._on_macro_saved)
        self.macros_panel.macro_deleted.connect(self._on_macro_deleted)
        self.macros_panel.macro_bound.connect(self._on_macro_bound)
        self.stack.addWidget(self.macros_panel)
        self.presets_panel = PresetsPanel()
        self.presets_panel.preset_loaded.connect(self._on_apply_app_preset)
        self.presets_panel.preset_saved.connect(self._on_save_to_app_preset)
        self.presets_panel.preset_renamed.connect(self._on_rename_app_preset)
        self.presets_panel.preset_reset.connect(self._on_reset_app_preset)
        self.presets_panel.presets_exported.connect(self._on_export_app_presets)
        self.presets_panel.presets_imported.connect(self._on_import_app_presets)
        self.stack.addWidget(self.presets_panel)
        self.sync_panel = SyncPanel()
        self.sync_panel.rescan_requested.connect(self._on_rescan_pc_rgb)
        self.sync_panel.sync_toggled.connect(self._on_toggle_pc_sync)
        self.sync_panel.sync_mode_changed.connect(self._on_pc_sync_mode)
        self.sync_panel.device_toggled.connect(self._on_pc_device_toggled)
        self.stack.addWidget(self.sync_panel)
        self.firmware_panel = FirmwarePanel()
        self.firmware_panel.hardware_changed.connect(self._on_hardware_changed)
        self.firmware_panel.ping_telemetry_requested.connect(self._on_ping_telemetry)
        self.firmware_panel.test_rgb_frame_requested.connect(self._on_test_rgb_frame)
        self.firmware_panel.clear_logs_requested.connect(self._on_clear_logs)
        self.firmware_panel.auto_rule_saved.connect(self._on_auto_rule_saved)
        self.firmware_panel.auto_rule_deleted.connect(self._on_auto_rule_deleted)
        self.firmware_panel.auto_rule_toggled.connect(self._on_auto_rule_toggled)
        self.firmware_panel.simulate_process_requested.connect(self._apply_process_match)
        self.firmware_panel.export_requested.connect(self._on_export_profile)
        self.firmware_panel.import_requested.connect(self._on_import_profile)
        self.firmware_panel.factory_reset_requested.connect(self._on_factory_reset)
        self.stack.addWidget(self.firmware_panel)
        work_l.addWidget(self.stack, stretch=1)
        scroll.setWidget(work_w)
        body_l.addWidget(scroll, stretch=1)
        main_l.addLayout(body_l, stretch=1)

    def _active_profile(self) -> Dict[str, Any]:
        for p in self.profiles:
            if p["id"] == self.active_profile_id:
                return p
        return self.profiles[0]

    def show_toast(self, msg: str) -> None:
        self.toast_lbl.setText(msg)
        QTimer.singleShot(3000, lambda: self.toast_lbl.setText("") if self.toast_lbl.text() == msg else None)

    def _mark_dirty(self) -> None:
        self.unsaved_changes = True
        self._save_state_to_disk()
        self._sync_all()

    def _load_state(self) -> None:
        if not os.path.exists(STATE_FILE):
            return
        try:
            with open(STATE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data.get("profiles"), list) and data["profiles"]:
                self.profiles = data["profiles"]
            if data.get("activeProfileId"):
                self.active_profile_id = data["activeProfileId"]
            if isinstance(data.get("macros"), list):
                self.macros = data["macros"]
            self.installed_fw = data.get("installedFw", KD1B_FIRMWARE["currentVersion"])
            self.flash_write_count = int(data.get("flashWriteCount", 0))
            self.sidebar_collapsed = bool(data.get("sidebarCollapsed", False))
            if isinstance(data.get("autoRules"), list):
                self.auto_rules = data["autoRules"]
            if isinstance(data.get("appPresets"), list) and data["appPresets"]:
                self.app_presets = data["appPresets"]
            self.active_preset_id = data.get("activePresetId")
        except Exception:
            pass

    def _save_state_to_disk(self) -> None:
        try:
            os.makedirs(STATE_DIR, exist_ok=True)
            payload = {
                "profiles": self.profiles,
                "activeProfileId": self.active_profile_id,
                "macros": self.macros,
                "installedFw": self.installed_fw,
                "flashWriteCount": self.flash_write_count,
                "sidebarCollapsed": self.sidebar_collapsed,
                "autoRules": self.auto_rules,
                "appPresets": self.app_presets,
                "activePresetId": self.active_preset_id,
            }
            with open(STATE_FILE, "w", encoding="utf-8") as f:
                json.dump(payload, f, ensure_ascii=False, indent=2)
        except Exception:
            pass

    def _toggle_sidebar(self) -> None:
        self.sidebar_collapsed = not self.sidebar_collapsed
        self.sidebar.setVisible(not self.sidebar_collapsed)
        self._save_state_to_disk()

    def _switch_section(self, section: str) -> None:
        self.active_section = section
        order = ["keymap", "lighting", "macros", "presets", "sync", "firmware"]
        if section in order:
            self.stack.setCurrentIndex(order.index(section))
        for tid, btn in self.nav_buttons.items():
            btn.setProperty("active", tid == section)
            btn.style().unpolish(btn)
            btn.style().polish(btn)
        self._sync_all()

    def _select_profile(self, prof_id: str) -> None:
        self.active_profile_id = prof_id
        prof = self._active_profile()
        if self.bridge.connected:
            self.bridge.set_profile(int(prof.get("hw_slot", 0)))
        self._save_state_to_disk()
        self._sync_all()

    def _on_add_profile(self) -> None:
        if len(self.profiles) >= 4:
            self.show_toast("Максимум 4 аппаратных профиля в памяти KD1b.")
            return
        name, ok = QInputDialog.getText(self, "Новый профиль", "Название профиля:", text=f"Профиль #{len(self.profiles) + 1}")
        if ok and name.strip():
            new_p = copy.deepcopy(self._active_profile())
            new_p["id"] = f"profile-{int(time.time())}"
            new_p["name"] = name.strip()
            new_p["hw_slot"] = len(self.profiles)
            self.profiles.append(new_p)
            self._select_profile(new_p["id"])

    def _on_toggle_usb(self) -> None:
        if self.bridge.connected:
            self.bridge.disconnect()
            self.show_toast("Переключено в режим студии.")
        else:
            ok = self.bridge.connect()
            self.show_toast("Клавиатура KD1b подключена по USB HID!" if ok else self.bridge.error)
        self._sync_all()

    def _on_save_to_memory(self) -> None:
        prof = self._active_profile()
        self.flash_write_count += 1
        self.unsaved_changes = False
        self._save_state_to_disk()
        if self.bridge.connected:
            ok = self.bridge.flash_full_profile(prof, self.macros)
            self.show_toast("✓ Профиль записан в флеш-память KD1b!" if ok else self.bridge.error)
        else:
            self.show_toast("✓ Профиль сохранён локально (Режим студии).")
        self._sync_all()

    def _sync_all(self) -> None:
        prof = self._active_profile()
        hw = prof.get("hardware", {})
        lt = prof.get("lighting", {})

        if self.bridge.connected:
            self.conn_btn.setText(f"● USB HID ({self.bridge.max_packet_size}B)")
            self.conn_btn.setObjectName("ConnectedBtn")
        else:
            self.conn_btn.setText("● Режим студии")
            self.conn_btn.setObjectName("SecondaryBtn")
        self.conn_btn.style().unpolish(self.conn_btn)
        self.conn_btn.style().polish(self.conn_btn)

        self.save_btn.setProperty("unsaved", self.unsaved_changes)
        self.save_btn.setText("● Записать в память*" if self.unsaved_changes else "✓  Записать в память")
        self.save_btn.style().unpolish(self.save_btn)
        self.save_btn.style().polish(self.save_btn)

        while self.prof_list_layout.count():
            item = self.prof_list_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        for idx, p in enumerate(self.profiles):
            is_act = p["id"] == self.active_profile_id
            b = QPushButton(f"M{idx + 1} · {p['name']}")
            b.setObjectName("ChipBtn")
            b.setFixedHeight(36)
            b.setProperty("active", is_act)
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.clicked.connect(lambda checked, pid=p["id"]: self._select_profile(pid))
            self.prof_list_layout.addWidget(b)

        self.canvas_section.sync_state(
            self.active_section,
            self.active_layer,
            self.selected_key_id,
            prof,
            self.paint_brush_mode,
        )
        self.keymap_panel.sync_state(
            self.selected_key_id,
            self.active_layer,
            prof.get("layers", {}),
            self.macros,
        )
        self.lighting_panel.sync_state(
            lt,
            self.brush_color,
            self.paint_brush_mode,
            self.mic_active,
        )
        self.macros_panel.sync_state(self.macros, self.selected_key_id)
        self.presets_panel.sync_state(
            self.app_presets,
            self.active_preset_id,
        )
        self.sync_panel.sync_state(
            self.pc_sync.connected,
            self.pc_sync.error,
            self.pc_sync.devices,
            self.pc_sync.enabled_indices,
            self.pc_sync.sync_enabled,
            self.pc_sync.sync_mode,
        )
        self.firmware_panel.sync_state(
            hw,
            self.bridge.hw_fw_version or self.installed_fw,
            self.bridge.max_packet_size,
            self.bridge.connected,
            self.flash_write_count,
            self.bridge.packet_logs,
            self.profiles,
            self.auto_rules,
        )

    def _tick_hw_sync(self) -> None:
        prof = self._active_profile()
        if self.pc_sync.connected and self.pc_sync.sync_enabled:
            lt = prof.get("lighting", {})
            raw_pal = lt.get("paletteColors") or [lt.get("primaryColor", "#E11D48"), lt.get("secondaryColor", "#3B82F6")]
            pal_rgb = [hex_to_rgb(c) for c in raw_pal]
            flash_boost = 1.0 if self.canvas_section.chassis.pressed_keys else 0.0
            self.pc_sync.push_colors(pal_rgb, flash_boost)

        self.bridge.apply_lighting(
            int(prof.get("hw_slot", 0)),
            prof.get("lighting", {}),
            self.canvas_section.chassis.latest_frame_colors,
            prof.get("hardware", {}),
        )

    def _on_global_physical_key(self, key_id: str, is_down: bool) -> None:
        kdef = KD1B_KEYS_BY_ID.get(key_id)
        if not kdef:
            return
        chassis = self.canvas_section.chassis
        if is_down:
            chassis.trigger_virtual_press(kdef)
        else:
            chassis.pressed_keys.discard(key_id)
            chassis.update()

    def _on_layer_changed(self, layer_id: str) -> None:
        self.active_layer = layer_id
        self._sync_all()

    def _on_key_selected(self, key_id: str) -> None:
        self.selected_key_id = key_id
        self._sync_all()

    def _on_action_assigned(self, key_id: str, action: Dict[str, Any]) -> None:
        prof = self._active_profile()
        prof.setdefault("layers", {}).setdefault(self.active_layer, {})[key_id] = action
        self._mark_dirty()

    def _on_key_reset(self, key_id: str) -> None:
        prof = self._active_profile()
        prof.setdefault("layers", {}).setdefault(self.active_layer, {}).pop(key_id, None)
        self._mark_dirty()

    def _on_layer_reset(self) -> None:
        prof = self._active_profile()
        prof.setdefault("layers", {})[self.active_layer] = {}
        self._mark_dirty()
        self.show_toast("Слой сброшен.")

    def _on_layer_copy(self, src_layer: str, dst_layer: str) -> None:
        if src_layer == dst_layer:
            return
        prof = self._active_profile()
        layers = prof.setdefault("layers", {})
        layers[dst_layer] = copy.deepcopy(layers.get(src_layer, {}))
        self._mark_dirty()
        self.show_toast(f"Раскладка скопирована из {src_layer.upper()} в {dst_layer.upper()}.")

    def _on_game_lock_toggled(self, key_id: str) -> None:
        prof = self._active_profile()
        hw = prof.setdefault("hardware", {})
        locked = list(hw.get("gameModeLockedKeys", []))
        if key_id in locked:
            locked.remove(key_id)
        else:
            locked.append(key_id)
        hw["gameModeLockedKeys"] = locked
        self._mark_dirty()

    def _on_lighting_changed(self, patch: Dict[str, Any]) -> None:
        prof = self._active_profile()
        prof.setdefault("lighting", {}).update(patch)
        self._mark_dirty()

    def _on_brush_color_changed(self, color: str) -> None:
        self.brush_color = color
        self._sync_all()

    def _on_brush_mode_toggled(self, enabled: bool) -> None:
        self.paint_brush_mode = enabled
        self._sync_all()

    def _on_key_painted(self, key_id: str) -> None:
        prof = self._active_profile()
        lt = prof.setdefault("lighting", {})
        slot = str(lt.get("customSlot", 1))
        slots = lt.setdefault("customSlots", {"1": {}, "2": {}, "3": {}})
        slots.setdefault(slot, {})[key_id] = self.brush_color
        lt["perKeyColors"] = dict(slots[slot])
        self._mark_dirty()

    def _on_key_erased(self, key_id: str) -> None:
        prof = self._active_profile()
        lt = prof.setdefault("lighting", {})
        slot = str(lt.get("customSlot", 1))
        slots = lt.setdefault("customSlots", {"1": {}, "2": {}, "3": {}})
        slots.setdefault(slot, {}).pop(key_id, None)
        lt["perKeyColors"] = dict(slots[slot])
        self._mark_dirty()

    def _on_group_painted(self, key_ids: List[str], color: str) -> None:
        prof = self._active_profile()
        lt = prof.setdefault("lighting", {})
        slot = str(lt.get("customSlot", 1))
        slots = lt.setdefault("customSlots", {"1": {}, "2": {}, "3": {}})
        for kid in key_ids:
            slots.setdefault(slot, {})[kid] = color
        lt["perKeyColors"] = dict(slots[slot])
        self._mark_dirty()

    def _on_per_key_cleared(self) -> None:
        prof = self._active_profile()
        lt = prof.setdefault("lighting", {})
        slot = str(lt.get("customSlot", 1))
        lt.setdefault("customSlots", {"1": {}, "2": {}, "3": {}})[slot] = {}
        lt["perKeyColors"] = {}
        self._mark_dirty()

    def _on_accent_zone_applied(self, key_ids: List[str], color: str) -> None:
        prof = self._active_profile()
        lt = prof.setdefault("lighting", {})
        acc = dict(lt.get("accentColors", {}))
        if all(acc.get(k) == color for k in key_ids):
            for k in key_ids:
                acc.pop(k, None)
        else:
            for k in key_ids:
                acc[k] = color
        lt["accentColors"] = acc
        self._mark_dirty()

    def _on_accents_cleared(self) -> None:
        prof = self._active_profile()
        prof.setdefault("lighting", {})["accentColors"] = {}
        self._mark_dirty()

    def _stop_mic(self) -> None:
        self.mic_active = False
        self.canvas_section.chassis.audio_bands = None
        if self._mic_proc is not None:
            try:
                self._mic_proc.terminate()
            except Exception:
                pass
            self._mic_proc = None

    def _on_toggle_mic(self) -> None:
        if self.mic_active:
            self._stop_mic()
            self._sync_all()
            return
        try:
            proc = subprocess.Popen(
                ["parec", "--rate=16000", "--channels=1", "--format=s16le", "--latency-msec=30"],
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
            )
            self._mic_proc = proc
            self.mic_active = True
            self._sync_all()

            def _reader() -> None:
                chunk_bytes = 512
                while self.mic_active and proc.stdout:
                    raw = proc.stdout.read(chunk_bytes)
                    if not raw or len(raw) < chunk_bytes:
                        break
                    samples = struct.unpack("<256h", raw)
                    bands = []
                    for b in range(23):
                        seg = samples[b * 11 : (b + 1) * 11]
                        peak = max(abs(x) for x in seg) / 14000.0
                        bands.append(min(1.0, peak * (1.0 + b * 0.04)))
                    self.canvas_section.chassis.audio_bands = bands
                self._stop_mic()

            threading.Thread(target=_reader, daemon=True).start()
            self.show_toast("Захват звука PipeWire/PulseAudio активен.")
        except Exception:
            self.mic_active = False
            self._sync_all()
            self.show_toast("Утилита parec недоступна — активен студийный ритм-спектр.")

    def _on_macro_saved(self, macro: Dict[str, Any]) -> None:
        idx = next((i for i, x in enumerate(self.macros) if x["id"] == macro["id"]), -1)
        if idx >= 0:
            self.macros[idx] = macro
        else:
            self.macros.append(macro)
        self._mark_dirty()
        self.show_toast(f"Макрос «{macro.get('name', '')}» сохранён.")

    def _on_macro_deleted(self, macro_id: str) -> None:
        self.macros = [m for m in self.macros if m["id"] != macro_id]
        self._mark_dirty()

    def _on_macro_bound(self, key_id: str, macro_id: str) -> None:
        m = next((x for x in self.macros if x["id"] == macro_id), None)
        if not m:
            return
        self._on_action_assigned(
            key_id,
            {"category": "macro", "code": f"MACRO_{macro_id}", "label": m["name"], "macroId": macro_id},
        )
        self.show_toast(f"Макрос «{m['name']}» назначен на {key_id.upper()}.")

    def _on_apply_app_preset(self, preset_id: str) -> None:
        slot = next((s for s in self.app_presets if s["id"] == preset_id), None)
        if not slot:
            return
        prof = self._active_profile()
        prof["lighting"].update(copy.deepcopy(slot.get("lighting", {})))
        prof["hardware"].update(copy.deepcopy(slot.get("hardware", {})))
        if slot.get("layers"):
            for l_name in ("base", "fn", "gaming"):
                if slot["layers"].get(l_name):
                    prof["layers"][l_name] = copy.deepcopy(slot["layers"][l_name])
        self.active_preset_id = preset_id
        self._mark_dirty()
        self.show_toast(f"Применён пресет «{slot['name']}».")

    def _on_save_to_app_preset(self, preset_id: str) -> None:
        prof = self._active_profile()
        for slot in self.app_presets:
            if slot["id"] == preset_id:
                slot["lighting"] = copy.deepcopy(prof.get("lighting", {}))
                slot["hardware"] = copy.deepcopy(prof.get("hardware", {}))
                slot["layers"] = copy.deepcopy(prof.get("layers", {}))
                self.active_preset_id = preset_id
                self._save_state_to_disk()
                self._sync_all()
                self.show_toast(f"Текущий профиль сохранён в пресет «{slot['name']}».")
                return

    def _on_rename_app_preset(self, preset_id: str, new_name: str) -> None:
        for slot in self.app_presets:
            if slot["id"] == preset_id:
                slot["name"] = new_name
                self._save_state_to_disk()
                self._sync_all()
                return

    def _on_reset_app_preset(self, slot_number: int) -> None:
        def_slot = next((s for s in DEFAULT_APP_PRESETS if s["slotNumber"] == slot_number), None)
        if def_slot:
            for idx, s in enumerate(self.app_presets):
                if s.get("slotNumber") == slot_number:
                    self.app_presets[idx] = copy.deepcopy(def_slot)
                    self._save_state_to_disk()
                    self._sync_all()
                    self.show_toast(f"Слот P{slot_number} сброшен.")
                    return

    def _on_export_app_presets(self, path: str) -> None:
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"appPresets": self.app_presets}, f, ensure_ascii=False, indent=2)
        self.show_toast("Все пресеты экспортированы в JSON.")

    def _on_import_app_presets(self, path: str) -> None:
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data.get("appPresets"), list) and data["appPresets"]:
                self.app_presets = data["appPresets"]
                self._save_state_to_disk()
                self._sync_all()
                self.show_toast("Пресеты импортированы.")
        except Exception:
            self.show_toast("Ошибка чтения файла пресетов.")

    def _on_rescan_pc_rgb(self) -> None:
        ok = self.pc_sync.ensure_server_and_connect()
        self._sync_all()
        self.show_toast(f"Найдено RGB-устройств ПК: {len(self.pc_sync.devices)}" if ok else self.pc_sync.error)

    def _on_toggle_pc_sync(self, enabled: bool) -> None:
        self.pc_sync.sync_enabled = enabled
        self._sync_all()

    def _on_pc_sync_mode(self, mode: str) -> None:
        self.pc_sync.sync_mode = mode
        self._sync_all()

    def _on_pc_device_toggled(self, idx: int, enabled: bool) -> None:
        self.pc_sync.set_device_enabled(idx, enabled)
        self._sync_all()

    def _on_hardware_changed(self, patch: Dict[str, Any]) -> None:
        prof = self._active_profile()
        prof.setdefault("hardware", {}).update(patch)
        self._mark_dirty()

    def _on_ping_telemetry(self) -> None:
        ok = self.bridge.ping_telemetry()
        self._sync_all()
        self.show_toast(f"Телеметрия MCU: v{self.bridge.hw_fw_version} · {self.bridge.max_packet_size}B" if ok else "Запрос записан в журнал.")

    def _on_test_rgb_frame(self) -> None:
        prof = self._active_profile()
        self.bridge.apply_lighting(
            int(prof.get("hw_slot", 0)),
            prof.get("lighting", {}),
            self.canvas_section.chassis.latest_frame_colors,
            prof.get("hardware", {}),
            force_log=True,
        )
        self._sync_all()
        self.show_toast("Потоковый 378-байтный RGB-кадр отправлен.")

    def _on_clear_logs(self) -> None:
        self.bridge.clear_logs()
        self._sync_all()

    def _on_auto_rule_saved(self, rule: Dict[str, Any]) -> None:
        self.auto_rules.append(rule)
        self._save_state_to_disk()
        self._sync_all()
        self.show_toast(f"Правило для «{rule['appName']}» добавлено.")

    def _on_auto_rule_deleted(self, rid: str) -> None:
        self.auto_rules = [r for r in self.auto_rules if r["id"] != rid]
        self._save_state_to_disk()
        self._sync_all()

    def _on_auto_rule_toggled(self, rid: str) -> None:
        for r in self.auto_rules:
            if r["id"] == rid:
                r["enabled"] = not bool(r.get("enabled", True))
        self._save_state_to_disk()
        self._sync_all()

    def _apply_process_match(self, proc_name: str) -> None:
        q = proc_name.strip().lower()
        for r in self.auto_rules:
            if r.get("enabled", True) and r["processMatch"].lower() in q:
                if any(p["id"] == r["profileId"] for p in self.profiles) and self.active_profile_id != r["profileId"]:
                    self._select_profile(r["profileId"])
                    self.show_toast(f"Автопереключение ({r['appName']}): {self._active_profile()['name']}")
                return

    def _check_running_processes(self) -> None:
        active_rules = [r for r in self.auto_rules if r.get("enabled", True)]
        if not active_rules:
            return
        try:
            running = set()
            for pid in os.listdir("/proc"):
                if pid.isdigit():
                    cp = f"/proc/{pid}/comm"
                    if os.path.exists(cp):
                        with open(cp, "r", encoding="utf-8", errors="ignore") as f:
                            running.add(f.read().strip().lower())
            for r in active_rules:
                if any(r["processMatch"].lower() in proc for proc in running):
                    if self._last_auto_rule_id != r["id"]:
                        self._last_auto_rule_id = r["id"]
                        if self.active_profile_id != r["profileId"] and any(p["id"] == r["profileId"] for p in self.profiles):
                            self._select_profile(r["profileId"])
                            self.show_toast(f"Автопереключение ({r['appName']}): {self._active_profile()['name']}")
                    return
            self._last_auto_rule_id = ""
        except Exception:
            pass

    def _on_export_profile(self, path: str) -> None:
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"profile": self._active_profile(), "macros": self.macros}, f, ensure_ascii=False, indent=2)
        self.show_toast("Профиль экспортирован.")

    def _on_import_profile(self, path: str) -> None:
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data.get("profile"), dict):
                imp = data["profile"]
                imp["id"] = f"profile-{int(time.time())}"
                imp["hw_slot"] = len(self.profiles) % 4
                self.profiles.append(imp)
                self._select_profile(imp["id"])
                self.show_toast("Профиль импортирован.")
        except Exception:
            self.show_toast("Ошибка импорта JSON.")

    def _on_factory_reset(self) -> None:
        self.profiles = copy.deepcopy(INITIAL_PROFILES)
        self.active_profile_id = self.profiles[0]["id"]
        self.macros = copy.deepcopy(INITIAL_MACROS)
        if self.bridge.connected:
            self.bridge.hardware_factory_reset()
        self._save_state_to_disk()
        self._sync_all()
        self.show_toast("Выполнен сброс до заводских настроек.")

    def keyPressEvent(self, event: QKeyEvent) -> None:
        mods = event.modifiers()
        if (mods & Qt.KeyboardModifier.ControlModifier) and event.key() == Qt.Key.Key_B:
            self._toggle_sidebar()
            event.accept()
            return

        if (mods & Qt.KeyboardModifier.ControlModifier) and event.key() == Qt.Key.Key_S:
            self._on_save_to_memory()
            event.accept()
            return

        if (mods & Qt.KeyboardModifier.ControlModifier) and Qt.Key.Key_1 <= event.key() <= Qt.Key.Key_4:
            idx = event.key() - Qt.Key.Key_1
            if idx < len(self.profiles):
                self._select_profile(self.profiles[idx]["id"])
                event.accept()
                return

        if (mods & Qt.KeyboardModifier.AltModifier) and Qt.Key.Key_1 <= event.key() <= Qt.Key.Key_3:
            layers = ["base", "fn", "gaming"]
            self._on_layer_changed(layers[event.key() - Qt.Key.Key_1])
            event.accept()
            return

        super().keyPressEvent(event)

    def closeEvent(self, event) -> None:
        self._stop_mic()
        if hasattr(self, "_global_monitor"):
            self._global_monitor.stop()
        self.pc_sync.disconnect()
        self.bridge.close()
        super().closeEvent(event)

def main() -> None:
    app = QApplication(sys.argv)
    app.setStyleSheet(DARK_PROJECT_QSS)
    win = KD1BStudioWindow()
    win.show()
    win.raise_()
    win.activateWindow()
    sys.exit(app.exec())

if __name__ == "__main__":
    main()
