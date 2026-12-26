"""Панель быстрых пресетов приложений и конфигураций KD1b (P1..PN)."""
import os
from typing import Any, Dict, List, Optional
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtWidgets import (
    QFileDialog,
    QFrame,
    QGridLayout,
    QHBoxLayout,
    QInputDialog,
    QLabel,
    QPushButton,
    QScrollArea,
    QVBoxLayout,
    QWidget,
)

class PresetsPanel(QWidget):
    preset_loaded = pyqtSignal(str)
    preset_saved = pyqtSignal(str)
    preset_renamed = pyqtSignal(str, str)
    preset_reset = pyqtSignal(int)
    presets_exported = pyqtSignal(str)
    presets_imported = pyqtSignal(str)

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.presets: List[Dict[str, Any]] = []
        self.active_preset_id: Optional[str] = None

        root = QVBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(12)

        card = QFrame()
        card.setObjectName("CardPanel")
        cl = QVBoxLayout(card)
        cl.setContentsMargins(14, 12, 14, 12)
        cl.setSpacing(10)

        hdr = QHBoxLayout()
        t_col = QVBoxLayout()
        t_col.setSpacing(2)
        self.title_lbl = QLabel("Быстрые пресеты приложений и сцен")
        self.title_lbl.setObjectName("SectionTitle")
        sub = QLabel("Мгновенная смена полной конфигурации (подсветка, раскладка 3 слоёв, герцовка и SOCD)")
        sub.setObjectName("MutedLabel")
        sub.setWordWrap(True)
        t_col.addWidget(self.title_lbl)
        t_col.addWidget(sub)
        hdr.addLayout(t_col, stretch=1)

        exp_btn = QPushButton("⬇  Экспорт всех JSON")
        exp_btn.setObjectName("SecondaryBtn")
        exp_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        exp_btn.clicked.connect(self._do_export)
        hdr.addWidget(exp_btn)

        imp_btn = QPushButton("⬆  Импорт JSON")
        imp_btn.setObjectName("SecondaryBtn")
        imp_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        imp_btn.clicked.connect(self._do_import)
        hdr.addWidget(imp_btn)

        cl.addLayout(hdr)

        sep = QFrame()
        sep.setFrameShape(QFrame.Shape.HLine)
        sep.setStyleSheet("color: #212530;")
        cl.addWidget(sep)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        self.inner = QWidget()
        self.inner.setStyleSheet("background-color: transparent;")
        self.grid = QGridLayout(self.inner)
        self.grid.setContentsMargins(0, 2, 6, 4)
        self.grid.setSpacing(10)
        self.grid.setAlignment(Qt.AlignmentFlag.AlignTop)
        scroll.setWidget(self.inner)
        cl.addWidget(scroll)

        root.addWidget(card)

    def _do_export(self) -> None:
        path, _ = QFileDialog.getSaveFileName(
            self,
            "Экспорт пресетов KD1b",
            os.path.expanduser("~/dark-project-kd1b-presets.json"),
            "JSON (*.json)",
        )
        if path:
            self.presets_exported.emit(path)

    def _do_import(self) -> None:
        path, _ = QFileDialog.getOpenFileName(
            self,
            "Импорт пресетов KD1b",
            os.path.expanduser("~"),
            "JSON (*.json)",
        )
        if path:
            self.presets_imported.emit(path)

    def _ask_rename(self, preset_id: str, cur_name: str) -> None:
        new_name, ok = QInputDialog.getText(
            self,
            "Переименовать пресет",
            "Новое название пресета:",
            text=cur_name,
        )
        if ok and new_name.strip():
            self.preset_renamed.emit(preset_id, new_name.strip())

    def sync_state(self, presets: List[Dict[str, Any]], active_preset_id: Optional[str]) -> None:
        self.presets = presets
        self.active_preset_id = active_preset_id
        self.title_lbl.setText(f"Быстрые пресеты приложений и сцен ({len(presets)} слотов)")

        while self.grid.count():
            item = self.grid.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        cols = 3
        for idx, slot in enumerate(presets):
            sid = slot["id"]
            snum = slot.get("slotNumber", idx + 1)
            sname = slot.get("name", f"Пресет P{snum}")
            sdesc = slot.get("description", "Пользовательская конфигурация")
            lt = slot.get("lighting", {})
            hw = slot.get("hardware", {})
            pal = lt.get("paletteColors") or [lt.get("primaryColor", "#E11D48"), lt.get("secondaryColor", "#3B82F6")]
            is_act = sid == active_preset_id

            box = QFrame()
            box.setObjectName("SubBox")
            border_col = "#E11D48" if is_act else "#262B38"
            box.setStyleSheet(f"QFrame#SubBox {{ background-color: #0B0C0F; border: 1px solid {border_col}; border-radius: 9px; }}")
            bl = QVBoxLayout(box)
            bl.setContentsMargins(12, 10, 12, 10)
            bl.setSpacing(7)

            top = QHBoxLayout()
            badge = QLabel(f"P{snum}")
            badge.setStyleSheet(
                f"background-color: {'#E11D48' if is_act else '#181B24'}; color: #FFFFFF; "
                "font-family: 'JetBrains Mono'; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 5px;"
            )
            name_lbl = QLabel(sname)
            name_lbl.setStyleSheet("font-size: 13px; font-weight: 600; color: #F1F3F7;")
            top.addWidget(badge)
            top.addWidget(name_lbl, stretch=1)

            ren_btn = QPushButton("✎")
            ren_btn.setObjectName("SecondaryBtn")
            ren_btn.setFixedSize(26, 24)
            ren_btn.setToolTip("Переименовать пресет")
            ren_btn.setCursor(Qt.CursorShape.PointingHandCursor)
            ren_btn.clicked.connect(lambda checked, p=sid, n=sname: self._ask_rename(p, n))
            top.addWidget(ren_btn)
            bl.addLayout(top)

            desc_lbl = QLabel(sdesc)
            desc_lbl.setObjectName("DimLabel")
            desc_lbl.setWordWrap(True)
            bl.addWidget(desc_lbl)

            # Градиентная полоска цветов пресета
            stops_css = [f"stop:{ci / max(1, len(pal) - 1):.2f} {c}" for ci, c in enumerate(pal)]
            bar = QFrame()
            bar.setFixedHeight(4)
            bar.setStyleSheet(f"background: qlineargradient(x1:0, y1:0, x2:1, y2:0, {', '.join(stops_css)}); border-radius: 2px;")
            bl.addWidget(bar)

            meta_lbl = QLabel(f"RGB: {lt.get('mode', 'wave')} · {hw.get('pollingRate', 1000)} Гц")
            meta_lbl.setObjectName("MonoLabel")
            meta_lbl.setStyleSheet("font-size: 11px; color: #949EAE;")
            bl.addWidget(meta_lbl)

            btns = QHBoxLayout()
            btns.setSpacing(6)
            load_btn = QPushButton("✓ Активен" if is_act else "Применить")
            load_btn.setObjectName("PrimaryBtn" if is_act else "SecondaryBtn")
            load_btn.setCursor(Qt.CursorShape.PointingHandCursor)
            load_btn.clicked.connect(lambda checked, p=sid: self.preset_loaded.emit(p))
            btns.addWidget(load_btn, stretch=1)

            save_btn = QPushButton("Записать сюда")
            save_btn.setObjectName("SecondaryBtn")
            save_btn.setToolTip("Сохранить текущий активный профиль в этот слот")
            save_btn.setCursor(Qt.CursorShape.PointingHandCursor)
            save_btn.clicked.connect(lambda checked, p=sid: self.preset_saved.emit(p))
            btns.addWidget(save_btn)

            rst_btn = QPushButton("↺")
            rst_btn.setObjectName("SecondaryBtn")
            rst_btn.setFixedWidth(28)
            rst_btn.setToolTip("Сбросить слот к исходному пресету")
            rst_btn.setCursor(Qt.CursorShape.PointingHandCursor)
            rst_btn.clicked.connect(lambda checked, n=snum: self.preset_reset.emit(n))
            btns.addWidget(rst_btn)

            bl.addLayout(btns)
            self.grid.addWidget(box, idx // cols, idx % cols)
