import {
  KD1BKeyDef,
  KeyAction,
  KeyboardProfile,
  LayerId,
  MacroDefinition,
  MacroRepeatMode,
  RgbEffectMode,
} from '../types/keyboard';

// iONE Turing (VID 0x195D, PID 0x2061) USB HID Protocol Constants
export const IONE_VID = 0x195d;
export const IONE_PID = 0x2061;
export const IONE_IFACE = 2;

export const CMD = {
  SLOT_SWITCH: 0x01,
  PROFILE_HW: 0x02,
  KEY_MATRIX: 0x03,
  MACRO_SAVE: 0x05,
  RGB_FRAME_HDR: 0x07,
  FACTORY_RESET: 0x09,
  RGB_FRAME_COMMIT: 0x0a,
  TELEMETRY_FW: 0x20,
} as const;

export const EFFECT_CODE_MAP: Record<RgbEffectMode, number> = {
  off: 0x00,
  static: 0x01,
  breathing: 0x0a,
  wave: 0x0a,
  kaleidoscope: 0x0a,
  comet: 0x0a,
  tetris: 0x0a,
  heartbeat: 0x0a,
  vortex: 0x0a,
  prism_flow: 0x0a,
  audio: 0x0a,
  spectrum: 0x0a,
  reactive: 0x0a,
  ripple: 0x0a,
  aurora: 0x0a,
  radar: 0x0a,
  rain: 0x0a,
  custom: 0x0a,
  plasma: 0x0a,
  cyberpunk: 0x0a,
  fire: 0x0a,
  starlight: 0x0a,
  helix: 0x0a,
  matrix: 0x0a,
};

export const REPEAT_MODE_MAP: Record<MacroRepeatMode, number> = {
  once: 0,
  hold: 1,
  toggle: 2,
};

export const KEY_TO_HID: Record<string, number> = {
  a: 0x04, b: 0x05, c: 0x06, d: 0x07, e: 0x08, f: 0x09,
  g: 0x0a, h: 0x0b, i: 0x0c, j: 0x0d, k: 0x0e, l: 0x0f,
  m: 0x10, n: 0x11, o: 0x12, p: 0x13, q: 0x14, r: 0x15,
  s: 0x16, t: 0x17, u: 0x18, v: 0x19, w: 0x1a, x: 0x1b,
  y: 0x1c, z: 0x1d,
  '1': 0x1e, '2': 0x1f, '3': 0x20, '4': 0x21, '5': 0x22,
  '6': 0x23, '7': 0x24, '8': 0x25, '9': 0x26, '0': 0x27,
  enter: 0x28, return: 0x28, esc: 0x29, escape: 0x29,
  backspace: 0x2a, tab: 0x2b, space: 0x2c,
  minus: 0x2d, '-': 0x2d, equal: 0x2e, '=': 0x2e,
  lbracket: 0x2f, '[': 0x2f, rbracket: 0x30, ']': 0x30,
  backslash: 0x31, '\\': 0x31,
  semicolon: 0x33, ';': 0x33, quote: 0x34, "'": 0x34,
  grave: 0x35, '`': 0x35, comma: 0x36, ',': 0x36,
  period: 0x37, '.': 0x37, slash: 0x38, '/': 0x38,
  caps: 0x39, capslock: 0x39,
  f1: 0x3a, f2: 0x3b, f3: 0x3c, f4: 0x3d, f5: 0x3e, f6: 0x3f,
  f7: 0x40, f8: 0x41, f9: 0x42, f10: 0x43, f11: 0x44, f12: 0x45,
  prtsc: 0x46, printscreen: 0x46, scrlk: 0x47, scrolllock: 0x47,
  pause: 0x48, ins: 0x49, insert: 0x49, home: 0x4a,
  pgup: 0x4b, pageup: 0x4b, del: 0x4c, delete: 0x4c,
  end: 0x4d, pgdn: 0x4e, pagedown: 0x4e,
  right: 0x4f, arrowright: 0x4f, left: 0x50, arrowleft: 0x50,
  down: 0x51, arrowdown: 0x51, up: 0x52, arrowup: 0x52,
  numlock: 0x53, numdiv: 0x54, nummul: 0x55, numsub: 0x56,
  numadd: 0x57, numenter: 0x58,
  num1: 0x59, num2: 0x5a, num3: 0x5b, num4: 0x5c, num5: 0x5d,
  num6: 0x5e, num7: 0x5f, num8: 0x60, num9: 0x61, num0: 0x62,
  numdot: 0x63, menu: 0x65,
  lctrl: 0xe0, ctrl: 0xe0, controlleft: 0xe0,
  lshift: 0xe1, shift: 0xe1, shiftleft: 0xe1,
  lalt: 0xe2, alt: 0xe2, altleft: 0xe2,
  lwin: 0xe3, win: 0xe3, metaleft: 0xe3,
  rctrl: 0xe4, controlright: 0xe4,
  rshift: 0xe5, shiftright: 0xe5,
  ralt: 0xe6, altright: 0xe6,
  fn: 0xf0,
};

