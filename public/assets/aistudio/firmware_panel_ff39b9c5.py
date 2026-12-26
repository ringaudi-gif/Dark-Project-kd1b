"""Аппаратные настройки KD1b, реальная телеметрия iONE Turing, журнал HID и автопереключение."""
import os
import uuid
from typing import Any, Dict, List
from PyQt6.QtCore import Qt, QTimer, QUrl, pyqtSignal
from PyQt6.QtGui import QDesktopServices
from PyQt6.QtWidgets import (
    QApplication,
    QComboBox,
    QFileDialog,
    QFrame,
    QGridLayout,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QPushButton,
    QScrollArea,
    QSlider,
    QVBoxLayout,
    QWidget,
)
from .layout_data import KD1B_SPECS, OFFICIAL_FN_HOTKEYS, SWITCH_CATALOG
from .ui_helpers import install_wheel_guard

UDEV_RULE = 'SUBSYSTEM=="usb", ATTR{idVendor}=="195d", ATTR{idProduct}=="2061", MODE="0666", TAG+="uaccess"'

class FirmwarePanel(QWidget):
    hardware_changed = pyqtSignal(dict)
    ping_telemetry_requested = pyqtSignal()
    test_rgb_frame_requested = pyqtSignal()
    clear_logs_requested = pyqtSignal()
    auto_rule_saved = pyqtSignal(dict)
    auto_rule_deleted = pyqtSignal(str)
    auto_rule_toggled = pyqtSignal(str)
    simulate_process_requested = pyqtSignal(str)
    export_requested = pyqtSignal(str)
    import_requested = pyqtSignal(str)
    factory_reset_requested = pyqtSignal()

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.hardware: Dict[str, Any] = {}
        self.profiles: List[Dict[str, Any]] = []
        self.auto_rules: List[Dict[str, Any]] = []
        self._confirm_reset = False

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(9)

        # ===== ЛЕВАЯ КОЛОНКА: Аппаратные параметры + Автопереключение по процессам =====
        left_col = QVBoxLayout()
        left_col.setSpacing(9)

        hw_card = QFrame()
        hw_card.setObjectName("CardPanel")
        left_l = QVBoxLayout(hw_card)
        left_l.setContentsMargins(14, 12, 14, 12)
        left_l.setSpacing(9)

        lt = QLabel("Аппаратные параметры KD1b")
        lt.setObjectName("SectionTitle")
        ls = QLabel(
            f"{KD1B_SPECS['dimensions']} · {KD1B_SPECS['weight']} · "
            f"Кабель {KD1B_SPECS['cable_length']} · {KD1B_SPECS['voltage']}"
        )
        ls.setObjectName("MutedLabel")
        ls.setWordWrap(True)
        left_l.addWidget(lt)
        left_l.addWidget(ls)

        sep1 = QFrame()
        sep1.setFrameShape(QFrame.Shape.HLine)
        sep1.setStyleSheet("color: #232732;")
        left_l.addWidget(sep1)

        sw_hdr = QHBoxLayout()
        sw_l = QLabel("Установленные свитчи (Hot-Swap)")
        sw_l.setObjectName("MutedLabel")
        self.sw_spec_lbl = QLabel("45 г · 4.0 мм")
        self.sw_spec_lbl.setObjectName("MonoLabel")
        sw_hdr.addWidget(sw_l)
        sw_hdr.addStretch()
        sw_hdr.addWidget(self.sw_spec_lbl)
        left_l.addLayout(sw_hdr)

        sw_grid = QGridLayout()
        sw_grid.setSpacing(6)
        self.switch_buttons: Dict[str, QPushButton] = {}
        for idx, st_key in enumerate(SWITCH_CATALOG):
            b = QPushButton(f"■ {st_key.capitalize()}")
            b.setObjectName("ChipBtn")
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.clicked.connect(lambda checked, s=st_key: self.hardware_changed.emit({"switchType": s}))
            sw_grid.addWidget(b, idx // 4, idx % 4)
            self.switch_buttons[st_key] = b
        left_l.addLayout(sw_grid)

        self.sw_desc_lbl = QLabel("Gateron Optical Brown — Тактильные (Tactile), ресурс 100 млн нажатий.")
        self.sw_desc_lbl.setObjectName("DimLabel")
        self.sw_desc_lbl.setWordWrap(True)
        left_l.addWidget(self.sw_desc_lbl)

        poll_hdr = QHBoxLayout()
        pl = QLabel("Частота опроса USB")
        pl.setObjectName("MutedLabel")
        self.poll_val_lbl = QLabel("1000 Гц (1.0 мс)")
        self.poll_val_lbl.setObjectName("MonoLabel")
        poll_hdr.addWidget(pl)
        poll_hdr.addStretch()
        poll_hdr.addWidget(self.poll_val_lbl)
        left_l.addLayout(poll_hdr)

        poll_row = QHBoxLayout()
        poll_row.setSpacing(8)
        self.poll_buttons: Dict[int, QPushButton] = {}
        for rate in (125, 250, 500, 1000):
            pb = QPushButton(f"{rate} Гц")
            pb.setObjectName("ChipBtn")
            pb.setCursor(Qt.CursorShape.PointingHandCursor)
            pb.clicked.connect(lambda checked, r=rate: self.hardware_changed.emit({"pollingRate": r}))
            poll_row.addWidget(pb)
            self.poll_buttons[rate] = pb
        left_l.addLayout(poll_row)

        deb_hdr = QHBoxLayout()
        dl = QLabel("Фильтр дребезга контактов (Debounce)")
        dl.setObjectName("MutedLabel")
        self.deb_val_lbl = QLabel("4 мс")
        self.deb_val_lbl.setObjectName("MonoLabel")
        deb_hdr.addWidget(dl)
        deb_hdr.addStretch()
        deb_hdr.addWidget(self.deb_val_lbl)
        left_l.addLayout(deb_hdr)

        self.deb_slider = QSlider(Qt.Orientation.Horizontal)
        self.deb_slider.setRange(1, 20)
        install_wheel_guard(self.deb_slider)
        self.deb_slider.valueChanged.connect(lambda v: self.hardware_changed.emit({"debounceMs": v}))
        left_l.addWidget(self.deb_slider)

        sep2 = QFrame()
        sep2.setFrameShape(QFrame.Shape.HLine)
        sep2.setStyleSheet("color: #232732;")
        left_l.addWidget(sep2)

        self.toggle_buttons: Dict[str, QPushButton] = {}
        toggles = [
            ("socdEnabled", "Приоритет последнего нажатия A ↔ D (SOCD / Rapid Tap)", "Мгновенная смена направления стрейфа без взаимной блокировки клавиш"),
            ("winKeyLocked", "Блокировка клавиши Win (Fn + Win)", "Защита от случайного сворачивания игры"),
            ("nkroEnabled", "Полный Anti-Ghosting (NKRO)", "Одновременная регистрация любого числа нажатий"),
            ("swapCapsFn", "Поменять местами Caps Lock и Fn", "Удобный доступ к Fn-слою левой рукой"),
            ("gamingDisableAltTab", "Отключить Alt + Tab в Игровом слое", "Блокирует переключение окон в игровом режиме"),
            ("showRuLegends", "Отображать кириллицу на кейкапах", "Показывать русские символы на интерактивном макете"),
        ]
        for key, title, desc in toggles:
            row = QHBoxLayout()
            t_col = QVBoxLayout()
            t_col.setSpacing(1)
            t1 = QLabel(title)
            t1.setStyleSheet("font-size: 12px; font-weight: 600; color: #F1F3F7;")
            t1.setWordWrap(True)
            t2 = QLabel(desc)
            t2.setObjectName("DimLabel")
            t2.setWordWrap(True)
            t_col.addWidget(t1)
            t_col.addWidget(t2)
            row.addLayout(t_col, stretch=1)

            tb = QPushButton("ВКЛ")
            tb.setObjectName("PrimaryBtn")
            tb.setFixedWidth(64)
            tb.setCursor(Qt.CursorShape.PointingHandCursor)
            tb.clicked.connect(
                lambda checked, k=key: self.hardware_changed.emit({k: not bool(self.hardware.get(k, False))})
            )
            row.addWidget(tb)
            self.toggle_buttons[key] = tb
            left_l.addLayout(row)

        sep3 = QFrame()
        sep3.setFrameShape(QFrame.Shape.HLine)
        sep3.setStyleSheet("color: #232732;")
        left_l.addWidget(sep3)

        io_row = QHBoxLayout()
        exp_btn = QPushButton("⬇  Экспорт JSON")
        exp_btn.setObjectName("SecondaryBtn")
        exp_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        exp_btn.clicked.connect(self._do_export)
        io_row.addWidget(exp_btn)

        imp_btn = QPushButton("⬆  Импорт JSON")
        imp_btn.setObjectName("SecondaryBtn")
        imp_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        imp_btn.clicked.connect(self._do_import)
        io_row.addWidget(imp_btn)
        io_row.addStretch()

        self.reset_btn = QPushButton("↺  Сброс до заводских")
        self.reset_btn.setObjectName("SecondaryBtn")
        self.reset_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.reset_btn.clicked.connect(self._on_reset_click)
        io_row.addWidget(self.reset_btn)
        left_l.addLayout(io_row)

        left_col.addWidget(hw_card)

        # Карточка автопереключения профилей по процессам Linux
        auto_card = QFrame()
        auto_card.setObjectName("CardPanel")
        auto_l = QVBoxLayout(auto_card)
        auto_l.setContentsMargins(14, 12, 14, 12)
        auto_l.setSpacing(10)

        at = QLabel("⚡  Автопереключение профилей (Linux /proc)")
        at.setObjectName("SectionTitle")
        asub = QLabel("Автоматически активирует профиль при запуске указанного процесса игры или программы")
        asub.setObjectName("MutedLabel")
        asub.setWordWrap(True)
        auto_l.addWidget(at)
        auto_l.addWidget(asub)

        add_rule_row = QHBoxLayout()
        add_rule_row.setSpacing(6)
        self.rule_app_input = QLineEdit()
        self.rule_app_input.setPlaceholderText("Название (напр. CS2)")
        self.rule_proc_input = QLineEdit()
        self.rule_proc_input.setPlaceholderText("Процесс (напр. cs2)")
        self.rule_prof_combo = QComboBox()
        install_wheel_guard(self.rule_prof_combo)
        add_rule_btn = QPushButton("+ Добавить")
        add_rule_btn.setObjectName("PrimaryBtn")
        add_rule_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        add_rule_btn.clicked.connect(self._on_add_rule)

        add_rule_row.addWidget(self.rule_app_input, stretch=2)
        add_rule_row.addWidget(self.rule_proc_input, stretch=2)
        add_rule_row.addWidget(self.rule_prof_combo, stretch=2)
        add_rule_row.addWidget(add_rule_btn)
        auto_l.addLayout(add_rule_row)

        self.rules_container = QWidget()
        self.rules_layout = QVBoxLayout(self.rules_container)
        self.rules_layout.setContentsMargins(0, 0, 0, 0)
        self.rules_layout.setSpacing(6)
        auto_l.addWidget(self.rules_container)
        left_col.addWidget(auto_card)
        left_col.addStretch()
        root.addLayout(left_col, stretch=1)

        # ===== ПРАВАЯ КОЛОНКА: Телеметрия MCU + Журнал USB HID + Справочник Fn =====
        right_col = QVBoxLayout()
        right_col.setSpacing(9)

        tele_card = QFrame()
        tele_card.setObjectName("CardPanel")
        tl = QVBoxLayout(tele_card)
        tl.setContentsMargins(14, 12, 14, 12)
        tl.setSpacing(9)

        t_hdr = QHBoxLayout()
        tt_col = QVBoxLayout()
        tt_col.setSpacing(2)
        tt = QLabel("Телеметрия контроллера и USB HID")
        tt.setObjectName("SectionTitle")
        ts = QLabel("Микроконтроллер iONE Turing (VID 0x195D · PID 0x2061 · IFACE 2)")
        ts.setObjectName("MutedLabel")
        tt_col.addWidget(tt)
        tt_col.addWidget(ts)
        t_hdr.addLayout(tt_col, stretch=1)

        self.conn_badge = QLabel("● ОФЛАЙН")
        self.conn_badge.setStyleSheet(
            "background-color: #1A1D26; border: 1px solid #2B303D; border-radius: 6px; "
            "padding: 4px 10px; font-family: 'JetBrains Mono'; font-size: 11px; color: #9AA3B2;"
        )
        t_hdr.addWidget(self.conn_badge)
        tl.addLayout(t_hdr)

        stats_grid = QHBoxLayout()
        stats_grid.setSpacing(10)

        def _make_stat_box(caption: str, initial: str, color: str) -> QLabel:
            box = QFrame()
            box.setObjectName("SubBox")
            bl = QVBoxLayout(box)
            bl.setContentsMargins(12, 8, 12, 8)
            bl.setSpacing(2)
            c_lbl = QLabel(caption)
            c_lbl.setObjectName("DimLabel")
            v_lbl = QLabel(initial)
            v_lbl.setStyleSheet(f"font-family: 'JetBrains Mono'; font-size: 16px; font-weight: 700; color: {color};")
            bl.addWidget(c_lbl)
            bl.addWidget(v_lbl)
            stats_grid.addWidget(box)
            return v_lbl

        self.mcu_ver_lbl = _make_stat_box("Прошивка MCU", "v21.35", "#10B981")
        self.pkt_size_lbl = _make_stat_box("Пакет EP_OUT", "64 байт", "#60A5FA")
        self.flash_cnt_lbl = _make_stat_box("Записей во флеш", "0", "#F1F3F7")
        tl.addLayout(stats_grid)

        diag_btns = QHBoxLayout()
        diag_btns.setSpacing(8)
        ping_btn = QPushButton("📡  Запрос телеметрии (0x08 0x20)")
        ping_btn.setObjectName("SecondaryBtn")
        ping_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        ping_btn.clicked.connect(self.ping_telemetry_requested.emit)
        diag_btns.addWidget(ping_btn)

        rgb_test_btn = QPushButton("🌈  Тест RGB-кадра (0x08 0x07)")
        rgb_test_btn.setObjectName("SecondaryBtn")
        rgb_test_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        rgb_test_btn.clicked.connect(self.test_rgb_frame_requested.emit)
        diag_btns.addWidget(rgb_test_btn)

        clear_log_btn = QPushButton("Очистить")
        clear_log_btn.setObjectName("SecondaryBtn")
        clear_log_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        clear_log_btn.clicked.connect(self.clear_logs_requested.emit)
        diag_btns.addWidget(clear_log_btn)
        tl.addLayout(diag_btns)

        log_scroll = QScrollArea()
        log_scroll.setWidgetResizable(True)
        log_scroll.setFixedHeight(165)
        self.log_inner = QWidget()
        self.log_layout = QVBoxLayout(self.log_inner)
        self.log_layout.setContentsMargins(0, 0, 4, 0)
        self.log_layout.setSpacing(4)
        log_scroll.setWidget(self.log_inner)
        tl.addWidget(log_scroll)

        # Строка правила udev
        udev_box = QFrame()
        udev_box.setObjectName("SubBox")
        ul = QHBoxLayout(udev_box)
        ul.setContentsMargins(10, 6, 8, 6)
        udev_lbl = QLabel(UDEV_RULE)
        udev_lbl.setObjectName("MonoLabel")
        udev_lbl.setStyleSheet("font-size: 10px; color: #9AA3B2;")
        udev_lbl.setWordWrap(True)
        self.copy_udev_btn = QPushButton("Копировать udev")
        self.copy_udev_btn.setObjectName("SecondaryBtn")
        self.copy_udev_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.copy_udev_btn.clicked.connect(self._copy_udev)
        ul.addWidget(udev_lbl, stretch=1)
        ul.addWidget(self.copy_udev_btn)
        tl.addWidget(udev_box)

        right_col.addWidget(tele_card)

        # Карточка штатных комбинаций Fn и инструкции PDF
        hk_card = QFrame()
        hk_card.setObjectName("CardPanel")
        hk_l = QVBoxLayout(hk_card)
        hk_l.setContentsMargins(14, 12, 14, 12)
        hk_l.setSpacing(10)

        hk_hdr = QHBoxLayout()
        hkt_col = QVBoxLayout()
        hkt_col.setSpacing(2)
        hkt = QLabel("Штатные комбинации и инструкция")
        hkt.setObjectName("SectionTitle")
        hks = QLabel("Справочник горячих клавиш из руководства Dark Project KD1b")
        hks.setObjectName("MutedLabel")
        hkt_col.addWidget(hkt)
        hkt_col.addWidget(hks)
        hk_hdr.addLayout(hkt_col, stretch=1)

        pdf_btn = QPushButton("📄  Инструкция PDF")
        pdf_btn.setObjectName("SecondaryBtn")
        pdf_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        pdf_btn.clicked.connect(self._open_pdf_manual)
        hk_hdr.addWidget(pdf_btn)
        hk_l.addLayout(hk_hdr)

        hk_grid = QGridLayout()
        hk_grid.setSpacing(4)
        for idx, (combo, desc) in enumerate(OFFICIAL_FN_HOTKEYS):
            row_w = QFrame()
            row_w.setStyleSheet("border-bottom: 1px solid #1E222D;")
            rl = QHBoxLayout(row_w)
            rl.setContentsMargins(2, 3, 2, 3)
            c_lbl = QLabel(combo)
            c_lbl.setObjectName("MonoLabel")
            c_lbl.setStyleSheet("font-size: 11px; color: #F1F3F7;")
            d_lbl = QLabel(desc)
            d_lbl.setObjectName("MutedLabel")
            d_lbl.setStyleSheet("font-size: 11px;")
            rl.addWidget(c_lbl)
            rl.addStretch()
            rl.addWidget(d_lbl)
            hk_grid.addWidget(row_w, idx, 0)
        hk_l.addLayout(hk_grid)

        right_col.addWidget(hk_card)
        right_col.addStretch()
        root.addLayout(right_col, stretch=1)

    def _on_add_rule(self) -> None:
        app_name = self.rule_app_input.text().strip()
        proc_match = self.rule_proc_input.text().strip().lower()
        prof_id = self.rule_prof_combo.currentData()
        if not app_name or not proc_match or not prof_id:
            return
        self.auto_rule_saved.emit({
            "id": f"rule-{uuid.uuid4().hex[:6]}",
            "appName": app_name,
            "processMatch": proc_match,
            "profileId": prof_id,
            "enabled": True,
        })
        self.rule_app_input.clear()
        self.rule_proc_input.clear()

    def _copy_udev(self) -> None:
        cb = QApplication.clipboard()
        if cb:
            cb.setText(UDEV_RULE)
            self.copy_udev_btn.setText("✓ Скопировано")
            QTimer.singleShot(1800, lambda: self.copy_udev_btn.setText("Копировать udev"))

    def _do_export(self) -> None:
        path, _ = QFileDialog.getSaveFileName(
            self,
            "Экспорт профиля Dark Project KD1b",
            os.path.expanduser("~/dark-project-kd1b-profile.json"),
            "JSON (*.json)",
        )
        if path:
            self.export_requested.emit(path)

    def _do_import(self) -> None:
        path, _ = QFileDialog.getOpenFileName(
            self,
            "Импорт профиля Dark Project KD1b",
            os.path.expanduser("~"),
            "JSON (*.json)",
        )
        if path:
            self.import_requested.emit(path)

    def _on_reset_click(self) -> None:
        if not self._confirm_reset:
            self._confirm_reset = True
            self.reset_btn.setObjectName("PrimaryBtn")
            self.reset_btn.setText("Подтвердить сброс")
            self.reset_btn.style().unpolish(self.reset_btn)
            self.reset_btn.style().polish(self.reset_btn)
            QTimer.singleShot(3500, self._cancel_reset_confirm)
        else:
            self._confirm_reset = False
            self.factory_reset_requested.emit()

    def _cancel_reset_confirm(self) -> None:
        if self._confirm_reset:
            self._confirm_reset = False
            self.reset_btn.setObjectName("SecondaryBtn")
            self.reset_btn.setText("↺  Сброс до заводских")
            self.reset_btn.style().unpolish(self.reset_btn)
            self.reset_btn.style().polish(self.reset_btn)

    def _open_pdf_manual(self) -> None:
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        pdf_path = os.path.abspath(os.path.join(base_dir, "..", "assets", "KD1b_Manual.pdf"))
        if os.path.exists(pdf_path):
            QDesktopServices.openUrl(QUrl.fromLocalFile(pdf_path))

    def sync_state(
        self,
        hardware: Dict[str, Any],
        chip_fw: str,
        packet_size: int,
        connected: bool,
        flash_count: int,
        packet_logs: List[Dict[str, Any]],
        profiles: List[Dict[str, Any]],
        auto_rules: List[Dict[str, Any]],
    ) -> None:
        self.hardware = hardware
        self.profiles = profiles
        self.auto_rules = auto_rules

        sw_key = hardware.get("switchType", "brown")
        sw = SWITCH_CATALOG.get(sw_key, SWITCH_CATALOG["brown"])
        self.sw_spec_lbl.setText(f"{sw['force']} · {sw['travel']}")
        self.sw_desc_lbl.setText(f"{sw['name']} — {sw['type']}, ресурс 100 млн нажатий.")
        for k, btn in self.switch_buttons.items():
            btn.setProperty("active", k == sw_key)
            btn.style().unpolish(btn)
            btn.style().polish(btn)

        rate = int(hardware.get("pollingRate", 1000))
        self.poll_val_lbl.setText(f"{rate} Гц ({1000.0 / rate:.1f} мс)")
        for r, btn in self.poll_buttons.items():
            btn.setProperty("active", r == rate)
            btn.style().unpolish(btn)
            btn.style().polish(btn)

        deb = int(hardware.get("debounceMs", 4))
        self.deb_val_lbl.setText(f"{deb} мс")
        self.deb_slider.blockSignals(True)
        self.deb_slider.setValue(deb)
        self.deb_slider.blockSignals(False)

        for k, btn in self.toggle_buttons.items():
            on = bool(hardware.get(k, False))
            btn.setText("ВКЛ" if on else "ВЫКЛ")
            btn.setObjectName("PrimaryBtn" if on else "SecondaryBtn")
            btn.style().unpolish(btn)
            btn.style().polish(btn)

        # Телеметрия
        self.mcu_ver_lbl.setText(f"v{chip_fw}")
        self.pkt_size_lbl.setText(f"{packet_size} байт")
        self.flash_cnt_lbl.setText(str(flash_count))

        if connected:
            self.conn_badge.setText("● USB HID ONLINE")
            self.conn_badge.setStyleSheet(
                "background-color: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.45); "
                "border-radius: 6px; padding: 4px 10px; font-family: 'JetBrains Mono'; font-size: 11px; color: #10B981;"
            )
        else:
            self.conn_badge.setText("● РЕЖИМ СТУДИИ")
            self.conn_badge.setStyleSheet(
                "background-color: #1A1D26; border: 1px solid #2B303D; border-radius: 6px; "
                "padding: 4px 10px; font-family: 'JetBrains Mono'; font-size: 11px; color: #9AA3B2;"
            )

        # Комбобокс профилей для новых правил
        cur_sel = self.rule_prof_combo.currentData()
        self.rule_prof_combo.blockSignals(True)
        self.rule_prof_combo.clear()
        for p in profiles:
            self.rule_prof_combo.addItem(p["name"], p["id"])
        if cur_sel:
            idx = self.rule_prof_combo.findData(cur_sel)
            if idx >= 0:
                self.rule_prof_combo.setCurrentIndex(idx)
        self.rule_prof_combo.blockSignals(False)

        # Список правил автопереключения
        while self.rules_layout.count():
            item = self.rules_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        prof_names = {p["id"]: p["name"] for p in profiles}
        if not auto_rules:
            empty_r = QLabel("Правила автопереключения пока не добавлены.")
            empty_r.setObjectName("DimLabel")
            self.rules_layout.addWidget(empty_r)
        else:
            for r in auto_rules:
                rbox = QFrame()
                rbox.setObjectName("SubBox")
                rl = QHBoxLayout(rbox)
                rl.setContentsMargins(10, 6, 8, 6)
                en = bool(r.get("enabled", True))
                lbl = QLabel(
                    f"{r['appName']} ({r['processMatch']}) → "
                    f"{prof_names.get(r['profileId'], 'Профиль')}"
                )
                lbl.setStyleSheet("font-size: 12px; color: #F1F3F7;")
                rl.addWidget(lbl, stretch=1)

                tbtn = QPushButton("ВКЛ" if en else "ВЫКЛ")
                tbtn.setObjectName("PrimaryBtn" if en else "SecondaryBtn")
                tbtn.setFixedWidth(54)
                tbtn.setCursor(Qt.CursorShape.PointingHandCursor)
                tbtn.clicked.connect(lambda checked, rid=r["id"]: self.auto_rule_toggled.emit(rid))
                rl.addWidget(tbtn)

                test_b = QPushButton("▶")
                test_b.setObjectName("SecondaryBtn")
                test_b.setFixedWidth(28)
                test_b.setToolTip("Проверить срабатывание правила")
                test_b.setCursor(Qt.CursorShape.PointingHandCursor)
                test_b.clicked.connect(
                    lambda checked, pm=r["processMatch"]: self.simulate_process_requested.emit(pm)
                )
                rl.addWidget(test_b)

                del_b = QPushButton("✕")
                del_b.setFixedSize(24, 24)
                del_b.setStyleSheet("background: transparent; border: none; color: #687182;")
                del_b.setCursor(Qt.CursorShape.PointingHandCursor)
                del_b.clicked.connect(lambda checked, rid=r["id"]: self.auto_rule_deleted.emit(rid))
                rl.addWidget(del_b)

                self.rules_layout.addWidget(rbox)

        # Журнал USB HID пакетов
        while self.log_layout.count():
            item = self.log_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        if not packet_logs:
            empty_l = QLabel("Журнал пакетов пуст. Нажмите «Запрос телеметрии» или «Записать в память».")
            empty_l.setObjectName("DimLabel")
            self.log_layout.addWidget(empty_l)
        else:
            for entry in packet_logs[:18]:
                row_f = QFrame()
                row_f.setObjectName("SubBox")
                fl = QHBoxLayout(row_f)
                fl.setContentsMargins(8, 4, 8, 4)
                fl.setSpacing(8)
                t_lbl = QLabel(f"[{entry['timestamp']}] {entry['opcode']}")
                t_lbl.setObjectName("MonoLabel")
                t_lbl.setStyleSheet("font-size: 11px; color: #10B981;")
                n_lbl = QLabel(f"{entry['name']} ({entry['bytes']}B / {entry['chunks']} ch)")
                n_lbl.setStyleSheet("font-size: 11px; color: #CBD5E1;")
                fl.addWidget(t_lbl)
                fl.addWidget(n_lbl, stretch=1)
                self.log_layout.addWidget(row_f)
        self.log_layout.addStretch()
