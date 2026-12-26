import { ActiveRipple, KD1BKeyDef, LightingConfig } from '../types/keyboard';

type RgbTuple = [number, number, number];

function hexToRgb(hex: string): RgbTuple {
  const clean = String(hex || '').trim().replace('#', '');
  if (clean.length !== 6) return [225, 29, 72];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isNaN(r) ? 225 : r,
    Number.isNaN(g) ? 29 : g,
    Number.isNaN(b) ? 72 : b,
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .toUpperCase()
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hslToRgb(h: number, s: number, l: number): RgbTuple {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function lerpColor(c1: RgbTuple, c2: RgbTuple, t: number): RgbTuple {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * clamped),
    Math.round(c1[1] + (c2[1] - c1[1]) * clamped),
    Math.round(c1[2] + (c2[2] - c1[2]) * clamped),
  ];
}

export function samplePalette(
  palette: RgbTuple[],
  pos: number,
  cyclic = true
): RgbTuple {
  const n = palette.length;
  if (n === 0) return [225, 29, 72];
  if (n === 1) return palette[0];

  if (cyclic) {
    const p = ((pos % 1) + 1) % 1;
    const scaled = p * n;
    const idx = Math.floor(scaled) % n;
    const nxt = (idx + 1) % n;
    const frac = scaled - Math.floor(scaled);
    return lerpColor(palette[idx], palette[nxt], frac);
  }

  const p = Math.max(0, Math.min(1, pos));
  const scaled = p * (n - 1);
  const idx = Math.min(n - 2, Math.floor(scaled));
  const frac = scaled - idx;
  return lerpColor(palette[idx], palette[idx + 1], frac);
}

