import { FirmwareInfo, KeyboardProfile, MacroDefinition } from '../types/keyboard';
import { KD1B_KEYS } from './kd1bLayout';

function buildDefaultFnLayer() {
  const fnMap: Record<string, { category: any; code: string; label: string }> = {};
  for (const key of KD1B_KEYS) {
    if (key.defaultFn) {
      fnMap[key.id] = { ...key.defaultFn };
    }
  }
  return fnMap;
}

const DEFAULT_CUSTOM_SLOTS: Record<1 | 2 | 3, Record<string, string>> = {
  1: {
    w: '#E11D48',
    a: '#E11D48',
    s: '#E11D48',
    d: '#E11D48',
    esc: '#F97316',
    enter: '#F97316',
    up: '#F97316',
    down: '#F97316',
    left: '#F97316',
    right: '#F97316',
  },
  2: {
    '1': '#10B981',
    '2': '#10B981',
    '3': '#10B981',
    '4': '#10B981',
    q: '#3B82F6',
    w: '#E11D48',
    e: '#3B82F6',
    r: '#F59E0B',
    a: '#E11D48',
    s: '#E11D48',
    d: '#E11D48',
    lshift: '#3B82F6',
    lctrl: '#3B82F6',
    space: '#3B82F6',
  },
  3: {
    numlock: '#06B6D4',
    num7: '#06B6D4',
    num8: '#06B6D4',
    num9: '#06B6D4',
    num4: '#06B6D4',
    num5: '#06B6D4',
    num6: '#06B6D4',
    num1: '#06B6D4',
    num2: '#06B6D4',
    num3: '#06B6D4',
    num0: '#06B6D4',
    numenter: '#E11D48',
  },
};

export const INITIAL_PROFILES: KeyboardProfile[] = [
  {
    id: 'profile-main',
    name: 'Основной (Brown)',
    layers: {
      base: {},
      fn: buildDefaultFnLayer(),
      gaming: {
        lwin: { category: 'disabled', code: 'NONE', label: 'Отключена' },
        caps: { category: 'key', code: 'Escape', label: 'Esc' },
      },
    },
    lighting: {
      mode: 'wave',
      primaryColor: '#E11D48',
      secondaryColor: '#F97316',
      brightness: 85,
      speed: 55,
      paused: false,
      direction: 'ltr',
      perKeyColors: { ...DEFAULT_CUSTOM_SLOTS[1] },
      customSlot: 1,
      customSlots: DEFAULT_CUSTOM_SLOTS,
      sideLedEnabled: true,
      sleepMinutes: 5,
    },
    hardware: {
      pollingRate: 1000,
      debounceMs: 4,
      switchType: 'brown',
      winKeyLocked: false,
      nkroEnabled: true,
      swapCapsFn: false,
      gamingDisableAltTab: true,
      gamingDisableAltF4: false,
      showRuLegends: true,
    },
    updatedAt: '2026-12-24T03:00:00Z',
  },
  {
    id: 'profile-fps',
    name: 'FPS / Шутеры',
    layers: {
      base: {
        lwin: { category: 'disabled', code: 'NONE', label: 'Отключена' },
        q: { category: 'macro', code: 'MACRO_macro-quick-switch', label: 'Свап оружия', macroId: 'macro-quick-switch' },
      },
      fn: buildDefaultFnLayer(),
      gaming: {
        lwin: { category: 'disabled', code: 'NONE', label: 'Отключена' },
      },
    },
    lighting: {
      mode: 'custom',
      primaryColor: '#E11D48',
      secondaryColor: '#10B981',
      brightness: 95,
      speed: 70,
      paused: false,
      direction: 'ltr',
      perKeyColors: { ...DEFAULT_CUSTOM_SLOTS[2] },
      customSlot: 2,
      customSlots: DEFAULT_CUSTOM_SLOTS,
      sideLedEnabled: true,
      sleepMinutes: 15,
    },
    hardware: {
      pollingRate: 1000,
      debounceMs: 2,
      switchType: 'brown',
      winKeyLocked: true,
      nkroEnabled: true,
      swapCapsFn: false,
      gamingDisableAltTab: true,
      gamingDisableAltF4: true,
      showRuLegends: false,
    },
    updatedAt: '2026-12-24T03:00:00Z',
  },
  {
    id: 'profile-work',
    name: 'Работа и Numpad',
    layers: {
      base: {
        caps: { category: 'layer', code: 'MO_FN', label: 'Удерживать Fn' },
      },
      fn: {
        ...buildDefaultFnLayer(),
        h: { category: 'key', code: 'ArrowLeft', label: '←' },
        j: { category: 'key', code: 'ArrowDown', label: '↓' },
        k: { category: 'key', code: 'ArrowUp', label: '↑' },
        l: { category: 'key', code: 'ArrowRight', label: '→' },
      },
      gaming: {},
    },
    lighting: {
      mode: 'static',
      primaryColor: '#F1F5F9',
      secondaryColor: '#64748B',
      brightness: 60,
      speed: 40,
      paused: false,
      direction: 'ltr',
      perKeyColors: { ...DEFAULT_CUSTOM_SLOTS[3] },
      customSlot: 3,
      customSlots: DEFAULT_CUSTOM_SLOTS,
      sideLedEnabled: false,
      sleepMinutes: 5,
    },
    hardware: {
      pollingRate: 1000,
      debounceMs: 5,
      switchType: 'blue',
      winKeyLocked: false,
      nkroEnabled: true,
      swapCapsFn: true,
      gamingDisableAltTab: false,
      gamingDisableAltF4: false,
      showRuLegends: true,
    },
    updatedAt: '2026-12-24T03:00:00Z',
  },
];

