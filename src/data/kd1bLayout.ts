import { GateronSwitchType, KD1BKeyDef, KeyAction } from '../types/keyboard';

export const KD1B_SPECS = {
  dimensions: '443 × 143 × 38 мм',
  weight: '1370 г',
  cableLength: '1.75 м',
  pollingRate: '1000 Гц',
  voltage: '5 В',
  controller: 'iONE Turing (0x195D:0x2061)',
  interfaceNum: 2,
  layout: 'ANSI Full-Size (104 клавиши)',
  hotswap: 'Hot-Swap Gateron Optical (100 млн нажатий)',
  manualUrl: '/assets/aistudio/klaviatura-dark-project-kd1b-gateron-blue_instrukcia_9d4f91ba.pdf',
};

export const SWITCH_CATALOG: Record<
  GateronSwitchType,
  {
    name: string;
    type: string;
    force: string;
    travel: string;
    sound: string;
    colorHex: string;
  }
> = {
  brown: {
    name: 'Gateron Optical Brown',
    type: 'Тактильные (Tactile)',
    force: '45 г',
    travel: '4.0 мм',
    sound: 'Умеренный (++)',
    colorHex: '#92400E',
  },
  blue: {
    name: 'Gateron Optical Blue',
    type: 'Тактильные со щелчком (Clicky)',
    force: '55 г',
    travel: '4.0 мм',
    sound: 'Громкий (+++)',
    colorHex: '#2563EB',
  },
  red: {
    name: 'Gateron Optical Red',
    type: 'Линейные (Linear)',
    force: '45 г',
    travel: '4.0 мм',
    sound: 'Тихий (++)',
    colorHex: '#DC2626',
  },
  yellow: {
    name: 'Gateron Optical Yellow',
    type: 'Линейные быстрые (Linear)',
    force: '35 г',
    travel: '3.2 мм',
    sound: 'Тихий (++)',
    colorHex: '#EAB308',
  },
  silver: {
    name: 'Gateron Optical Silver',
    type: 'Линейные укороченные (Linear)',
    force: '45 г',
    travel: '3.2 мм',
    sound: 'Тихий (++)',
    colorHex: '#94A3B8',
  },
  white: {
    name: 'Gateron Optical White',
    type: 'Линейные лёгкие (Linear)',
    force: '35 г',
    travel: '4.0 мм',
    sound: 'Тихий (++)',
    colorHex: '#E2E8F0',
  },
  black: {
    name: 'Gateron Optical Black',
    type: 'Линейные тяжёлые (Linear)',
    force: '60 г',
    travel: '4.0 мм',
    sound: 'Тихий (++)',
    colorHex: '#334155',
  },
};

// Exact 126-element iONE Turing matrix from rust-core / layout_data.py
export const MATRIX_LED_CODE: string[] = [
  '', '', 'tab', 'caps', 'lshift', 'lctrl', 'esc', 'n1', 'q', 'a', 'tab', 'win',
  'f1', 'n2', 'w', 's', 'z', 'lalt', 'f2', 'n3', 'e', 'd', 'x', '',
  'f3', 'n4', 'r', 'f', 'c', '', 'f4', 'n5', 't', 'g', 'v', 'space',
  'f5', 'n6', 'y', 'h', 'b', '', 'f6', 'n7', 'u', 'j', 'n', '',
  'f7', 'n8', 'i', 'k', 'm', 'ralt', 'f8', 'n9', 'o', 'l', 'comma', 'fn',
  'f9', 'n0', 'p', 'sem', 'dot', 'book', 'f10', 'minus', 'lqu', 'quo', 'qmark', '',
  'f11', 'plus', 'rqu', '', '', 'rctrl', 'f12', 'bksp', 'k29', 'enter', 'rshift', '',
  'print', 'insert', 'delete', '', '', 'left', 'scroll', 'home', 'end', '', 'up', 'down',
  'pause', 'pup', 'pdown', '', '', 'right', '', 'numlock', 'num7', 'num4', 'num1', 'num0',
  '', 'numdivide', 'num8', 'num5', 'num2', 'num0', '', 'nummulti', 'num9', 'num6', 'num3', 'numdot',
  '', 'numminus', 'numplus', '', 'numenter', '',
];

