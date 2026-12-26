# [FIX] ID_TO_LOGIC_CODE от K20-104 не совпадает с матрицей KD1 rev2.
"""Трансляция клавиш, мультимедиа, мыши и макросов в USB HID Usage ID."""
import struct
from typing import Dict, List, Tuple
from .layout_data import KD1B_KEYS_BY_ID

KEY_TO_HID: Dict[str, int] = {
    "a": 0x04, "b": 0x05, "c": 0x06, "d": 0x07, "e": 0x08, "f": 0x09,
    "g": 0x0A, "h": 0x0B, "i": 0x0C, "j": 0x0D, "k": 0x0E, "l": 0x0F,
    "m": 0x10, "n": 0x11, "o": 0x12, "p": 0x13, "q": 0x14, "r": 0x15,
    "s": 0x16, "t": 0x17, "u": 0x18, "v": 0x19, "w": 0x1A, "x": 0x1B,
    "y": 0x1C, "z": 0x1D,
    "1": 0x1E, "2": 0x1F, "3": 0x20, "4": 0x21, "5": 0x22,
    "6": 0x23, "7": 0x24, "8": 0x25, "9": 0x26, "0": 0x27,
    "enter": 0x28, "return": 0x28, "esc": 0x29, "escape": 0x29,
    "backspace": 0x2A, "tab": 0x2B, "space": 0x2C,
    "minus": 0x2D, "-": 0x2D, "equal": 0x2E, "=": 0x2E,
    "lbracket": 0x2F, "[": 0x2F, "rbracket": 0x30, "]": 0x30,
    "backslash": 0x31, "\\": 0x31,
    "semicolon": 0x33, ";": 0x33, "quote": 0x34, "'": 0x34,
    "grave": 0x35, "`": 0x35, "comma": 0x36, ",": 0x36,
    "period": 0x37, ".": 0x37, "slash": 0x38, "/": 0x38,
    "caps": 0x39, "capslock": 0x39,
    "f1": 0x3A, "f2": 0x3B, "f3": 0x3C, "f4": 0x3D, "f5": 0x3E, "f6": 0x3F,
    "f7": 0x40, "f8": 0x41, "f9": 0x42, "f10": 0x43, "f11": 0x44, "f12": 0x45,
    "prtsc": 0x46, "printscreen": 0x46, "scrlk": 0x47, "scrolllock": 0x47,
    "pause": 0x48, "ins": 0x49, "insert": 0x49, "home": 0x4A,
    "pgup": 0x4B, "pageup": 0x4B, "del": 0x4C, "delete": 0x4C,
    "end": 0x4D, "pgdn": 0x4E, "pagedown": 0x4E,
    "right": 0x4F, "arrowright": 0x4F, "left": 0x50, "arrowleft": 0x50,
    "down": 0x51, "arrowdown": 0x51, "up": 0x52, "arrowup": 0x52,
    "numlock": 0x53, "numdiv": 0x54, "nummul": 0x55, "numsub": 0x56,
    "numadd": 0x57, "numenter": 0x58,
    "num1": 0x59, "num2": 0x5A, "num3": 0x5B, "num4": 0x5C, "num5": 0x5D,
    "num6": 0x5E, "num7": 0x5F, "num8": 0x60, "num9": 0x61, "num0": 0x62,
    "numdot": 0x63, "menu": 0x65,
    "lctrl": 0xE0, "ctrl": 0xE0, "lshift": 0xE1, "shift": 0xE1,
    "lalt": 0xE2, "alt": 0xE2, "lwin": 0xE3, "win": 0xE3,
    "rctrl": 0xE4, "rshift": 0xE5, "ralt": 0xE6, "fn": 0xF0,
}

SPECIAL_ACTIONS: Dict[str, Tuple[int, int]] = {
    "NONE": (0x00, 0x00),
    "VOL_MUTE": (0x03, 0xE2), "VOL_DOWN": (0x03, 0xEA), "VOL_UP": (0x03, 0xE9),
    "MEDIA_STOP": (0x03, 0xB7), "MEDIA_PLAY": (0x03, 0xCD),
    "MEDIA_NEXT": (0x03, 0xB5), "MEDIA_PREV": (0x03, 0xB6), "CALC": (0x03, 0x92),
    "MOUSE_LMB": (0x02, 0x01), "MOUSE_RMB": (0x02, 0x02), "MOUSE_MMB": (0x02, 0x04),
    "MOUSE_BACK": (0x02, 0x08), "MOUSE_FWD": (0x02, 0x10),
    "MOUSE_WHEEL_UP": (0x02, 0x20), "MOUSE_WHEEL_DOWN": (0x02, 0x21),
    "LED_TOGGLE": (0x04, 0x01), "LED_PLAY_PAUSE": (0x04, 0x02),
    "LED_GROUP_1_5": (0x04, 0x03), "LED_GROUP_6_10": (0x04, 0x04),
    "LED_BRI_UP": (0x04, 0x05), "LED_BRI_DOWN": (0x04, 0x06),
    "LED_SPD_UP": (0x04, 0x07), "LED_SPD_DOWN": (0x04, 0x08),
    "LED_REC_1": (0x04, 0x09), "LED_REC_2": (0x04, 0x0A), "LED_REC_3": (0x04, 0x0B),
    "WIN_LOCK": (0x04, 0x10),
    "MO_FN": (0x05, 0x01), "TG_GAMING": (0x05, 0x02), "DF_BASE": (0x05, 0x00),
}

