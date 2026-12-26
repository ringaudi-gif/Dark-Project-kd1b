"""Панель переназначения клавиш и слоёв KD1b: чистая вёрстка, фильтры категорий и комбо-модификаторы."""
from typing import Any, Dict, List, Optional
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtGui import QKeyEvent
from PyQt6.QtWidgets import (
    QCheckBox,
    QFrame,
    QGridLayout,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QPushButton,
    QScrollArea,
    QVBoxLayout,
    QWidget,
)
from .layout_data import ACTION_CATALOG, KD1B_KEYS_BY_ID
from .ui_helpers import install_wheel_guard

QT_KEY_NAMES = {
    Qt.Key.Key_Space: "Space",
    Qt.Key.Key_Return: "Enter",
    Qt.Key.Key_Enter: "NumEnter",
    Qt.Key.Key_Escape: "Esc",
    Qt.Key.Key_Backspace: "Backspace",
    Qt.Key.Key_Tab: "Tab",
    Qt.Key.Key_CapsLock: "Caps",
    Qt.Key.Key_Shift: "Shift",
    Qt.Key.Key_Control: "Ctrl",
    Qt.Key.Key_Alt: "Alt",
    Qt.Key.Key_Meta: "Win",
    Qt.Key.Key_Up: "Up",
    Qt.Key.Key_Down: "Down",
    Qt.Key.Key_Left: "Left",
    Qt.Key.Key_Right: "Right",
    Qt.Key.Key_Insert: "Ins",
    Qt.Key.Key_Delete: "Del",
    Qt.Key.Key_Home: "Home",
    Qt.Key.Key_End: "End",
    Qt.Key.Key_PageUp: "PgUp",
    Qt.Key.Key_PageDown: "PgDn",
}

CAT_FILTERS = [
    ("all", "Все"),
    ("fkey", "F1–F12 / Навигация"),
    ("media", "Мультимедиа"),
    ("mouse", "Мышь"),
    ("lighting", "Подсветка"),
    ("layer", "Слои и система"),
    ("macro", "Макросы"),
]


