"""Виджет клавиатуры KD1B с per-key RGB (визуал из React-проекта)."""
from PyQt6.QtWidgets import QWidget, QPushButton, QGridLayout, QLabel
from PyQt6.QtCore import Qt, pyqtSignal
from PyQt6.QtGui import QColor

# Раскладка клавиатуры KD1B (из device_Turing.js Matrix_LED)
KEYBOARD_LAYOUT = [
    # Ряд 1: Function keys
    ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "PrtSc", "ScrLk", "Pause"],
    # Ряд 2: Number row
    ["~", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "Back", "Ins", "Home", "PgUp", "Num", "/", "*", "-"],
    # Ряд 3: QWERTY
    ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\", "Del", "End", "PgDn", "7", "8", "9", "+"],
    # Ряд 4: ASDF
    ["Caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "Enter", "4", "5", "6"],
    # Ряд 5: ZXCV
    ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "Shift", "↑", "1", "2", "3", "Enter"],
    # Ряд 6: Bottom row
    ["Ctrl", "Win", "Alt", "Space", "Alt", "Fn", "Menu", "Ctrl", "←", "↓", "→", "0", "."],
]

class KeyboardWidget(QWidget):
    key_clicked = pyqtSignal(int)  # Сигнал с индексом клавиши
    
    def __init__(self, parent=None):
        super().__init__(parent)
        self.buttons = []
        self.colors = [[0, 0, 255]] * 126  # Инициализируем синим
        
        layout = QGridLayout(self)
        layout.setSpacing(3)
        layout.setContentsMargins(10, 10, 10, 10)
        
        key_index = 0
        for row_idx, row in enumerate(KEYBOARD_LAYOUT):
            for col_idx, key_name in enumerate(row):
                if key_index >= 126:
                    break
                btn = self._create_key_button(key_name, key_index)
                layout.addWidget(btn, row_idx, col_idx)
                self.buttons.append(btn)
                key_index += 1
    
    def _create_key_button(self, name, index):
        btn = QPushButton(name)
        btn.setFixedSize(44, 44)
        btn.setProperty("key_index", index)
        btn.clicked.connect(lambda: self.key_clicked.emit(index))
        self._update_button_style(btn, index)
        return btn
    
    def _update_button_style(self, btn, index):
        r, g, b = self.colors[index]
        # Определяем яркость для выбора цвета текста
        brightness = (r * 299 + g * 587 + b * 114) / 1000
        text_color = "#000" if brightness > 128 else "#fff"
        btn.setStyleSheet(f"""
            QPushButton {{
                background-color: rgb({r}, {g}, {b});
                color: {text_color};
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 6px;
                font-size: 11px;
                font-weight: 500;
            }}
            QPushButton:hover {{
                border: 2px solid #0a84ff;
            }}
        """)
    
    def set_key_color(self, index, r, g, b):
        if 0 <= index < len(self.colors):
            self.colors[index] = [r, g, b]
            self._update_button_style(self.buttons[index], index)
    
    def set_all_colors(self, colors):
        """colors: список из 126 элементов [r, g, b]"""
        for i, (r, g, b) in enumerate(colors):
            if i < len(self.colors):
                self.colors[i] = [r, g, b]
                self._update_button_style(self.buttons[i], i)
    
    def fill_all(self, r, g, b):
        for i in range(len(self.colors)):
            self.set_key_color(i, r, g, b)
    
    def rainbow(self):
        for i in range(len(self.colors)):
            hue = int((i / len(self.colors)) * 360)
            color = QColor.fromHsv(hue, 255, 255)
            self.set_key_color(i, color.red(), color.green(), color.blue())
