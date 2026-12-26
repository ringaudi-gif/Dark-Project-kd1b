"""Вкладка синхронизации RGB-подсветки ПК (MSI Mystic Light, SteelSeries Rival 700, RAM) с KD1b."""
from typing import Any, Dict, List
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtWidgets import (
    QFrame,
    QHBoxLayout,
    QLabel,
    QPushButton,
    QScrollArea,
    QVBoxLayout,
    QWidget,
)

class SyncPanel(QWidget):
    rescan_requested = pyqtSignal()
    sync_toggled = pyqtSignal(bool)
    sync_mode_changed = pyqtSignal(str)
    device_toggled = pyqtSignal(int, bool)

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.sync_enabled = True
        self.sync_mode = "mirror"

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(12)

        # Левая карточка: найденные RGB-устройства ПК
        left_card = QFrame()
        left_card.setObjectName("CardPanel")
        ll = QVBoxLayout(left_card)
        ll.setContentsMargins(14, 12, 14, 12)
        ll.setSpacing(10)

        hdr = QHBoxLayout()
        t_col = QVBoxLayout()
        t_col.setSpacing(2)
        title = QLabel("RGB-устройства компьютера (OpenRGB SDK)")
        title.setObjectName("SectionTitle")
        self.sub_lbl = QLabel("Синхронизация материнской платы MSI Mystic Light, мыши SteelSeries и ОЗУ")
        self.sub_lbl.setObjectName("MutedLabel")
        t_col.addWidget(title)
        t_col.addWidget(self.sub_lbl)
        hdr.addLayout(t_col, stretch=1)

        self.rescan_btn = QPushButton("↻  Найти устройства")
        self.rescan_btn.setObjectName("SecondaryBtn")
        self.rescan_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.rescan_btn.clicked.connect(self.rescan_requested.emit)
        hdr.addWidget(self.rescan_btn)

        self.master_btn = QPushButton("Синхронизация: ВКЛ")
        self.master_btn.setObjectName("PrimaryBtn")
        self.master_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.master_btn.clicked.connect(lambda: self.sync_toggled.emit(not self.sync_enabled))
        hdr.addWidget(self.master_btn)

        ll.addLayout(hdr)

        sep = QFrame()
        sep.setFrameShape(QFrame.Shape.HLine)
        sep.setStyleSheet("color: #212530;")
        ll.addWidget(sep)

        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        self.dev_inner = QWidget()
        self.dev_inner.setStyleSheet("background-color: transparent;")
        self.dev_layout = QVBoxLayout(self.dev_inner)
        self.dev_layout.setContentsMargins(0, 2, 6, 4)
        self.dev_layout.setSpacing(7)
        self.dev_layout.setAlignment(Qt.AlignmentFlag.AlignTop)
        scroll.setWidget(self.dev_inner)
        ll.addWidget(scroll)

        root.addWidget(left_card, stretch=7)

        # Правая карточка: режимы синхронизации
        right_card = QFrame()
        right_card.setObjectName("CardPanel")
        right_card.setFixedWidth(340)
        rl = QVBoxLayout(right_card)
        rl.setContentsMargins(14, 12, 14, 12)
        rl.setSpacing(10)

        rt = QLabel("Режим синхронизации ПК")
        rt.setObjectName("SectionTitle")
        rs = QLabel("Выберите, как подсветка корпуса и мыши повторяет клавиатуру KD1b")
        rs.setObjectName("MutedLabel")
        rs.setWordWrap(True)
        rl.addWidget(rt)
        rl.addWidget(rs)

        self.mode_buttons: Dict[str, QPushButton] = {}
        modes = [
            ("mirror", "Зеркало палитры KD1b", "Плавный градиент всех активных цветов (2–14 оттенков)"),
            ("reactive_flash", "Реактивные вспышки", "Весь ПК вспыхивает в такт нажатиям на клавиши"),
            ("solid_primary", "Единый основной цвет", "Заливка всех зон основным цветом профиля"),
        ]
        for mid, mtitle, mdesc in modes:
            btn = QPushButton(f"{mtitle}\n{mdesc}")
            btn.setObjectName("ChipBtn")
            btn.setMinimumHeight(52)
            btn.setCursor(Qt.CursorShape.PointingHandCursor)
            btn.clicked.connect(lambda checked, m=mid: self.sync_mode_changed.emit(m))
            rl.addWidget(btn)
            self.mode_buttons[mid] = btn

        rl.addStretch()
        root.addWidget(right_card, alignment=Qt.AlignmentFlag.AlignTop)

    def sync_state(
        self,
        connected: bool,
        error: str,
        devices: List[Dict[str, Any]],
        enabled_indices: set,
        sync_enabled: bool,
        sync_mode: str,
    ) -> None:
        self.sync_enabled = sync_enabled
        self.sync_mode = sync_mode

        self.master_btn.setText("Синхронизация: ВКЛ" if sync_enabled else "Синхронизация: ВЫКЛ")
        self.master_btn.setObjectName("PrimaryBtn" if sync_enabled else "SecondaryBtn")
        self.master_btn.style().unpolish(self.master_btn)
        self.master_btn.style().polish(self.master_btn)

        for mid, btn in self.mode_buttons.items():
            btn.setProperty("active", mid == sync_mode)
            btn.style().unpolish(btn)
            btn.style().polish(btn)

        while self.dev_layout.count():
            item = self.dev_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

        if not connected or not devices:
            msg = error if error else "Устройства не найдены. Нажмите «Найти устройства» для запуска OpenRGB SDK."
            lbl = QLabel(msg)
            lbl.setObjectName("MutedLabel")
            lbl.setWordWrap(True)
            self.dev_layout.addWidget(lbl)
            return

        for d in devices:
            idx = d["index"]
            is_on = idx in enabled_indices
            box = QFrame()
            box.setObjectName("SubBox")
            bl = QHBoxLayout(box)
            bl.setContentsMargins(12, 8, 10, 8)

            info_col = QVBoxLayout()
            info_col.setSpacing(2)
            name_lbl = QLabel(f"<b>{d['name']}</b>")
            name_lbl.setStyleSheet("font-size: 13px; color: #F1F3F7;")
            meta_lbl = QLabel(f"{d['type']} · {d['led_count']} светодиодов")
            meta_lbl.setObjectName("DimLabel")
            info_col.addWidget(name_lbl)
            info_col.addWidget(meta_lbl)
            bl.addLayout(info_col, stretch=1)

            tbtn = QPushButton("ВКЛ" if is_on else "ВЫКЛ")
            tbtn.setObjectName("PrimaryBtn" if is_on else "SecondaryBtn")
            tbtn.setFixedWidth(64)
            tbtn.setCursor(Qt.CursorShape.PointingHandCursor)
            tbtn.clicked.connect(lambda checked, i=idx, cur=is_on: self.device_toggled.emit(i, not cur))
            bl.addWidget(tbtn)

            self.dev_layout.addWidget(box)
