"""RGB-движок v3 (Prism + LIGHTSYNC): 24 режима и многоцветные градиенты (2-6 цветов)."""
import math
from typing import Dict, List, Optional, Set, Tuple
from .layout_data import KeyDef

def hex_to_rgb(hex_str: str) -> Tuple[int, int, int]:
    clean = str(hex_str).strip().lstrip("#")
    if len(clean) != 6:
        return (225, 29, 72)
    try:
        return (int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))
    except ValueError:
        return (225, 29, 72)

def hsl_to_rgb(h: float, s: float, l: float) -> Tuple[int, int, int]:
    hue = h % 360.0
    c = (1.0 - abs(2.0 * l - 1.0)) * s
    x = c * (1.0 - abs(((hue / 60.0) % 2.0) - 1.0))
    m = l - c / 2.0
    if hue < 60: r, g, b = c, x, 0.0
    elif hue < 120: r, g, b = x, c, 0.0
    elif hue < 180: r, g, b = 0.0, c, x
    elif hue < 240: r, g, b = 0.0, x, c
    elif hue < 300: r, g, b = x, 0.0, c
    else: r, g, b = c, 0.0, x
    return (int(round((r + m) * 255)), int(round((g + m) * 255)), int(round((b + m) * 255)))

def lerp_color(c1: Tuple[int, int, int], c2: Tuple[int, int, int], t: float) -> Tuple[int, int, int]:
    clamped = max(0.0, min(1.0, t))
    return (
        int(round(c1[0] + (c2[0] - c1[0]) * clamped)),
        int(round(c1[1] + (c2[1] - c1[1]) * clamped)),
        int(round(c1[2] + (c2[2] - c1[2]) * clamped)),
    )

def sample_palette(palette: List[Tuple[int, int, int]], pos: float, cyclic: bool = True) -> Tuple[int, int, int]:
    """Плавная интерполяция по палитре из 2..14 цветов."""
    n = len(palette)
    if n == 0: return (225, 29, 72)
    if n == 1: return palette[0]
    if cyclic:
        p = (pos % 1.0 + 1.0) % 1.0
        scaled = p * n
        idx = int(math.floor(scaled)) % n
        nxt = (idx + 1) % n
        frac = scaled - math.floor(scaled)
        return lerp_color(palette[idx], palette[nxt], frac)
    else:
        p = max(0.0, min(1.0, pos))
        scaled = p * (n - 1)
        idx = min(n - 2, int(math.floor(scaled)))
        frac = scaled - idx
        return lerp_color(palette[idx], palette[idx + 1], frac)

def compute_heatmap_rgb(count: int, max_count: int) -> Tuple[Tuple[int, int, int], float]:
    if count <= 0 or max_count <= 0: return ((24, 28, 38), 0.15)
    ratio = min(1.0, count / float(max_count))
    if ratio < 0.35: col = lerp_color((37, 99, 235), (6, 182, 212), ratio / 0.35)
    elif ratio < 0.70: col = lerp_color((6, 182, 212), (245, 158, 11), (ratio - 0.35) / 0.35)
    else: col = lerp_color((245, 158, 11), (225, 29, 72), (ratio - 0.70) / 0.30)
    return (col, 0.35 + ratio * 0.65)

