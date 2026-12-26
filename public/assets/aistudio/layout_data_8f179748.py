"""Точная 104-клавишная раскладка Dark Project KD1b (23.00u x 6.35u), свитчи и каталог команд."""
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple
from PyQt6.QtCore import Qt

KD1B_SPECS = {
    "dimensions": "443 × 143 × 38 мм",
    "weight": "1370 г",
    "cable_length": "1.75 м",
    "polling_rate": "1000 Гц",
    "voltage": "5 В",
    "layout": "ANSI Full-Size (104 клавиши)",
    "hotswap": "Hot-Swap Gateron Optical (100 млн нажатий)",
    "vid_pid": "195d:2061",
    "mcu": "iONE Turing / SONiX",
}

SWITCH_CATALOG: Dict[str, Dict[str, str]] = {
    "brown": {
        "name": "Gateron Optical Brown",
        "type": "Тактильные (Tactile)",
        "force": "45 г",
        "travel": "4.0 мм",
        "sound": "Умеренный (++)",
        "color": "#92400E",
    },
    "blue": {
        "name": "Gateron Optical Blue",
        "type": "Тактильные со щелчком (Clicky)",
        "force": "55 г",
        "travel": "4.0 мм",
        "sound": "Громкий (+++)",
        "color": "#2563EB",
    },
    "red": {
        "name": "Gateron Optical Red",
        "type": "Линейные (Linear)",
        "force": "45 г",
        "travel": "4.0 мм",
        "sound": "Тихий (++)",
        "color": "#DC2626",
    },
    "yellow": {
        "name": "Gateron Optical Yellow",
        "type": "Линейные быстрые (Linear)",
        "force": "35 г",
        "travel": "3.2 мм",
        "sound": "Тихий (++)",
        "color": "#EAB308",
    },
    "silver": {
        "name": "Gateron Optical Silver",
        "type": "Линейные укороченные (Linear)",
        "force": "45 г",
        "travel": "3.2 мм",
        "sound": "Тихий (++)",
        "color": "#94A3B8",
    },
    "white": {
        "name": "Gateron Optical White",
        "type": "Линейные лёгкие (Linear)",
        "force": "35 г",
        "travel": "4.0 мм",
        "sound": "Тихий (++)",
        "color": "#E2E8F0",
    },
    "black": {
        "name": "Gateron Optical Black",
        "type": "Линейные тяжёлые (Linear)",
        "force": "60 г",
        "travel": "4.0 мм",
        "sound": "Тихий (++)",
        "color": "#334155",
    },
}

# Матрица 126 индексов из rust-core (device_Turing.js Matrix_LEDCode_DarkProject)
MATRIX_LED_CODE: List[str] = [
    "", "", "tab", "caps", "lshift", "lctrl", "esc", "n1", "q", "a", "tab", "win",
    "f1", "n2", "w", "s", "z", "lalt", "f2", "n3", "e", "d", "x", "",
    "f3", "n4", "r", "f", "c", "", "f4", "n5", "t", "g", "v", "space",
    "f5", "n6", "y", "h", "b", "", "f6", "n7", "u", "j", "n", "",
    "f7", "n8", "i", "k", "m", "ralt", "f8", "n9", "o", "l", "comma", "fn",
    "f9", "n0", "p", "sem", "dot", "book", "f10", "minus", "lqu", "quo", "qmark", "",
    "f11", "plus", "rqu", "", "", "rctrl", "f12", "bksp", "k29", "enter", "rshift", "",
    "print", "insert", "delete", "", "", "left", "scroll", "home", "end", "", "up", "down",
    "pause", "pup", "pdown", "", "", "right", "", "numlock", "num7", "num4", "num1", "num0",
    "", "numdivide", "num8", "num5", "num2", "num0", "", "nummulti", "num9", "num6", "num3", "numdot",
    "", "numminus", "numplus", "", "numenter", "",
]

