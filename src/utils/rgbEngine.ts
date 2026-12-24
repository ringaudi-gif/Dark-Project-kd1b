import { ActiveRipple, KD1BKeyDef, LightingConfig } from '../types/keyboard';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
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

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;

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

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * clamped),
    Math.round(c1[1] + (c2[1] - c1[1]) * clamped),
    Math.round(c1[2] + (c2[2] - c1[2]) * clamped),
  ];
}

export function computeKeyRgb(
  key: KD1BKeyDef,
  lighting: LightingConfig,
  timeMs: number,
  pressedKeys: Set<string>,
  lastPressedAt: Record<string, number>,
  ripples: ActiveRipple[]
): { rgbString: string; intensity: number } {
  if (lighting.mode === 'off' || lighting.brightness <= 0) {
    return { rgbString: 'rgb(30, 34, 44)', intensity: 0 };
  }

  const bri = lighting.brightness / 100;
  const spd = (lighting.speed / 50) * 0.0018;
  const t = timeMs * spd;
  const cx = key.x + key.w / 2;
  const cy = key.y + (key.h || 1) / 2;
  const primary = hexToRgb(lighting.primaryColor);
  const secondary = hexToRgb(lighting.secondaryColor);

  let r = 0;
  let g = 0;
  let b = 0;
  let localIntensity = 1;

  switch (lighting.mode) {
    case 'static': {
      [r, g, b] = primary;
      break;
    }

    case 'breathing': {
      const wave = (Math.sin(t * 1.8) + 1) / 2;
      const eased = wave * wave * (3 - 2 * wave);
      [r, g, b] = lerpColor([18, 20, 26], primary, 0.15 + eased * 0.85);
      localIntensity = 0.2 + eased * 0.8;
      break;
    }

    case 'wave': {
      let axis = cx / 23;
      if (lighting.direction === 'rtl') axis = 1 - cx / 23;
      if (lighting.direction === 'ttb') axis = cy / 6.35;
      if (lighting.direction === 'btt') axis = 1 - cy / 6.35;
      const hue = (axis * 360 - t * 140) % 360;
      [r, g, b] = hslToRgb(hue, 0.9, 0.54);
      break;
    }

    case 'spectrum': {
      const hue = (t * 95) % 360;
      [r, g, b] = hslToRgb(hue, 0.88, 0.54);
      break;
    }

    case 'aurora': {
      const wave1 = Math.sin(cx * 0.35 + t * 1.4);
      const wave2 = Math.cos(cy * 0.7 - t * 1.1);
      const mix = (wave1 + wave2 + 2) / 4;
      [r, g, b] = lerpColor(primary, secondary, mix);
      localIntensity = 0.55 + mix * 0.45;
      break;
    }

    case 'radar': {
      const dx = cx - 11.5;
      const dy = cy - 3.1;
      const angle = Math.atan2(dy, dx);
      const sweep = ((angle + t * 2.4) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const fade = Math.max(0, 1 - sweep / (Math.PI * 1.35));
      [r, g, b] = lerpColor(secondary, primary, fade);
      localIntensity = 0.18 + fade * 0.82;
      break;
    }

    case 'rain': {
      const colHash = ((Math.sin(Math.floor(cx * 1.5) * 78.233) * 43758.5453) % 1 + 1) % 1;
      const dropY = ((t * (1.9 + colHash * 1.4) + colHash * 7) % 8.5) - 1;
      const dist = dropY - cy;
      const trail = dist >= 0 && dist < 2.8 ? 1 - dist / 2.8 : 0;
      [r, g, b] = lerpColor([20, 24, 32], primary, trail);
      localIntensity = 0.12 + trail * 0.88;
      break;
    }

    case 'reactive': {
      const isDown = pressedKeys.has(key.id);
      const last = lastPressedAt[key.id] || 0;
      const elapsed = timeMs - last;
      const decay = isDown ? 1 : elapsed < 900 ? Math.max(0, 1 - elapsed / 900) : 0;
      [r, g, b] = lerpColor(secondary, primary, decay);
      localIntensity = 0.15 + decay * 0.85;
      break;
    }

    case 'ripple': {
      let peak = 0;
      for (const rip of ripples) {
        const age = (timeMs - rip.startedAt) / 1000;
        if (age < 0 || age > 1.5) continue;
        const radius = age * 16 * (0.6 + lighting.speed / 100);
        const dist = Math.hypot(cx - rip.originX, cy - rip.originY);
        const ring = Math.max(0, 1 - Math.abs(dist - radius) / 2.0) * (1 - age / 1.5);
        if (ring > peak) peak = ring;
      }
      if (pressedKeys.has(key.id)) peak = 1;
      [r, g, b] = lerpColor(secondary, primary, peak);
      localIntensity = 0.18 + peak * 0.82;
      break;
    }

    case 'custom': {
      const slotMap = lighting.customSlots?.[lighting.customSlot] || lighting.perKeyColors;
      const customHex = slotMap[key.id] || lighting.perKeyColors[key.id] || '#1E2430';
      [r, g, b] = hexToRgb(customHex);
      if (!slotMap[key.id] && !lighting.perKeyColors[key.id]) {
        localIntensity = 0.25;
      }
      break;
    }
  }

  const finalR = Math.round(r * bri);
  const finalG = Math.round(g * bri);
  const finalB = Math.round(b * bri);

  return {
    rgbString: `rgb(${finalR}, ${finalG}, ${finalB})`,
    intensity: localIntensity * bri,
  };
}