export function computeKeyRgb(
  key: KD1BKeyDef,
  lighting: LightingConfig,
  timeMs: number,
  pressedKeys: Set<string>,
  lastPressedAt: Record<string, number>,
  ripples: ActiveRipple[],
  audioBands?: number[]
): { rgbString: string; hex: string; r: number; g: number; b: number; intensity: number } {
  const overlay = lighting.reactiveOverlay || 'none';
  if ((lighting.mode === 'off' && overlay === 'none') || lighting.brightness <= 0) {
    return {
      rgbString: 'rgb(30, 34, 44)',
      hex: '#1E222C',
      r: 0,
      g: 0,
      b: 0,
      intensity: 0,
    };
  }

  const bri = lighting.brightness / 100;
  const spd = (lighting.speed / 50) * 0.0024;
  const t = timeMs * spd;
  const cx = key.x + key.w / 2;
  const cy = key.y + (key.h || 1) / 2;

  const rawPalette = lighting.paletteColors;
  const palette: RgbTuple[] =
    Array.isArray(rawPalette) && rawPalette.length >= 2
      ? rawPalette.slice(0, 14).map(hexToRgb)
      : [hexToRgb(lighting.primaryColor), hexToRgb(lighting.secondaryColor)];
  const reversedPalette = [...palette].reverse();

  const primary = palette[0];
  const secondary = palette[palette.length - 1];

  let r = 0;
  let g = 0;
  let b = 0;
  let localIntensity = 1;

  switch (lighting.mode) {
    case 'off': {
      r = 0;
      g = 0;
      b = 0;
      localIntensity = 0;
      break;
    }

    case 'static': {
      if (palette.length > 2) {
        [r, g, b] = samplePalette(palette, cx / 23, false);
      } else {
        [r, g, b] = primary;
      }
      break;
    }

    case 'breathing': {
      const cycle = (t * 0.45) % Math.max(1, palette.length);
      const cIdx = Math.floor(cycle) % palette.length;
      const wave = (Math.sin(t * 2.2) + 1) / 2;
      const eased = wave * wave * (3 - 2 * wave);
      [r, g, b] = lerpColor([14, 16, 22], palette[cIdx], 0.12 + eased * 0.88);
      localIntensity = 0.2 + eased * 0.8;
      break;
    }

    case 'wave': {
      let axis = cx / 23;
      if (lighting.direction === 'rtl') axis = 1 - cx / 23;
      if (lighting.direction === 'ttb') axis = cy / 6.35;
      if (lighting.direction === 'btt') axis = 1 - cy / 6.35;
      const hue = (axis * 360 - t * 145) % 360;
      [r, g, b] = hslToRgb(hue, 0.94, 0.54);
      break;
    }

    case 'prism_flow': {
      const pos = (cx / 23) * 0.72 + (cy / 6.35) * 0.28 - t * 0.35;
      [r, g, b] = samplePalette(palette, pos, true);
      break;
    }

    case 'vortex': {
      const dx = cx - 11.5;
      const dy = (cy - 3.15) * 2.2;
      const angle = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
      const dist = Math.hypot(dx, dy) / 14;
      [r, g, b] = samplePalette(palette, angle + dist * 0.45 - t * 0.42, true);
      break;
    }

    case 'kaleidoscope': {
      const sx = Math.abs(cx - 11.5) / 11.5;
      const sy = Math.abs(cy - 3.15) / 3.15;
      const pattern = Math.sin(sx * 4.5 - t * 1.8) * 0.5 + Math.cos(sy * 4.5 + t * 1.5) * 0.5;
      [r, g, b] = samplePalette(palette, (pattern + 1) / 2 + t * 0.2, true);
      break;
    }

    case 'heartbeat': {
      const beatPhase = (t * 1.4) % 1;
      const pulse1 = Math.exp(-((beatPhase - 0.18) ** 2) / 0.004);
      const pulse2 = Math.exp(-((beatPhase - 0.36) ** 2) / 0.006) * 0.75;
      const beat = Math.max(pulse1, pulse2);
      const dist = Math.hypot(cx - 11.5, (cy - 3.15) * 2) / 13.5;
      const wave = Math.max(0, 1 - Math.abs(dist - beat * 1.15) / 0.45) * beat;
      const baseCol = samplePalette(palette, dist * 0.7 + beat * 0.3, false);
      const amp = 0.15 + wave * 0.85;
      r = Math.round(baseCol[0] * amp);
      g = Math.round(baseCol[1] * amp);
      b = Math.round(baseCol[2] * amp);
      localIntensity = 0.16 + wave * 0.84;
      break;
    }

    case 'comet': {
      const row = Math.round(cy);
      const rowSeed = (((Math.sin(row * 47.3 + 9.1) * 18372.1) % 1) + 1) % 1;
      const headX = ((t * (7.5 + rowSeed * 4) + rowSeed * 28) % 30) - 4;
      const dist = headX - cx;
      if (dist >= 0 && dist < 6.5) {
        const tail = 1 - dist / 6.5;
        [r, g, b] = samplePalette(palette, tail + row * 0.15, true);
        localIntensity = 0.2 + tail * 0.8;
      } else {
        [r, g, b] = [12, 15, 22];
        localIntensity = 0.12;
      }
      break;
    }

    case 'tetris': {
      const col = Math.floor(cx / 1.5);
      const colSeed = (((Math.sin(col * 31.7) * 9973.1) % 1) + 1) % 1;
      const cycle = (t * (1.2 + colSeed * 0.8) + colSeed * 5) % 6;
      const fillY = 6.35 - (cycle / 6) * 6.35;
      if (cy >= fillY) {
        [r, g, b] = samplePalette(palette, cy / 6.35 + col * 0.12, true);
        localIntensity = 0.85;
      } else {
        [r, g, b] = [14, 17, 24];
        localIntensity = 0.14;
      }
      break;
    }

    case 'spectrum': {
      const hue = (t * 95) % 360;
      [r, g, b] = hslToRgb(hue, 0.92, 0.54);
      break;
    }

    case 'aurora': {
      const curtain1 = Math.sin(cx * 0.34 + t * 1.45);
      const curtain2 = Math.cos(cy * 0.68 - t * 1.15 + Math.sin(cx * 0.2) * 1.2);
      const mix = (curtain1 + curtain2 + 2) / 4;
      const shimmer = 0.72 + 0.28 * Math.sin(cx * 0.55 - cy * 0.4 + t * 2.1);
      [r, g, b] = samplePalette(palette, mix, false);
      localIntensity = Math.max(0.35, Math.min(1, shimmer));
      break;
    }

    case 'audio': {
      const colIdx = Math.max(0, Math.min(22, Math.floor(cx)));
      let level = 0;
      if (audioBands && audioBands.length > colIdx) {
        level = Math.max(0, Math.min(1, audioBands[colIdx]));
      } else {
        const beat = (Math.sin(t * 5.2) + 1) / 2;
        const wave = (Math.sin(colIdx * 0.55 - t * 4.1) + Math.cos(colIdx * 0.9 + t * 6.3) + 2) / 4;
        level = Math.min(1, 0.2 + wave * (0.45 + beat * 0.45));
      }
      const rowNorm = Math.max(0, Math.min(1, (6.35 - cy) / 6.35));
      if (level >= rowNorm) {
        const barPos = rowNorm / Math.max(0.15, level);
        [r, g, b] = samplePalette(reversedPalette, barPos, false);
        localIntensity = 0.45 + barPos * 0.55;
      } else {
        [r, g, b] = [14, 17, 24];
        localIntensity = 0.14;
      }
      break;
    }

    case 'plasma': {
      const v1 = Math.sin(cx * 0.45 + t * 1.9);
      const v2 = Math.sin(cy * 0.9 - t * 1.6);
      const v3 = Math.sin((cx + cy) * 0.38 + t * 1.4);
      const v4 = Math.cos(Math.hypot(cx - 11.5, cy - 3.1) * 0.65 - t * 2);
      const mix = (v1 + v2 + v3 + v4 + 4) / 8;
      [r, g, b] = samplePalette(palette, mix + t * 0.15, true);
      localIntensity = 0.55 + mix * 0.45;
      break;
    }

    case 'cyberpunk': {
      const diag = (cx / 23) * 0.7 + (cy / 6.35) * 0.3;
      const pulse = (Math.sin(diag * Math.PI * 2 - t * 2.4) + 1) / 2;
      [r, g, b] = samplePalette(palette, pulse, false);
      localIntensity = 0.7 + pulse * 0.3;
      break;
    }

    case 'fire': {
      const turbulence =
        Math.sin(cx * 2.6 + t * 4.8) +
        Math.cos(cy * 3.8 - t * 6.2) +
        Math.sin((cx - cy) * 2.1 + t * 3.9);
      const flicker = (turbulence + 3) / 6;
      const bottomBias = Math.max(0, Math.min(1, cy / 6.35));
      const heat = Math.max(0, Math.min(1, flicker * 0.62 + bottomBias * 0.48));
      [r, g, b] = samplePalette(reversedPalette, heat, false);
      localIntensity = 0.48 + heat * 0.52;
      break;
    }

    case 'starlight': {
      const seed = (((Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453) % 1) + 1) % 1;
      const phase = t * (2.6 + seed * 3.4) + seed * 18;
      const twinkle = (Math.sin(phase) + 1) / 2;
      const spark = Math.pow(twinkle, 5);
      const starCol = palette[Math.floor(seed * palette.length) % palette.length];
      const bg: RgbTuple = [
        Math.round(secondary[0] * 0.2),
        Math.round(secondary[1] * 0.2),
        Math.round(secondary[2] * 0.2),
      ];
      [r, g, b] = lerpColor(bg, starCol, spark);
      localIntensity = 0.16 + spark * 0.84;
      break;
    }

    case 'helix': {
      const phase = cx * 0.48 - t * 2.6;
      const yMid = 3.15;
      const strand1 = Math.abs(cy - (yMid + Math.sin(phase) * 2.4));
      const strand2 = Math.abs(cy - (yMid - Math.sin(phase) * 2.4));
      const d1 = Math.max(0, 1 - strand1 / 1.35);
      const d2 = Math.max(0, 1 - strand2 / 1.35);
      if (d1 >= d2) {
        [r, g, b] = lerpColor([14, 18, 24], primary, d1);
        localIntensity = 0.18 + d1 * 0.82;
      } else {
        [r, g, b] = lerpColor([14, 18, 24], secondary, d2);
        localIntensity = 0.18 + d2 * 0.82;
      }
      break;
    }

    case 'matrix': {
      const colIdx = Math.floor(cx * 1.35);
      const colHash = (((Math.sin(colIdx * 91.7 + 13.1) * 19283.43) % 1) + 1) % 1;
      const head = ((t * (2.5 + colHash * 1.7) + colHash * 9.5) % 9.5) - 1.5;
      const dist = head - cy;
      if (dist >= 0 && dist < 3.4) {
        const trail = 1 - dist / 3.4;
        [r, g, b] = samplePalette(reversedPalette, trail, false);
        localIntensity = 0.15 + trail * 0.85;
      } else {
        r = Math.round(secondary[0] * 0.14);
        g = Math.round(secondary[1] * 0.14);
        b = Math.round(secondary[2] * 0.14);
        localIntensity = 0.12;
      }
      break;
    }

    case 'radar': {
      const dx = cx - 11.5;
      const dy = cy - 3.1;
      const angle = Math.atan2(dy, dx);
      const sweep = ((angle + t * 2.6) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const fade = Math.max(0, 1 - sweep / (Math.PI * 1.35));
      [r, g, b] = samplePalette(reversedPalette, fade, false);
      localIntensity = 0.2 + fade * 0.8;
      break;
    }

    case 'rain': {
      const colHash = (((Math.sin(Math.floor(cx * 1.5) * 78.233) * 43758.5453) % 1) + 1) % 1;
      const dropY = ((t * (2.1 + colHash * 1.5) + colHash * 7.5) % 8.5) - 1;
      const dist = dropY - cy;
      const trail = dist >= 0 && dist < 2.8 ? 1 - dist / 2.8 : 0;
      const bg: RgbTuple = [
        Math.round(secondary[0] * 0.18),
        Math.round(secondary[1] * 0.18),
        Math.round(secondary[2] * 0.18),
      ];
      [r, g, b] = lerpColor(bg, primary, trail);
      localIntensity = 0.16 + trail * 0.84;
      break;
    }

    case 'reactive': {
      const isDown = pressedKeys.has(key.id);
      const last = lastPressedAt[key.id] || 0;
      const elapsed = timeMs - last;
      const decay = isDown ? 1 : elapsed < 1100 ? Math.max(0, 1 - elapsed / 1100) : 0;
      [r, g, b] = samplePalette(reversedPalette, decay, false);
      localIntensity = 0.2 + decay * 0.8;
      break;
    }

    case 'ripple': {
      let peak = 0;
      const speedFactor = 0.65 + lighting.speed / 95;
      for (const rip of ripples) {
        const age = (timeMs - rip.startedAt) / 1000;
        if (age < 0 || age > 1.6) continue;
        const radius = age * 15.5 * speedFactor;
        const dist = Math.hypot(cx - rip.originX, cy - rip.originY);
        const ring = Math.max(0, 1 - Math.abs(dist - radius) / 2.2) * (1 - age / 1.6);
        if (ring > peak) peak = ring;
      }
      if (pressedKeys.has(key.id)) peak = 1;
      [r, g, b] = samplePalette(reversedPalette, peak, false);
      localIntensity = 0.18 + peak * 0.82;
      break;
    }

    case 'custom': {
      const slotMap = lighting.customSlots?.[lighting.customSlot] || lighting.perKeyColors;
      const customHex = slotMap[key.id] || lighting.perKeyColors[key.id] || '#181C26';
      [r, g, b] = hexToRgb(customHex);
      if (!slotMap[key.id] && !lighting.perKeyColors[key.id]) {
        localIntensity = 0.2;
      }
      break;
    }
  }

  // SteelSeries Prism Dual-Layer Reactive Overlay
  if (overlay !== 'none') {
    const reactRgb = hexToRgb(lighting.reactiveColor || '#FFFFFF');
    const decayMs = Math.max(150, lighting.reactiveDecayMs || 550);
    let reactFactor = 0;

    if (overlay === 'flash') {
      const isDown = pressedKeys.has(key.id);
      const last = lastPressedAt[key.id] || 0;
      const elapsed = timeMs - last;
      reactFactor = isDown ? 1 : elapsed < decayMs ? Math.max(0, 1 - elapsed / decayMs) : 0;
    } else if (overlay === 'ripple') {
      const durationSec = decayMs / 1000 + 0.6;
      for (const rip of ripples) {
        const age = (timeMs - rip.startedAt) / 1000;
        if (age < 0 || age > durationSec) continue;
        const radius = age * 16.5;
        const dist = Math.hypot(cx - rip.originX, cy - rip.originY);
        const ring = Math.max(0, 1 - Math.abs(dist - radius) / 1.9) * (1 - age / durationSec);
        if (ring > reactFactor) reactFactor = ring;
      }
      if (pressedKeys.has(key.id)) reactFactor = 1;
    } else if (overlay === 'crosshair') {
      for (const rip of ripples) {
        const elapsed = timeMs - rip.startedAt;
        if (elapsed < 0 || elapsed > decayMs) continue;
        const fade = 1 - elapsed / decayMs;
        const sameRow = Math.abs(cy - rip.originY) < 0.65;
        const sameCol = Math.abs(cx - rip.originX) < 0.75;
        if (sameRow || sameCol) {
          const hit = (sameRow && sameCol ? 1 : 0.78) * fade;
          if (hit > reactFactor) reactFactor = hit;
        }
      }
      if (pressedKeys.has(key.id)) reactFactor = 1;
    } else if (overlay === 'shockwave') {
      const durationSec = decayMs / 1000 + 0.55;
      for (const rip of ripples) {
        const age = (timeMs - rip.startedAt) / 1000;
        if (age < 0 || age > durationSec) continue;
        const progress = age / durationSec;
        const radius = age * 22.5;
        const dist = Math.hypot(cx - rip.originX, cy - rip.originY);
        const primaryWave = Math.max(0, 1 - Math.abs(dist - radius) / 2.3);
        const echoWave = Math.max(0, 1 - Math.abs(dist - radius * 0.56) / 1.55) * 0.72;
        const strength = Math.max(primaryWave, echoWave) * (1 - progress * progress);
        if (strength > reactFactor) reactFactor = strength;
      }
      if (pressedKeys.has(key.id)) reactFactor = 1;
    } else if (overlay === 'heatmap_pulse') {
      const windowMs = decayMs * 2.4;
      let heat = 0;
      for (const rip of ripples) {
        const elapsed = timeMs - rip.startedAt;
        if (elapsed < 0 || elapsed > windowMs) continue;
        const dist = Math.hypot(cx - rip.originX, (cy - rip.originY) * 1.15);
        if (dist < 2.35) {
          const falloff = 1 - dist / 2.35;
          const timeFade = 1 - elapsed / windowMs;
          heat += falloff * timeFade * 0.72;
        }
      }
      reactFactor = Math.min(1, heat);
      if (pressedKeys.has(key.id)) reactFactor = 1;
    } else if (overlay === 'spark_burst') {
      const durationSec = decayMs / 1000 + 0.35;
      for (const rip of ripples) {
        const age = (timeMs - rip.startedAt) / 1000;
        if (age < 0 || age > durationSec) continue;
        const dist = Math.hypot(cx - rip.originX, cy - rip.originY);
        const hash = (((Math.sin(cx * 19.7 + cy * 37.3 + (rip.id % 131)) * 43758.5453) % 1) + 1) % 1;
        const progress = age / durationSec;
        if (dist < 0.75) {
          reactFactor = Math.max(reactFactor, 1 - progress);
        } else if (dist < 6.8 && hash > 0.48) {
          const target = age * (8.5 + hash * 8);
          const spark = Math.max(0, 1 - Math.abs(dist - target) / 1.45);
          const flicker = 0.55 + 0.45 * Math.sin(age * 36 + hash * 15);
          const hit = spark * flicker * (1 - progress);
          if (hit > reactFactor) reactFactor = hit;
        }
      }
      if (pressedKeys.has(key.id)) reactFactor = 1;
    } else if (overlay === 'row_wave') {
      for (const rip of ripples) {
        const elapsed = timeMs - rip.startedAt;
        if (elapsed < 0 || elapsed > decayMs) continue;
        if (Math.abs(cy - rip.originY) < 0.75) {
          const progress = elapsed / decayMs;
          const travel = progress * 19;
          const dx = Math.abs(cx - rip.originX);
          const beam = Math.max(0, 1 - Math.abs(dx - travel) / 2.2) * (1 - progress * 0.85);
          const core = dx < 0.75 ? (1 - progress) * 0.9 : 0;
          const hit = Math.max(beam, core);
          if (hit > reactFactor) reactFactor = hit;
        }
      }
      if (pressedKeys.has(key.id)) reactFactor = 1;
    } else if (overlay === 'starburst') {
      for (const rip of ripples) {
        const elapsed = timeMs - rip.startedAt;
        if (elapsed < 0 || elapsed > decayMs) continue;
        const progress = elapsed / decayMs;
        const dx = Math.abs(cx - rip.originX);
        const dy = Math.abs(cy - rip.originY) * 1.1;
        const diagDist = Math.abs(dx - dy);
        const reach = progress * 16 + 1.4;
        const dist = Math.hypot(dx, dy);
        if (diagDist < 0.9 && dist <= reach) {
          const lineFade = 1 - diagDist / 0.9;
          const radialFade = Math.max(0, 1 - Math.abs(dist - reach * 0.7) / 4.8);
          const hit = lineFade * Math.max(0.35, radialFade) * (1 - progress);
          if (hit > reactFactor) reactFactor = hit;
        }
      }
      if (pressedKeys.has(key.id)) reactFactor = 1;
    }

    if (reactFactor > 0.01) {
      [r, g, b] = lerpColor([r, g, b], reactRgb, Math.min(1, reactFactor));
      localIntensity = Math.max(localIntensity, 0.35 + reactFactor * 0.65);
    }
  }

  const finalR = Math.round(r * bri);
  const finalG = Math.round(g * bri);
  const finalB = Math.round(b * bri);

  return {
    rgbString: `rgb(${finalR}, ${finalG}, ${finalB})`,
    hex: rgbToHex(finalR, finalG, finalB),
    r: finalR,
    g: finalG,
    b: finalB,
    intensity: localIntensity * bri,
  };
}

export function buildPlanarMatrixBuffer(
  keys: KD1BKeyDef[],
  lighting: LightingConfig,
  timeMs: number,
  pressedKeys: Set<string>,
  lastPressedAt: Record<string, number>,
  ripples: ActiveRipple[],
  audioBands?: number[]
): Uint8Array {
  const buf = new Uint8Array(378);
  for (const key of keys) {
    if (!key.matrixIndices || key.matrixIndices.length === 0) continue;
    const { r, g, b } = computeKeyRgb(
      key,
      lighting,
      timeMs,
      pressedKeys,
      lastPressedAt,
      ripples,
      audioBands
    );
    for (const mIdx of key.matrixIndices) {
      if (mIdx >= 0 && mIdx < 126) {
        buf[mIdx] = r;
        buf[126 + mIdx] = g;
        buf[252 + mIdx] = b;
      }
    }
  }
  return buf;
}
