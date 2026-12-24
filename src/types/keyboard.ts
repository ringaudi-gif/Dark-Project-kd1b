export type WorkspaceSection = 'keymap' | 'lighting' | 'macros' | 'firmware';

export type LayerId = 'base' | 'fn' | 'gaming';

export type KeyActionCategory =
  | 'key'
  | 'media'
  | 'mouse'
  | 'system'
  | 'macro'
  | 'layer'
  | 'disabled';

export interface KeyAction {
  category: KeyActionCategory;
  code: string;
  label: string;
  macroId?: string;
}

export interface KD1BKeyDef {
  id: string;
  row: number;
  x: number;
  y: number;
  w: number;
  h?: number; // For 2u vertical Numpad + and Numpad Enter
  label: string;
  subLabel?: string;
  ruLabel?: string;
  browserCode: string;
  defaultFn?: KeyAction;
  group: 'alpha' | 'num' | 'mod' | 'nav' | 'accent' | 'fkey' | 'numpad';
}

export type RgbEffectMode =
  | 'wave'
  | 'breathing'
  | 'static'
  | 'reactive'
  | 'ripple'
  | 'aurora'
  | 'rain'
  | 'spectrum'
  | 'radar'
  | 'custom'
  | 'off';

export type RgbDirection = 'ltr' | 'rtl' | 'ttb' | 'btt';

export interface LightingConfig {
  mode: RgbEffectMode;
  primaryColor: string;
  secondaryColor: string;
  brightness: number; // 0 - 100
  speed: number; // 10 - 100
  paused: boolean; // Fn + F7 Stop/Play effect
  direction: RgbDirection;
  perKeyColors: Record<string, string>;
  customSlot: 1 | 2 | 3; // Fn + F10, F11, F12
  customSlots: Record<1 | 2 | 3, Record<string, string>>;
  sideLedEnabled: boolean;
  sleepMinutes: 0 | 1 | 5 | 15 | 30;
}

export type MacroStepType = 'keydown' | 'keyup' | 'delay' | 'mouse';

export interface MacroStep {
  id: string;
  type: MacroStepType;
  key?: string;
  label: string;
  delayMs?: number;
}

export type MacroRepeatMode = 'once' | 'hold' | 'toggle';

export interface MacroDefinition {
  id: string;
  name: string;
  description: string;
  repeatMode: MacroRepeatMode;
  steps: MacroStep[];
  createdAt: string;
}

export type PollingRate = 125 | 250 | 500 | 1000;

export type GateronSwitchType =
  | 'brown'
  | 'blue'
  | 'red'
  | 'yellow'
  | 'silver'
  | 'white'
  | 'black';

export interface HardwareSettings {
  pollingRate: PollingRate;
  debounceMs: number; // 1 - 20
  switchType: GateronSwitchType;
  winKeyLocked: boolean;
  nkroEnabled: boolean;
  swapCapsFn: boolean;
  gamingDisableAltTab: boolean;
  gamingDisableAltF4: boolean;
  showRuLegends: boolean;
}

export interface KeyboardProfile {
  id: string;
  name: string;
  layers: Record<LayerId, Record<string, KeyAction>>;
  lighting: LightingConfig;
  hardware: HardwareSettings;
  updatedAt: string;
}

export interface FirmwareInfo {
  currentVersion: string;
  latestVersion: string;
  bootloaderVersion: string;
  mcuName: string;
  releaseDate: string;
  changelog: string[];
}

export interface ActiveRipple {
  id: number;
  originX: number;
  originY: number;
  startedAt: number;
}
