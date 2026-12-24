import { GateronSwitchType, KD1BKeyDef, KeyAction } from '../types/keyboard';

export const KD1B_SPECS = {
  dimensions: '443 × 143 × 38 мм',
  weight: '1370 г',
  cableLength: '1.75 м',
  pollingRate: '1000 Гц',
  voltage: '5 В',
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
    sound: 'Умеренный (++ )',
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

// Exact 104-Key ANSI Full-Size Dark Project KD1b (23.00u total width)
export const KD1B_KEYS: KD1BKeyDef[] = [
  // Row 0: Function Row (y = 0)
  { id: 'esc', row: 0, x: 0, y: 0, w: 1, label: 'Esc', browserCode: 'Escape', group: 'accent' },
  { id: 'f1', row: 0, x: 2, y: 0, w: 1, label: 'F1', browserCode: 'F1', group: 'fkey', defaultFn: { category: 'media', code: 'VOL_MUTE', label: 'Без звука' } },
  { id: 'f2', row: 0, x: 3, y: 0, w: 1, label: 'F2', browserCode: 'F2', group: 'fkey', defaultFn: { category: 'media', code: 'VOL_DOWN', label: 'Громкость -' } },
  { id: 'f3', row: 0, x: 4, y: 0, w: 1, label: 'F3', browserCode: 'F3', group: 'fkey', defaultFn: { category: 'media', code: 'VOL_UP', label: 'Громкость +' } },
  { id: 'f4', row: 0, x: 5, y: 0, w: 1, label: 'F4', browserCode: 'F4', group: 'fkey', defaultFn: { category: 'media', code: 'MEDIA_STOP', label: 'Стоп' } },
  { id: 'f5', row: 0, x: 6.5, y: 0, w: 1, label: 'F5', browserCode: 'F5', group: 'fkey', defaultFn: { category: 'system', code: 'LED_GROUP_1_5', label: 'RGB 1–5' } },
  { id: 'f6', row: 0, x: 7.5, y: 0, w: 1, label: 'F6', browserCode: 'F6', group: 'fkey', defaultFn: { category: 'system', code: 'LED_GROUP_6_10', label: 'RGB 6–10' } },
  { id: 'f7', row: 0, x: 8.5, y: 0, w: 1, label: 'F7', browserCode: 'F7', group: 'fkey', defaultFn: { category: 'system', code: 'LED_PLAY_PAUSE', label: 'Пауза RGB' } },
  { id: 'f8', row: 0, x: 9.5, y: 0, w: 1, label: 'F8', browserCode: 'F8', group: 'fkey', defaultFn: { category: 'system', code: 'LED_TOGGLE', label: 'RGB Вкл/Выкл' } },
  { id: 'f9', row: 0, x: 11, y: 0, w: 1, label: 'F9', browserCode: 'F9', group: 'fkey', defaultFn: { category: 'system', code: 'LED_CURRENT', label: 'Текущий RGB' } },
  { id: 'f10', row: 0, x: 12, y: 0, w: 1, label: 'F10', browserCode: 'F10', group: 'fkey', defaultFn: { category: 'system', code: 'LED_REC_1', label: 'Эффект 1' } },
  { id: 'f11', row: 0, x: 13, y: 0, w: 1, label: 'F11', browserCode: 'F11', group: 'fkey', defaultFn: { category: 'system', code: 'LED_REC_2', label: 'Эффект 2' } },
  { id: 'f12', row: 0, x: 14, y: 0, w: 1, label: 'F12', browserCode: 'F12', group: 'fkey', defaultFn: { category: 'system', code: 'LED_REC_3', label: 'Эффект 3' } },
  { id: 'prtsc', row: 0, x: 15.5, y: 0, w: 1, label: 'PrtSc', browserCode: 'PrintScreen', group: 'nav' },
  { id: 'scrlk', row: 0, x: 16.5, y: 0, w: 1, label: 'ScrLk', browserCode: 'ScrollLock', group: 'nav' },
  { id: 'pause', row: 0, x: 17.5, y: 0, w: 1, label: 'Pause', browserCode: 'Pause', group: 'nav' },

  // Row 1: Number Row (y = 1.35)
  { id: 'grave', row: 1, x: 0, y: 1.35, w: 1, label: '`', subLabel: '~', ruLabel: 'Ё', browserCode: 'Backquote', group: 'num' },
  { id: '1', row: 1, x: 1, y: 1.35, w: 1, label: '1', subLabel: '!', browserCode: 'Digit1', group: 'num' },
  { id: '2', row: 1, x: 2, y: 1.35, w: 1, label: '2', subLabel: '@', browserCode: 'Digit2', group: 'num' },
  { id: '3', row: 1, x: 3, y: 1.35, w: 1, label: '3', subLabel: '#', browserCode: 'Digit3', group: 'num' },
  { id: '4', row: 1, x: 4, y: 1.35, w: 1, label: '4', subLabel: '$', browserCode: 'Digit4', group: 'num' },
  { id: '5', row: 1, x: 5, y: 1.35, w: 1, label: '5', subLabel: '%', browserCode: 'Digit5', group: 'num' },
  { id: '6', row: 1, x: 6, y: 1.35, w: 1, label: '6', subLabel: '^', browserCode: 'Digit6', group: 'num' },
  { id: '7', row: 1, x: 7, y: 1.35, w: 1, label: '7', subLabel: '&', browserCode: 'Digit7', group: 'num' },
  { id: '8', row: 1, x: 8, y: 1.35, w: 1, label: '8', subLabel: '*', browserCode: 'Digit8', group: 'num' },
  { id: '9', row: 1, x: 9, y: 1.35, w: 1, label: '9', subLabel: '(', browserCode: 'Digit9', group: 'num' },
  { id: '0', row: 1, x: 10, y: 1.35, w: 1, label: '0', subLabel: ')', browserCode: 'Digit0', group: 'num' },
  { id: 'minus', row: 1, x: 11, y: 1.35, w: 1, label: '-', subLabel: '_', browserCode: 'Minus', group: 'num', defaultFn: { category: 'system', code: 'LED_BRI_DOWN', label: 'Яркость -' } },
  { id: 'equal', row: 1, x: 12, y: 1.35, w: 1, label: '=', subLabel: '+', browserCode: 'Equal', group: 'num', defaultFn: { category: 'system', code: 'LED_BRI_UP', label: 'Яркость +' } },
  { id: 'backspace', row: 1, x: 13, y: 1.35, w: 2, label: 'Backspace', browserCode: 'Backspace', group: 'mod' },
  { id: 'ins', row: 1, x: 15.5, y: 1.35, w: 1, label: 'Ins', browserCode: 'Insert', group: 'nav' },
  { id: 'home', row: 1, x: 16.5, y: 1.35, w: 1, label: 'Home', browserCode: 'Home', group: 'nav' },
  { id: 'pgup', row: 1, x: 17.5, y: 1.35, w: 1, label: 'PgUp', browserCode: 'PageUp', group: 'nav' },
  { id: 'numlock', row: 1, x: 19, y: 1.35, w: 1, label: 'Num', browserCode: 'NumLock', group: 'numpad' },
  { id: 'numdiv', row: 1, x: 20, y: 1.35, w: 1, label: '/', browserCode: 'NumpadDivide', group: 'numpad' },
  { id: 'nummul', row: 1, x: 21, y: 1.35, w: 1, label: '*', browserCode: 'NumpadMultiply', group: 'numpad' },
  { id: 'numsub', row: 1, x: 22, y: 1.35, w: 1, label: '-', browserCode: 'NumpadSubtract', group: 'numpad' },

  // Row 2: QWERTY (y = 2.35)
  { id: 'tab', row: 2, x: 0, y: 2.35, w: 1.5, label: 'Tab', browserCode: 'Tab', group: 'mod' },
  { id: 'q', row: 2, x: 1.5, y: 2.35, w: 1, label: 'Q', ruLabel: 'Й', browserCode: 'KeyQ', group: 'alpha' },
  { id: 'w', row: 2, x: 2.5, y: 2.35, w: 1, label: 'W', ruLabel: 'Ц', browserCode: 'KeyW', group: 'alpha' },
  { id: 'e', row: 2, x: 3.5, y: 2.35, w: 1, label: 'E', ruLabel: 'У', browserCode: 'KeyE', group: 'alpha' },
  { id: 'r', row: 2, x: 4.5, y: 2.35, w: 1, label: 'R', ruLabel: 'К', browserCode: 'KeyR', group: 'alpha' },
  { id: 't', row: 2, x: 5.5, y: 2.35, w: 1, label: 'T', ruLabel: 'Е', browserCode: 'KeyT', group: 'alpha' },
  { id: 'y', row: 2, x: 6.5, y: 2.35, w: 1, label: 'Y', ruLabel: 'Н', browserCode: 'KeyY', group: 'alpha' },
  { id: 'u', row: 2, x: 7.5, y: 2.35, w: 1, label: 'U', ruLabel: 'Г', browserCode: 'KeyU', group: 'alpha' },
  { id: 'i', row: 2, x: 8.5, y: 2.35, w: 1, label: 'I', ruLabel: 'Ш', browserCode: 'KeyI', group: 'alpha' },
  { id: 'o', row: 2, x: 9.5, y: 2.35, w: 1, label: 'O', ruLabel: 'Щ', browserCode: 'KeyO', group: 'alpha' },
  { id: 'p', row: 2, x: 10.5, y: 2.35, w: 1, label: 'P', ruLabel: 'З', browserCode: 'KeyP', group: 'alpha' },
  { id: 'lbracket', row: 2, x: 11.5, y: 2.35, w: 1, label: '[', subLabel: '{', ruLabel: 'Х', browserCode: 'BracketLeft', group: 'alpha' },
  { id: 'rbracket', row: 2, x: 12.5, y: 2.35, w: 1, label: ']', subLabel: '}', ruLabel: 'Ъ', browserCode: 'BracketRight', group: 'alpha' },
  { id: 'backslash', row: 2, x: 13.5, y: 2.35, w: 1.5, label: '\\', subLabel: '|', browserCode: 'Backslash', group: 'mod' },
  { id: 'del', row: 2, x: 15.5, y: 2.35, w: 1, label: 'Del', browserCode: 'Delete', group: 'nav' },
  { id: 'end', row: 2, x: 16.5, y: 2.35, w: 1, label: 'End', browserCode: 'End', group: 'nav' },
  { id: 'pgdn', row: 2, x: 17.5, y: 2.35, w: 1, label: 'PgDn', browserCode: 'PageDown', group: 'nav' },
  { id: 'num7', row: 2, x: 19, y: 2.35, w: 1, label: '7', subLabel: 'Home', browserCode: 'Numpad7', group: 'numpad' },
  { id: 'num8', row: 2, x: 20, y: 2.35, w: 1, label: '8', subLabel: '↑', browserCode: 'Numpad8', group: 'numpad' },
  { id: 'num9', row: 2, x: 21, y: 2.35, w: 1, label: '9', subLabel: 'PgUp', browserCode: 'Numpad9', group: 'numpad' },
  { id: 'numadd', row: 2, x: 22, y: 2.35, w: 1, h: 2, label: '+', browserCode: 'NumpadAdd', group: 'numpad' },

  // Row 3: ASDF (y = 3.35)
  { id: 'caps', row: 3, x: 0, y: 3.35, w: 1.75, label: 'Caps', browserCode: 'CapsLock', group: 'mod' },
  { id: 'a', row: 3, x: 1.75, y: 3.35, w: 1, label: 'A', ruLabel: 'Ф', browserCode: 'KeyA', group: 'alpha' },
  { id: 's', row: 3, x: 2.75, y: 3.35, w: 1, label: 'S', ruLabel: 'Ы', browserCode: 'KeyS', group: 'alpha' },
  { id: 'd', row: 3, x: 3.75, y: 3.35, w: 1, label: 'D', ruLabel: 'В', browserCode: 'KeyD', group: 'alpha' },
  { id: 'f', row: 3, x: 4.75, y: 3.35, w: 1, label: 'F', ruLabel: 'А', browserCode: 'KeyF', group: 'alpha' },
  { id: 'g', row: 3, x: 5.75, y: 3.35, w: 1, label: 'G', ruLabel: 'П', browserCode: 'KeyG', group: 'alpha' },
  { id: 'h', row: 3, x: 6.75, y: 3.35, w: 1, label: 'H', ruLabel: 'Р', browserCode: 'KeyH', group: 'alpha' },
  { id: 'j', row: 3, x: 7.75, y: 3.35, w: 1, label: 'J', ruLabel: 'О', browserCode: 'KeyJ', group: 'alpha' },
  { id: 'k', row: 3, x: 8.75, y: 3.35, w: 1, label: 'K', ruLabel: 'Л', browserCode: 'KeyK', group: 'alpha' },
  { id: 'l', row: 3, x: 9.75, y: 3.35, w: 1, label: 'L', ruLabel: 'Д', browserCode: 'KeyL', group: 'alpha' },
  { id: 'semicolon', row: 3, x: 10.75, y: 3.35, w: 1, label: ';', subLabel: ':', ruLabel: 'Ж', browserCode: 'Semicolon', group: 'alpha' },
  { id: 'quote', row: 3, x: 11.75, y: 3.35, w: 1, label: '\'', subLabel: '"', ruLabel: 'Э', browserCode: 'Quote', group: 'alpha' },
  { id: 'enter', row: 3, x: 12.75, y: 3.35, w: 2.25, label: 'Enter', browserCode: 'Enter', group: 'accent' },
  { id: 'num4', row: 3, x: 19, y: 3.35, w: 1, label: '4', subLabel: '←', browserCode: 'Numpad4', group: 'numpad' },
  { id: 'num5', row: 3, x: 20, y: 3.35, w: 1, label: '5', browserCode: 'Numpad5', group: 'numpad' },
  { id: 'num6', row: 3, x: 21, y: 3.35, w: 1, label: '6', subLabel: '→', browserCode: 'Numpad6', group: 'numpad' },

  // Row 4: ZXCV (y = 4.35)
  { id: 'lshift', row: 4, x: 0, y: 4.35, w: 2.25, label: 'Shift', browserCode: 'ShiftLeft', group: 'mod' },
  { id: 'z', row: 4, x: 2.25, y: 4.35, w: 1, label: 'Z', ruLabel: 'Я', browserCode: 'KeyZ', group: 'alpha' },
  { id: 'x', row: 4, x: 3.25, y: 4.35, w: 1, label: 'X', ruLabel: 'Ч', browserCode: 'KeyX', group: 'alpha' },
  { id: 'c', row: 4, x: 4.25, y: 4.35, w: 1, label: 'C', ruLabel: 'С', browserCode: 'KeyC', group: 'alpha' },
  { id: 'v', row: 4, x: 5.25, y: 4.35, w: 1, label: 'V', ruLabel: 'М', browserCode: 'KeyV', group: 'alpha' },
  { id: 'b', row: 4, x: 6.25, y: 4.35, w: 1, label: 'B', ruLabel: 'И', browserCode: 'KeyB', group: 'alpha' },
  { id: 'n', row: 4, x: 7.25, y: 4.35, w: 1, label: 'N', ruLabel: 'Т', browserCode: 'KeyN', group: 'alpha' },
  { id: 'm', row: 4, x: 8.25, y: 4.35, w: 1, label: 'M', ruLabel: 'Ь', browserCode: 'KeyM', group: 'alpha' },
  { id: 'comma', row: 4, x: 9.25, y: 4.35, w: 1, label: ',', subLabel: '<', ruLabel: 'Б', browserCode: 'Comma', group: 'alpha' },
  { id: 'period', row: 4, x: 10.25, y: 4.35, w: 1, label: '.', subLabel: '>', ruLabel: 'Ю', browserCode: 'Period', group: 'alpha' },
  { id: 'slash', row: 4, x: 11.25, y: 4.35, w: 1, label: '/', subLabel: '?', browserCode: 'Slash', group: 'alpha' },
  { id: 'rshift', row: 4, x: 12.25, y: 4.35, w: 2.75, label: 'Shift', browserCode: 'ShiftRight', group: 'mod' },
  { id: 'up', row: 4, x: 16.5, y: 4.35, w: 1, label: '↑', browserCode: 'ArrowUp', group: 'nav', defaultFn: { category: 'system', code: 'LED_SPD_UP', label: 'Скорость +' } },
  { id: 'num1', row: 4, x: 19, y: 4.35, w: 1, label: '1', subLabel: 'End', browserCode: 'Numpad1', group: 'numpad' },
  { id: 'num2', row: 4, x: 20, y: 4.35, w: 1, label: '2', subLabel: '↓', browserCode: 'Numpad2', group: 'numpad' },
  { id: 'num3', row: 4, x: 21, y: 4.35, w: 1, label: '3', subLabel: 'PgDn', browserCode: 'Numpad3', group: 'numpad' },
  { id: 'numenter', row: 4, x: 22, y: 4.35, w: 1, h: 2, label: 'Enter', browserCode: 'NumpadEnter', group: 'numpad' },

  // Row 5: Bottom Row (y = 5.35)
  { id: 'lctrl', row: 5, x: 0, y: 5.35, w: 1.25, label: 'Ctrl', browserCode: 'ControlLeft', group: 'mod' },
  { id: 'lwin', row: 5, x: 1.25, y: 5.35, w: 1.25, label: 'Win', browserCode: 'MetaLeft', group: 'mod', defaultFn: { category: 'system', code: 'WIN_LOCK', label: 'Блок. Win' } },
  { id: 'lalt', row: 5, x: 2.5, y: 5.35, w: 1.25, label: 'Alt', browserCode: 'AltLeft', group: 'mod' },
  { id: 'space', row: 5, x: 3.75, y: 5.35, w: 6.25, label: 'Space', browserCode: 'Space', group: 'alpha' },
  { id: 'ralt', row: 5, x: 10, y: 5.35, w: 1.25, label: 'Alt', browserCode: 'AltRight', group: 'mod' },
  { id: 'fn', row: 5, x: 11.25, y: 5.35, w: 1.25, label: 'Fn', browserCode: 'ContextMenu', group: 'accent' },
  { id: 'menu', row: 5, x: 12.5, y: 5.35, w: 1.25, label: 'Menu', browserCode: 'Apps', group: 'mod' },
  { id: 'rctrl', row: 5, x: 13.75, y: 5.35, w: 1.25, label: 'Ctrl', browserCode: 'ControlRight', group: 'mod' },
  { id: 'left', row: 5, x: 15.5, y: 5.35, w: 1, label: '←', browserCode: 'ArrowLeft', group: 'nav' },
  { id: 'down', row: 5, x: 16.5, y: 5.35, w: 1, label: '↓', browserCode: 'ArrowDown', group: 'nav', defaultFn: { category: 'system', code: 'LED_SPD_DOWN', label: 'Скорость -' } },
  { id: 'right', row: 5, x: 17.5, y: 5.35, w: 1, label: '→', browserCode: 'ArrowRight', group: 'nav' },
  { id: 'num0', row: 5, x: 19, y: 5.35, w: 2, label: '0', subLabel: 'Ins', browserCode: 'Numpad0', group: 'numpad' },
  { id: 'numdot', row: 5, x: 21, y: 5.35, w: 1, label: '.', subLabel: 'Del', browserCode: 'NumpadDecimal', group: 'numpad' },
];

export const ACTION_CATALOG: {
  title: string;
  category: KeyAction['category'];
  items: KeyAction[];
}[] = [
  {
    title: 'Клавиши F1–F12 и навигация',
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
    title: 'Мультимедиа и звук (Fn + F1–F4)',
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
    title: 'Штатные функции KD1b',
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
      { category: 'system', code: 'WIN_LOCK', label: 'Блок. Win' },
    ],
  },
  {
    title: 'Переключение слоёв',
    category: 'layer',
    items: [
      { category: 'layer', code: 'MO_FN', label: 'Удерживать Fn' },
      { category: 'layer', code: 'TG_GAMING', label: 'Вкл/Выкл Игровой' },
      { category: 'layer', code: 'DF_BASE', label: 'Базовый слой' },
    ],
  },
  {
    title: 'Отключение клавиши',
    category: 'disabled',
    items: [{ category: 'disabled', code: 'NONE', label: 'Отключена' }],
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