def encode_action(action: Dict, macro_slot_map: Dict[str, int]) -> Tuple[int, int]:
    cat = action.get("category", "key")
    code = str(action.get("code", ""))
    label = str(action.get("label", ""))
    if cat == "disabled" or code == "NONE":
        return (0x00, 0x00)
    if cat == "macro":
        return (0x06, macro_slot_map.get(action.get("macroId", ""), 0) & 0x0F)
    if code in SPECIAL_ACTIONS:
        return SPECIAL_ACTIONS[code]
    norm = label.lower().strip()
    if norm in KEY_TO_HID:
        return (0x01, KEY_TO_HID[norm])
    norm_code = code.lower().replace("key", "").replace("digit", "").replace("qtkey_", "")
    if norm_code in KEY_TO_HID:
        return (0x01, KEY_TO_HID[norm_code])
    return (0x01, 0x04)

ID_TO_LOGIC_CODE: Dict[str, int] = {'a': 0, 'b': 1, 'c': 2, 'd': 3, 'e': 4, 'f': 5, 'g': 6, 'h': 7, 'i': 8, 'j': 9, 'k': 10, 'l': 11, 'm': 12, 'n': 13, 'o': 14, 'p': 15, 'q': 16, 'r': 17, 's': 18, 't': 19, 'u': 20, 'v': 21, 'w': 22, 'x': 23, 'y': 24, 'z': 25, '1': 26, '2': 27, '3': 28, '4': 29, '5': 30, '6': 31, '7': 32, '8': 33, '9': 34, '0': 35, 'enter': 36, 'esc': 37, 'backspace': 38, 'tab': 39, 'space': 40, 'minus': 41, 'equal': 42, 'lbracket': 43, 'rbracket': 44, 'backslash': 45, 'semicolon': 47, 'quote': 48, 'grave': 49, 'comma': 50, 'period': 51, 'slash': 52, 'caps': 53, 'f1': 54, 'f2': 55, 'f3': 56, 'f4': 57, 'f5': 58, 'f6': 59, 'f7': 60, 'f8': 61, 'f9': 62, 'f10': 63, 'f11': 64, 'f12': 65, 'prtsc': 66, 'scrlk': 67, 'pause': 68, 'ins': 69, 'home': 70, 'pgup': 71, 'del': 72, 'end': 73, 'pgdn': 74, 'right': 75, 'left': 76, 'down': 77, 'up': 78, 'numlock': 79, 'numdiv': 80, 'nummul': 81, 'numsub': 82, 'numadd': 83, 'numenter': 84, 'num1': 85, 'num2': 86, 'num3': 87, 'num4': 88, 'num5': 89, 'num6': 90, 'num7': 91, 'num8': 92, 'num9': 93, 'num0': 94, 'numdot': 95, 'menu': 97, 'lctrl': 100, 'lshift': 101, 'lalt': 102, 'lwin': 103, 'rctrl': 104, 'rshift': 105, 'ralt': 106, 'fn': 107}

def build_keymap_252(layer_map: Dict[str, Dict], swap_caps_fn: bool, macro_slot_map: Dict[str, int]) -> bytes:
    buf = bytearray(252)
    for kid, l_idx in ID_TO_LOGIC_CODE.items():
        if not (0 <= l_idx < 126):
            continue
        if kid == "fn" or (swap_caps_fn and kid == "caps"):
            buf[l_idx * 2] = 0x05
            buf[l_idx * 2 + 1] = 0x01
            continue
        hid = KEY_TO_HID.get(kid, 0x00)
        if hid:
            buf[l_idx * 2] = 0x01
            buf[l_idx * 2 + 1] = hid
    for kid, act in layer_map.items():
        l_idx = ID_TO_LOGIC_CODE.get(kid)
        if l_idx is not None and 0 <= l_idx < 126:
            atype, acode = encode_action(act, macro_slot_map)
            buf[l_idx * 2] = atype
            buf[l_idx * 2 + 1] = acode
    return bytes(buf)

def pack_macro_steps(steps: List[Dict]) -> bytes:
    out = bytearray()
    pending_delay = 15
    for step in steps:
        stype = step.get("type", "keydown")
        if stype == "delay":
            pending_delay = max(1, min(65535, int(step.get("delayMs", 15))))
            if out:
                out[-2] = (pending_delay >> 8) & 0xFF
                out[-1] = pending_delay & 0xFF
                pending_delay = 10
            continue
        if len(out) >= 240:
            break
        ev_code = 0x01 if stype == "keydown" else 0x02
        kname = str(step.get("label") or step.get("key") or "space").lower().strip()
        hid = KEY_TO_HID.get(kname, 0x2C)
        out.extend(struct.pack("BBBB", ev_code, hid, (pending_delay >> 8) & 0xFF, pending_delay & 0xFF))
        pending_delay = 10
    return bytes(out)