const KEY_TO_MATRIX_NAME: Record<string, string> = {
  esc: 'esc', f1: 'f1', f2: 'f2', f3: 'f3', f4: 'f4',
  f5: 'f5', f6: 'f6', f7: 'f7', f8: 'f8', f9: 'f9',
  f10: 'f10', f11: 'f11', f12: 'f12', prtsc: 'print',
  scrlk: 'scroll', pause: 'pause',
  grave: 'esc', '1': 'n1', '2': 'n2', '3': 'n3', '4': 'n4', '5': 'n5',
  '6': 'n6', '7': 'n7', '8': 'n8', '9': 'n9', '0': 'n0',
  minus: 'minus', equal: 'plus', backspace: 'bksp',
  ins: 'insert', home: 'home', pgup: 'pup',
  numlock: 'numlock', numdiv: 'numdivide', nummul: 'nummulti', numsub: 'numminus',
  tab: 'tab', q: 'q', w: 'w', e: 'e', r: 'r', t: 't',
  y: 'y', u: 'u', i: 'i', o: 'o', p: 'p',
  lbracket: 'lqu', rbracket: 'rqu', backslash: 'k29',
  del: 'delete', end: 'end', pgdn: 'pdown',
  num7: 'num7', num8: 'num8', num9: 'num9', numadd: 'numplus',
  caps: 'caps', a: 'a', s: 's', d: 'd', f: 'f', g: 'g',
  h: 'h', j: 'j', k: 'k', l: 'l', semicolon: 'sem', quote: 'quo',
  enter: 'enter', num4: 'num4', num5: 'num5', num6: 'num6',
  lshift: 'lshift', z: 'z', x: 'x', c: 'c', v: 'v', b: 'b',
  n: 'n', m: 'm', comma: 'comma', period: 'dot', slash: 'qmark',
  rshift: 'rshift', up: 'up', num1: 'num1', num2: 'num2', num3: 'num3',
  numenter: 'numenter',
  lctrl: 'lctrl', lwin: 'win', lalt: 'lalt', space: 'space',
  ralt: 'ralt', fn: 'fn', menu: 'book', rctrl: 'rctrl',
  left: 'left', down: 'down', right: 'right', num0: 'num0', numdot: 'numdot',
};

type RawKeyInput = Omit<KD1BKeyDef, 'matrixIndices'>;