# Сопоставление ID клавиши канваса -> имя в MATRIX_LED_CODE
KEY_TO_MATRIX_NAME: Dict[str, str] = {
    "esc": "esc", "f1": "f1", "f2": "f2", "f3": "f3", "f4": "f4",
    "f5": "f5", "f6": "f6", "f7": "f7", "f8": "f8", "f9": "f9",
    "f10": "f10", "f11": "f11", "f12": "f12", "prtsc": "print",
    "scrlk": "scroll", "pause": "pause",
    "grave": "esc", "1": "n1", "2": "n2", "3": "n3", "4": "n4", "5": "n5",
    "6": "n6", "7": "n7", "8": "n8", "9": "n9", "0": "n0",
    "minus": "minus", "equal": "plus", "backspace": "bksp",
    "ins": "insert", "home": "home", "pgup": "pup",
    "numlock": "numlock", "numdiv": "numdivide", "nummul": "nummulti", "numsub": "numminus",
    "tab": "tab", "q": "q", "w": "w", "e": "e", "r": "r", "t": "t",
    "y": "y", "u": "u", "i": "i", "o": "o", "p": "p",
    "lbracket": "lqu", "rbracket": "rqu", "backslash": "k29",
    "del": "delete", "end": "end", "pgdn": "pdown",
    "num7": "num7", "num8": "num8", "num9": "num9", "numadd": "numplus",
    "caps": "caps", "a": "a", "s": "s", "d": "d", "f": "f", "g": "g",
    "h": "h", "j": "j", "k": "k", "l": "l", "semicolon": "sem", "quote": "quo",
    "enter": "enter", "num4": "num4", "num5": "num5", "num6": "num6",
    "lshift": "lshift", "z": "z", "x": "x", "c": "c", "v": "v", "b": "b",
    "n": "n", "m": "m", "comma": "comma", "period": "dot", "slash": "qmark",
    "rshift": "rshift", "up": "up", "num1": "num1", "num2": "num2", "num3": "num3",
    "numenter": "numenter",
    "lctrl": "lctrl", "lwin": "win", "lalt": "lalt", "space": "space",
    "ralt": "ralt", "fn": "fn", "menu": "book", "rctrl": "rctrl",
    "left": "left", "down": "down", "right": "right", "num0": "num0", "numdot": "numdot",
}


@dataclass
class KeyDef:
    id: str
    row: int
    x: float
    y: float
    w: float
    h: float = 1.0
    label: str = ""
    sub_label: str = ""
    ru_label: str = ""
    qt_key: int = 0
    group: str = "alpha"
    default_fn: Optional[Dict[str, str]] = None
    matrix_indices: List[int] = field(default_factory=list)


