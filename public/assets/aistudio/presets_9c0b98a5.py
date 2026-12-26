"""Заводские профили, макросы и сведения о прошивке Dark Project KD1b."""
import copy
from typing import Any, Dict, List
from .layout_data import KD1B_KEYS


def build_default_fn_layer() -> Dict[str, Dict[str, str]]:
    fn_map = {}
    for k in KD1B_KEYS:
        if k.default_fn:
            fn_map[k.id] = copy.deepcopy(k.default_fn)
    return fn_map


DEFAULT_CUSTOM_SLOTS: Dict[str, Dict[str, str]] = {
    "1": {
        "w": "#E11D48", "a": "#E11D48", "s": "#E11D48", "d": "#E11D48",
        "esc": "#F97316", "enter": "#F97316",
        "up": "#F97316", "down": "#F97316", "left": "#F97316", "right": "#F97316",
    },
    "2": {
        "1": "#10B981", "2": "#10B981", "3": "#10B981", "4": "#10B981",
        "q": "#3B82F6", "w": "#E11D48", "e": "#3B82F6", "r": "#F59E0B",
        "a": "#E11D48", "s": "#E11D48", "d": "#E11D48",
        "lshift": "#3B82F6", "lctrl": "#3B82F6", "space": "#3B82F6",
    },
    "3": {
        "numlock": "#06B6D4", "num7": "#06B6D4", "num8": "#06B6D4", "num9": "#06B6D4",
        "num4": "#06B6D4", "num5": "#06B6D4", "num6": "#06B6D4",
        "num1": "#06B6D4", "num2": "#06B6D4", "num3": "#06B6D4",
        "num0": "#06B6D4", "numenter": "#E11D48",
    },
}


def get_initial_profiles() -> List[Dict[str, Any]]:
    return [
        {
            "id": "profile-main",
            "name": "Основной (Brown)",
            "hw_slot": 0,
            "layers": {
                "base": {},
                "fn": build_default_fn_layer(),
                "gaming": {
                    "lwin": {"category": "disabled", "code": "NONE", "label": "Отключена"},
                    "caps": {"category": "key", "code": "Escape", "label": "Esc"},
                },
            },
            "lighting": {
                "mode": "wave",
                "primaryColor": "#E11D48",
                "secondaryColor": "#F97316",
                "brightness": 85,
                "speed": 55,
                "paused": False,
                "direction": "ltr",
                "perKeyColors": copy.deepcopy(DEFAULT_CUSTOM_SLOTS["1"]),
                "customSlot": 1,
                "customSlots": copy.deepcopy(DEFAULT_CUSTOM_SLOTS),
                "sideLedEnabled": True,
                "sleepMinutes": 5,
            },
            "hardware": {
                "pollingRate": 1000,
                "debounceMs": 4,
                "switchType": "brown",
                "winKeyLocked": False,
                "nkroEnabled": True,
                "swapCapsFn": False,
                "gamingDisableAltTab": True,
                "showRuLegends": True,
            },
        },
        {
            "id": "profile-fps",
            "name": "FPS / Шутеры",
            "hw_slot": 1,
            "layers": {
                "base": {
                    "lwin": {"category": "disabled", "code": "NONE", "label": "Отключена"},
                    "q": {
                        "category": "macro",
                        "code": "MACRO_macro-quick-switch",
                        "label": "Свап оружия",
                        "macroId": "macro-quick-switch",
                    },
                },
                "fn": build_default_fn_layer(),
                "gaming": {
                    "lwin": {"category": "disabled", "code": "NONE", "label": "Отключена"},
                },
            },
            "lighting": {
                "mode": "custom",
                "primaryColor": "#E11D48",
                "secondaryColor": "#10B981",
                "brightness": 95,
                "speed": 70,
                "paused": False,
                "direction": "ltr",
                "perKeyColors": copy.deepcopy(DEFAULT_CUSTOM_SLOTS["2"]),
                "customSlot": 2,
                "customSlots": copy.deepcopy(DEFAULT_CUSTOM_SLOTS),
                "sideLedEnabled": True,
                "sleepMinutes": 15,
            },
            "hardware": {
                "pollingRate": 1000,
                "debounceMs": 2,
                "switchType": "brown",
                "winKeyLocked": True,
                "nkroEnabled": True,
                "swapCapsFn": False,
                "gamingDisableAltTab": True,
                "showRuLegends": False,
            },
        },
        {
            "id": "profile-work",
            "name": "Работа и Numpad",
            "hw_slot": 2,
            "layers": {
                "base": {
                    "caps": {"category": "layer", "code": "MO_FN", "label": "Удерживать Fn"},
                },
                "fn": {
                    **build_default_fn_layer(),
                    "h": {"category": "key", "code": "ArrowLeft", "label": "←"},
                    "j": {"category": "key", "code": "ArrowDown", "label": "↓"},
                    "k": {"category": "key", "code": "ArrowUp", "label": "↑"},
                    "l": {"category": "key", "code": "ArrowRight", "label": "→"},
                },
                "gaming": {},
            },
            "lighting": {
                "mode": "static",
                "primaryColor": "#F1F5F9",
                "secondaryColor": "#64748B",
                "brightness": 60,
                "speed": 40,
                "paused": False,
                "direction": "ltr",
                "perKeyColors": copy.deepcopy(DEFAULT_CUSTOM_SLOTS["3"]),
                "customSlot": 3,
                "customSlots": copy.deepcopy(DEFAULT_CUSTOM_SLOTS),
                "sideLedEnabled": False,
                "sleepMinutes": 5,
            },
            "hardware": {
                "pollingRate": 1000,
                "debounceMs": 5,
                "switchType": "blue",
                "winKeyLocked": False,
                "nkroEnabled": True,
                "swapCapsFn": True,
                "gamingDisableAltTab": False,
                "showRuLegends": True,
            },
        },
    ]