const RAW_KD1B_KEYS: RawKeyInput[] = [
  // Row 0: Function Row (y = 0)
  { id: 'esc', row: 0, x: 0, y: 0, w: 1, label: 'Esc', browserCode: 'Escape', hidUsage: 0x29, group: 'accent' },
  { id: 'f1', row: 0, x: 2, y: 0, w: 1, label: 'F1', browserCode: 'F1', hidUsage: 0x3a, group: 'fkey', defaultFn: { category: 'media', code: 'VOL_MUTE', label: 'Без звука' } },
  { id: 'f2', row: 0, x: 3, y: 0, w: 1, label: 'F2', browserCode: 'F2', hidUsage: 0x3b, group: 'fkey', defaultFn: { category: 'media', code: 'VOL_DOWN', label: 'Громкость -' } },
  { id: 'f3', row: 0, x: 4, y: 0, w: 1, label: 'F3', browserCode: 'F3', hidUsage: 0x3c, group: 'fkey', defaultFn: { category: 'media', code: 'VOL_UP', label: 'Громкость +' } },
  { id: 'f4', row: 0, x: 5, y: 0, w: 1, label: 'F4', browserCode: 'F4', hidUsage: 0x3d, group: 'fkey', defaultFn: { category: 'media', code: 'MEDIA_STOP', label: 'Стоп' } },
  { id: 'f5', row: 0, x: 6.5, y: 0, w: 1, label: 'F5', browserCode: 'F5', hidUsage: 0x3e, group: 'fkey', defaultFn: { category: 'system', code: 'LED_GROUP_1_5', label: 'RGB 1–5' } },
  { id: 'f6', row: 0, x: 7.5, y: 0, w: 1, label: 'F6', browserCode: 'F6', hidUsage: 0x3f, group: 'fkey', defaultFn: { category: 'system', code: 'LED_GROUP_6_10', label: 'RGB 6–10' } },
  { id: 'f7', row: 0, x: 8.5, y: 0, w: 1, label: 'F7', browserCode: 'F7', hidUsage: 0x40, group: 'fkey', defaultFn: { category: 'system', code: 'LED_PLAY_PAUSE', label: 'Пауза RGB' } },
  { id: 'f8', row: 0, x: 9.5, y: 0, w: 1, label: 'F8', browserCode: 'F8', hidUsage: 0x41, group: 'fkey', defaultFn: { category: 'system', code: 'LED_TOGGLE', label: 'RGB Вкл/Выкл' } },
  { id: 'f9', row: 0, x: 11, y: 0, w: 1, label: 'F9', browserCode: 'F9', hidUsage: 0x42, group: 'fkey', defaultFn: { category: 'system', code: 'LED_CURRENT', label: 'Текущий RGB' } },
  { id: 'f10', row: 0, x: 12, y: 0, w: 1, label: 'F10', browserCode: 'F10', hidUsage: 0x43, group: 'fkey', defaultFn: { category: 'system', code: 'LED_REC_1', label: 'Эффект 1' } },
  { id: 'f11', row: 0, x: 13, y: 0, w: 1, label: 'F11', browserCode: 'F11', hidUsage: 0x44, group: 'fkey', defaultFn: { category: 'system', code: 'LED_REC_2', label: 'Эффект 2' } },
  { id: 'f12', row: 0, x: 14, y: 0, w: 1, label: 'F12', browserCode: 'F12', hidUsage: 0x45, group: 'fkey', defaultFn: { category: 'system', code: 'LED_REC_3', label: 'Эффект 3' } },
  { id: 'prtsc', row: 0, x: 15.5, y: 0, w: 1, label: 'PrtSc', browserCode: 'PrintScreen', hidUsage: 0x46, group: 'nav' },
  { id: 'scrlk', row: 0, x: 16.5, y: 0, w: 1, label: 'ScrLk', browserCode: 'ScrollLock', hidUsage: 0x47, group: 'nav' },
  { id: 'pause', row: 0, x: 17.5, y: 0, w: 1, label: 'Pause', browserCode: 'Pause', hidUsage: 0x48, group: 'nav' },

  // Row 1: Number Row (y = 1.35)
  { id: 'grave', row: 1, x: 0, y: 1.35, w: 1, label: '`', subLabel: '~', ruLabel: 'Ё', browserCode: 'Backquote', hidUsage: 0x35, group: 'num' },
  { id: '1', row: 1, x: 1, y: 1.35, w: 1, label: '1', subLabel: '!', browserCode: 'Digit1', hidUsage: 0x1e, group: 'num' },
  { id: '2', row: 1, x: 2, y: 1.35, w: 1, label: '2', subLabel: '@', browserCode: 'Digit2', hidUsage: 0x1f, group: 'num' },
  { id: '3', row: 1, x: 3, y: 1.35, w: 1, label: '3', subLabel: '#', browserCode: 'Digit3', hidUsage: 0x20, group: 'num' },
  { id: '4', row: 1, x: 4, y: 1.35, w: 1, label: '4', subLabel: '$', browserCode: 'Digit4', hidUsage: 0x21, group: 'num' },
  { id: '5', row: 1, x: 5, y: 1.35, w: 1, label: '5', subLabel: '%', browserCode: 'Digit5', hidUsage: 0x22, group: 'num' },
  { id: '6', row: 1, x: 6, y: 1.35, w: 1, label: '6', subLabel: '^', browserCode: 'Digit6', hidUsage: 0x23, group: 'num' },
  { id: '7', row: 1, x: 7, y: 1.35, w: 1, label: '7', subLabel: '&', browserCode: 'Digit7', hidUsage: 0x24, group: 'num' },
  { id: '8', row: 1, x: 8, y: 1.35, w: 1, label: '8', subLabel: '*', browserCode: 'Digit8', hidUsage: 0x25, group: 'num' },
  { id: '9', row: 1, x: 9, y: 1.35, w: 1, label: '9', subLabel: '(', browserCode: 'Digit9', hidUsage: 0x26, group: 'num' },
  { id: '0', row: 1, x: 10, y: 1.35, w: 1, label: '0', subLabel: ')', browserCode: 'Digit0', hidUsage: 0x27, group: 'num' },
  { id: 'minus', row: 1, x: 11, y: 1.35, w: 1, label: '-', subLabel: '_', browserCode: 'Minus', hidUsage: 0x2d, group: 'num', defaultFn: { category: 'system', code: 'LED_BRI_DOWN', label: 'Яркость -' } },
  { id: 'equal', row: 1, x: 12, y: 1.35, w: 1, label: '=', subLabel: '+', browserCode: 'Equal', hidUsage: 0x2e, group: 'num', defaultFn: { category: 'system', code: 'LED_BRI_UP', label: 'Яркость +' } },
  { id: 'backspace', row: 1, x: 13, y: 1.35, w: 2, label: 'Backspace', browserCode: 'Backspace', hidUsage: 0x2a, group: 'mod' },
  { id: 'ins', row: 1, x: 15.5, y: 1.35, w: 1, label: 'Ins', browserCode: 'Insert', hidUsage: 0x49, group: 'nav' },
  { id: 'home', row: 1, x: 16.5, y: 1.35, w: 1, label: 'Home', browserCode: 'Home', hidUsage: 0x4a, group: 'nav' },
  { id: 'pgup', row: 1, x: 17.5, y: 1.35, w: 1, label: 'PgUp', browserCode: 'PageUp', hidUsage: 0x4b, group: 'nav' },
  { id: 'numlock', row: 1, x: 19, y: 1.35, w: 1, label: 'Num', browserCode: 'NumLock', hidUsage: 0x53, group: 'numpad' },
  { id: 'numdiv', row: 1, x: 20, y: 1.35, w: 1, label: '/', browserCode: 'NumpadDivide', hidUsage: 0x54, group: 'numpad' },
  { id: 'nummul', row: 1, x: 21, y: 1.35, w: 1, label: '*', browserCode: 'NumpadMultiply', hidUsage: 0x55, group: 'numpad' },
  { id: 'numsub', row: 1, x: 22, y: 1.35, w: 1, label: '-', browserCode: 'NumpadSubtract', hidUsage: 0x56, group: 'numpad' },

  // Row 2: QWERTY (y = 2.35)
  { id: 'tab', row: 2, x: 0, y: 2.35, w: 1.5, label: 'Tab', browserCode: 'Tab', hidUsage: 0x2b, group: 'mod' },
  { id: 'q', row: 2, x: 1.5, y: 2.35, w: 1, label: 'Q', ruLabel: 'Й', browserCode: 'KeyQ', hidUsage: 0x14, group: 'alpha' },
  { id: 'w', row: 2, x: 2.5, y: 2.35, w: 1, label: 'W', ruLabel: 'Ц', browserCode: 'KeyW', hidUsage: 0x1a, group: 'alpha' },
  { id: 'e', row: 2, x: 3.5, y: 2.35, w: 1, label: 'E', ruLabel: 'У', browserCode: 'KeyE', hidUsage: 0x08, group: 'alpha' },
  { id: 'r', row: 2, x: 4.5, y: 2.35, w: 1, label: 'R', ruLabel: 'К', browserCode: 'KeyR', hidUsage: 0x15, group: 'alpha' },
  { id: 't', row: 2, x: 5.5, y: 2.35, w: 1, label: 'T', ruLabel: 'Е', browserCode: 'KeyT', hidUsage: 0x17, group: 'alpha' },
  { id: 'y', row: 2, x: 6.5, y: 2.35, w: 1, label: 'Y', ruLabel: 'Н', browserCode: 'KeyY', hidUsage: 0x1c, group: 'alpha' },
  { id: 'u', row: 2, x: 7.5, y: 2.35, w: 1, label: 'U', ruLabel: 'Г', browserCode: 'KeyU', hidUsage: 0x18, group: 'alpha' },
  { id: 'i', row: 2, x: 8.5, y: 2.35, w: 1, label: 'I', ruLabel: 'Ш', browserCode: 'KeyI', hidUsage: 0x0c, group: 'alpha' },
  { id: 'o', row: 2, x: 9.5, y: 2.35, w: 1, label: 'O', ruLabel: 'Щ', browserCode: 'KeyO', hidUsage: 0x12, group: 'alpha' },
  { id: 'p', row: 2, x: 10.5, y: 2.35, w: 1, label: 'P', ruLabel: 'З', browserCode: 'KeyP', hidUsage: 0x13, group: 'alpha' },
  { id: 'lbracket', row: 2, x: 11.5, y: 2.35, w: 1, label: '[', subLabel: '{', ruLabel: 'Х', browserCode: 'BracketLeft', hidUsage: 0x2f, group: 'alpha' },
  { id: 'rbracket', row: 2, x: 12.5, y: 2.35, w: 1, label: ']', subLabel: '}', ruLabel: 'Ъ', browserCode: 'BracketRight', hidUsage: 0x30, group: 'alpha' },
  { id: 'backslash', row: 2, x: 13.5, y: 2.35, w: 1.5, label: '\\', subLabel: '|', browserCode: 'Backslash', hidUsage: 0x31, group: 'mod' },
  { id: 'del', row: 2, x: 15.5, y: 2.35, w: 1, label: 'Del', browserCode: 'Delete', hidUsage: 0x4c, group: 'nav' },
  { id: 'end', row: 2, x: 16.5, y: 2.35, w: 1, label: 'End', browserCode: 'End', hidUsage: 0x4d, group: 'nav' },
  { id: 'pgdn', row: 2, x: 17.5, y: 2.35, w: 1, label: 'PgDn', browserCode: 'PageDown', hidUsage: 0x4e, group: 'nav' },
  { id: 'num7', row: 2, x: 19, y: 2.35, w: 1, label: '7', subLabel: 'Home', browserCode: 'Numpad7', hidUsage: 0x5f, group: 'numpad' },
  { id: 'num8', row: 2, x: 20, y: 2.35, w: 1, label: '8', subLabel: '↑', browserCode: 'Numpad8', hidUsage: 0x60, group: 'numpad' },
  { id: 'num9', row: 2, x: 21, y: 2.35, w: 1, label: '9', subLabel: 'PgUp', browserCode: 'Numpad9', hidUsage: 0x61, group: 'numpad' },
  { id: 'numadd', row: 2, x: 22, y: 2.35, w: 1, h: 2, label: '+', browserCode: 'NumpadAdd', hidUsage: 0x57, group: 'numpad' },

  // Row 3: ASDF (y = 3.35)
  { id: 'caps', row: 3, x: 0, y: 3.35, w: 1.75, label: 'Caps', browserCode: 'CapsLock', hidUsage: 0x39, group: 'mod' },
  { id: 'a', row: 3, x: 1.75, y: 3.35, w: 1, label: 'A', ruLabel: 'Ф', browserCode: 'KeyA', hidUsage: 0x04, group: 'alpha' },
  { id: 's', row: 3, x: 2.75, y: 3.35, w: 1, label: 'S', ruLabel: 'Ы', browserCode: 'KeyS', hidUsage: 0x16, group: 'alpha' },
  { id: 'd', row: 3, x: 3.75, y: 3.35, w: 1, label: 'D', ruLabel: 'В', browserCode: 'KeyD', hidUsage: 0x07, group: 'alpha' },
  { id: 'f', row: 3, x: 4.75, y: 3.35, w: 1, label: 'F', ruLabel: 'А', browserCode: 'KeyF', hidUsage: 0x09, group: 'alpha' },
  { id: 'g', row: 3, x: 5.75, y: 3.35, w: 1, label: 'G', ruLabel: 'П', browserCode: 'KeyG', hidUsage: 0x0a, group: 'alpha' },
  { id: 'h', row: 3, x: 6.75, y: 3.35, w: 1, label: 'H', ruLabel: 'Р', browserCode: 'KeyH', hidUsage: 0x0b, group: 'alpha' },
  { id: 'j', row: 3, x: 7.75, y: 3.35, w: 1, label: 'J', ruLabel: 'О', browserCode: 'KeyJ', hidUsage: 0x0d, group: 'alpha' },
  { id: 'k', row: 3, x: 8.75, y: 3.35, w: 1, label: 'K', ruLabel: 'Л', browserCode: 'KeyK', hidUsage: 0x0e, group: 'alpha' },
  { id: 'l', row: 3, x: 9.75, y: 3.35, w: 1, label: 'L', ruLabel: 'Д', browserCode: 'KeyL', hidUsage: 0x0f, group: 'alpha' },
  { id: 'semicolon', row: 3, x: 10.75, y: 3.35, w: 1, label: ';', subLabel: ':', ruLabel: 'Ж', browserCode: 'Semicolon', hidUsage: 0x33, group: 'alpha' },
  { id: 'quote', row: 3, x: 11.75, y: 3.35, w: 1, label: '\'', subLabel: '"', ruLabel: 'Э', browserCode: 'Quote', hidUsage: 0x34, group: 'alpha' },
  { id: 'enter', row: 3, x: 12.75, y: 3.35, w: 2.25, label: 'Enter', browserCode: 'Enter', hidUsage: 0x28, group: 'accent' },
  { id: 'num4', row: 3, x: 19, y: 3.35, w: 1, label: '4', subLabel: '←', browserCode: 'Numpad4', hidUsage: 0x5c, group: 'numpad' },
  { id: 'num5', row: 3, x: 20, y: 3.35, w: 1, label: '5', browserCode: 'Numpad5', hidUsage: 0x5d, group: 'numpad' },
  { id: 'num6', row: 3, x: 21, y: 3.35, w: 1, label: '6', subLabel: '→', browserCode: 'Numpad6', hidUsage: 0x5e, group: 'numpad' },

  // Row 4: ZXCV (y = 4.35)
  { id: 'lshift', row: 4, x: 0, y: 4.35, w: 2.25, label: 'Shift', browserCode: 'ShiftLeft', hidUsage: 0xe1, group: 'mod' },
  { id: 'z', row: 4, x: 2.25, y: 4.35, w: 1, label: 'Z', ruLabel: 'Я', browserCode: 'KeyZ', hidUsage: 0x1d, group: 'alpha' },
  { id: 'x', row: 4, x: 3.25, y: 4.35, w: 1, label: 'X', ruLabel: 'Ч', browserCode: 'KeyX', hidUsage: 0x1b, group: 'alpha' },
  { id: 'c', row: 4, x: 4.25, y: 4.35, w: 1, label: 'C', ruLabel: 'С', browserCode: 'KeyC', hidUsage: 0x06, group: 'alpha' },
  { id: 'v', row: 4, x: 5.25, y: 4.35, w: 1, label: 'V', ruLabel: 'М', browserCode: 'KeyV', hidUsage: 0x19, group: 'alpha' },
  { id: 'b', row: 4, x: 6.25, y: 4.35, w: 1, label: 'B', ruLabel: 'И', browserCode: 'KeyB', hidUsage: 0x05, group: 'alpha' },
  { id: 'n', row: 4, x: 7.25, y: 4.35, w: 1, label: 'N', ruLabel: 'Т', browserCode: 'KeyN', hidUsage: 0x11, group: 'alpha' },
  { id: 'm', row: 4, x: 8.25, y: 4.35, w: 1, label: 'M', ruLabel: 'Ь', browserCode: 'KeyM', hidUsage: 0x10, group: 'alpha' },
  { id: 'comma', row: 4, x: 9.25, y: 4.35, w: 1, label: ',', subLabel: '<', ruLabel: 'Б', browserCode: 'Comma', hidUsage: 0x36, group: 'alpha' },
  { id: 'period', row: 4, x: 10.25, y: 4.35, w: 1, label: '.', subLabel: '>', ruLabel: 'Ю', browserCode: 'Period', hidUsage: 0x37, group: 'alpha' },
  { id: 'slash', row: 4, x: 11.25, y: 4.35, w: 1, label: '/', subLabel: '?', browserCode: 'Slash', hidUsage: 0x38, group: 'alpha' },
  { id: 'rshift', row: 4, x: 12.25, y: 4.35, w: 2.75, label: 'Shift', browserCode: 'ShiftRight', hidUsage: 0xe5, group: 'mod' },
  { id: 'up', row: 4, x: 16.5, y: 4.35, w: 1, label: '↑', browserCode: 'ArrowUp', hidUsage: 0x52, group: 'nav', defaultFn: { category: 'system', code: 'LED_SPD_UP', label: 'Скорость +' } },
  { id: 'num1', row: 4, x: 19, y: 4.35, w: 1, label: '1', subLabel: 'End', browserCode: 'Numpad1', hidUsage: 0x59, group: 'numpad' },
  { id: 'num2', row: 4, x: 20, y: 4.35, w: 1, label: '2', subLabel: '↓', browserCode: 'Numpad2', hidUsage: 0x5a, group: 'numpad' },
  { id: 'num3', row: 4, x: 21, y: 4.35, w: 1, label: '3', subLabel: 'PgDn', browserCode: 'Numpad3', hidUsage: 0x5b, group: 'numpad' },
  { id: 'numenter', row: 4, x: 22, y: 4.35, w: 1, h: 2, label: 'Enter', browserCode: 'NumpadEnter', hidUsage: 0x58, group: 'numpad' },

  // Row 5: Bottom Row (y = 5.35)
  { id: 'lctrl', row: 5, x: 0, y: 5.35, w: 1.25, label: 'Ctrl', browserCode: 'ControlLeft', hidUsage: 0xe0, group: 'mod' },
  { id: 'lwin', row: 5, x: 1.25, y: 5.35, w: 1.25, label: 'Win', browserCode: 'MetaLeft', hidUsage: 0xe3, group: 'mod', defaultFn: { category: 'system', code: 'WIN_LOCK', label: 'Блок. Win' } },
  { id: 'lalt', row: 5, x: 2.5, y: 5.35, w: 1.25, label: 'Alt', browserCode: 'AltLeft', hidUsage: 0xe2, group: 'mod' },
  { id: 'space', row: 5, x: 3.75, y: 5.35, w: 6.25, label: 'Space', browserCode: 'Space', hidUsage: 0x2c, group: 'alpha' },
  { id: 'ralt', row: 5, x: 10, y: 5.35, w: 1.25, label: 'Alt', browserCode: 'AltRight', hidUsage: 0xe6, group: 'mod' },
  { id: 'fn', row: 5, x: 11.25, y: 5.35, w: 1.25, label: 'Fn', browserCode: 'ContextMenu', hidUsage: 0xf0, group: 'accent' },
  { id: 'menu', row: 5, x: 12.5, y: 5.35, w: 1.25, label: 'Menu', browserCode: 'Apps', hidUsage: 0x65, group: 'mod' },
  { id: 'rctrl', row: 5, x: 13.75, y: 5.35, w: 1.25, label: 'Ctrl', browserCode: 'ControlRight', hidUsage: 0xe4, group: 'mod' },
  { id: 'left', row: 5, x: 15.5, y: 5.35, w: 1, label: '←', browserCode: 'ArrowLeft', hidUsage: 0x50, group: 'nav' },
  { id: 'down', row: 5, x: 16.5, y: 5.35, w: 1, label: '↓', browserCode: 'ArrowDown', hidUsage: 0x51, group: 'nav', defaultFn: { category: 'system', code: 'LED_SPD_DOWN', label: 'Скорость -' } },
  { id: 'right', row: 5, x: 17.5, y: 5.35, w: 1, label: '→', browserCode: 'ArrowRight', hidUsage: 0x4f, group: 'nav' },
  { id: 'num0', row: 5, x: 19, y: 5.35, w: 2, label: '0', subLabel: 'Ins', browserCode: 'Numpad0', hidUsage: 0x62, group: 'numpad' },
  { id: 'numdot', row: 5, x: 21, y: 5.35, w: 1, label: '.', subLabel: 'Del', browserCode: 'NumpadDecimal', hidUsage: 0x63, group: 'numpad' },
];