# 104 клавиши в точных юнитах (23.00u ширина)
RAW_KEYS: List[Tuple] = [
    # Row 0: Function Row (y = 0)
    ("esc", 0, 0.0, 0.0, 1.0, 1.0, "Esc", "", "", Qt.Key.Key_Escape, "accent", None),
    ("f1", 0, 2.0, 0.0, 1.0, 1.0, "F1", "", "", Qt.Key.Key_F1, "fkey", {"category": "media", "code": "VOL_MUTE", "label": "Без звука"}),
    ("f2", 0, 3.0, 0.0, 1.0, 1.0, "F2", "", "", Qt.Key.Key_F2, "fkey", {"category": "media", "code": "VOL_DOWN", "label": "Громкость -"}),
    ("f3", 0, 4.0, 0.0, 1.0, 1.0, "F3", "", "", Qt.Key.Key_F3, "fkey", {"category": "media", "code": "VOL_UP", "label": "Громкость +"}),
    ("f4", 0, 5.0, 0.0, 1.0, 1.0, "F4", "", "", Qt.Key.Key_F4, "fkey", {"category": "media", "code": "MEDIA_STOP", "label": "Стоп"}),
    ("f5", 0, 6.5, 0.0, 1.0, 1.0, "F5", "", "", Qt.Key.Key_F5, "fkey", {"category": "system", "code": "LED_GROUP_1_5", "label": "RGB 1–5"}),
    ("f6", 0, 7.5, 0.0, 1.0, 1.0, "F6", "", "", Qt.Key.Key_F6, "fkey", {"category": "system", "code": "LED_GROUP_6_10", "label": "RGB 6–10"}),
    ("f7", 0, 8.5, 0.0, 1.0, 1.0, "F7", "", "", Qt.Key.Key_F7, "fkey", {"category": "system", "code": "LED_PLAY_PAUSE", "label": "Пауза RGB"}),
    ("f8", 0, 9.5, 0.0, 1.0, 1.0, "F8", "", "", Qt.Key.Key_F8, "fkey", {"category": "system", "code": "LED_TOGGLE", "label": "RGB Вкл/Выкл"}),
    ("f9", 0, 11.0, 0.0, 1.0, 1.0, "F9", "", "", Qt.Key.Key_F9, "fkey", {"category": "system", "code": "LED_CURRENT", "label": "Текущий RGB"}),
    ("f10", 0, 12.0, 0.0, 1.0, 1.0, "F10", "", "", Qt.Key.Key_F10, "fkey", {"category": "system", "code": "LED_REC_1", "label": "Эффект 1"}),
    ("f11", 0, 13.0, 0.0, 1.0, 1.0, "F11", "", "", Qt.Key.Key_F11, "fkey", {"category": "system", "code": "LED_REC_2", "label": "Эффект 2"}),
    ("f12", 0, 14.0, 0.0, 1.0, 1.0, "F12", "", "", Qt.Key.Key_F12, "fkey", {"category": "system", "code": "LED_REC_3", "label": "Эффект 3"}),
    ("prtsc", 0, 15.5, 0.0, 1.0, 1.0, "PrtSc", "", "", Qt.Key.Key_Print, "nav", None),
    ("scrlk", 0, 16.5, 0.0, 1.0, 1.0, "ScrLk", "", "", Qt.Key.Key_ScrollLock, "nav", None),
    ("pause", 0, 17.5, 0.0, 1.0, 1.0, "Pause", "", "", Qt.Key.Key_Pause, "nav", None),

    # Row 1: Number Row (y = 1.35)
    ("grave", 1, 0.0, 1.35, 1.0, 1.0, "`", "~", "Ё", Qt.Key.Key_QuoteLeft, "num", None),
    ("1", 1, 1.0, 1.35, 1.0, 1.0, "1", "!", "", Qt.Key.Key_1, "num", None),
    ("2", 1, 2.0, 1.35, 1.0, 1.0, "2", "@", "", Qt.Key.Key_2, "num", None),
    ("3", 1, 3.0, 1.35, 1.0, 1.0, "3", "#", "", Qt.Key.Key_3, "num", None),
    ("4", 1, 4.0, 1.35, 1.0, 1.0, "4", "$", "", Qt.Key.Key_4, "num", None),
    ("5", 1, 5.0, 1.35, 1.0, 1.0, "5", "%", "", Qt.Key.Key_5, "num", None),
    ("6", 1, 6.0, 1.35, 1.0, 1.0, "6", "^", "", Qt.Key.Key_6, "num", None),
    ("7", 1, 7.0, 1.35, 1.0, 1.0, "7", "&", "", Qt.Key.Key_7, "num", None),
    ("8", 1, 8.0, 1.35, 1.0, 1.0, "8", "*", "", Qt.Key.Key_8, "num", None),
    ("9", 1, 9.0, 1.35, 1.0, 1.0, "9", "(", "", Qt.Key.Key_9, "num", None),
    ("0", 1, 10.0, 1.35, 1.0, 1.0, "0", ")", "", Qt.Key.Key_0, "num", None),
    ("minus", 1, 11.0, 1.35, 1.0, 1.0, "-", "_", "", Qt.Key.Key_Minus, "num", {"category": "system", "code": "LED_BRI_DOWN", "label": "Яркость -"}),
    ("equal", 1, 12.0, 1.35, 1.0, 1.0, "=", "+", "", Qt.Key.Key_Equal, "num", {"category": "system", "code": "LED_BRI_UP", "label": "Яркость +"}),
    ("backspace", 1, 13.0, 1.35, 2.0, 1.0, "Backspace", "", "", Qt.Key.Key_Backspace, "mod", None),
    ("ins", 1, 15.5, 1.35, 1.0, 1.0, "Ins", "", "", Qt.Key.Key_Insert, "nav", None),
    ("home", 1, 16.5, 1.35, 1.0, 1.0, "Home", "", "", Qt.Key.Key_Home, "nav", None),
    ("pgup", 1, 17.5, 1.35, 1.0, 1.0, "PgUp", "", "", Qt.Key.Key_PageUp, "nav", None),
    ("numlock", 1, 19.0, 1.35, 1.0, 1.0, "Num", "", "", Qt.Key.Key_NumLock, "numpad", None),
    ("numdiv", 1, 20.0, 1.35, 1.0, 1.0, "/", "", "", Qt.Key.Key_Slash, "numpad", None),
    ("nummul", 1, 21.0, 1.35, 1.0, 1.0, "*", "", "", Qt.Key.Key_Asterisk, "numpad", None),
    ("numsub", 1, 22.0, 1.35, 1.0, 1.0, "-", "", "", Qt.Key.Key_Minus, "numpad", None),

    # Row 2: QWERTY (y = 2.35)
    ("tab", 2, 0.0, 2.35, 1.5, 1.0, "Tab", "", "", Qt.Key.Key_Tab, "mod", None),
    ("q", 2, 1.5, 2.35, 1.0, 1.0, "Q", "", "Й", Qt.Key.Key_Q, "alpha", None),
    ("w", 2, 2.5, 2.35, 1.0, 1.0, "W", "", "Ц", Qt.Key.Key_W, "alpha", None),
    ("e", 2, 3.5, 2.35, 1.0, 1.0, "E", "", "У", Qt.Key.Key_E, "alpha", None),
    ("r", 2, 4.5, 2.35, 1.0, 1.0, "R", "", "К", Qt.Key.Key_R, "alpha", None),
    ("t", 2, 5.5, 2.35, 1.0, 1.0, "T", "", "Е", Qt.Key.Key_T, "alpha", None),
    ("y", 2, 6.5, 2.35, 1.0, 1.0, "Y", "", "Н", Qt.Key.Key_Y, "alpha", None),
    ("u", 2, 7.5, 2.35, 1.0, 1.0, "U", "", "Г", Qt.Key.Key_U, "alpha", None),
    ("i", 2, 8.5, 2.35, 1.0, 1.0, "I", "", "Ш", Qt.Key.Key_I, "alpha", None),
    ("o", 2, 9.5, 2.35, 1.0, 1.0, "O", "", "Щ", Qt.Key.Key_O, "alpha", None),
    ("p", 2, 10.5, 2.35, 1.0, 1.0, "P", "", "З", Qt.Key.Key_P, "alpha", None),
    ("lbracket", 2, 11.5, 2.35, 1.0, 1.0, "[", "{", "Х", Qt.Key.Key_BracketLeft, "alpha", None),
    ("rbracket", 2, 12.5, 2.35, 1.0, 1.0, "]", "}", "Ъ", Qt.Key.Key_BracketRight, "alpha", None),
    ("backslash", 2, 13.5, 2.35, 1.5, 1.0, "\\", "|", "", Qt.Key.Key_Backslash, "mod", None),
    ("del", 2, 15.5, 2.35, 1.0, 1.0, "Del", "", "", Qt.Key.Key_Delete, "nav", None),
    ("end", 2, 16.5, 2.35, 1.0, 1.0, "End", "", "", Qt.Key.Key_End, "nav", None),
    ("pgdn", 2, 17.5, 2.35, 1.0, 1.0, "PgDn", "", "", Qt.Key.Key_PageDown, "nav", None),
    ("num7", 2, 19.0, 2.35, 1.0, 1.0, "7", "Home", "", Qt.Key.Key_7, "numpad", None),
    ("num8", 2, 20.0, 2.35, 1.0, 1.0, "8", "↑", "", Qt.Key.Key_8, "numpad", None),
    ("num9", 2, 21.0, 2.35, 1.0, 1.0, "9", "PgUp", "", Qt.Key.Key_9, "numpad", None),
    ("numadd", 2, 22.0, 2.35, 1.0, 2.0, "+", "", "", Qt.Key.Key_Plus, "numpad", None),

    # Row 3: ASDF (y = 3.35)
    ("caps", 3, 0.0, 3.35, 1.75, 1.0, "Caps", "", "", Qt.Key.Key_CapsLock, "mod", None),
    ("a", 3, 1.75, 3.35, 1.0, 1.0, "A", "", "Ф", Qt.Key.Key_A, "alpha", None),
    ("s", 3, 2.75, 3.35, 1.0, 1.0, "S", "", "Ы", Qt.Key.Key_S, "alpha", None),
    ("d", 3, 3.75, 3.35, 1.0, 1.0, "D", "", "В", Qt.Key.Key_D, "alpha", None),
    ("f", 3, 4.75, 3.35, 1.0, 1.0, "F", "", "А", Qt.Key.Key_F, "alpha", None),
    ("g", 3, 5.75, 3.35, 1.0, 1.0, "G", "", "П", Qt.Key.Key_G, "alpha", None),
    ("h", 3, 6.75, 3.35, 1.0, 1.0, "H", "", "Р", Qt.Key.Key_H, "alpha", None),
    ("j", 3, 7.75, 3.35, 1.0, 1.0, "J", "", "О", Qt.Key.Key_J, "alpha", None),
    ("k", 3, 8.75, 3.35, 1.0, 1.0, "K", "", "Л", Qt.Key.Key_K, "alpha", None),
    ("l", 3, 9.75, 3.35, 1.0, 1.0, "L", "", "Д", Qt.Key.Key_L, "alpha", None),
    ("semicolon", 3, 10.75, 3.35, 1.0, 1.0, ";", ":", "Ж", Qt.Key.Key_Semicolon, "alpha", None),
    ("quote", 3, 11.75, 3.35, 1.0, 1.0, "'", '"', "Э", Qt.Key.Key_Apostrophe, "alpha", None),
    ("enter", 3, 12.75, 3.35, 2.25, 1.0, "Enter", "", "", Qt.Key.Key_Return, "accent", None),
    ("num4", 3, 19.0, 3.35, 1.0, 1.0, "4", "←", "", Qt.Key.Key_4, "numpad", None),
    ("num5", 3, 20.0, 3.35, 1.0, 1.0, "5", "", "", Qt.Key.Key_5, "numpad", None),
    ("num6", 3, 21.0, 3.35, 1.0, 1.0, "6", "→", "", Qt.Key.Key_6, "numpad", None),

    # Row 4: ZXCV (y = 4.35)
    ("lshift", 4, 0.0, 4.35, 2.25, 1.0, "Shift", "", "", Qt.Key.Key_Shift, "mod", None),
    ("z", 4, 2.25, 4.35, 1.0, 1.0, "Z", "", "Я", Qt.Key.Key_Z, "alpha", None),
    ("x", 4, 3.25, 4.35, 1.0, 1.0, "X", "", "Ч", Qt.Key.Key_X, "alpha", None),
    ("c", 4, 4.25, 4.35, 1.0, 1.0, "C", "", "С", Qt.Key.Key_C, "alpha", None),
    ("v", 4, 5.25, 4.35, 1.0, 1.0, "V", "", "М", Qt.Key.Key_V, "alpha", None),
    ("b", 4, 6.25, 4.35, 1.0, 1.0, "B", "", "И", Qt.Key.Key_B, "alpha", None),
    ("n", 4, 7.25, 4.35, 1.0, 1.0, "N", "", "Т", Qt.Key.Key_N, "alpha", None),
    ("m", 4, 8.25, 4.35, 1.0, 1.0, "M", "", "Ь", Qt.Key.Key_M, "alpha", None),
    ("comma", 4, 9.25, 4.35, 1.0, 1.0, ",", "<", "Б", Qt.Key.Key_Comma, "alpha", None),
    ("period", 4, 10.25, 4.35, 1.0, 1.0, ".", ">", "Ю", Qt.Key.Key_Period, "alpha", None),
    ("slash", 4, 11.25, 4.35, 1.0, 1.0, "/", "?", "", Qt.Key.Key_Slash, "alpha", None),
    ("rshift", 4, 12.25, 4.35, 2.75, 1.0, "Shift", "", "", Qt.Key.Key_Shift, "mod", None),
    ("up", 4, 16.5, 4.35, 1.0, 1.0, "↑", "", "", Qt.Key.Key_Up, "nav", {"category": "system", "code": "LED_SPD_UP", "label": "Скорость +"}),
    ("num1", 4, 19.0, 4.35, 1.0, 1.0, "1", "End", "", Qt.Key.Key_1, "numpad", None),
    ("num2", 4, 20.0, 4.35, 1.0, 1.0, "2", "↓", "", Qt.Key.Key_2, "numpad", None),
    ("num3", 4, 21.0, 4.35, 1.0, 1.0, "3", "PgDn", "", Qt.Key.Key_3, "numpad", None),
    ("numenter", 4, 22.0, 4.35, 1.0, 2.0, "Enter", "", "", Qt.Key.Key_Enter, "numpad", None),

    # Row 5: Bottom Row (y = 5.35)
    ("lctrl", 5, 0.0, 5.35, 1.25, 1.0, "Ctrl", "", "", Qt.Key.Key_Control, "mod", None),
    ("lwin", 5, 1.25, 5.35, 1.25, 1.0, "Win", "", "", Qt.Key.Key_Meta, "mod", {"category": "system", "code": "WIN_LOCK", "label": "Блок. Win"}),
    ("lalt", 5, 2.5, 5.35, 1.25, 1.0, "Alt", "", "", Qt.Key.Key_Alt, "mod", None),
    ("space", 5, 3.75, 5.35, 6.25, 1.0, "Space", "", "", Qt.Key.Key_Space, "alpha", None),
    ("ralt", 5, 10.0, 5.35, 1.25, 1.0, "Alt", "", "", Qt.Key.Key_AltGr, "mod", None),
    ("fn", 5, 11.25, 5.35, 1.25, 1.0, "Fn", "", "", Qt.Key.Key_Menu, "accent", None),
    ("menu", 5, 12.5, 5.35, 1.25, 1.0, "Menu", "", "", Qt.Key.Key_Menu, "mod", None),
    ("rctrl", 5, 13.75, 5.35, 1.25, 1.0, "Ctrl", "", "", Qt.Key.Key_Control, "mod", None),
    ("left", 5, 15.5, 5.35, 1.0, 1.0, "←", "", "", Qt.Key.Key_Left, "nav", None),
    ("down", 5, 16.5, 5.35, 1.0, 1.0, "↓", "", "", Qt.Key.Key_Down, "nav", {"category": "system", "code": "LED_SPD_DOWN", "label": "Скорость -"}),
    ("right", 5, 17.5, 5.35, 1.0, 1.0, "→", "", "", Qt.Key.Key_Right, "nav", None),
    ("num0", 5, 19.0, 5.35, 2.0, 1.0, "0", "Ins", "", Qt.Key.Key_0, "numpad", None),
    ("numdot", 5, 21.0, 5.35, 1.0, 1.0, ".", "Del", "", Qt.Key.Key_Period, "numpad", None),
]


