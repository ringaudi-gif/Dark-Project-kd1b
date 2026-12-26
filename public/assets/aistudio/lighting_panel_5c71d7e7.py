"""Панель RGB-подсветки v3: 24 режима и многоцветные градиентные палитры (2-6 цветов)."""
from typing import Dict, List
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtGui import QColor
from PyQt6.QtWidgets import (
    QColorDialog, QComboBox, QFrame, QGridLayout, QHBoxLayout, QLabel, QLineEdit,
    QPushButton, QScrollArea, QSlider, QVBoxLayout, QWidget,
)
from .layout_data import COLOR_SWATCHES, KEY_GROUPS, MULTI_COLOR_SCHEMES
from .ui_helpers import install_wheel_guard

EFFECTS = [
    ("wave", "Радужная волна", "Плавный спектр", ["#E11D48", "#3B82F6"]),
    ("prism_flow", "Призма-градиент", "Поток 2–14 цветов", ["#EF4444", "#F97316", "#EAB308", "#10B981", "#3B82F6", "#A855F7"]),
    ("aurora", "Северное сияние", "Перелив палитры", ["#10B981", "#06B6D4", "#3B82F6", "#8B5CF6"]),
    ("vortex", "Неоновый вихрь", "Воронка цветов", ["#F72585", "#7209B7", "#3A0CA3", "#4361EE", "#4CC9F0"]),
    ("plasma", "Плазма", "Объёмный перелив", ["#FF2A85", "#FF7B54", "#00F5D4", "#7B2CBF"]),
    ("kaleidoscope", "Калейдоскоп", "Зеркальный узор", ["#06B6D4", "#EC4899", "#F59E0B", "#10B981"]),
    ("audio", "Аудио-эквалайзер", "LIGHTSYNC под звук", ["#E11D48", "#F59E0B", "#06B6D4"]),
    ("fire", "Лава / Огонь", "Пламя снизу вверх", ["#450A0A", "#DC2626", "#F97316", "#FACC15", "#FEF08A"]),
    ("comet", "Метеориты", "Болиды со шлейфом", ["#F43F5E", "#F59E0B", "#8B5CF6"]),
    ("tetris", "Падающие блоки", "Заполнение рядов", ["#06B6D4", "#EC4899", "#F59E0B", "#10B981"]),
    ("heartbeat", "Пульс / Кардио", "Удар от центра", ["#E11D48", "#F43F5E", "#7F1D1D"]),
    ("reactive", "Отклик клавиш", "Вспышка при нажатии", ["#E11D48", "#F59E0B", "#1E293B"]),
    ("ripple", "Круги на воде", "Волна от нажатия", ["#06B6D4", "#8B5CF6", "#0F172A"]),
    ("matrix", "Матрица", "Цифровой поток", ["#10B981", "#84CC16", "#064E3B"]),
    ("starlight", "Звёздное небо", "Мерцающие искры", ["#F59E0B", "#EC4899", "#38BDF8", "#1E1B4B"]),
    ("cyberpunk", "Киберпанк Неон", "Розово-бирюзовый", ["#EC4899", "#06B6D4"]),
    ("breathing", "Дыхание", "Смена цветов палитры", ["#E11D48", "#8B5CF6", "#06B6D4"]),
    ("radar", "Радар", "Вращающийся луч", ["#3B82F6", "#06B6D4", "#0F172A"]),
    ("rain", "Цифровой дождь", "Падающие шлейфы", ["#0EA5E9", "#38BDF8", "#0F172A"]),
    ("helix", "Двойная спираль", "Встречные волны", ["#A855F7", "#F59E0B"]),
    ("spectrum", "Цикл спектра", "Смена оттенков", ["#8B5CF6", "#EC4899"]),
    ("static", "Статичный свет", "Ровный градиент", ["#E11D48", "#F97316"]),
    ("custom", "Свой профиль (1–3)", "Кисть (Fn+F10–12)", ["#E11D48", "#06B6D4"]),
    ("off", "Выкл", "Погасить подсветку", ["#000000", "#000000"]),
]

EFFECT_PALETTES: Dict[str, List[str]] = {item[0]: item[3] for item in EFFECTS}