export const KD1B_KEYS: KD1BKeyDef[] = RAW_KD1B_KEYS.map((k) => {
  const mName = KEY_TO_MATRIX_NAME[k.id] || '';
  const indices: number[] = [];
  if (mName) {
    MATRIX_LED_CODE.forEach((code, idx) => {
      if (code === mName) indices.push(idx);
    });
  }
  return { ...k, matrixIndices: indices };
});

export const ACTION_CATALOG: {
  title: string;
  filterGroup: 'fkey' | 'media' | 'mouse' | 'lighting' | 'layer';
  category: KeyAction['category'];
  items: KeyAction[];
}[] = [
  {
    title: 'Клавиши F1–F12 и навигация',
    filterGroup: 'fkey',
    category: 'key',
    items: [
      { category: 'key', code: 'F1', label: 'F1' },
      { category: 'key', code: 'F2', label: 'F2' },
      { category: 'key', code: 'F3', label: 'F3' },
      { category: 'key', code: 'F4', label: 'F4' },
      { category: 'key', code: 'F5', label: 'F5' },
      { category: 'key', code: 'F6', label: 'F6' },
      { category: 'key', code: 'F7', label: 'F7' },
      { category: 'key', code: 'F8', label: 'F8' },
      { category: 'key', code: 'F9', label: 'F9' },
      { category: 'key', code: 'F10', label: 'F10' },
      { category: 'key', code: 'F11', label: 'F11' },
      { category: 'key', code: 'F12', label: 'F12' },
      { category: 'key', code: 'Home', label: 'Home' },
      { category: 'key', code: 'End', label: 'End' },
      { category: 'key', code: 'PrintScreen', label: 'PrtSc' },
      { category: 'key', code: 'ScrollLock', label: 'ScrLk' },
      { category: 'key', code: 'Pause', label: 'Pause' },
      { category: 'key', code: 'Escape', label: 'Esc' },
    ],
  },
  {
    title: 'Системные команды (G HUB)',
    filterGroup: 'layer',
    category: 'system',
    items: [
      { category: 'system', code: 'SYS_COPY', label: 'Копировать' },
      { category: 'system', code: 'SYS_PASTE', label: 'Вставить' },
      { category: 'system', code: 'SYS_UNDO', label: 'Отменить' },
      { category: 'system', code: 'SYS_DESKTOP', label: 'Свернуть окна' },
      { category: 'system', code: 'SYS_SCREENSHOT', label: 'Скриншот' },
      { category: 'system', code: 'SYS_TASKMGR', label: 'Диспетчер' },
    ],
  },
  {
    title: 'Мультимедиа и звук (Consumer Page)',
    filterGroup: 'media',
    category: 'media',
    items: [
      { category: 'media', code: 'VOL_MUTE', label: 'Без звука' },
      { category: 'media', code: 'VOL_DOWN', label: 'Громкость -' },
      { category: 'media', code: 'VOL_UP', label: 'Громкость +' },
      { category: 'media', code: 'MEDIA_STOP', label: 'Стоп' },
      { category: 'media', code: 'MEDIA_PLAY', label: 'Пауза / Плей' },
      { category: 'media', code: 'MEDIA_NEXT', label: 'След. трек' },
      { category: 'media', code: 'MEDIA_PREV', label: 'Пред. трек' },
      { category: 'media', code: 'CALC', label: 'Калькулятор' },
    ],
  },
  {
    title: 'Эмуляция мыши',
    filterGroup: 'mouse',
    category: 'mouse',
    items: [
      { category: 'mouse', code: 'MOUSE_LMB', label: 'ЛКМ клик' },
      { category: 'mouse', code: 'MOUSE_RMB', label: 'ПКМ клик' },
      { category: 'mouse', code: 'MOUSE_MMB', label: 'СКМ клик' },
      { category: 'mouse', code: 'MOUSE_WHEEL_UP', label: 'Колесо вверх' },
      { category: 'mouse', code: 'MOUSE_WHEEL_DOWN', label: 'Колесо вниз' },
      { category: 'mouse', code: 'MOUSE_BACK', label: 'Назад (MB4)' },
      { category: 'mouse', code: 'MOUSE_FWD', label: 'Вперёд (MB5)' },
    ],
  },
  {
    title: 'Управление подсветкой KD1b',
    filterGroup: 'lighting',
    category: 'system',
    items: [
      { category: 'system', code: 'LED_TOGGLE', label: 'RGB Вкл/Выкл' },
      { category: 'system', code: 'LED_PLAY_PAUSE', label: 'Пауза RGB' },
      { category: 'system', code: 'LED_GROUP_1_5', label: 'RGB 1–5' },
      { category: 'system', code: 'LED_GROUP_6_10', label: 'RGB 6–10' },
      { category: 'system', code: 'LED_BRI_UP', label: 'Яркость +' },
      { category: 'system', code: 'LED_BRI_DOWN', label: 'Яркость -' },
      { category: 'system', code: 'LED_SPD_UP', label: 'Скорость +' },
      { category: 'system', code: 'LED_SPD_DOWN', label: 'Скорость -' },
      { category: 'system', code: 'LED_REC_1', label: 'Эффект 1' },
      { category: 'system', code: 'LED_REC_2', label: 'Эффект 2' },
      { category: 'system', code: 'LED_REC_3', label: 'Эффект 3' },
    ],
  },
  {
    title: 'Переключение слоёв и WinLock',
    filterGroup: 'layer',
    category: 'layer',
    items: [
      { category: 'layer', code: 'MO_FN', label: 'Удерживать Fn' },
      { category: 'layer', code: 'TG_GAMING', label: 'Вкл/Выкл Игровой' },
      { category: 'layer', code: 'DF_BASE', label: 'Базовый слой' },
      { category: 'system', code: 'WIN_LOCK', label: 'Блок. Win' },
      { category: 'disabled', code: 'NONE', label: 'Отключена' },
    ],
  },
];

export const KEY_GROUPS = {
  wasd: ['w', 'a', 's', 'd'],
  arrows: ['up', 'down', 'left', 'right'],
  fkeys: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12'],
  numbers: ['grave', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'minus', 'equal'],
  numpad: [
    'numlock', 'numdiv', 'nummul', 'numsub',
    'num7', 'num8', 'num9', 'numadd',
    'num4', 'num5', 'num6',
    'num1', 'num2', 'num3', 'numenter',
    'num0', 'numdot',
  ],
  modifiers: [
    'esc', 'tab', 'caps', 'lshift', 'lctrl', 'lwin', 'lalt',
    'ralt', 'fn', 'menu', 'rctrl', 'rshift', 'enter', 'backspace',
  ],
};