def _build_keys() -> List[KeyDef]:
    result: List[KeyDef] = []
    for item in RAW_KEYS:
        kid, row, x, y, w, h, label, sub, ru, qt_k, grp, def_fn = item
        m_name = KEY_TO_MATRIX_NAME.get(kid, "")
        indices = [i for i, code in enumerate(MATRIX_LED_CODE) if code == m_name and m_name != ""]
        result.append(
            KeyDef(
                id=kid, row=row, x=x, y=y, w=w, h=h,
                label=label, sub_label=sub, ru_label=ru,
                qt_key=int(qt_k), group=grp, default_fn=def_fn,
                matrix_indices=indices,
            )
        )
    return result


KD1B_KEYS: List[KeyDef] = _build_keys()
KD1B_KEYS_BY_ID: Dict[str, KeyDef] = {k.id: k for k in KD1B_KEYS}

KEY_GROUPS: Dict[str, List[str]] = {
    "wasd": ["w", "a", "s", "d"],
    "arrows": ["up", "down", "left", "right"],
    "fkeys": ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "f10", "f11", "f12"],
    "numpad": [
        "numlock", "numdiv", "nummul", "numsub",
        "num7", "num8", "num9", "numadd",
        "num4", "num5", "num6",
        "num1", "num2", "num3", "numenter",
        "num0", "numdot",
    ],
    "modifiers": [
        "esc", "tab", "caps", "lshift", "lctrl", "lwin", "lalt",
        "ralt", "fn", "menu", "rctrl", "rshift", "enter", "backspace",
    ],
}