def get_initial_macros() -> List[Dict[str, Any]]:
    return [
        {
            "id": "macro-quick-switch",
            "name": "Свап оружия (3→1)",
            "repeatMode": "once",
            "steps": [
                {"id": "s1", "type": "keydown", "key": "3", "label": "3"},
                {"id": "s2", "type": "delay", "label": "Пауза", "delayMs": 25},
                {"id": "s3", "type": "keyup", "key": "3", "label": "3"},
                {"id": "s4", "type": "delay", "label": "Пауза", "delayMs": 45},
                {"id": "s5", "type": "keydown", "key": "1", "label": "1"},
                {"id": "s6", "type": "delay", "label": "Пауза", "delayMs": 25},
                {"id": "s7", "type": "keyup", "key": "1", "label": "1"},
            ],
        },
        {
            "id": "macro-screenshot",
            "name": "Скриншот области",
            "repeatMode": "once",
            "steps": [
                {"id": "m1", "type": "keydown", "key": "Win", "label": "Win"},
                {"id": "m2", "type": "keydown", "key": "Shift", "label": "Shift"},
                {"id": "m3", "type": "keydown", "key": "S", "label": "S"},
                {"id": "m4", "type": "delay", "label": "Пауза", "delayMs": 30},
                {"id": "m5", "type": "keyup", "key": "S", "label": "S"},
                {"id": "m6", "type": "keyup", "key": "Shift", "label": "Shift"},
                {"id": "m7", "type": "keyup", "key": "Win", "label": "Win"},
            ],
        },
        {
            "id": "macro-bunnyhop",
            "name": "Прыжок по удержанию",
            "repeatMode": "hold",
            "steps": [
                {"id": "b1", "type": "keydown", "key": "Space", "label": "Space"},
                {"id": "b2", "type": "delay", "label": "Пауза", "delayMs": 18},
                {"id": "b3", "type": "keyup", "key": "Space", "label": "Space"},
                {"id": "b4", "type": "delay", "label": "Пауза", "delayMs": 18},
            ],
        },
    ]


KD1B_FIRMWARE = {
    "currentVersion": "21.35",
    "latestVersion": "21.42",
    "bootloaderVersion": "BL-2.1",
    "mcuName": "iONE Turing (195d:2061)",
    "releaseDate": "24.12.2026",
    "changelog": [
        "Снижена задержка опроса USB 1000 Гц до стабильных 1.0 мс при активных эффектах Ripple RGB.",
        "Улучшена калибровка оптических свитчей Gateron (Brown / Blue / Red / Yellow / Silver).",
        "Исправлено сохранение 3 пользовательских эффектов (Fn + F10/F11/F12) в памяти клавиатуры.",
        "Добавлена плавная регулировка 21 уровня яркости (Fn + «+» / «-») и 10 уровней скорости (Fn + ↑ / ↓).",
    ],
}