class LightingPanel(QWidget):
    lighting_changed = pyqtSignal(dict)
    brush_color_changed = pyqtSignal(str)
    brush_mode_toggled = pyqtSignal(bool)
    group_painted = pyqtSignal(list, str)
    per_key_cleared = pyqtSignal()
    mic_toggled = pyqtSignal()
    accent_zone_applied = pyqtSignal(list, str)
    accents_cleared = pyqtSignal()

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.lighting: Dict = {}
        self.brush_color = "#E11D48"
        self.paint_brush_mode = True
        self._active_stop_idx = 0

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(12)

        # Левая колонка: 24 режима + Двухслойный реактивный оверлей
        left_col = QVBoxLayout()
        left_col.setSpacing(10)

        left_card = QFrame()
        left_card.setObjectName("CardPanel")
        left_l = QVBoxLayout(left_card)
        left_l.setContentsMargins(14, 12, 14, 12)
        left_l.setSpacing(8)

        hdr = QHBoxLayout()
        t_col = QVBoxLayout()
        t_col.setSpacing(2)
        title = QLabel("24 режима подсветки (Prism + Multi-Gradient)")
        title.setObjectName("SectionTitle")
        sub = QLabel("Поддержка 2–14 цветных градиентов · Потоковый RGB-движок 60 FPS")
        sub.setObjectName("MutedLabel")
        sub.setWordWrap(True)
        t_col.addWidget(title)
        t_col.addWidget(sub)
        hdr.addLayout(t_col, stretch=1)

        self.mic_btn = QPushButton("🎙  Захват звука")
        self.mic_btn.setObjectName("SecondaryBtn")
        self.mic_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.mic_btn.setVisible(False)
        self.mic_btn.clicked.connect(self.mic_toggled.emit)
        hdr.addWidget(self.mic_btn)

        self.pause_btn = QPushButton("⏸  Пауза (Fn+F7)")
        self.pause_btn.setObjectName("SecondaryBtn")
        self.pause_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.pause_btn.clicked.connect(
            lambda: self.lighting_changed.emit({"paused": not self.lighting.get("paused", False)})
        )
        hdr.addWidget(self.pause_btn)
        left_l.addLayout(hdr)

        sep = QFrame()
        sep.setFrameShape(QFrame.Shape.HLine)
        sep.setStyleSheet("color: #232732;")
        left_l.addWidget(sep)

        effects_scroll = QScrollArea()
        effects_scroll.setWidgetResizable(True)
        effects_scroll.setFixedHeight(265)
        effects_inner = QWidget()
        effects_inner.setStyleSheet("background-color: transparent;")
        effects_grid = QGridLayout(effects_inner)
        effects_grid.setContentsMargins(0, 0, 6, 0)
        effects_grid.setSpacing(6)
        effects_grid.setAlignment(Qt.AlignmentFlag.AlignTop)
        self.effect_buttons: Dict[str, QPushButton] = {}

        for idx, item in enumerate(EFFECTS):
            eid, elabel, edesc = item[:3]
            btn = QPushButton(f"{elabel}\n{edesc}")
            btn.setObjectName("ChipBtn")
            btn.setMinimumHeight(44)
            btn.setCursor(Qt.CursorShape.PointingHandCursor)
            btn.clicked.connect(lambda checked, m=eid: self._select_effect(m))
            effects_grid.addWidget(btn, idx // 4, idx % 4)
            self.effect_buttons[eid] = btn

        effects_scroll.setWidget(effects_inner)
        left_l.addWidget(effects_scroll)
        left_col.addWidget(left_card)

        # Карточка двухслойного реактивного оверлея
        ov_card = QFrame()
        ov_card.setObjectName("CardPanel")
        ov_l = QVBoxLayout(ov_card)
        ov_l.setContentsMargins(16, 12, 16, 12)
        ov_l.setSpacing(8)

        ov_hdr = QHBoxLayout()
        ov_t = QLabel("✨  Реактивный оверлей при нажатии (Prism Dual-Layer)")
        ov_t.setObjectName("SectionTitle")
        ov_hdr.addWidget(ov_t)
        ov_hdr.addStretch()

        self.ov_color_btn = QPushButton()
        self.ov_color_btn.setFixedSize(22, 22)
        self.ov_color_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.ov_color_btn.clicked.connect(self._pick_overlay_color)
        self.ov_col_mode_btn = QPushButton("Свой цвет")
        self.ov_col_mode_btn.setObjectName("SecondaryBtn")
        self.ov_col_mode_btn.setStyleSheet("padding: 3px 8px; font-size: 11px;")
        self.ov_col_mode_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.ov_col_mode_btn.clicked.connect(self._toggle_ov_color_mode)

        self.ov_hex_lbl = QLabel("#FFFFFF")
        self.ov_hex_lbl.setObjectName("MonoLabel")
        ov_hdr.addWidget(self.ov_col_mode_btn)
        ov_hdr.addWidget(self.ov_color_btn)
        ov_hdr.addWidget(self.ov_hex_lbl)
        ov_l.addLayout(ov_hdr)

        ov_grid = QGridLayout()
        ov_grid.setSpacing(5)
        self.overlay_buttons: Dict[str, QPushButton] = {}
        overlays = [
            ("none", "Нет"),
            ("flash", "Вспышка"),
            ("trail", "Долгий шлейф"),
            ("ripple", "Круговая волна"),
            ("shockwave", "Ударная волна"),
            ("crosshair", "Прицел (+)"),
            ("row_wave", "Луч по ряду (—)"),
            ("col_beam", "Столб (|)"),
            ("diamond", "Ромб (◇)"),
            ("starburst", "Искры / Салют"),
        ]
        for idx, (oid, olabel) in enumerate(overlays):
            ob = QPushButton(olabel)
            ob.setObjectName("BlueToggleBtn")
            ob.setCursor(Qt.CursorShape.PointingHandCursor)
            ob.clicked.connect(lambda checked, m=oid: self.lighting_changed.emit({"reactiveOverlay": m}))
            ov_grid.addWidget(ob, idx // 5, idx % 5)
            self.overlay_buttons[oid] = ob
        ov_l.addLayout(ov_grid)

        self.ov_tuning_box = QWidget()
        ovt_l = QHBoxLayout(self.ov_tuning_box)
        ovt_l.setContentsMargins(0, 4, 0, 0)
        ovt_l.setSpacing(12)

        c1 = QVBoxLayout()
        c1.setSpacing(2)
        r1 = QHBoxLayout()
        r1.addWidget(QLabel("Яркость слоя"))
        self.ov_int_lbl = QLabel("90%")
        self.ov_int_lbl.setObjectName("MonoLabel")
        r1.addStretch()
        r1.addWidget(self.ov_int_lbl)
        c1.addLayout(r1)
        self.ov_int_slider = QSlider(Qt.Orientation.Horizontal)
        self.ov_int_slider.setRange(20, 100)
        self.ov_int_slider.setSingleStep(5)
        install_wheel_guard(self.ov_int_slider)
        self.ov_int_slider.valueChanged.connect(lambda v: self.lighting_changed.emit({"reactiveOverlayIntensity": v}))
        c1.addWidget(self.ov_int_slider)
        ovt_l.addLayout(c1)

        c2 = QVBoxLayout()
        c2.setSpacing(2)
        r2 = QHBoxLayout()
        r2.addWidget(QLabel("Затухание"))
        self.ov_dur_lbl = QLabel("850 мс")
        self.ov_dur_lbl.setObjectName("MonoLabel")
        r2.addStretch()
        r2.addWidget(self.ov_dur_lbl)
        c2.addLayout(r2)
        self.ov_dur_slider = QSlider(Qt.Orientation.Horizontal)
        self.ov_dur_slider.setRange(200, 2500)
        self.ov_dur_slider.setSingleStep(50)
        install_wheel_guard(self.ov_dur_slider)
        self.ov_dur_slider.valueChanged.connect(lambda v: self.lighting_changed.emit({"reactiveOverlayDuration": v}))
        c2.addWidget(self.ov_dur_slider)
        ovt_l.addLayout(c2)

        c3 = QVBoxLayout()
        c3.setSpacing(2)
        r3 = QHBoxLayout()
        r3.addWidget(QLabel("Ширина волны"))
        self.ov_wid_lbl = QLabel("1.6u")
        self.ov_wid_lbl.setObjectName("MonoLabel")
        r3.addStretch()
        r3.addWidget(self.ov_wid_lbl)
        c3.addLayout(r3)
        self.ov_wid_slider = QSlider(Qt.Orientation.Horizontal)
        self.ov_wid_slider.setRange(5, 35)
        self.ov_wid_slider.setSingleStep(1)
        install_wheel_guard(self.ov_wid_slider)
        self.ov_wid_slider.valueChanged.connect(lambda v: self.lighting_changed.emit({"reactiveOverlayWidth": round(v / 10.0, 1)}))
        c3.addWidget(self.ov_wid_slider)
        ovt_l.addLayout(c3)

        ov_l.addWidget(self.ov_tuning_box)
        left_col.addWidget(ov_card)

        left_col.addStretch()
        root.addLayout(left_col, stretch=7)

        # Правая колонка: многоцветный градиент (2-6 цветов), схемы и параметры
        right_card = QFrame()
        right_card.setObjectName("CardPanel")
        right_card.setFixedWidth(365)
        right_l = QVBoxLayout(right_card)
        right_l.setContentsMargins(14, 12, 14, 12)
        right_l.setSpacing(7)

        r_hdr = QHBoxLayout()
        rt = QLabel("☀  Палитра и эффекты")
        rt.setObjectName("SectionTitle")
        self.stats_lbl = QLabel("85% · 55% ск.")
        self.stats_lbl.setObjectName("MonoLabel")
        self.stats_lbl.setStyleSheet("color: #9AA3B2; font-size: 12px;")
        r_hdr.addWidget(rt)
        r_hdr.addStretch()
        r_hdr.addWidget(self.stats_lbl)
        right_l.addLayout(r_hdr)

        bri_row = QHBoxLayout()
        bri_lbl = QLabel("Яркость")
        bri_lbl.setObjectName("MutedLabel")
        self.bri_val_lbl = QLabel("85%")
        self.bri_val_lbl.setObjectName("MonoLabel")
        bri_row.addWidget(bri_lbl)
        bri_row.addStretch()
        bri_row.addWidget(self.bri_val_lbl)
        right_l.addLayout(bri_row)

        self.bri_slider = QSlider(Qt.Orientation.Horizontal)
        self.bri_slider.setRange(0, 100)
        self.bri_slider.setSingleStep(5)
        install_wheel_guard(self.bri_slider)
        self.bri_slider.valueChanged.connect(lambda v: self.lighting_changed.emit({"brightness": v}))
        right_l.addWidget(self.bri_slider)

        spd_row = QHBoxLayout()
        spd_lbl = QLabel("Скорость анимации")
        spd_lbl.setObjectName("MutedLabel")
        self.spd_val_lbl = QLabel("55%")
        self.spd_val_lbl.setObjectName("MonoLabel")
        spd_row.addWidget(spd_lbl)
        spd_row.addStretch()
        spd_row.addWidget(self.spd_val_lbl)
        right_l.addLayout(spd_row)

        self.spd_slider = QSlider(Qt.Orientation.Horizontal)
        self.spd_slider.setRange(10, 100)
        self.spd_slider.setSingleStep(10)
        install_wheel_guard(self.spd_slider)
        self.spd_slider.valueChanged.connect(lambda v: self.lighting_changed.emit({"speed": v}))
        right_l.addWidget(self.spd_slider)

        # Редактор 2..6 цветных слотов
        self.standard_colors_box = QWidget()
        sc_l = QVBoxLayout(self.standard_colors_box)
        sc_l.setContentsMargins(0, 2, 0, 0)
        sc_l.setSpacing(7)

        stops_hdr = QHBoxLayout()
        self.stops_title = QLabel("Активные цвета градиента (2/6)")
        self.stops_title.setObjectName("MutedLabel")
        stops_hdr.addWidget(self.stops_title)
        stops_hdr.addStretch()
        self.add_stop_btn = QPushButton("+ Цвет")
        self.add_stop_btn.setObjectName("SecondaryBtn")
        self.add_stop_btn.setStyleSheet("padding: 3px 8px; font-size: 11px;")
        self.add_stop_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.add_stop_btn.clicked.connect(self._add_palette_stop)
        self.del_stop_btn = QPushButton("−")
        self.del_stop_btn.setObjectName("SecondaryBtn")
        self.del_stop_btn.setFixedWidth(26)
        self.del_stop_btn.setStyleSheet("padding: 3px; font-size: 11px;")
        self.del_stop_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.del_stop_btn.clicked.connect(self._remove_palette_stop)
        self.rev_stop_btn = QPushButton("⇄")
        self.rev_stop_btn.setObjectName("SecondaryBtn")
        self.rev_stop_btn.setFixedWidth(28)
        self.rev_stop_btn.setToolTip("Развернуть порядок цветов")
        self.rev_stop_btn.setStyleSheet("padding: 3px; font-size: 11px;")
        self.rev_stop_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.rev_stop_btn.clicked.connect(self._reverse_palette)
        stops_hdr.addWidget(self.add_stop_btn)
        stops_hdr.addWidget(self.del_stop_btn)
        stops_hdr.addWidget(self.rev_stop_btn)
        sc_l.addLayout(stops_hdr)

        # 14 кнопок-слотов градиента (сетка 7x2)
        stops_grid = QGridLayout()
        stops_grid.setSpacing(4)
        self.stop_buttons: List[QPushButton] = []
        for idx in range(14):
            sb = QPushButton(f"#{idx + 1}")
            sb.setFixedHeight(25)
            sb.setCursor(Qt.CursorShape.PointingHandCursor)
            sb.clicked.connect(lambda checked, i=idx: self._select_stop(i))
            stops_grid.addWidget(sb, idx // 7, idx % 7)
            self.stop_buttons.append(sb)
        sc_l.addLayout(stops_grid)

        # Редактирование выбранного слота (пипетка + HEX)
        edit_stop_row = QHBoxLayout()
        self.stop_edit_lbl = QLabel("Цвет слота #1:")
        self.stop_edit_lbl.setObjectName("MutedLabel")
        self.stop_picker_btn = QPushButton("🎨 Палитра")
        self.stop_picker_btn.setObjectName("SecondaryBtn")
        self.stop_picker_btn.setStyleSheet("padding: 4px 8px; font-size: 11px;")
        self.stop_picker_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.stop_picker_btn.clicked.connect(self._pick_active_stop_color)
        self.stop_hex_edit = QLineEdit("#E11D48")
        self.stop_hex_edit.setFixedWidth(84)
        self.stop_hex_edit.setMaxLength(7)
        self.stop_hex_edit.setStyleSheet("font-family: 'JetBrains Mono'; font-size: 12px;")
        self.stop_hex_edit.editingFinished.connect(self._on_stop_hex_entered)
        edit_stop_row.addWidget(self.stop_edit_lbl)
        edit_stop_row.addStretch()
        edit_stop_row.addWidget(self.stop_picker_btn)
        edit_stop_row.addWidget(self.stop_hex_edit)
        sc_l.addLayout(edit_stop_row)

        # 18 быстрых оттенков для активного слота
        sw_grid = QGridLayout()
        sw_grid.setSpacing(4)
        for idx, hex_col in enumerate(COLOR_SWATCHES):
            sb = QPushButton()
            sb.setFixedSize(28, 20)
            sb.setCursor(Qt.CursorShape.PointingHandCursor)
            sb.setStyleSheet(f"background-color: {hex_col}; border: 1px solid #2D3240; border-radius: 4px;")
            sb.clicked.connect(lambda checked, c=hex_col: self._set_active_stop_color(c))
            sw_grid.addWidget(sb, idx // 9, idx % 9)
        sc_l.addLayout(sw_grid)

        # 12 многоцветных схем (2, 3, 4, 5, 6 цветов)
        schemes_lbl = QLabel("Готовые многоцветные схемы (2–14 цветов)")
        schemes_lbl.setObjectName("DimLabel")
        sc_l.addWidget(schemes_lbl)

        sch_grid = QGridLayout()
        sch_grid.setSpacing(5)
        for idx, (sname, cols) in enumerate(MULTI_COLOR_SCHEMES):
            stops_css = []
            for ci, col in enumerate(cols):
                pct = ci / max(1, len(cols) - 1)
                stops_css.append(f"stop:{pct:.2f} {col}")
            grad = f"qlineargradient(x1:0, y1:0, x2:1, y2:0, {', '.join(stops_css)})"
            tb = QPushButton(f"{sname}")
            tb.setObjectName("SecondaryBtn")
            tb.setToolTip(f"{sname} ({len(cols)} цв.): {', '.join(cols)}")
            tb.setStyleSheet(f"padding: 4px 5px; font-size: 11px; border-bottom: 3px solid {grad};")
            tb.setCursor(Qt.CursorShape.PointingHandCursor)
            tb.clicked.connect(lambda checked, cl=cols: self._apply_scheme(cl))
            sch_grid.addWidget(tb, idx // 3, idx % 3)
        sc_l.addLayout(sch_grid)
        right_l.addWidget(self.standard_colors_box)

        # Поклавишная кисть (Custom)
        self.custom_box = QWidget()
        cb_l = QVBoxLayout(self.custom_box)
        cb_l.setContentsMargins(0, 2, 0, 0)
        cb_l.setSpacing(7)
        slot_title = QLabel("Слоты подсветки (ЛКМ — кисть, ПКМ — ластик)")
        slot_title.setObjectName("MutedLabel")
        cb_l.addWidget(slot_title)
        slots_row = QHBoxLayout()
        slots_row.setSpacing(6)
        self.slot_buttons: Dict[int, QPushButton] = {}
        for slot_num in (1, 2, 3):
            b = QPushButton(f"Fn+F{9 + slot_num} (#{slot_num})")
            b.setObjectName("ChipBtn")
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.clicked.connect(lambda checked, s=slot_num: self._select_custom_slot(s))
            slots_row.addWidget(b)
            self.slot_buttons[slot_num] = b
        cb_l.addLayout(slots_row)

        brush_hdr = QHBoxLayout()
        bh_lbl = QLabel("🖌  Кисть окраски")
        bh_lbl.setStyleSheet("font-size: 12px; font-weight: 600; color: #F1F3F7;")
        self.brush_toggle_btn = QPushButton("Кисть активна")
        self.brush_toggle_btn.setObjectName("PrimaryBtn")
        self.brush_toggle_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.brush_toggle_btn.clicked.connect(lambda: self.brush_mode_toggled.emit(not self.paint_brush_mode))
        brush_hdr.addWidget(bh_lbl)
        brush_hdr.addStretch()
        brush_hdr.addWidget(self.brush_toggle_btn)
        cb_l.addLayout(brush_hdr)

        brush_pal_grid = QGridLayout()
        brush_pal_grid.setSpacing(4)
        self.brush_picker_btn = QPushButton("🎨")
        self.brush_picker_btn.setFixedSize(28, 20)
        self.brush_picker_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.brush_picker_btn.clicked.connect(self._pick_brush)
        brush_pal_grid.addWidget(self.brush_picker_btn, 0, 0)
        for idx, hex_col in enumerate(COLOR_SWATCHES[:17]):
            sb = QPushButton()
            sb.setFixedSize(28, 20)
            sb.setCursor(Qt.CursorShape.PointingHandCursor)
            sb.setStyleSheet(f"background-color: {hex_col}; border: 1px solid #2D3240; border-radius: 4px;")
            sb.clicked.connect(lambda checked, c=hex_col: self.brush_color_changed.emit(c))
            pos = idx + 1
            brush_pal_grid.addWidget(sb, pos // 9, pos % 9)
        cb_l.addLayout(brush_pal_grid)

        zones_grid = QGridLayout()
        zones_grid.setSpacing(5)
        for idx, (zname, zkeys) in enumerate([
            ("WASD", KEY_GROUPS["wasd"]), ("F1–F12", KEY_GROUPS["fkeys"]),
            ("Numpad", KEY_GROUPS["numpad"]), ("Стрелки", KEY_GROUPS["arrows"]),
            ("Модификаторы", KEY_GROUPS["modifiers"]),
        ]):
            zb = QPushButton(zname)
            zb.setObjectName("SecondaryBtn")
            zb.setCursor(Qt.CursorShape.PointingHandCursor)
            zb.clicked.connect(lambda checked, ks=zkeys: self.group_painted.emit(ks, self.brush_color))
            zones_grid.addWidget(zb, idx // 3, idx % 3)
        clear_btn = QPushButton("Очистить")
        clear_btn.setObjectName("SecondaryBtn")
        clear_btn.setStyleSheet("color: #E11D48;")
        clear_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        clear_btn.clicked.connect(self.per_key_cleared.emit)
        zones_grid.addWidget(clear_btn, 1, 2)
        cb_l.addLayout(zones_grid)
        right_l.addWidget(self.custom_box)

        # Направление волны
        self.wave_dir_box = QWidget()
        wd_l = QVBoxLayout(self.wave_dir_box)
        wd_l.setContentsMargins(0, 2, 0, 0)
        wd_l.setSpacing(5)
        wd_grid = QGridLayout()
        wd_grid.setSpacing(5)
        self.dir_buttons: Dict[str, QPushButton] = {}
        for idx, (did, dtitle) in enumerate([("ltr", "Слева → Направо"), ("rtl", "Справа → Налево"), ("ttb", "Сверху ↓ Вниз"), ("btt", "Снизу ↑ Вверх")]):
            db = QPushButton(dtitle)
            db.setObjectName("BlueToggleBtn")
            db.setCursor(Qt.CursorShape.PointingHandCursor)
            db.clicked.connect(lambda checked, d=did: self.lighting_changed.emit({"direction": d}))
            wd_grid.addWidget(db, idx // 2, idx % 2)
            self.dir_buttons[did] = db
        wd_l.addLayout(wd_grid)
        right_l.addWidget(self.wave_dir_box)

        # Блок цветовых акцентов поверх любого эффекта (WASD, F1-F4, Пробел и т.д.)
        acc_box = QFrame()
        acc_box.setObjectName("SubBox")
        al = QVBoxLayout(acc_box)
        al.setContentsMargins(10, 8, 10, 8)
        al.setSpacing(6)

        ahdr = QHBoxLayout()
        self.acc_title_lbl = QLabel("🎯 Акценты зон поверх эффекта (0)")
        self.acc_title_lbl.setStyleSheet("font-size: 12px; font-weight: 600; color: #F1F3F7;")
        ahdr.addWidget(self.acc_title_lbl, stretch=1)

        self.acc_color = "#00F0FF"
        self.acc_col_btn = QPushButton()
        self.acc_col_btn.setFixedSize(22, 22)
        self.acc_col_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.acc_col_btn.setStyleSheet("background-color: #00F0FF; border: 1px solid #FFFFFF; border-radius: 5px;")
        self.acc_col_btn.setToolTip("Выбрать цвет акцента")
        self.acc_col_btn.clicked.connect(self._pick_accent_color)
        ahdr.addWidget(self.acc_col_btn)

        acc_clr_btn = QPushButton("Сброс")
        acc_clr_btn.setObjectName("SecondaryBtn")
        acc_clr_btn.setStyleSheet("padding: 2px 7px; font-size: 11px; color: #E11D48;")
        acc_clr_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        acc_clr_btn.clicked.connect(self.accents_cleared.emit)
        ahdr.addWidget(acc_clr_btn)
        al.addLayout(ahdr)

        # Быстрые цвета акцента
        ac_pal = QHBoxLayout()
        ac_pal.setSpacing(4)
        for c_hex in ("#FF0033", "#FF7A00", "#FFEE00", "#00FF66", "#00F0FF", "#3B82F6", "#A855F7", "#FFFFFF"):
            qb = QPushButton()
            qb.setFixedSize(22, 16)
            qb.setCursor(Qt.CursorShape.PointingHandCursor)
            qb.setStyleSheet(f"background-color: {c_hex}; border: 1px solid #2D3240; border-radius: 3px;")
            qb.clicked.connect(lambda checked, col=c_hex: self._set_accent_color(col))
            ac_pal.addWidget(qb)
        ac_pal.addStretch()
        al.addLayout(ac_pal)

        # Кнопки зон KD1b
        az_grid = QGridLayout()
        az_grid.setSpacing(4)
        accent_zones = [
            ("WASD", ["w", "a", "s", "d"]),
            ("Пробел", ["space"]),
            ("F1–F4", ["f1", "f2", "f3", "f4"]),
            ("F5–F8", ["f5", "f6", "f7", "f8"]),
            ("F9–F12", ["f9", "f10", "f11", "f12"]),
            ("Esc + Enter", ["esc", "enter", "numenter"]),
            ("Цифры 1–6", ["1", "2", "3", "4", "5", "6"]),
            ("Стрелки", ["up", "down", "left", "right"]),
            ("Numpad", KEY_GROUPS["numpad"]),
        ]
        for idx, (zlabel, zkeys) in enumerate(accent_zones):
            zb = QPushButton(zlabel)
            zb.setObjectName("SecondaryBtn")
            zb.setStyleSheet("padding: 3px 5px; font-size: 11px;")
            zb.setCursor(Qt.CursorShape.PointingHandCursor)
            zb.clicked.connect(lambda checked, ks=zkeys: self.accent_zone_applied.emit(ks, self.acc_color))
            az_grid.addWidget(zb, idx // 3, idx % 3)
        al.addLayout(az_grid)

        right_l.addWidget(acc_box)

        sep3 = QFrame()
        sep3.setFrameShape(QFrame.Shape.HLine)
        sep3.setStyleSheet("color: #232732;")
        right_l.addWidget(sep3)

        side_row = QHBoxLayout()
        st1 = QLabel("Свечение под рамкой KD1b")
        st1.setStyleSheet("font-size: 12px; font-weight: 600; color: #F1F3F7;")
        side_row.addWidget(st1, stretch=1)
        self.side_led_btn = QPushButton("ВКЛ")
        self.side_led_btn.setObjectName("PrimaryBtn")
        self.side_led_btn.setFixedWidth(60)
        self.side_led_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.side_led_btn.clicked.connect(lambda: self.lighting_changed.emit({"sideLedEnabled": not self.lighting.get("sideLedEnabled", True)}))
        side_row.addWidget(self.side_led_btn)
        right_l.addLayout(side_row)

        sleep_row = QHBoxLayout()
        sl_lbl = QLabel("Автосон подсветки")
        sl_lbl.setObjectName("MutedLabel")
        self.sleep_combo = QComboBox()
        for t_lbl, mins in [("Никогда", 0), ("1 мин", 1), ("5 мин", 5), ("15 мин", 15), ("30 мин", 30)]:
            self.sleep_combo.addItem(t_lbl, mins)
        install_wheel_guard(self.sleep_combo)
        self.sleep_combo.currentIndexChanged.connect(self._on_sleep_changed)
        sleep_row.addWidget(sl_lbl)
        sleep_row.addStretch()
        sleep_row.addWidget(self.sleep_combo)
        right_l.addLayout(sleep_row)
        right_l.addStretch()
        root.addWidget(right_card, alignment=Qt.AlignmentFlag.AlignTop)

    def _current_palette(self) -> List[str]:
        raw = self.lighting.get("paletteColors")
        if isinstance(raw, list) and len(raw) >= 2:
            return [c.upper() for c in raw[:14]]
        return [
            self.lighting.get("primaryColor", "#E11D48").upper(),
            self.lighting.get("secondaryColor", "#F97316").upper(),
        ]

    def _emit_palette(self, pal: List[str]) -> None:
        clean = [c.upper() for c in pal[:14]]
        self.lighting_changed.emit({
            "paletteColors": clean,
            "primaryColor": clean[0],
            "secondaryColor": clean[-1],
        })

    def _apply_scheme(self, cols: List[str]) -> None:
        self._active_stop_idx = 0
        self._emit_palette(list(cols))

    def _select_stop(self, idx: int) -> None:
        pal = self._current_palette()
        if 0 <= idx < len(pal):
            self._active_stop_idx = idx
            self.sync_state(self.lighting, self.brush_color, self.paint_brush_mode, self.mic_btn.objectName() == "ConnectedBtn")

    def _set_active_stop_color(self, hex_col: str) -> None:
        pal = self._current_palette()
        idx = min(self._active_stop_idx, len(pal) - 1)
        pal[idx] = hex_col.upper()
        self._emit_palette(pal)

    def _add_palette_stop(self) -> None:
        pal = self._current_palette()
        if len(pal) >= 14: return
        extra_pool = [
            "#06B6D4", "#8B5CF6", "#10B981", "#F59E0B", "#EC4899", "#3B82F6",
            "#F43F5E", "#14B8A6", "#A855F7", "#F97316", "#EAB308", "#00FF66",
            "#00F0FF", "#FF007F", "#6366F1", "#D946EF",
        ]
        next_col = next((c for c in extra_pool if c not in pal), "#38BDF8")
        pal.append(next_col)
        self._active_stop_idx = len(pal) - 1
        self._emit_palette(pal)

    def _remove_palette_stop(self) -> None:
        pal = self._current_palette()
        if len(pal) <= 2: return
        idx = min(self._active_stop_idx, len(pal) - 1)
        pal.pop(idx)
        self._active_stop_idx = max(0, min(self._active_stop_idx, len(pal) - 1))
        self._emit_palette(pal)

    def _reverse_palette(self) -> None:
        pal = list(reversed(self._current_palette()))
        self._emit_palette(pal)

    def _pick_active_stop_color(self) -> None:
        pal = self._current_palette()
        idx = min(self._active_stop_idx, len(pal) - 1)
        c = QColorDialog.getColor(QColor(pal[idx]), self, f"Цвет слота #{idx + 1}")
        if c.isValid():
            self._set_active_stop_color(c.name().upper())

    def _on_stop_hex_entered(self) -> None:
        s = self.stop_hex_edit.text().strip().lstrip("#")
        if len(s) == 3: s = "".join(ch * 2 for ch in s)
        if len(s) == 6 and all(ch in "0123456789abcdefABCDEF" for ch in s):
            self._set_active_stop_color(f"#{s.upper()}")
        else:
            pal = self._current_palette()
            idx = min(self._active_stop_idx, len(pal) - 1)
            self.stop_hex_edit.setText(pal[idx])

    def _select_effect(self, mode: str) -> None:
        patch: Dict = {"mode": mode}
        if mode in EFFECT_PALETTES and mode not in ("off", "custom", "wave", "spectrum"):
            cols = list(EFFECT_PALETTES[mode])
            patch["paletteColors"] = cols
            patch["primaryColor"] = cols[0]
            patch["secondaryColor"] = cols[-1]
            self._active_stop_idx = 0
        if mode != "off" and int(self.lighting.get("brightness", 85)) == 0:
            patch["brightness"] = 85
        self.lighting_changed.emit(patch)
        if mode == "custom":
            self.brush_mode_toggled.emit(True)

    def _select_custom_slot(self, slot: int) -> None:
        slots = self.lighting.get("customSlots", {})
        slot_map = dict(slots.get(str(slot), {}))
        self.lighting_changed.emit({"mode": "custom", "customSlot": slot, "perKeyColors": slot_map})
        self.brush_mode_toggled.emit(True)

    def _toggle_ov_color_mode(self) -> None:
        cur = self.lighting.get("reactiveOverlayColorMode", "fixed")
        nxt = "palette" if cur == "fixed" else "fixed"
        self.lighting_changed.emit({"reactiveOverlayColorMode": nxt})

    def _set_accent_color(self, hex_col: str) -> None:
        self.acc_color = hex_col.upper()
        self.acc_col_btn.setStyleSheet(f"background-color: {self.acc_color}; border: 1px solid #FFFFFF; border-radius: 5px;")

    def _pick_accent_color(self) -> None:
        c = QColorDialog.getColor(QColor(self.acc_color), self, "Цвет акцента зоны")
        if c.isValid():
            self._set_accent_color(c.name().upper())

    def _pick_overlay_color(self) -> None:
        c = QColorDialog.getColor(QColor(self.lighting.get("reactiveOverlayColor", "#FFFFFF")), self, "Цвет оверлея")
        if c.isValid():
            self.lighting_changed.emit({"reactiveOverlayColor": c.name().upper()})

    def _pick_brush(self) -> None:
        c = QColorDialog.getColor(QColor(self.brush_color), self, "Цвет кисти")
        if c.isValid():
            self.brush_color_changed.emit(c.name().upper())

    def _on_sleep_changed(self, idx: int) -> None:
        val = self.sleep_combo.itemData(idx)
        if val is not None:
            self.lighting_changed.emit({"sleepMinutes": int(val)})

    def sync_state(self, lighting: Dict, brush_color: str, paint_brush_mode: bool, mic_active: bool = False) -> None:
        self.lighting = lighting
        self.brush_color = brush_color
        self.paint_brush_mode = paint_brush_mode
        mode = lighting.get("mode", "wave")
        bri = int(lighting.get("brightness", 85))
        spd = int(lighting.get("speed", 55))
        paused = bool(lighting.get("paused", False))
        ov_mode = lighting.get("reactiveOverlay", "none")
        ov_col = lighting.get("reactiveOverlayColor", "#FFFFFF").upper()

        self.stats_lbl.setText(f"{bri}% · {spd}% ск.")
        self.bri_val_lbl.setText(f"{bri}%")
        self.spd_val_lbl.setText(f"{spd}%")
        self.bri_slider.blockSignals(True); self.bri_slider.setValue(bri); self.bri_slider.blockSignals(False)
        self.spd_slider.blockSignals(True); self.spd_slider.setValue(spd); self.spd_slider.blockSignals(False)

        self.mic_btn.setVisible(mode == "audio")
        self.mic_btn.setText("🎙  Микрофон: Вкл" if mic_active else "🎙  Захват звука")
        self.mic_btn.setObjectName("ConnectedBtn" if mic_active else "SecondaryBtn")
        self.mic_btn.style().unpolish(self.mic_btn); self.mic_btn.style().polish(self.mic_btn)

        self.pause_btn.setText("▶  Запустить (Fn+F7)" if paused else "⏸  Пауза (Fn+F7)")
        self.pause_btn.setObjectName("PrimaryBtn" if paused else "SecondaryBtn")
        self.pause_btn.style().unpolish(self.pause_btn); self.pause_btn.style().polish(self.pause_btn)

        for eid, btn in self.effect_buttons.items():
            btn.setProperty("active", eid == mode)
            btn.style().unpolish(btn); btn.style().polish(btn)

        for oid, ob in self.overlay_buttons.items():
            ob.setProperty("active", oid == ov_mode)
            ob.style().unpolish(ob); ob.style().polish(ob)
        ov_cmode = lighting.get("reactiveOverlayColorMode", "fixed")
        is_pal = ov_cmode == "palette"
        self.ov_col_mode_btn.setText("Цвет: Из палитры" if is_pal else "Цвет: Свой")
        self.ov_color_btn.setVisible(not is_pal)
        self.ov_hex_lbl.setVisible(not is_pal)
        self.ov_hex_lbl.setText(ov_col)
        self.ov_color_btn.setStyleSheet(f"background-color: {ov_col}; border: 1px solid #2D3240; border-radius: 5px;")

        self.ov_tuning_box.setVisible(ov_mode != "none")
        ov_int = int(lighting.get("reactiveOverlayIntensity", 90))
        ov_dur = int(lighting.get("reactiveOverlayDuration", 850))
        ov_wid = float(lighting.get("reactiveOverlayWidth", 1.6))

        self.ov_int_lbl.setText(f"{ov_int}%")
        self.ov_int_slider.blockSignals(True)
        self.ov_int_slider.setValue(ov_int)
        self.ov_int_slider.blockSignals(False)

        self.ov_dur_lbl.setText(f"{ov_dur} мс")
        self.ov_dur_slider.blockSignals(True)
        self.ov_dur_slider.setValue(ov_dur)
        self.ov_dur_slider.blockSignals(False)

        self.ov_wid_lbl.setText(f"{ov_wid:.1f}u")
        self.ov_wid_slider.blockSignals(True)
        self.ov_wid_slider.setValue(int(round(ov_wid * 10)))
        self.ov_wid_slider.blockSignals(False)

        pal = self._current_palette()
        self._active_stop_idx = min(self._active_stop_idx, len(pal) - 1)
        self.stops_title.setText(f"Активные цвета градиента ({len(pal)}/14)")
        self.add_stop_btn.setEnabled(len(pal) < 14)
        self.del_stop_btn.setEnabled(len(pal) > 2)

        for idx, sb in enumerate(self.stop_buttons):
            if idx < len(pal):
                sb.setVisible(True)
                col = pal[idx]
                is_act = idx == self._active_stop_idx
                border = "2px solid #FFFFFF" if is_act else "1px solid #2D3240"
                sb.setText(f"#{idx + 1}")
                sb.setStyleSheet(f"background-color: {col}; color: #FFFFFF; font-weight: 700; border: {border}; border-radius: 6px;")
            else:
                sb.setVisible(False)

        act_col = pal[self._active_stop_idx]
        self.stop_edit_lbl.setText(f"Цвет слота #{self._active_stop_idx + 1}:")
        if not self.stop_hex_edit.hasFocus():
            self.stop_hex_edit.setText(act_col)

        is_custom = mode == "custom"; is_off = mode == "off"
        self.standard_colors_box.setVisible(not is_custom and not is_off)
        self.custom_box.setVisible(is_custom)
        self.wave_dir_box.setVisible(mode == "wave")

        active_slot = int(lighting.get("customSlot", 1))
        for s_num, s_btn in self.slot_buttons.items():
            s_btn.setProperty("active", s_num == active_slot)
            s_btn.style().unpolish(s_btn); s_btn.style().polish(s_btn)

        self.brush_picker_btn.setStyleSheet(f"background-color: {brush_color}; border: 1px solid #FFFFFF; border-radius: 5px; color: #0B0C0F;")
        self.brush_toggle_btn.setText("Кисть активна" if paint_brush_mode else "Включить кисть")
        self.brush_toggle_btn.setObjectName("PrimaryBtn" if paint_brush_mode else "SecondaryBtn")
        self.brush_toggle_btn.style().unpolish(self.brush_toggle_btn); self.brush_toggle_btn.style().polish(self.brush_toggle_btn)

        cur_dir = lighting.get("direction", "ltr")
        for did, db in self.dir_buttons.items():
            db.setProperty("active", did == cur_dir)
            db.style().unpolish(db); db.style().polish(db)

        acc_cnt = len(lighting.get("accentColors", {}))
        self.acc_title_lbl.setText(f"🎯 Акценты зон поверх эффекта ({acc_cnt})")

        side_on = bool(lighting.get("sideLedEnabled", True))
        self.side_led_btn.setText("ВКЛ" if side_on else "ВЫКЛ")
        self.side_led_btn.setObjectName("PrimaryBtn" if side_on else "SecondaryBtn")
        self.side_led_btn.style().unpolish(self.side_led_btn); self.side_led_btn.style().polish(self.side_led_btn)

        sleep_min = int(lighting.get("sleepMinutes", 5))
        self.sleep_combo.blockSignals(True)
        idx = self.sleep_combo.findData(sleep_min)
        if idx >= 0: self.sleep_combo.setCurrentIndex(idx)
        self.sleep_combo.blockSignals(False)
