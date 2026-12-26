"""Единый дизайн-код Dark Project KD1b Studio (плотная аппаратная сетка)."""

DARK_PROJECT_QSS = """
QMainWindow, QWidget#RootWindow {
    background-color: #0B0C0F;
    color: #F1F3F7;
    font-family: "Plus Jakarta Sans", "Inter", "Noto Sans", sans-serif;
    font-size: 12px;
}

QToolTip {
    background-color: #161922;
    color: #F1F3F7;
    border: 1px solid #2D3343;
    border-radius: 6px;
    padding: 5px 9px;
    font-size: 11px;
}

QFrame#TopBar {
    background-color: #0E1015;
    border-bottom: 1px solid #1C202B;
}

QLabel#BrandTitle {
    color: #F1F3F7;
    font-family: "Outfit", "Plus Jakarta Sans", sans-serif;
    font-size: 16px;
    font-weight: 700;
}

QPushButton#NavTab {
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: #8E98A8;
    font-size: 13px;
    font-weight: 600;
    padding: 13px 10px;
}

QPushButton#NavTab:hover {
    color: #F1F3F7;
}

QPushButton#NavTab[active="true"] {
    color: #FFFFFF;
    border-bottom: 2px solid #E11D48;
}

QPushButton#SaveButton {
    background-color: #171A23;
    color: #F1F3F7;
    border: 1px solid #2A303E;
    border-radius: 7px;
    padding: 6px 13px;
    font-size: 12px;
    font-weight: 600;
}

QPushButton#SaveButton:hover {
    background-color: #212633;
}

QPushButton#SaveButton[unsaved="true"] {
    background-color: #E11D48;
    border: 1px solid #E11D48;
    color: #FFFFFF;
}

QPushButton#SaveButton[unsaved="true"]:hover {
    background-color: #BE123C;
}

QFrame#Sidebar {
    background-color: #0E1015;
    border-right: 1px solid #1C202B;
}

QFrame#CardPanel {
    background-color: #12141B;
    border: 1px solid #212530;
    border-radius: 10px;
}

QFrame#SubBox {
    background-color: #0B0C0F;
    border: 1px solid #1F232E;
    border-radius: 7px;
}

QLabel#SectionTitle {
    color: #F1F3F7;
    font-family: "Outfit", "Plus Jakarta Sans", sans-serif;
    font-size: 14px;
    font-weight: 600;
}

QLabel#MutedLabel {
    color: #949EAE;
    font-size: 12px;
}

QLabel#DimLabel {
    color: #667082;
    font-size: 11px;
}

QLabel#MonoLabel {
    font-family: "JetBrains Mono", "Fira Code", monospace;
    color: #CBD5E1;
}

QPushButton#PrimaryBtn {
    background-color: #E11D48;
    color: #FFFFFF;
    border: 1px solid #E11D48;
    border-radius: 7px;
    padding: 5px 11px;
    font-size: 12px;
    font-weight: 600;
}

QPushButton#PrimaryBtn:hover {
    background-color: #BE123C;
}

QPushButton#PrimaryBtn:disabled {
    background-color: #212530;
    border-color: #212530;
    color: #5E6778;
}

QPushButton#SecondaryBtn {
    background-color: #161922;
    color: #E2E8F0;
    border: 1px solid #262B38;
    border-radius: 7px;
    padding: 5px 10px;
    font-size: 12px;
    font-weight: 500;
}

QPushButton#SecondaryBtn:hover {
    background-color: #1D212D;
    border-color: #3A4154;
    color: #FFFFFF;
}

QPushButton#ConnectedBtn {
    background-color: rgba(16, 185, 129, 0.14);
    color: #10B981;
    border: 1px solid rgba(16, 185, 129, 0.42);
    border-radius: 7px;
    padding: 5px 10px;
    font-size: 12px;
    font-weight: 600;
}

QPushButton#ConnectedBtn:hover {
    background-color: rgba(16, 185, 129, 0.24);
}

QPushButton#SegmentBtn {
    background-color: transparent;
    color: #949EAE;
    border: none;
    border-radius: 6px;
    padding: 5px 11px;
    font-size: 12px;
    font-weight: 600;
}

QPushButton#SegmentBtn:hover {
    color: #F1F3F7;
}

QPushButton#SegmentBtn[active="true"] {
    background-color: #E11D48;
    color: #FFFFFF;
}

QPushButton#ChipBtn {
    background-color: #0B0C0F;
    color: #CBD5E1;
    border: 1px solid #212530;
    border-radius: 7px;
    padding: 5px 8px;
    font-size: 11px;
    font-weight: 500;
    text-align: left;
}

QPushButton#ChipBtn:hover {
    border-color: #41495E;
    color: #FFFFFF;
}

QPushButton#ChipBtn[active="true"] {
    background-color: rgba(225, 29, 72, 0.15);
    border-color: #E11D48;
    color: #FFFFFF;
}

QPushButton#BlueToggleBtn {
    background-color: #12141B;
    color: #949EAE;
    border: 1px solid #212530;
    border-radius: 7px;
    padding: 5px 10px;
    font-size: 11px;
    font-weight: 600;
}

QPushButton#BlueToggleBtn:hover {
    color: #F1F3F7;
}

QPushButton#BlueToggleBtn[active="true"] {
    background-color: #1A2232;
    border-color: #3B82F6;
    color: #FFFFFF;
}

QLineEdit, QSpinBox, QComboBox {
    background-color: #0B0C0F;
    color: #F1F3F7;
    border: 1px solid #212530;
    border-radius: 7px;
    padding: 5px 9px;
    font-size: 12px;
}

QLineEdit:focus, QSpinBox:focus, QComboBox:focus {
    border-color: #E11D48;
}

QComboBox::drop-down {
    border: none;
    width: 18px;
}

QComboBox QAbstractItemView {
    background-color: #12141B;
    color: #F1F3F7;
    border: 1px solid #2A303E;
    selection-background-color: #E11D48;
}

QSlider::groove:horizontal {
    height: 4px;
    background: #212530;
    border-radius: 2px;
}

QSlider::sub-page:horizontal {
    background: #E11D48;
    border-radius: 2px;
}

QSlider::handle:horizontal {
    background: #F1F3F7;
    border: 1px solid #0B0C0F;
    width: 13px;
    height: 13px;
    margin: -5px 0;
    border-radius: 3px;
}

QSlider::handle:horizontal:hover {
    background: #FFFFFF;
}

QScrollArea, QScrollArea > QWidget > QWidget {
    border: none;
    background-color: transparent;
}

QScrollBar:vertical {
    background: #0E1015;
    width: 6px;
    margin: 0;
}

QScrollBar::handle:vertical {
    background: #282D3B;
    border-radius: 3px;
    min-height: 24px;
}

QScrollBar::handle:vertical:hover {
    background: #41495E;
}

QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical {
    height: 0;
}
"""
