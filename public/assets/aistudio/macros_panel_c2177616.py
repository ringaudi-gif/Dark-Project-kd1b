"""Редактор и рекордер макросов с таймлайном задержек (аналог MacrosPanel.tsx)."""
import time
import uuid
from typing import Dict, List, Optional
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtWidgets import (
    QComboBox,
    QFrame,
    QHBoxLayout,
    QLabel,
    QLineEdit,
    QPushButton,
    QScrollArea,
    QSpinBox,
    QVBoxLayout,
    QWidget,
)
from .layout_data import KD1B_KEYS, KD1B_KEYS_BY_ID
from .ui_helpers import install_wheel_guard


class MacrosPanel(QWidget):
    macro_saved = pyqtSignal(dict)
    macro_deleted = pyqtSignal(str)
    macro_bound = pyqtSignal(dict)

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.macros: List[Dict] = []
        self.active_macro_id: str = ""
        self.selected_key_id: str = "w"
        self.is_recording = False
        self._last_event_ms = 0.0

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(20)

        # Левая колонка (4/12): библиотека макросов
        left_card = QFrame()
        left_card.setObjectName("CardPanel")
        left_card.setFixedWidth(340)
        left_l = QVBoxLayout(left_card)
        left_l.setContentsMargins(20, 20, 20, 20)
        left_l.setSpacing(9)

        l_hdr = QHBoxLayout()
        lt_col = QVBoxLayout()
        lt_col.setSpacing(2)
        lt = QLabel("Библиотека макросов")
        lt.setObjectName("SectionTitle")
        ls = QLabel("Хранение в памяти клавиатуры")
        ls.setObjectName("DimLabel")
        lt_col.addWidget(lt)
        lt_col.addWidget(ls)
        l_hdr.addLayout(lt_col)
        l_hdr.addStretch()

        create_btn = QPushButton("+  Создать")
        create_btn.setObjectName("PrimaryBtn")
        create_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        create_btn.clicked.connect(self._create_macro)
        l_hdr.addWidget(create_btn)
        left_l.addLayout(l_hdr)

        sep1 = QFrame()
        sep1.setFrameShape(QFrame.Shape.HLine)
        sep1.setStyleSheet("color: #232732;")
        left_l.addWidget(sep1)

        list_scroll = QScrollArea()
        list_scroll.setWidgetResizable(True)
        list_scroll.setMinimumHeight(310)
        self.list_inner = QWidget()
        self.list_layout = QVBoxLayout(self.list_inner)
        self.list_layout.setContentsMargins(0, 0, 4, 0)
        self.list_layout.setSpacing(8)
        list_scroll.setWidget(self.list_inner)
        left_l.addWidget(list_scroll)

        root.addWidget(left_card, alignment=Qt.AlignmentFlag.AlignTop)

        # Правая колонка (8/12): таймлайн и рекордер макроса
        right_card = QFrame()
        right_card.setObjectName("CardPanel")
        right_l = QVBoxLayout(right_card)
        right_l.setContentsMargins(20, 20, 20, 20)
        right_l.setSpacing(9)

        r_hdr = QHBoxLayout()
        name_col = QVBoxLayout()
        name_col.setSpacing(4)
        self.name_input = QLineEdit()
        self.name_input.setStyleSheet(
            "background: transparent; border: none; border-bottom: 1px solid #232732; "
            "border-radius: 0; font-size: 16px; font-weight: 700; padding: 2px 0;"
        )
        self.name_input.editingFinished.connect(self._rename_macro)
        self.meta_lbl = QLabel("Суммарная длительность: 0 мс · Шагов: 0")
        self.meta_lbl.setObjectName("MonoLabel")
        self.meta_lbl.setStyleSheet("color: #687182; font-size: 11px;")
        name_col.addWidget(self.name_input)
        name_col.addWidget(self.meta_lbl)
        r_hdr.addLayout(name_col, stretch=1)

        self.rec_btn = QPushButton("●  Записать с клавиатуры")
        self.rec_btn.setObjectName("SecondaryBtn")
        self.rec_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.rec_btn.clicked.connect(self._toggle_recording)
        r_hdr.addWidget(self.rec_btn)

        self.bind_btn = QPushButton("🔗  Назначить на «W»")
        self.bind_btn.setObjectName("BlueToggleBtn")
        self.bind_btn.setProperty("active", True)
        self.bind_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.bind_btn.clicked.connect(self._bind_current)
        r_hdr.addWidget(self.bind_btn)
        right_l.addLayout(r_hdr)

        sep2 = QFrame()
        sep2.setFrameShape(QFrame.Shape.HLine)
        sep2.setStyleSheet("color: #232732;")
        right_l.addWidget(sep2)

        # Режим повтора + ручное добавление шага
        controls_row = QHBoxLayout()
        controls_row.setSpacing(8)

        mode_box = QFrame()
        mode_box.setObjectName("SubBox")
        mb_l = QHBoxLayout(mode_box)
        mb_l.setContentsMargins(3, 3, 3, 3)
        mb_l.setSpacing(3)
        self.mode_buttons: Dict[str, QPushButton] = {}
        for mid, mtitle in [("once", "Один раз"), ("hold", "Пока зажата"), ("toggle", "Повтор вкл/выкл")]:
            b = QPushButton(mtitle)
            b.setObjectName("SegmentBtn")
            b.setCursor(Qt.CursorShape.PointingHandCursor)
            b.clicked.connect(lambda checked, m=mid: self._set_repeat_mode(m))
            mb_l.addWidget(b)
            self.mode_buttons[mid] = b
        controls_row.addWidget(mode_box)
        controls_row.addStretch()

        self.manual_key_combo = QComboBox()
        install_wheel_guard(self.manual_key_combo)
        self.manual_key_combo.addItems(
            ["Space", "Enter", "Shift", "Ctrl", "Alt", "E", "Q", "R", "F", "1", "2", "3"]
        )
        controls_row.addWidget(self.manual_key_combo)

        self.manual_delay_spin = QSpinBox()
        install_wheel_guard(self.manual_delay_spin)
        self.manual_delay_spin.setRange(5, 5000)
        self.manual_delay_spin.setValue(30)
        self.manual_delay_spin.setSuffix(" мс")
        controls_row.addWidget(self.manual_delay_spin)

        add_key_btn = QPushButton("+ Клавиша")
        add_key_btn.setObjectName("SecondaryBtn")
        add_key_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        add_key_btn.clicked.connect(self._add_manual_key)
        controls_row.addWidget(add_key_btn)

        add_delay_btn = QPushButton("+ Пауза")
        add_delay_btn.setObjectName("SecondaryBtn")
        add_delay_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        add_delay_btn.clicked.connect(self._add_manual_delay)
        controls_row.addWidget(add_delay_btn)
        right_l.addLayout(controls_row)

        self.rec_banner = QLabel(
            "● Идёт запись: нажимайте любые клавиши на вашей клавиатуре — задержки фиксируются автоматически."
        )
        self.rec_banner.setStyleSheet(
            "background-color: rgba(225, 29, 72, 0.14); border: 1px solid rgba(225, 29, 72, 0.45); "
            "border-radius: 8px; padding: 8px 12px; color: #FCA5A5; font-size: 12px;"
        )
        self.rec_banner.setVisible(False)
        right_l.addWidget(self.rec_banner)

        steps_scroll = QScrollArea()
        steps_scroll.setWidgetResizable(True)
        steps_scroll.setMinimumHeight(250)
        self.steps_inner = QWidget()
        self.steps_layout = QVBoxLayout(self.steps_inner)
        self.steps_layout.setContentsMargins(0, 0, 6, 0)
        self.steps_layout.setSpacing(6)
        steps_scroll.setWidget(self.steps_inner)
        right_l.addWidget(steps_scroll)

        root.addWidget(right_card, stretch=1)

    def _active_macro(self) -> Optional[Dict]:
        for m in self.macros:
            if m["id"] == self.active_macro_id:
                return m
        return self.macros[0] if self.macros else None

    def record_key_event(self, event_type: str, key_label: str, key_code: str) -> bool:
        if not self.is_recording:
            return False
        macro = self._active_macro()
        if not macro:
            return False

        now = time.perf_counter() * 1000.0
        delta = int(round(now - self._last_event_ms))
        self._last_event_ms = now

        steps = list(macro.get("steps", []))
        if steps and delta >= 5:
            steps.append({
                "id": f"st-{uuid.uuid4().hex[:6]}",
                "type": "delay",
                "label": "Пауза",
                "delayMs": min(delta, 5000),
            })

        steps.append({
            "id": f"st-{uuid.uuid4().hex[:6]}",
            "type": event_type,
            "key": key_code,
            "label": key_label,
        })
        updated = {**macro, "steps": steps}
        self.macro_saved.emit(updated)
        return True

    def _toggle_recording(self) -> None:
        self.is_recording = not self.is_recording
        if self.is_recording:
            self._last_event_ms = time.perf_counter() * 1000.0
            self.rec_btn.setObjectName("PrimaryBtn")
            self.rec_btn.setText("■  Остановить запись")
        else:
            self.rec_btn.setObjectName("SecondaryBtn")
            self.rec_btn.setText("●  Записать с клавиатуры")
        self.rec_btn.style().unpolish(self.rec_btn)
        self.rec_btn.style().polish(self.rec_btn)
        self.rec_banner.setVisible(self.is_recording)

    def _create_macro(self) -> None:
        new_id = f"macro-{uuid.uuid4().hex[:6]}"
        new_macro = {
            "id": new_id,
            "name": f"Новый макрос {len(self.macros) + 1}",
            "repeatMode": "once",
            "steps": [],
        }
        self.active_macro_id = new_id
        self.macro_saved.emit(new_macro)

    def _rename_macro(self) -> None:
        macro = self._active_macro()
        new_name = self.name_input.text().strip()
        if macro and new_name and new_name != macro["name"]:
            self.macro_saved.emit({**macro, "name": new_name})

    def _set_repeat_mode(self, mode: str) -> None:
        macro = self._active_macro()
        if macro:
            self.macro_saved.emit({**macro, "repeatMode": mode})

    def _add_manual_key(self) -> None:
        macro = self._active_macro()
        if not macro:
            return
        k = self.manual_key_combo.currentText()
        d = int(self.manual_delay_spin.value())
        steps = list(macro.get("steps", [])) + [
            {"id": f"st-{uuid.uuid4().hex[:6]}", "type": "keydown", "key": k, "label": k},
            {"id": f"st-{uuid.uuid4().hex[:6]}", "type": "delay", "label": "Пауза", "delayMs": d},
            {"id": f"st-{uuid.uuid4().hex[:6]}", "type": "keyup", "key": k, "label": k},
        ]
        self.macro_saved.emit({**macro, "steps": steps})

    def _add_manual_delay(self) -> None:
        macro = self._active_macro()
        if not macro:
            return
        d = int(self.manual_delay_spin.value())
        steps = list(macro.get("steps", [])) + [
            {"id": f"st-{uuid.uuid4().hex[:6]}", "type": "delay", "label": "Пауза", "delayMs": d}
        ]
        self.macro_saved.emit({**macro, "steps": steps})

    def _update_step_delay(self, step_id: str, val: int) -> None:
        macro = self._active_macro()
        if not macro:
            return
        steps = [
            {**s, "delayMs": max(1, val)} if s["id"] == step_id else s
            for s in macro.get("steps", [])
        ]
        self.macro_saved.emit({**macro, "steps": steps})

    def _delete_step(self, step_id: str) -> None:
        macro = self._active_macro()
        if not macro:
            return
        steps = [s for s in macro.get("steps", []) if s["id"] != step_id]
        self.macro_saved.emit({**macro, "steps": steps})

    def _bind_current(self) -> None:
        macro = self._active_macro()
        if macro:
            self.macro_bound.emit(macro)

    def sync_state(self, macros: List[Dict], selected_key_id: str) -> None:
        self.macros = macros
        self.selected_key_id = selected_key_id
        if not self._active_macro() and macros:
            self.active_macro_id = macros[0]["id"]
        kdef = KD1B_KEYS_BY_ID.get(selected_key_id, KD1B_KEYS[0])
        self.bind_btn.setText(f"🔗  Назначить на «{kdef.label}»")
        self._rebuild_macro_list()
        self._rebuild_editor()

    def _rebuild_macro_list(self) -> None:
        while self.list_layout.count():
            item = self.list_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
        active = self._active_macro()
        if not self.macros:
            empty = QLabel("Список макросов пуст.\nНажмите «Создать», чтобы записать команду.")
            empty.setObjectName("DimLabel")
            empty.setWordWrap(True)
            self.list_layout.addWidget(empty)
            return
        mode_names = {"once": "1 раз", "hold": "Удержание", "toggle": "Цикл"}
        for m in self.macros:
            is_sel = bool(active and active["id"] == m["id"])
            row_box = QFrame()
            row_box.setStyleSheet(
                f"background-color: {'#1A1D26' if is_sel else '#0B0C0F'}; "
                f"border: 1px solid {'#E11D48' if is_sel else '#232732'}; border-radius: 8px;"
            )
            rl = QHBoxLayout(row_box)
            rl.setContentsMargins(10, 8, 8, 8)
            sel_btn = QPushButton(
                f"{m['name']}\n{len(m.get('steps', []))} шагов · {mode_names.get(m.get('repeatMode', 'once'), '1 раз')}"
            )
            sel_btn.setStyleSheet(
                "background: transparent; border: none; color: #F1F3F7; text-align: left; font-size: 12px;"
            )
            sel_btn.setCursor(Qt.CursorShape.PointingHandCursor)
            sel_btn.clicked.connect(lambda checked, mid=m["id"]: self._select_macro(mid))
            rl.addWidget(sel_btn, stretch=1)
            del_btn = QPushButton("✕")
            del_btn.setFixedSize(24, 24)
            del_btn.setStyleSheet(
                "background: transparent; border: none; color: #687182; font-weight: bold;"
            )
            del_btn.setCursor(Qt.CursorShape.PointingHandCursor)
            del_btn.clicked.connect(lambda checked, mid=m["id"]: self.macro_deleted.emit(mid))
            rl.addWidget(del_btn)
            self.list_layout.addWidget(row_box)
        self.list_layout.addStretch()

    def _select_macro(self, mid: str) -> None:
        if self.is_recording:
            self._toggle_recording()
        self.active_macro_id = mid
        self._rebuild_macro_list()
        self._rebuild_editor()

    def _rebuild_editor(self) -> None:
        while self.steps_layout.count():
            item = self.steps_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
        macro = self._active_macro()
        if not macro:
            self.name_input.setText("")
            self.meta_lbl.setText("Нет выбранного макроса")
            return
        self.name_input.setText(macro["name"])
        steps = macro.get("steps", [])
        total_ms = sum(int(s.get("delayMs", 0)) for s in steps)
        self.meta_lbl.setText(f"Суммарная длительность: {total_ms} мс · Шагов: {len(steps)}")
        cur_mode = macro.get("repeatMode", "once")
        for mid, btn in self.mode_buttons.items():
            btn.setProperty("active", mid == cur_mode)
            btn.style().unpolish(btn)
            btn.style().polish(btn)
        if not steps:
            empty = QLabel(
                "Макрос пока пуст. Нажмите «Записать с клавиатуры» или добавьте шаги вручную."
            )
            empty.setObjectName("DimLabel")
            empty.setAlignment(Qt.AlignmentFlag.AlignCenter)
            self.steps_layout.addWidget(empty)
            return
        for idx, step in enumerate(steps):
            row = QFrame()
            row.setObjectName("SubBox")
            rl = QHBoxLayout(row)
            rl.setContentsMargins(12, 6, 10, 6)
            rl.setSpacing(10)
            num = QLabel(f"{idx + 1:02d}")
            num.setObjectName("MonoLabel")
            num.setStyleSheet("color: #687182; font-size: 11px;")
            rl.addWidget(num)
            stype = step.get("type", "keydown")
            if stype == "delay":
                lbl = QLabel("⏱  Задержка")
                lbl.setStyleSheet("color: #F59E0B; font-size: 12px;")
                rl.addWidget(lbl)
                rl.addStretch()
                spin = QSpinBox()
                spin.setRange(1, 10000)
                spin.setValue(int(step.get("delayMs", 20)))
                spin.setSuffix(" мс")
                install_wheel_guard(spin)
                spin.valueChanged.connect(
                    lambda val, sid=step["id"]: self._update_step_delay(sid, val)
                )
                rl.addWidget(spin)
            else:
                is_down = stype == "keydown"
                dir_lbl = QLabel("↓ Нажать" if is_down else "↑ Отпустить")
                dir_lbl.setStyleSheet(
                    f"color: {'#10B981' if is_down else '#60A5FA'}; font-size: 11px; font-weight: 600;"
                )
                key_badge = QLabel(step.get("label", ""))
                key_badge.setStyleSheet(
                    "background-color: #171A22; border: 1px solid #282D3A; border-radius: 5px; "
                    "padding: 2px 8px; font-family: 'JetBrains Mono'; font-size: 11px; color: #F1F3F7;"
                )
                rl.addWidget(dir_lbl)
                rl.addWidget(key_badge)
                rl.addStretch()
                del_s = QPushButton("✕")
                del_s.setFixedSize(22, 22)
                del_s.setStyleSheet("background: transparent; border: none; color: #687182;")
                del_s.setCursor(Qt.CursorShape.PointingHandCursor)
                del_s.clicked.connect(lambda checked, sid=step["id"]: self._delete_step(sid))
                rl.addWidget(del_s)
            self.steps_layout.addWidget(row)
        self.steps_layout.addStretch()