def compute_key_rgb(key: KeyDef, lighting: Dict, time_ms: float, pressed_keys: Set[str], last_pressed_at: Dict[str, float], ripples: List[Dict[str, float]], audio_bands: Optional[List[float]] = None) -> Tuple[Tuple[int, int, int], float]:
    mode = lighting.get("mode", "wave")
    brightness = int(lighting.get("brightness", 85))
    overlay = lighting.get("reactiveOverlay", "none")
    if (mode == "off" and overlay == "none") or brightness <= 0: return ((0, 0, 0), 0.0)

    bri = brightness / 100.0
    spd = (int(lighting.get("speed", 55)) / 50.0) * 0.0024
    t = time_ms * spd
    cx = key.x + key.w / 2.0
    cy = key.y + key.h / 2.0

    raw_pal = lighting.get("paletteColors")
    if isinstance(raw_pal, list) and len(raw_pal) >= 2:
        palette = [hex_to_rgb(c) for c in raw_pal[:14]]
    else:
        palette = [hex_to_rgb(lighting.get("primaryColor", "#E11D48")), hex_to_rgb(lighting.get("secondaryColor", "#F97316"))]

    primary = palette[0]; secondary = palette[-1]
    overlay_col = hex_to_rgb(lighting.get("reactiveOverlayColor", "#FFFFFF"))
    r, g, b = 0, 0, 0; local_intensity = 1.0

    if mode == "off": r, g, b = (0, 0, 0); local_intensity = 0.0
    elif mode == "static":
        if len(palette) > 2: r, g, b = sample_palette(palette, cx / 23.0, cyclic=False)
        else: r, g, b = primary
    elif mode == "breathing":
        cycle = (t * 0.45) % max(1, len(palette)); c_idx = int(math.floor(cycle)) % len(palette)
        wave = (math.sin(t * 2.2) + 1.0) / 2.0; eased = wave * wave * (3.0 - 2.0 * wave)
        r, g, b = lerp_color((14, 16, 22), palette[c_idx], 0.12 + eased * 0.88); local_intensity = 0.20 + eased * 0.80
    elif mode == "wave":
        direction = lighting.get("direction", "ltr"); axis = cx / 23.0
        if direction == "rtl": axis = 1.0 - cx / 23.0
        elif direction == "ttb": axis = cy / 6.35
        elif direction == "btt": axis = 1.0 - cy / 6.35
        hue = (axis * 360.0 - t * 145.0) % 360.0; r, g, b = hsl_to_rgb(hue, 0.94, 0.54)
    elif mode == "prism_flow":
        pos = (cx / 23.0) * 0.72 + (cy / 6.35) * 0.28 - t * 0.35
        r, g, b = sample_palette(palette, pos, cyclic=True)
    elif mode == "vortex":
        dx = cx - 11.5; dy = (cy - 3.15) * 2.2
        angle = (math.atan2(dy, dx) + math.pi) / (math.pi * 2.0)
        dist = math.hypot(dx, dy) / 14.0
        r, g, b = sample_palette(palette, angle + dist * 0.45 - t * 0.42, cyclic=True)
    elif mode == "kaleidoscope":
        sx = abs(cx - 11.5) / 11.5; sy = abs(cy - 3.15) / 3.15
        pattern = math.sin(sx * 4.5 - t * 1.8) * 0.5 + math.cos(sy * 4.5 + t * 1.5) * 0.5
        r, g, b = sample_palette(palette, (pattern + 1.0) / 2.0 + t * 0.2, cyclic=True)
    elif mode == "heartbeat":
        beat_phase = (t * 1.4) % 1.0
        pulse1 = math.exp(-((beat_phase - 0.18) ** 2) / 0.004)
        pulse2 = math.exp(-((beat_phase - 0.36) ** 2) / 0.006) * 0.75
        beat = max(pulse1, pulse2)
        dist = math.hypot(cx - 11.5, (cy - 3.15) * 2.0) / 13.5
        wave = max(0.0, 1.0 - abs(dist - beat * 1.15) / 0.45) * beat
        r, g, b = sample_palette(palette, dist * 0.7 + beat * 0.3, cyclic=False)
        r = int(r * (0.15 + wave * 0.85)); g = int(g * (0.15 + wave * 0.85)); b = int(b * (0.15 + wave * 0.85))
        local_intensity = 0.16 + wave * 0.84
    elif mode == "comet":
        row = int(round(cy)); row_seed = ((math.sin(row * 47.3 + 9.1) * 18372.1) % 1.0 + 1.0) % 1.0
        head_x = ((t * (7.5 + row_seed * 4.0) + row_seed * 28.0) % 30.0) - 4.0
        dist = head_x - cx
        if 0.0 <= dist < 6.5:
            tail = 1.0 - dist / 6.5; r, g, b = sample_palette(palette, tail + row * 0.15, cyclic=True)
            local_intensity = 0.2 + tail * 0.8
        else: r, g, b = (12, 15, 22); local_intensity = 0.12
    elif mode == "tetris":
        col = int(math.floor(cx / 1.5)); col_seed = ((math.sin(col * 31.7) * 9973.1) % 1.0 + 1.0) % 1.0
        cycle = (t * (1.2 + col_seed * 0.8) + col_seed * 5.0) % 6.0
        fill_y = 6.35 - (cycle / 6.0) * 6.35
        if cy >= fill_y: r, g, b = sample_palette(palette, (cy / 6.35) + col * 0.12, cyclic=True); local_intensity = 0.85
        else: r, g, b = (14, 17, 24); local_intensity = 0.14
    elif mode == "spectrum": hue = (t * 95.0) % 360.0; r, g, b = hsl_to_rgb(hue, 0.92, 0.54)
    elif mode == "aurora":
        curtain1 = math.sin(cx * 0.34 + t * 1.45); curtain2 = math.cos(cy * 0.68 - t * 1.15 + math.sin(cx * 0.2) * 1.2)
        mix = (curtain1 + curtain2 + 2.0) / 4.0; shimmer = 0.72 + 0.28 * math.sin(cx * 0.55 - cy * 0.4 + t * 2.1)
        r, g, b = sample_palette(palette, mix, cyclic=False); local_intensity = max(0.35, min(1.0, shimmer))
    elif mode == "audio":
        col_idx = max(0, min(22, int(math.floor(cx))))
        if audio_bands and len(audio_bands) > col_idx: level = max(0.0, min(1.0, audio_bands[col_idx]))
        else:
            beat = (math.sin(t * 5.2) + 1.0) / 2.0
            wave = (math.sin(col_idx * 0.55 - t * 4.1) + math.cos(col_idx * 0.9 + t * 6.3) + 2.0) / 4.0
            level = min(1.0, 0.2 + wave * (0.45 + beat * 0.45))
        row_norm = max(0.0, min(1.0, (6.35 - cy) / 6.35))
        if level >= row_norm:
            bar_pos = row_norm / max(0.15, level); r, g, b = sample_palette(list(reversed(palette)), bar_pos, cyclic=False)
            local_intensity = 0.45 + bar_pos * 0.55
        else: r, g, b = (14, 17, 24); local_intensity = 0.14
    elif mode == "plasma":
        v1 = math.sin(cx * 0.45 + t * 1.9); v2 = math.sin(cy * 0.90 - t * 1.6)
        v3 = math.sin((cx + cy) * 0.38 + t * 1.4); v4 = math.cos(math.hypot(cx - 11.5, cy - 3.1) * 0.65 - t * 2.0)
        mix = (v1 + v2 + v3 + v4 + 4.0) / 8.0
        r, g, b = sample_palette(palette, mix + t * 0.15, cyclic=True); local_intensity = 0.55 + mix * 0.45
    elif mode == "cyberpunk":
        diag = (cx / 23.0) * 0.7 + (cy / 6.35) * 0.3
        pulse = (math.sin(diag * math.pi * 2.0 - t * 2.4) + 1.0) / 2.0
        r, g, b = sample_palette(palette, pulse, cyclic=False); local_intensity = 0.70 + pulse * 0.30
    elif mode == "fire":
        turbulence = (math.sin(cx * 2.6 + t * 4.8) + math.cos(cy * 3.8 - t * 6.2) + math.sin((cx - cy) * 2.1 + t * 3.9))
        flicker = (turbulence + 3.0) / 6.0; bottom_bias = max(0.0, min(1.0, cy / 6.35))
        heat = max(0.0, min(1.0, flicker * 0.62 + bottom_bias * 0.48))
        r, g, b = sample_palette(list(reversed(palette)), heat, cyclic=False); local_intensity = 0.48 + heat * 0.52
    elif mode == "starlight":
        seed = ((math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453) % 1.0 + 1.0) % 1.0
        phase = t * (2.6 + seed * 3.4) + seed * 18.0; twinkle = (math.sin(phase) + 1.0) / 2.0; spark = twinkle ** 5
        star_col = palette[int(seed * len(palette)) % len(palette)]
        bg = (int(secondary[0] * 0.2), int(secondary[1] * 0.2), int(secondary[2] * 0.2))
        r, g, b = lerp_color(bg, star_col, spark); local_intensity = 0.16 + spark * 0.84
    elif mode == "helix":
        phase = cx * 0.48 - t * 2.6; y_mid = 3.15
        strand1 = abs(cy - (y_mid + math.sin(phase) * 2.4)); strand2 = abs(cy - (y_mid - math.sin(phase) * 2.4))
        d1 = max(0.0, 1.0 - strand1 / 1.35); d2 = max(0.0, 1.0 - strand2 / 1.35)
        if d1 >= d2: r, g, b = lerp_color((14, 18, 24), primary, d1); local_intensity = 0.18 + d1 * 0.82
        else: r, g, b = lerp_color((14, 18, 24), secondary, d2); local_intensity = 0.18 + d2 * 0.82
    elif mode == "matrix":
        col_idx = math.floor(cx * 1.35); col_hash = ((math.sin(col_idx * 91.7 + 13.1) * 19283.43) % 1.0 + 1.0) % 1.0
        head = ((t * (2.5 + col_hash * 1.7) + col_hash * 9.5) % 9.5) - 1.5; dist = head - cy
        if 0.0 <= dist < 3.4: trail = 1.0 - dist / 3.4; r, g, b = sample_palette(list(reversed(palette)), trail, cyclic=False); local_intensity = 0.15 + trail * 0.85
        else: r, g, b = (int(secondary[0] * 0.14), int(secondary[1] * 0.14), int(secondary[2] * 0.14)); local_intensity = 0.12
    elif mode == "radar":
        dx = cx - 11.5; dy = cy - 3.1; angle = math.atan2(dy, dx)
        sweep = ((angle + t * 2.6) % (math.pi * 2.0) + math.pi * 2.0) % (math.pi * 2.0)
        fade = max(0.0, 1.0 - sweep / (math.pi * 1.35))
        r, g, b = sample_palette(list(reversed(palette)), fade, cyclic=False); local_intensity = 0.20 + fade * 0.80
    elif mode == "rain":
        col_hash = ((math.sin(math.floor(cx * 1.5) * 78.233) * 43758.5453) % 1.0 + 1.0) % 1.0
        drop_y = ((t * (2.1 + col_hash * 1.5) + col_hash * 7.5) % 8.5) - 1.0; dist = drop_y - cy
        trail = 1.0 - dist / 2.8 if 0.0 <= dist < 2.8 else 0.0
        bg = (int(secondary[0] * 0.18), int(secondary[1] * 0.18), int(secondary[2] * 0.18))
        r, g, b = lerp_color(bg, primary, trail); local_intensity = 0.16 + trail * 0.84
    elif mode == "reactive":
        is_down = key.id in pressed_keys; last = last_pressed_at.get(key.id, 0.0); elapsed = time_ms - last
        decay = 1.0 if is_down else (max(0.0, 1.0 - elapsed / 1100.0) if elapsed < 1100.0 else 0.0)
        r, g, b = sample_palette(list(reversed(palette)), decay, cyclic=False); local_intensity = 0.20 + decay * 0.80
    elif mode == "ripple":
        peak = 0.0; speed_factor = 0.65 + int(lighting.get("speed", 55)) / 95.0
        for rip in ripples:
            age = (time_ms - rip["startedAt"]) / 1000.0
            if age < 0.0 or age > 1.6: continue
            radius = age * 15.5 * speed_factor; dist = math.hypot(cx - rip["originX"], cy - rip["originY"])
            ring = max(0.0, 1.0 - abs(dist - radius) / 2.2) * (1.0 - age / 1.6)
            if ring > peak: peak = ring
        if key.id in pressed_keys: peak = 1.0
        r, g, b = sample_palette(list(reversed(palette)), peak, cyclic=False); local_intensity = 0.18 + peak * 0.82
    elif mode == "custom":
        slot = str(lighting.get("customSlot", 1)); slots = lighting.get("customSlots", {})
        slot_map = slots.get(slot, lighting.get("perKeyColors", {}))
        custom_hex = slot_map.get(key.id) or lighting.get("perKeyColors", {}).get(key.id)
        if custom_hex: r, g, b = hex_to_rgb(custom_hex)
        else: r, g, b = (24, 28, 38); local_intensity = 0.20

    # Слой статичных цветовых акцентов (WASD, F1-F4, Пробел и др.) поверх любого эффекта
    accent_map = lighting.get("accentColors")
    if isinstance(accent_map, dict) and key.id in accent_map:
        acc_hex = accent_map[key.id]
        if acc_hex:
            r, g, b = hex_to_rgb(acc_hex)
            local_intensity = max(local_intensity, 0.95)

    if overlay != "none":
        ov_intensity = max(0.1, min(1.0, int(lighting.get("reactiveOverlayIntensity", 90)) / 100.0))
        ov_dur_sec = max(0.2, min(3.0, int(lighting.get("reactiveOverlayDuration", 850)) / 1000.0))
        ov_width = max(0.4, min(3.5, float(lighting.get("reactiveOverlayWidth", 1.6))))
        ov_color_mode = lighting.get("reactiveOverlayColorMode", "fixed")

        if ov_color_mode == "palette":
            ov_target_col = sample_palette(palette, (cx / 23.0) * 0.6 + (cy / 6.35) * 0.4 - t * 0.4, cyclic=True)
        else:
            ov_target_col = overlay_col

        ov_strength = 0.0
        if overlay == "flash":
            is_down = key.id in pressed_keys
            last = last_pressed_at.get(key.id, 0.0)
            elapsed = (time_ms - last) / 1000.0
            ov_strength = 1.0 if is_down else (max(0.0, 1.0 - elapsed / ov_dur_sec) if elapsed < ov_dur_sec else 0.0)

        elif overlay == "trail":
            is_down = key.id in pressed_keys
            last = last_pressed_at.get(key.id, 0.0)
            elapsed = (time_ms - last) / 1000.0
            trail_dur = max(0.5, ov_dur_sec * 2.2)
            ov_strength = 1.0 if is_down else (max(0.0, (1.0 - elapsed / trail_dur) ** 1.4) if elapsed < trail_dur else 0.0)

        elif overlay == "ripple":
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    progress = age / ov_dur_sec
                    radius = progress * 22.0
                    dist = math.hypot(cx - rip["originX"], cy - rip["originY"])
                    ring = max(0.0, 1.0 - abs(dist - radius) / ov_width) * (1.0 - progress)
                    if ring > ov_strength:
                        ov_strength = ring

        elif overlay == "shockwave":
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    progress = age / ov_dur_sec
                    fade = 1.0 - progress
                    dist = math.hypot(cx - rip["originX"], cy - rip["originY"])
                    r1 = progress * 24.0
                    r2 = max(0.0, (progress - 0.14) * 20.0)
                    ring1 = max(0.0, 1.0 - abs(dist - r1) / ov_width)
                    ring2 = max(0.0, 1.0 - abs(dist - r2) / max(0.5, ov_width * 0.85)) * 0.75
                    val = max(ring1, ring2) * fade
                    if val > ov_strength:
                        ov_strength = val

        elif overlay == "crosshair":
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    fade = 1.0 - age / ov_dur_sec
                    dx = abs(cx - rip["originX"])
                    dy = abs(cy - rip["originY"])
                    half_w = ov_width * 0.45
                    if dx < half_w or dy < half_w * 0.85:
                        ov_strength = max(ov_strength, fade * 0.95)

        elif overlay == "row_wave":
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    progress = age / ov_dur_sec
                    dy = abs(cy - rip["originY"])
                    if dy < max(0.55, ov_width * 0.4):
                        wave_x = progress * 24.0
                        dx = abs(cx - rip["originX"])
                        beam = max(0.0, 1.0 - abs(dx - wave_x) / (ov_width * 1.4)) * (1.0 - progress)
                        ov_strength = max(ov_strength, beam)

        elif overlay == "col_beam":
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    dx = abs(cx - rip["originX"])
                    if dx < max(0.65, ov_width * 0.5):
                        fade = 1.0 - age / ov_dur_sec
                        ov_strength = max(ov_strength, fade * 0.95)

        elif overlay == "diamond":
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    progress = age / ov_dur_sec
                    manhattan = abs(cx - rip["originX"]) + abs(cy - rip["originY"]) * 1.4
                    radius = progress * 23.0
                    ring = max(0.0, 1.0 - abs(manhattan - radius) / ov_width) * (1.0 - progress)
                    ov_strength = max(ov_strength, ring)

        elif overlay == "starburst":
            seed = ((math.sin(cx * 17.13 + cy * 91.7) * 43758.5453) % 1.0 + 1.0) % 1.0
            max_rad = 2.5 + ov_width * 1.6
            for rip in ripples:
                age = (time_ms - rip["startedAt"]) / 1000.0
                if 0.0 <= age <= ov_dur_sec:
                    progress = age / ov_dur_sec
                    dist = math.hypot(cx - rip["originX"], cy - rip["originY"])
                    if dist <= max_rad:
                        twinkle = (math.sin(age * 28.0 + seed * 12.0) + 1.0) / 2.0
                        fade = (1.0 - progress) * (1.0 - dist / (max_rad + 0.3))
                        ov_strength = max(ov_strength, fade * (0.35 + twinkle * 0.65))

        ov_strength *= ov_intensity
        if ov_strength > 0.01:
            r, g, b = lerp_color((r, g, b), ov_target_col, ov_strength)
            local_intensity = max(local_intensity, ov_strength)

    final_r = int(round(r * bri)); final_g = int(round(g * bri)); final_b = int(round(b * bri))
    return ((final_r, final_g, final_b), local_intensity * bri)
