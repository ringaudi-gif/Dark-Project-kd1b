export type WorkspaceSection = 'keymap' | 'lighting' | 'macros' | 'presets' | 'firmware';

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
  h?: number;
  label: string;
  subLabel?: string;
  ruLabel?: string;
  browserCode: string;
  hidUsage: number;
  matrixIndices: number[]; // Exact hardware indices in MATRIX_LED_CODE (126 cells)
  defaultFn?: KeyAction;
  group: 'alpha' | 'num' | 'mod' | 'nav' | 'accent' | 'fkey' | 'numpad';
}

export type RgbEffectMode =
  | 'wave'
  | 'prism_flow'
  | 'aurora'
  | 'vortex'
  | 'plasma'
  | 'kaleidoscope'
  | 'audio'
  | 'fire'
  | 'comet'
  | 'tetris'
  | 'heartbeat'
  | 'reactive'
  | 'ripple'
  | 'matrix'
  | 'starlight'
  | 'cyberpunk'
  | 'breathing'
  | 'radar'
  | 'rain'
  | 'helix'
  | 'spectrum'
  | 'static'
  | 'custom'
  | 'off';

export type ReactiveOverlayMode =
  | 'none'
  | 'flash'
  | 'ripple'
  | 'crosshair'
  | 'shockwave'
  | 'heatmap_pulse'
  | 'spark_burst'
  | 'row_wave'
  | 'starburst';

export type RgbDirection = 'ltr' | 'rtl' | 'ttb' | 'btt';

export interface LightingConfig {
  mode: RgbEffectMode;
  primaryColor: string;
  secondaryColor: string;
  paletteColors: string[]; // 2..14 gradient stops
  brightness: number; // 0 - 100
  speed: number; // 10 - 100
  paused: boolean; // Fn + F7 Stop/Play effect
  direction: RgbDirection;
  perKeyColors: Record<string, string>;
  customSlot: 1 | 2 | 3; // Fn + F10, F11, F12
  customSlots: Record<1 | 2 | 3, Record<string, string>>;
  sideLedEnabled: boolean;
  sleepMinutes: 0 | 1 | 5 | 15 | 30;
  reactiveOverlay: ReactiveOverlayMode;
  reactiveColor: string;
  reactiveDecayMs: number;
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
  socdEnabled: boolean;
  gameModeLockedKeys: string[];
  gamingDisableAltTab: boolean;
  gamingDisableAltF4: boolean;
  showRuLegends: boolean;
}

export interface AutoSwitchRule {
  id: string;
  appName: string;
  processMatch: string;
  profileId: string;
  enabled: boolean;
}

export interface KeyboardProfile {
  id: string;
  slotIndex: 0 | 1 | 2 | 3;
  name: string;
  layers: Record<LayerId, Record<string, KeyAction>>;
  lighting: LightingConfig;
  hardware: HardwareSettings;
  updatedAt: string;
}

export interface HidPacketLog {
  id: string;
  timestamp: string;
  opcode: string;
  commandName: string;
  byteCount: number;
  chunks: number;
  hexPreview: string;
  transport: 'webhid' | 'studio';
}

export interface ActiveRipple {
  id: number;
  originX: number;
  originY: number;
  startedAt: number;
}

export type ColorSchemeCategory = 'brands' | 'gmk' | 'neon' | 'nature';

export interface ColorSchemeDef {
  name: string;
  colors: string[];
  category: ColorSchemeCategory;
  origin?: string;
}

export interface AppPresetSlot {
  id: string;
  slotNumber: number;
  name: string;
  selectedApps: string[];
  autoLoadOnApp: boolean;
  lighting: LightingConfig;
  layers: Record<LayerId, Record<string, KeyAction>>;
  hardware: HardwareSettings;
  savedAt: string;
}
