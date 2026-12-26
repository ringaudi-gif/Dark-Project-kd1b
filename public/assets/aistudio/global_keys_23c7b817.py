"""Глобальный слушатель нажатий клавиш Linux (/dev/input/event*) для реактивной RGB-подсветки."""
import glob
import os
import select
import struct
import threading
from typing import Callable, Optional

# Linux input_event (64-bit: time_sec(8), time_usec(8), type(2), code(2), value(4) = 24 bytes)
EVENT_FORMAT = "llHHi"
EVENT_SIZE = struct.calcsize(EVENT_FORMAT)
EV_KEY = 0x01

# Linux KEY_* -> KD1B key.id
LINUX_KEYCODE_TO_ID = {
    1: "esc", 59: "f1", 60: "f2", 61: "f3", 62: "f4", 63: "f5", 64: "f6",
    65: "f7", 66: "f8", 67: "f9", 68: "f10", 87: "f11", 88: "f12",
    99: "prtsc", 70: "scrlk", 119: "pause",
    41: "grave", 2: "1", 3: "2", 4: "3", 5: "4", 6: "5", 7: "6", 8: "7",
    9: "8", 10: "9", 11: "0", 12: "minus", 13: "equal", 14: "backspace",
    110: "ins", 102: "home", 104: "pgup",
    69: "numlock", 98: "numdiv", 55: "nummul", 74: "numsub",
    15: "tab", 16: "q", 17: "w", 18: "e", 19: "r", 20: "t", 21: "y",
    22: "u", 23: "i", 24: "o", 25: "p", 26: "lbracket", 27: "rbracket",
    43: "backslash", 111: "del", 107: "end", 109: "pgdn",
    71: "num7", 72: "num8", 73: "num9", 78: "numadd",
    58: "caps", 30: "a", 31: "s", 32: "d", 33: "f", 34: "g", 35: "h",
    36: "j", 37: "k", 38: "l", 39: "semicolon", 40: "quote", 28: "enter",
    75: "num4", 76: "num5", 77: "num6",
    42: "lshift", 44: "z", 45: "x", 46: "c", 47: "v", 48: "b", 49: "n",
    50: "m", 51: "comma", 52: "period", 53: "slash", 54: "rshift",
    103: "up", 79: "num1", 80: "num2", 81: "num3", 96: "numenter",
    29: "lctrl", 125: "lwin", 56: "lalt", 57: "space", 100: "ralt",
    464: "fn", 127: "menu", 97: "rctrl",
    105: "left", 108: "down", 106: "right", 82: "num0", 83: "numdot",
}

class GlobalKeyMonitor:
    def __init__(self, on_key_event: Callable[[str, bool], None]) -> None:
        self._callback = on_key_event
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self.active_devices = 0

    def start(self) -> bool:
        fds = []
        for path in sorted(glob.glob("/dev/input/event*")):
            try:
                name_path = f"/sys/class/input/{os.path.basename(path)}/device/name"
                dev_name = ""
                if os.path.exists(name_path):
                    with open(name_path, "r", encoding="utf-8", errors="ignore") as nf:
                        dev_name = nf.read().strip().lower()
                if any(tag in dev_name for tag in ("keyboard", "turing", "195d", "gaming")):
                    fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
                    fds.append(fd)
            except OSError:
                continue

        if not fds:
            for path in sorted(glob.glob("/dev/input/event*")):
                try:
                    fd = os.open(path, os.O_RDONLY | os.O_NONBLOCK)
                    fds.append(fd)
                except OSError:
                    continue

        self.active_devices = len(fds)
        if not fds:
            return False

        self._stop_event.clear()
        self._thread = threading.Thread(target=self._loop, args=(fds,), daemon=True)
        self._thread.start()
        return True

    def _loop(self, fds) -> None:
        try:
            while not self._stop_event.is_set():
                rlist, _, _ = select.select(fds, [], [], 0.15)
                for fd in rlist:
                    try:
                        data = os.read(fd, EVENT_SIZE * 16)
                    except OSError:
                        continue
                    for offset in range(0, len(data) - EVENT_SIZE + 1, EVENT_SIZE):
                        _, _, ev_type, ev_code, ev_val = struct.unpack_from(EVENT_FORMAT, data, offset)
                        if ev_type == EV_KEY and ev_val in (0, 1):
                            kid = LINUX_KEYCODE_TO_ID.get(ev_code)
                            if kid:
                                self._callback(kid, ev_val == 1)
        finally:
            for fd in fds:
                try:
                    os.close(fd)
                except OSError:
                    pass

    def stop(self) -> None:
        self._stop_event.set()