ACTION_CATALOG: List[Dict] = [
    {
        "title": "Клавиши F1–F12 и навигация",
        "items": [
            {"category": "key", "code": c, "label": l}
            for c, l in [
                ("F1", "F1"), ("F2", "F2"), ("F3", "F3"), ("F4", "F4"),
                ("F5", "F5"), ("F6", "F6"), ("F7", "F7"), ("F8", "F8"),
                ("F9", "F9"), ("F10", "F10"), ("F11", "F11"), ("F12", "F12"),
                ("Home", "Home"), ("End", "End"), ("PrintScreen", "PrtSc"),
                ("ScrollLock", "ScrLk"), ("Pause", "Pause"), ("Escape", "Esc"),
            ]
        ],
    },
    {
        "title": "Мультимедиа и звук (Fn + F1–F4)",
        "items": [
            {"category": "media", "code": "VOL_MUTE", "label": "Без звука"},
            {"category": "media", "code": "VOL_DOWN", "label": "Громкость -"},
            {"category": "media", "code": "VOL_UP", "label": "Громкость +"},
            {"category": "media", "code": "MEDIA_STOP", "label": "Стоп"},
            {"category": "media", "code": "MEDIA_PLAY", "label": "Пауза / Плей"},
            {"category": "media", "code": "MEDIA_NEXT", "label": "След. трек"},
            {"category": "media", "code": "MEDIA_PREV", "label": "Пред. трек"},
            {"category": "media", "code": "CALC", "label": "Калькулятор"},
        ],
    },
    {
        "title": "Эмуляция мыши",
        "items": [
            {"category": "mouse", "code": "MOUSE_LMB", "label": "ЛКМ клик"},
            {"category": "mouse", "code": "MOUSE_RMB", "label": "ПКМ клик"},
            {"category": "mouse", "code": "MOUSE_MMB", "label": "СКМ клик"},
            {"category": "mouse", "code": "MOUSE_WHEEL_UP", "label": "Колесо вверх"},
            {"category": "mouse", "code": "MOUSE_WHEEL_DOWN", "label": "Колесо вниз"},
            {"category": "mouse", "code": "MOUSE_BACK", "label": "Назад (MB4)"},
            {"category": "mouse", "code": "MOUSE_FWD", "label": "Вперёд (MB5)"},
        ],
    },
    {
        "title": "Штатные функции KD1b",
        "items": [
            {"category": "system", "code": "LED_TOGGLE", "label": "RGB Вкл/Выкл"},
            {"category": "system", "code": "LED_PLAY_PAUSE", "label": "Пауза RGB"},
            {"category": "system", "code": "LED_GROUP_1_5", "label": "RGB 1–5"},
            {"category": "system", "code": "LED_GROUP_6_10", "label": "RGB 6–10"},
            {"category": "system", "code": "LED_BRI_UP", "label": "Яркость +"},
            {"category": "system", "code": "LED_BRI_DOWN", "label": "Яркость -"},
            {"category": "system", "code": "LED_SPD_UP", "label": "Скорость +"},
            {"category": "system", "code": "LED_SPD_DOWN", "label": "Скорость -"},
            {"category": "system", "code": "LED_REC_1", "label": "Эффект 1"},
            {"category": "system", "code": "LED_REC_2", "label": "Эффект 2"},
            {"category": "system", "code": "LED_REC_3", "label": "Эффект 3"},
            {"category": "system", "code": "WIN_LOCK", "label": "Блок. Win"},
        ],
    },
    {
        "title": "Переключение слоёв",
        "items": [
            {"category": "layer", "code": "MO_FN", "label": "Удерживать Fn"},
            {"category": "layer", "code": "TG_GAMING", "label": "Вкл/Выкл Игровой"},
            {"category": "layer", "code": "DF_BASE", "label": "Базовый слой"},
        ],
    },
    {
        "title": "Отключение клавиши",
        "items": [{"category": "disabled", "code": "NONE", "label": "Отключена"}],
    },
]