export const SPECIAL_ACTIONS: Record<string, [number, number]> = {
  NONE: [0x00, 0x00],
  VOL_MUTE: [0x03, 0xe2],
  VOL_DOWN: [0x03, 0xea],
  VOL_UP: [0x03, 0xe9],
  MEDIA_STOP: [0x03, 0xb7],
  MEDIA_PLAY: [0x03, 0xcd],
  MEDIA_NEXT: [0x03, 0xb5],
  MEDIA_PREV: [0x03, 0xb6],
  CALC: [0x03, 0x92],
  MOUSE_LMB: [0x02, 0x01],
  MOUSE_RMB: [0x02, 0x02],
  MOUSE_MMB: [0x02, 0x04],
  MOUSE_BACK: [0x02, 0x08],
  MOUSE_FWD: [0x02, 0x10],
  MOUSE_WHEEL_UP: [0x02, 0x20],
  MOUSE_WHEEL_DOWN: [0x02, 0x21],
  LED_TOGGLE: [0x04, 0x01],
  LED_PLAY_PAUSE: [0x04, 0x02],
  LED_GROUP_1_5: [0x04, 0x03],
  LED_GROUP_6_10: [0x04, 0x04],
  LED_BRI_UP: [0x04, 0x05],
  LED_BRI_DOWN: [0x04, 0x06],
  LED_SPD_UP: [0x04, 0x07],
  LED_SPD_DOWN: [0x04, 0x08],
  LED_REC_1: [0x04, 0x09],
  LED_REC_2: [0x04, 0x0a],
  LED_REC_3: [0x04, 0x0b],
  WIN_LOCK: [0x04, 0x10],
  MO_FN: [0x05, 0x01],
  TG_GAMING: [0x05, 0x02],
  DF_BASE: [0x05, 0x00],
};

export interface BuiltHidCommand {
  opcode: string;
  commandName: string;
  payload: Uint8Array;
  chunks: Uint8Array[];
  hexPreview: string;
}

export function chunkTo64Bytes(payload: Uint8Array): Uint8Array[] {
  const chunks: Uint8Array[] = [];
  const chunkSize = 64;
  for (let offset = 0; offset < payload.length; offset += chunkSize) {
    const chunk = new Uint8Array(chunkSize);
    chunk.set(payload.slice(offset, offset + chunkSize));
    chunks.push(chunk);
  }
  if (chunks.length === 0) {
    chunks.push(new Uint8Array(chunkSize));
  }
  return chunks;
}

export function formatHexPreview(bytes: Uint8Array, maxBytes = 16): string {
  const slice = Array.from(bytes.slice(0, maxBytes)).map((b) =>
    b.toString(16).toUpperCase().padStart(2, '0')
  );
  return bytes.length > maxBytes ? `${slice.join(' ')} ...` : slice.join(' ');
}