export const INITIAL_MACROS: MacroDefinition[] = [
  {
    id: 'macro-quick-switch',
    name: 'Свап оружия (3→1)',
    description: 'Мгновенное переключение на нож и обратно на основное оружие.',
    repeatMode: 'once',
    createdAt: '2026-12-20',
    steps: [
      { id: 's1', type: 'keydown', key: 'Digit3', label: '3' },
      { id: 's2', type: 'delay', label: 'Пауза', delayMs: 25 },
      { id: 's3', type: 'keyup', key: 'Digit3', label: '3' },
      { id: 's4', type: 'delay', label: 'Пауза', delayMs: 45 },
      { id: 's5', type: 'keydown', key: 'Digit1', label: '1' },
      { id: 's6', type: 'delay', label: 'Пауза', delayMs: 25 },
      { id: 's7', type: 'keyup', key: 'Digit1', label: '1' },
    ],
  },
  {
    id: 'macro-screenshot',
    name: 'Скриншот области',
    description: 'Комбинация Win + Shift + S для быстрого захвата экрана.',
    repeatMode: 'once',
    createdAt: '2026-12-21',
    steps: [
      { id: 'm1', type: 'keydown', key: 'MetaLeft', label: 'Win' },
      { id: 'm2', type: 'keydown', key: 'ShiftLeft', label: 'Shift' },
      { id: 'm3', type: 'keydown', key: 'KeyS', label: 'S' },
      { id: 'm4', type: 'delay', label: 'Пауза', delayMs: 30 },
      { id: 'm5', type: 'keyup', key: 'KeyS', label: 'S' },
      { id: 'm6', type: 'keyup', key: 'ShiftLeft', label: 'Shift' },
      { id: 'm7', type: 'keyup', key: 'MetaLeft', label: 'Win' },
    ],
  },
  {
    id: 'macro-bunnyhop',
    name: 'Прыжок по удержанию',
    description: 'Серия импульсов Space с интервалом 18 мс пока зажата клавиша.',
    repeatMode: 'hold',
    createdAt: '2026-12-22',
    steps: [
      { id: 'b1', type: 'keydown', key: 'Space', label: 'Space' },
      { id: 'b2', type: 'delay', label: 'Пауза', delayMs: 18 },
      { id: 'b3', type: 'keyup', key: 'Space', label: 'Space' },
      { id: 'b4', type: 'delay', label: 'Пауза', delayMs: 18 },
    ],
  },
];

export const KD1B_FIRMWARE: FirmwareInfo = {
  currentVersion: '1.4.2',
  latestVersion: '1.5.0',
  bootloaderVersion: 'BL-2.1',
  mcuName: 'SONiX SN32F248B',
  releaseDate: '18.12.2026',
  changelog: [
    'Снижена задержка опроса USB 1000 Гц до стабильных 1.0 мс при активных эффектах Ripple RGB.',
    'Улучшена калибровка оптических свитчей Gateron (Brown / Blue / Red / Yellow / Silver).',
    'Исправлено сохранение 3 пользовательских эффектов (Fn + F10/F11/F12) в памяти клавиатуры.',
    'Добавлена плавная регулировка 21 уровня яркости (Fn + «+» / «-») и 10 уровней скорости (Fn + ↑ / ↓).',
  ],
};

export const COLOR_SWATCHES = [
  '#E11D48',
  '#F97316',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#FFFFFF',
];