OFFICIAL_FN_HOTKEYS = [
    ("Fn + F1", "Беззвучный режим"),
    ("Fn + F2 / F3", "Громкость ниже / выше"),
    ("Fn + F4", "Стоп воспроизведения"),
    ("Fn + F5 / F6", "Режимы подсветки 1–5 и 6–10"),
    ("Fn + F7", "Остановить / Запустить эффект"),
    ("Fn + F8", "Вкл. / Выкл. подсветку"),
    ("Fn + F9", "Текущий эффект"),
    ("Fn + F10 / F11 / F12", "Запись профилей подсветки 1, 2, 3"),
    ("Fn + «+» / «-»", "Яркость + / Яркость -"),
    ("Fn + ↑ / ↓", "Изменить скорость эффекта"),
    ("Fn + Win", "Блокировка клавиши Win"),
]

COLOR_SWATCHES = [
    # Row 1: Reds & Pinks
    "#E11D48", "#FF2A5F", "#F43F5E", "#FB7185", "#FDA4AF", "#FFE4E6",
    # Row 2: Oranges & Yellows
    "#F97316", "#FB923C", "#FDBA74", "#F59E0B", "#FBBF24", "#FEF08A",
    # Row 3: Greens & Teals
    "#84CC16", "#A3E635", "#10B981", "#34D399", "#14B8A6", "#5EEAD4",
    # Row 4: Cyans & Blues
    "#06B6D4", "#22D3EE", "#0EA5E9", "#38BDF8", "#3B82F6", "#60A5FA",
    # Row 5: Indigos & Violets
    "#6366F1", "#818CF8", "#8B5CF6", "#A78BFA", "#A855F7", "#C084FC",
    # Row 6: Purples & Magentas
    "#D946EF", "#E879F9", "#EC4899", "#F472B6", "#FFFFFF", "#F1F5F9",
]