function wrapCommand(
  cmdByte: number,
  subByte: number,
  name: string,
  body: Uint8Array
): BuiltHidCommand {
  const payload = new Uint8Array(Math.max(64, body.length + 4));
  payload[0] = 0x08;
  payload[1] = cmdByte;
  payload[2] = subByte;
  payload[3] = body.length & 0xff;
  payload.set(body, 4);

  const chunks = chunkTo64Bytes(payload);
  return {
    opcode: `0x08 0x${cmdByte.toString(16).toUpperCase().padStart(2, '0')}`,
    commandName: name,
    payload,
    chunks,
    hexPreview: formatHexPreview(payload, 14),
  };
}

export function buildTelemetryQuery(): BuiltHidCommand {
  const body = new Uint8Array([0x00, 0x01]);
  return wrapCommand(CMD.TELEMETRY_FW, 0x87, 'Запрос телеметрии и версии MCU', body);
}

export function buildSlotSwitchPacket(slotIndex: number): BuiltHidCommand {
  const body = new Uint8Array([slotIndex & 0x03]);
  return wrapCommand(
    CMD.SLOT_SWITCH,
    slotIndex & 0x03,
    `Переключение аппаратного слота #${(slotIndex & 0x03) + 1}`,
    body
  );
}

export function buildProfileHardwarePacket(profile: KeyboardProfile): BuiltHidCommand {
  const pollingCode =
    profile.hardware.pollingRate === 1000
      ? 0x01
      : profile.hardware.pollingRate === 500
      ? 0x02
      : profile.hardware.pollingRate === 250
      ? 0x04
      : 0x08;

  const baseHex = (profile.lighting.paletteColors?.[0] || profile.lighting.primaryColor).replace('#', '');
  const r = parseInt(baseHex.slice(0, 2), 16) || 225;
  const g = parseInt(baseHex.slice(2, 4), 16) || 29;
  const b = parseInt(baseHex.slice(4, 6), 16) || 72;
  const effectCode = EFFECT_CODE_MAP[profile.lighting.mode] ?? 0x0a;
  const brightness = profile.lighting.mode === 'off' ? 0 : profile.lighting.brightness;

  const body = new Uint8Array(16);
  body[0] = profile.slotIndex & 0x03;
  body[1] = pollingCode;
  body[2] = profile.hardware.debounceMs & 0xff;
  body[3] = profile.hardware.winKeyLocked ? 0x01 : 0x00;
  body[4] = profile.hardware.nkroEnabled ? 0x01 : 0x00;
  body[5] = profile.lighting.sleepMinutes & 0xff;
  body[6] = Math.round((brightness / 100) * 255);
  body[7] = Math.round((profile.lighting.speed / 100) * 255);
  body[8] = r;
  body[9] = g;
  body[10] = b;
  body[11] = effectCode;

  return wrapCommand(
    CMD.PROFILE_HW,
    profile.slotIndex & 0x03,
    `Запись параметров профиля (${profile.hardware.pollingRate} Гц, ${brightness}% RGB)`,
    body
  );
}

export function encodeAction(
  action: KeyAction,
  macroSlotMap: Record<string, number>
): [number, number] {
  const cat = action.category || 'key';
  const code = String(action.code || '');
  const label = String(action.label || '');

  if (cat === 'disabled' || code === 'NONE') {
    return [0x00, 0x00];
  }
  if (cat === 'macro') {
    const slot = macroSlotMap[action.macroId || ''] ?? 0;
    return [0x06, slot & 0x0f];
  }
  if (code in SPECIAL_ACTIONS) {
    return SPECIAL_ACTIONS[code];
  }
  const norm = label.toLowerCase().trim();
  if (norm in KEY_TO_HID) {
    return [0x01, KEY_TO_HID[norm]];
  }
  const normCode = code
    .toLowerCase()
    .replace('key', '')
    .replace('digit', '')
    .replace('qtkey_', '');
  if (normCode in KEY_TO_HID) {
    return [0x01, KEY_TO_HID[normCode]];
  }
  return [0x01, 0x04];
}