class KeymapPanel(QWidget):
    action_assigned = pyqtSignal(str, dict)
    key_reset = pyqtSignal(str)
    layer_reset = pyqtSignal()
    key_reset_requested = key_reset
    layer_reset_requested = layer_reset
    layer_copy_requested = pyqtSignal(str, str)

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.selected_key_id = "w"
        self.active_layer = "base"
        self.layer_bindings: Dict[str, Dict[str, Dict]] = {"base": {}, "fn": {}, "gaming": {}}
        self.macros: List[Dict[str, Any]] = []
        self.listening_for_key = False
        self._active_cat = "all"

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(12)

        # ===== ЛЕВАЯ КОЛОНКА: Инспектор выбранной клавиши и список переназначений =====
        left_card = QFrame()
        left_card.setObjectName("CardPanel")
        left_card.setFixedWidth(315)
        left_l = QVBoxLayout(left_card)
        left_l.setContentsMargins(14, 12, 14, 12)
        left_l.setSpacing(8)

        # Заголовок выбранной клавиши
        top_hdr = QHBoxLayout()
        t_col = QVBoxLayout()
        t_col.setSpacing(1)
        cap_sub = QLabel("Выбранная клавиша")
        cap_sub.setObjectName("DimLabel")
        self.key_title_lbl = QLabel("W · Ц")
        self.key_title_lbl.setStyleSheet("font-family: 'Outfit'; font-size: 18px; font-weight: 700; color: #FFFFFF;")
        t_col.addWidget(cap_sub)
        t_col.addWidget(self.key_title_lbl)
        top_hdr.addLayout(t_col, stretch=1)

        self.key_code_badge = QLabel("KEY_W")
        self.key_code_badge.setStyleSheet(
            "background-color: #181B24; border: 1px solid #2A303E; border-radius: 6px; "
            "padding: 3px 8px; font-family: 'JetBrains Mono'; font-size: 11px; color: #949EAE;"
        )
        top_hdr.addWidget(self.key_code_badge)
        left_l.addLayout(top_hdr)

        # Текущее назначение
        cur_box = QFrame()
        cur_box.setObjectName("SubBox")
        cur_l = QVBoxLayout(cur_box)
        cur_l.setContentsMargins(10, 7, 10, 7)
        cur_l.setSpacing(2)
        self.layer_hint_lbl = QLabel("Текущее действие · Базовый слой")
        self.layer_hint_lbl.setObjectName("DimLabel")
        self.current_act_lbl = QLabel("По умолчанию (W)")
        self.current_act_lbl.setStyleSheet("font-size: 13px; font-weight: 600; color: #F1F3F7;")
        cur_l.addWidget(self.layer_hint_lbl)
        cur_l.addWidget(self.current_act_lbl)
        left_l.addWidget(cur_box)

        # Кнопка захвата физической клавиши + быстрый сброс/отключение
        self.listen_btn = QPushButton("⌨  Назначить нажатием")
        self.listen_btn.setObjectName("PrimaryBtn")
        self.listen_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.listen_btn.clicked.connect(self._toggle_listen)
        left_l.addWidget(self.listen_btn)

        # Чекбоксы модификаторов для захвата комбинаций (Ctrl / Shift / Alt / Win)
        mod_row = QHBoxLayout()
        mod_row.setSpacing(6)
        self.mod_checks: Dict[str, QCheckBox] = {}
        for m_id, m_lbl in [("ctrl", "Ctrl"), ("shift", "Shift"), ("alt", "Alt"), ("win", "Win")]:
            cb = QCheckBox(m_lbl)
            cb.setStyleSheet("font-size: 11px; color: #949EAE;")
            mod_row.addWidget(cb)
            self.mod_checks[m_id] = cb
        left_l.addLayout(mod_row)

        quick_row = QHBoxLayout()
        quick_row.setSpacing(6)
        self.disable_key_btn = QPushButton("🚫 Отключить")
        self.disable_key_btn.setObjectName("SecondaryBtn")
        self.disable_key_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.disable_key_btn.clicked.connect(
            lambda: self.action_assigned.emit(
                self.selected_key_id,
                {"category": "disabled", "code": "NONE", "label": "Отключена"},
            )
        )
        quick_row.addWidget(self.disable_key_btn)

        self.reset_key_btn = QPushButton("↺ Сброс клавиши")
        self.reset_key_btn.setObjectName("SecondaryBtn")
        self.reset_key_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.reset_key_btn.clicked.connect(lambda: self.key_reset_requested.emit(self.selected_key_id))
        quick_row.addWidget(self.reset_key_btn)
        left_l.addLayout(quick_row)

        # Управление слоем (Сброс слоя / Копировать из Базового)
        layer_ops = QHBoxLayout()
        layer_ops.setSpacing(6)
        self.reset_layer_btn = QPushButton("Сбросить слой")
        self.reset_layer_btn.setObjectName("SecondaryBtn")
        self.reset_layer_btn.setStyleSheet("padding: 4px 8px; font-size: 11px;")
        self.reset_layer_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.reset_layer_btn.clicked.connect(self.layer_reset_requested.emit)
        layer_ops.addWidget(self.reset_layer_btn)

        self.copy_base_btn = QPushButton("Копировать из Base")
        self.copy_base_btn.setObjectName("SecondaryBtn")
        self.copy_base_btn.setStyleSheet("padding: 4px 8px; font-size: 11px;")
        self.copy_base_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.copy_base_btn.clicked.connect(lambda: self.layer_copy_requested.emit("base", self.active_layer))
        layer_ops.addWidget(self.copy_base_btn)
        left_l.addLayout(layer_ops)

        sep = QFrame()
        sep.setFrameShape(QFrame.Shape.HLine)
        sep.setStyleSheet("color: #212530;")
        left_l.addWidget(sep)

        # Заголовок списка переназначенных клавиш
        rem_hdr = QHBoxLayout()
        rem_t = QLabel("Переназначено в слое")
        rem_t.setObjectName("MutedLabel")
        self.rem_count_lbl = QLabel("0")
        self.rem_count_lbl.setObjectName("MonoLabel")
        rem_hdr.addWidget(rem_t)
        rem_hdr.addStretch()
        rem_hdr.addWidget(self.rem_count_lbl)
        left_l.addLayout(rem_hdr)

        # Область прокрутки переназначенных клавиш (без наложений!)
        rem_scroll = QScrollArea()
        rem_scroll.setWidgetResizable(True)
        rem_scroll.setMinimumHeight(95)
        self.rem_inner = QWidget()
        self.rem_inner.setStyleSheet("background-color: transparent;")
        self.rem_list_layout = QVBoxLayout(self.rem_inner)
        self.rem_list_layout.setContentsMargins(0, 0, 4, 0)
        self.rem_list_layout.setSpacing(5)
        self.rem_list_layout.setAlignment(Qt.AlignmentFlag.AlignTop)
        rem_scroll.setWidget(self.rem_inner)
        left_l.addWidget(rem_scroll)

        root.addWidget(left_card)

        # ===== ПРАВАЯ КОЛОНКА: Каталог функций и макросов с фильтрами =====
        right_card = QFrame()
        right_card.setObjectName("CardPanel")
        right_l = QVBoxLayout(right_card)
        right_l.setContentsMargins(14, 12, 14, 12)
        right_l.setSpacing(8)

        r_hdr = QHBoxLayout()
        rt_col = QVBoxLayout()
        rt_col.setSpacing(1)
        rt = QLabel("Каталог функций и макросов")
        rt.setObjectName("SectionTitle")
        self.r_sub = QLabel("Нажмите на действие, чтобы привязать его к клавише «W»")
        self.r_sub.setObjectName("MutedLabel")
        rt_col.addWidget(rt)
        rt_col.addWidget(self.r_sub)
        r_hdr.addLayout(rt_col, stretch=1)

        self.search_input = QLineEdit()
        self.search_input.setPlaceholderText("🔍 Поиск команды...")
        self.search_input.setFixedWidth(210)
        self.search_input.textChanged.connect(self._rebuild_catalog)
        r_hdr.addWidget(self.search_input)
        right_l.addLayout(r_hdr)

        # Фильтры категорий
        cat_row = QHBoxLayout()
        cat_row.setSpacing(5)
        self.cat_buttons: Dict[str, QPushButton] = {}
        for cid, clabel in CAT_FILTERS:
            cb = QPushButton(clabel)
            cb.setObjectName("BlueToggleBtn")
            cb.setProperty("active", cid == "all")
            cb.setCursor(Qt.CursorShape.PointingHandCursor)
            cb.clicked.connect(lambda checked, c=cid: self._select_category(c))
            cat_row.addWidget(cb)
            self.cat_buttons[cid] = cb
        cat_row.addStretch()
        right_l.addLayout(cat_row)

        # Скроллируемая сетка команд (без обрезания текста!)
        cat_scroll = QScrollArea()
        cat_scroll.setWidgetResizable(True)
        self.cat_inner = QWidget()
        self.cat_inner.setStyleSheet("background-color: transparent;")
        self.cat_grid = QGridLayout(self.cat_inner)
        self.cat_grid.setContentsMargins(0, 2, 6, 4)
        self.cat_grid.setSpacing(6)
        self.cat_grid.setAlignment(Qt.AlignmentFlag.AlignTop)
        cat_scroll.setWidget(self.cat_inner)
        right_l.addWidget(cat_scroll)
        root.addWidget(right_card, stretch=1)

    def _select_category(self, cat_id: str) -> None:
        self._active_cat = cat_id
        for cid, btn in self.cat_buttons.items():
            btn.setProperty("active", cid == cat_id)
            btn.style().unpolish(btn)
            btn.style().polish(btn)
        self._rebuild_catalog()

    def _toggle_listen(self) -> None:
        self.listening_for_key = not self.listening_for_key
        if self.listening_for_key:
            self.listen_btn.setText("⏺  Нажмите любую клавишу (Esc — отмена)...")
            self.setFocus()
        else:
            self.listen_btn.setText("⌨  Назначить нажатием")

    def handle_captured_key(self, key_label: str, key_code: str) -> bool:
        if not self.listening_for_key:
            return False
        mods = []
        if self.mod_checks["ctrl"].isChecked() and key_label != "Ctrl":
            mods.append("Ctrl")
        if self.mod_checks["shift"].isChecked() and key_label != "Shift":
            mods.append("Shift")
        if self.mod_checks["alt"].isChecked() and key_label != "Alt":
            mods.append("Alt")
        if self.mod_checks["win"].isChecked() and key_label != "Win":
            mods.append("Win")
        full_label = "+".join(mods + [key_label])
        self.listening_for_key = False
        self.listen_btn.setText("⌨  Назначить нажатием")
        self.action_assigned.emit(
            self.selected_key_id,
            {"category": "key", "code": key_code, "label": full_label},
        )
        return True

    def keyPressEvent(self, event: QKeyEvent) -> None:
        if not self.listening_for_key:
            super().keyPressEvent(event)
            return
        event.accept()
        if event.key() == Qt.Key.Key_Escape:
            self._toggle_listen()
            return

        base_name = QT_KEY_NAMES.get(event.key())
        if not base_name:
            txt = event.text().upper().strip()
            if txt and txt.isprintable():
                base_name = txt
            elif Qt.Key.Key_F1 <= event.key() <= Qt.Key.Key_F12:
                base_name = f"F{event.key() - Qt.Key.Key_F1 + 1}"
            else:
                base_name = f"Key_{event.key()}"

        mods_prefix = []
        if self.mod_checks["ctrl"].isChecked() or (event.modifiers() & Qt.KeyboardModifier.ControlModifier):
            if base_name != "Ctrl": mods_prefix.append("Ctrl")
        if self.mod_checks["shift"].isChecked() or (event.modifiers() & Qt.KeyboardModifier.ShiftModifier):
            if base_name != "Shift": mods_prefix.append("Shift")
        if self.mod_checks["alt"].isChecked() or (event.modifiers() & Qt.KeyboardModifier.AltModifier):
            if base_name != "Alt": mods_prefix.append("Alt")
        if self.mod_checks["win"].isChecked() or (event.modifiers() & Qt.KeyboardModifier.MetaModifier):
            if base_name != "Win": mods_prefix.append("Win")

        full_label = "+".join(mods_prefix + [base_name])
        self.listening_for_key = False
        self.listen_btn.setText("⌨  Назначить нажатием")
        self.action_assigned.emit(
            self.selected_key_id,
            {"category": "key", "code": base_name, "label": full_label},
        )

    def _rebuild_catalog(self) -> None:
        while self.cat_grid.count():
            item = self.cat_grid.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        query = self.search_input.text().strip().lower()
        cur_binding = self.layer_bindings.get(self.active_layer, {}).get(self.selected_key_id)
        cur_code = cur_binding.get("code") if cur_binding else None

        items_to_show: List[Dict[str, Any]] = []

        # Добавляем макросы, если выбраны "Все" или "Макросы"
        if self._active_cat in ("all", "macro"):
            for m in self.macros:
                m_label = f"⚡ {m['name']}"
                if query and query not in m_label.lower():
                    continue
                items_to_show.append({
                    "category": "macro",
                    "code": f"MACRO_{m['id']}",
                    "label": m["name"],
                    "display": m_label,
                    "sub": f"Макрос ({len(m.get('steps', []))} шагов)",
                    "macroId": m["id"],
                })

        # Добавляем стандартные команды из каталога
        for entry in ACTION_CATALOG:
            ecat = entry.get("group", entry.get("category", "fkey"))
            if self._active_cat != "all" and ecat != self._active_cat:
                continue
            lbl = entry.get("label", "")
            sub = entry.get("desc", entry.get("subLabel", ""))
            if query and query not in lbl.lower() and query not in sub.lower():
                continue
            items_to_show.append({
                "category": entry.get("category", "key"),
                "code": entry.get("code", lbl),
                "label": lbl,
                "display": lbl,
                "sub": sub,
            })

        cols = 4
        for idx, act in enumerate(items_to_show):
            title_txt = act["display"]
            sub_txt = act.get("sub", "")
            btn_text = f"{title_txt}\n{sub_txt}" if sub_txt else title_txt
            btn = QPushButton(btn_text)
            btn.setObjectName("ChipBtn")
            btn.setMinimumHeight(42 if sub_txt else 34)
            btn.setProperty("active", cur_code == act["code"])
            btn.setCursor(Qt.CursorShape.PointingHandCursor)
            payload = {
                "category": act["category"],
                "code": act["code"],
                "label": act["label"],
            }
            if "macroId" in act:
                payload["macroId"] = act["macroId"]
            btn.clicked.connect(lambda checked, p=payload: self.action_assigned.emit(self.selected_key_id, p))
            self.cat_grid.addWidget(btn, idx // cols, idx % cols)

    def sync_state(
        self,
        selected_key_id: str,
        active_layer: str,
        layer_bindings: Dict[str, Dict[str, Dict]],
        macros: List[Dict[str, Any]],
    ) -> None:
        self.selected_key_id = selected_key_id
        self.active_layer = active_layer
        self.layer_bindings = layer_bindings
        self.macros = macros

        kdef = KD1B_KEYS_BY_ID.get(selected_key_id)
        if kdef:
            ru_part = f" · {kdef.ru_label}" if kdef.ru_label else ""
            self.key_title_lbl.setText(f"{kdef.label}{ru_part}")
            self.key_code_badge.setText(f"KEY_{kdef.id.upper()}")
            self.r_sub.setText(f"Нажмите на действие, чтобы привязать его к клавише «{kdef.label}»")

        layer_names = {"base": "Базовый слой", "fn": "Fn-слой", "gaming": "Игровой слой"}
        self.layer_hint_lbl.setText(f"Текущее действие · {layer_names.get(active_layer, active_layer)}")
        self.copy_base_btn.setVisible(active_layer != "base")

        cur_map = layer_bindings.get(active_layer, {})
        cur_act = cur_map.get(selected_key_id)
        if cur_act:
            self.current_act_lbl.setText(cur_act.get("label", "Переназначено"))
            self.current_act_lbl.setStyleSheet("font-size: 13px; font-weight: 600; color: #E11D48;")
        else:
            default_lbl = kdef.label if kdef else selected_key_id.upper()
            self.current_act_lbl.setText(f"По умолчанию ({default_lbl})")
            self.current_act_lbl.setStyleSheet("font-size: 13px; font-weight: 600; color: #F1F3F7;")

        # Перестраиваем список переназначений в слое (ровные чипы без наложений)
        while self.rem_list_layout.count():
            item = self.rem_list_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        self.rem_count_lbl.setText(str(len(cur_map)))
        if not cur_map:
            empty_lbl = QLabel("В этом слое нет переназначений")
            empty_lbl.setObjectName("DimLabel")
            self.rem_list_layout.addWidget(empty_lbl)
        else:
            for kid, act in cur_map.items():
                chip = QFrame()
                chip.setObjectName("SubBox")
                chip.setFixedHeight(28)
                cl = QHBoxLayout(chip)
                cl.setContentsMargins(8, 2, 6, 2)
                cl.setSpacing(6)
                lbl = QLabel(f"{kid.upper()} → {act.get('label', '')}")
                lbl.setStyleSheet("font-size: 11px; color: #CBD5E1;")
                cl.addWidget(lbl, stretch=1)
                del_btn = QPushButton("✕")
                del_btn.setFixedSize(20, 20)
                del_btn.setStyleSheet("background: transparent; border: none; color: #949EAE; font-size: 11px;")
                del_btn.setCursor(Qt.CursorShape.PointingHandCursor)
                del_btn.clicked.connect(lambda checked, k=kid: self.key_reset_requested.emit(k))
                cl.addWidget(del_btn)
                self.rem_list_layout.addWidget(chip)

        self._rebuild_catalog()