COLOR_SWATCHES = [
    # Row 1: Reds & Pinks
    "#E11D48", "#FF2A5F", "#F43F5E", "#FB7185", "#FDA4AF", "#FFE4E6",
    # Row 2: Oranges & Yellows
    "#F97316", "#FB923C", "#FDBA74", "#F59E0B", "#FBBF24", "#FEF08A",
    # Row 3: Greens & Teals
    "#84CC16", "#A3E635", "#10B981", "#34D399", "#14B8A6", "#5EEAD4",
    # Row 4: Cyans & Blues
    "#06B6D4", "#22D3EE", "#0EA5E9", "#38BDF8", "#3B82F6", "#60A5FA",
    # Row 5: Indigos & Violets
    "#6366F1", "#818CF8", "#8B5CF6", "#A78BFA", "#A855F7", "#C084FC",
    # Row 6: Purples & Magentas
    "#D946EF", "#E879F9", "#EC4899", "#F472B6", "#FFFFFF", "#F1F5F9",
]

COLOR_THEMES = [
    ("Blood Red", "#E11D48", "#7F1D1D"),
    ("Cyberpunk", "#EC4899", "#06B6D4"),
    ("Lava", "#F97316", "#DC2626"),
    ("Arctic", "#38BDF8", "#818CF8"),
    ("Emerald", "#10B981", "#059669"),
    ("Synthwave", "#A855F7", "#F59E0B"),
    ("Sunset", "#F97316", "#EC4899"),
    ("Ocean", "#0EA5E9", "#10B981"),
    ("Neon Night", "#8B5CF6", "#06B6D4"),
    ("Forest", "#84CC16", "#14B8A6"),
    ("Royal", "#6366F1", "#D946EF"),
    ("Warm Gold", "#F59E0B", "#F97316"),
    ("Cool Mint", "#5EEAD4", "#38BDF8"),
    ("Berry", "#D946EF", "#E11D48"),
    ("Deep Space", "#3B82F6", "#8B5CF6"),
    ("Tropical", "#10B981", "#FBBF24"),
]