export function buildKeyMatrixPacket(
  layer: LayerId,
  keys: KD1BKeyDef[],
  bindings: Record<string, KeyAction>,
  swapCapsFn = false,
  macroSlotMap: Record<string, number> = {}
): BuiltHidCommand {
  const layerByte = layer === 'base' ? 0x00 : layer === 'fn' ? 0x01 : 0x02;
  const buf = new Uint8Array(252);
  const applySwap = swapCapsFn && layer === 'base';

  for (const kdef of keys) {
    const hid = KEY_TO_HID[kdef.id] ?? kdef.hidUsage ?? 0x00;
    let atype = 0x01;
    let acode = hid;

    if (applySwap && kdef.id === 'caps') {
      atype = 0x05;
      acode = 0x01;
    } else if (applySwap && kdef.id === 'fn') {
      atype = 0x01;
      acode = 0x39;
    }

    for (const mIdx of kdef.matrixIndices) {
      if (mIdx >= 0 && mIdx < 126) {
        buf[mIdx * 2] = atype;
        buf[mIdx * 2 + 1] = acode;
      }
    }
  }

  for (const [kid, act] of Object.entries(bindings)) {
    const kdef = keys.find((k) => k.id === kid);
    if (!kdef) continue;
    const [atype, acode] = encodeAction(act, macroSlotMap);
    for (const mIdx of kdef.matrixIndices) {
      if (mIdx >= 0 && mIdx < 126) {
        buf[mIdx * 2] = atype;
        buf[mIdx * 2 + 1] = acode;
      }
    }
  }

  return wrapCommand(
    CMD.KEY_MATRIX,
    layerByte,
    `Запись матрицы слоя «${layer}» (252 байта)`,
    buf
  );
}

export function packMacroSteps(steps: MacroDefinition['steps']): Uint8Array {
  const out: number[] = [];
  let pendingDelay = 15;

  for (const step of steps) {
    const stype = step.type || 'keydown';
    if (stype === 'delay') {
      pendingDelay = Math.max(1, Math.min(65535, Math.round(step.delayMs ?? 15)));
      if (out.length >= 4) {
        out[out.length - 2] = (pendingDelay >> 8) & 0xff;
        out[out.length - 1] = pendingDelay & 0xff;
        pendingDelay = 10;
      }
      continue;
    }
    if (out.length >= 240) break;

    const evCode = stype === 'keydown' ? 0x01 : 0x02;
    const kname = String(step.label || step.key || 'space').toLowerCase().trim();
    const hid = KEY_TO_HID[kname] ?? 0x2c;
    out.push(evCode, hid, (pendingDelay >> 8) & 0xff, pendingDelay & 0xff);
    pendingDelay = 10;
  }

  return new Uint8Array(out);
}

export function buildMacroPacket(macros: MacroDefinition[]): BuiltHidCommand {
  const capped = macros.slice(0, 16);
  const bytes: number[] = [capped.length];

  for (let mIdx = 0; mIdx < capped.length; mIdx++) {
    const macro = capped[mIdx];
    const repeatByte = REPEAT_MODE_MAP[macro.repeatMode] ?? 0;
    const packed = packMacroSteps(macro.steps);
    bytes.push(mIdx, repeatByte, packed.length & 0xff);
    for (let i = 0; i < packed.length; i++) {
      bytes.push(packed[i]);
    }
  }

  return wrapCommand(
    CMD.MACRO_SAVE,
    capped.length,
    `Упаковка ${capped.length} аппаратных макросов`,
    new Uint8Array(bytes)
  );
}

export function buildPlanarRgbFramePacket(
  planarRgb378: Uint8Array
): BuiltHidCommand {
  return wrapCommand(
    CMD.RGB_FRAME_HDR,
    CMD.RGB_FRAME_COMMIT,
    'Потоковый RGB-кадр (378 байт планарно)',
    planarRgb378
  );
}

export function buildFactoryResetPacket(): BuiltHidCommand {
  return wrapCommand(
    CMD.FACTORY_RESET,
    0xff,
    'Полный аппаратный сброс контроллера',
    new Uint8Array([0x55, 0xaa])
  );
}