MULTI_COLOR_SCHEMES = [
    ("Red & Ice", ["#FF0033", "#FFFFFF", "#00F0FF"]),
    ("Portal Dual", ["#FF6A00", "#FFFFFF", "#0099FF"]),
    ("Laser Tokyo", ["#FF007F", "#00F0FF", "#6366F1", "#FFFFFF"]),
    ("Acid Cyber", ["#CCFF00", "#7C3AED", "#FF007F"]),
    ("Electric Volt", ["#EFFE00", "#0044FF", "#00F5D4"]),
    ("GMK Mecha-01", ["#7E22CE", "#00FF66", "#FF5500"]),
    ("GMK Laser", ["#FF007F", "#2563EB", "#00F0FF"]),
    ("Valorant", ["#FF4655", "#FFFFFF", "#00F0FF", "#0F1923"]),
    ("Razer Toxic", ["#00FF00", "#A3E635", "#022C22"]),
    ("Magma Core", ["#FFFFFF", "#FACC15", "#F97316", "#DC2626", "#1F0505"]),
    ("Solar Flare", ["#FDE047", "#F97316", "#EC4899", "#3B82F6"]),
    ("Crimson Gold", ["#E11D48", "#FACC15", "#FFFFFF", "#7F1D1D"]),
    ("Cyberpunk", ["#FF0080", "#00F0FF"]),
    ("Blood Red", ["#FF002B", "#450A0A"]),
    ("Neon Sunset", ["#FF2A6D", "#FF9E00", "#7209B7"]),
    ("Hyper Beast", ["#00F0FF", "#FF007F", "#FACC15", "#00FF66"]),
    ("Miami Vice", ["#FF2A85", "#FF7B54", "#00F5D4", "#7B2CBF"]),
    ("Aurora 4X", ["#00FF87", "#00F0FF", "#3B82F6", "#A855F7"]),
    ("Retrowave 84", ["#F72585", "#7209B7", "#3A0CA3", "#4361EE", "#4CC9F0"]),
    ("Candy Pop 6X", ["#FF007F", "#FF8800", "#FFEE00", "#00FF66", "#00CCFF", "#AA00FF"]),
    ("Northern 6X", ["#00FF87", "#60EFFF", "#0061FF", "#9B5DE5", "#F15BB5", "#FEE440"]),
    ("Prism 6X", ["#FF0000", "#FF7F00", "#FFFF00", "#00FF00", "#0088FF", "#9D00FF"]),
    ("Rainbow 8X", ["#FF0033", "#FF6600", "#FFCC00", "#33FF00", "#00FFCC", "#0066FF", "#7700FF", "#FF00AA"]),
    ("Supernova 10X", ["#FFFFFF", "#FFEE00", "#FF6600", "#FF0044", "#CC00FF", "#3300FF", "#0099FF", "#00FFCC", "#33FF33", "#FFFFFF"]),
]
