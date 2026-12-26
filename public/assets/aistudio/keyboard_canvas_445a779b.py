"""Адаптивный 104-клавишный макет KD1b v2: Тепловая карта, KPM, блокировки G HUB, SOCD и жесты."""
import time
from typing import Dict, List, Optional, Set, Tuple
from PyQt6.QtCore import QPointF, QRectF, QSize, Qt, QTimer, pyqtSignal
from PyQt6.QtGui import QColor, QFont, QMouseEvent, QPainter, QPen
from PyQt6.QtWidgets import (QFrame, QHBoxLayout, QLabel, QPushButton, QSizePolicy, QToolTip, QVBoxLayout, QWidget)
from .layout_data import KD1B_KEYS, KeyDef, SWITCH_CATALOG
from .rgb_engine import compute_heatmap_rgb, compute_key_rgb, hex_to_rgb

class ChassisPainterWidget(QWidget):
    key_clicked = pyqtSignal(str)
    key_painted = pyqtSignal(str)
    key_erased = pyqtSignal(str)
    key_reset_requested = pyqtSignal(str)
    game_lock_toggled = pyqtSignal(str)
    BASE_UNIT = 35.5; MIN_UNIT = 29.0; MAX_UNIT = 38.0

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        self.setMouseTracking(True)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Fixed)
        self.active_section = "keymap"; self.active_layer = "base"; self.selected_key_id = "w"
        self.layer_bindings: Dict[str, Dict[str, Dict]] = {"base": {}, "fn": {}, "gaming": {}}
        self.lighting: Dict = {}; self.hardware: Dict = {}; self.paint_brush_mode = True
        self.game_lock_edit_mode = False
        self.pressed_keys: Set[str] = set(); self.last_pressed_at: Dict[str, float] = {}
        self.ripples: List[Dict[str, float]] = []; self.key_tester_enabled = False
        self.heatmap_enabled = False; self.tested_keys: Set[str] = set()
        self.press_counts: Dict[str, int] = {}; self.recent_timestamps: List[float] = []
        self.audio_bands: Optional[List[float]] = None
        self.latest_frame_colors: Dict[str, Tuple[int, int, int]] = {}
        self._hovered_key_id: Optional[str] = None; self._drag_mode: Optional[str] = None
        self._paused_ms = time.perf_counter() * 1000.0
        self.setMinimumSize(self._calc_size(self.MIN_UNIT))
        self.setFixedHeight(self._calc_size(self.BASE_UNIT).height())
        self.anim_timer = QTimer(self); self.anim_timer.setInterval(16)
        self.anim_timer.timeout.connect(self.update); self.anim_timer.start()

    def get_kpm(self) -> int:
        now = time.time(); self.recent_timestamps = [ts for ts in self.recent_timestamps if now - ts < 15.0]
        return len(self.recent_timestamps) * 4

    def _calc_size(self, unit: float) -> QSize:
        gap = max(2.2, unit * 0.075); plate_pad = max(5.0, unit * 0.175)
        pad_x = max(12.0, unit * 0.4); pad_top = max(10.0, unit * 0.3); pad_bot = max(24.0, unit * 0.72)
        w = int(round(23.0 * unit + plate_pad * 2 + pad_x * 2 + gap))
        h = int(round(6.35 * unit + plate_pad * 2 + pad_top + pad_bot))
        return QSize(w, h)

    def _metrics(self) -> Tuple[float, float, float, float, float, float, float]:
        avail_w = max(760.0, float(self.width()))
        unit = max(self.MIN_UNIT, min(self.MAX_UNIT, (avail_w - 48.0) / 23.35))
        gap = max(2.2, unit * 0.075); plate_pad = max(5.0, unit * 0.175)
        pad_x = max(12.0, unit * 0.4); pad_top = max(10.0, unit * 0.3)
        plate_w = 23.0 * unit + plate_pad * 2; chassis_w = plate_w + pad_x * 2
        ox = max(2.0, (avail_w - chassis_w) / 2.0)
        return (unit, gap, plate_pad, ox, pad_x, pad_top, plate_w)

    def resizeEvent(self, event) -> None:
        super().resizeEvent(event)
        unit, _, plate_pad, _, _, pad_top, _ = self._metrics()
        pad_bot = max(24.0, unit * 0.72)
        target_h = int(round(6.35 * unit + plate_pad * 2 + pad_top + pad_bot))
        if self.height() != target_h: self.setFixedHeight(target_h)

    def _key_rect(self, key: KeyDef) -> QRectF:
        unit, gap, plate_pad, ox, pad_x, pad_top, _ = self._metrics()
        left = ox + pad_x + plate_pad + key.x * unit + gap / 2.0
        top = pad_top + plate_pad + key.y * unit + gap / 2.0
        w = key.w * unit - gap; h = key.h * unit - gap
        return QRectF(left, top, w, h)

    def _hit_test(self, pos: QPointF) -> Optional[KeyDef]:
        for key in KD1B_KEYS:
            if self._key_rect(key).contains(pos): return key
        return None

    def trigger_virtual_press(self, key: KeyDef) -> None:
        now = time.perf_counter() * 1000.0; self.last_pressed_at[key.id] = now
        self.ripples = [r for r in self.ripples if now - r["startedAt"] < 1500.0]
        self.ripples.append({"originX": key.x + key.w / 2.0, "originY": key.y + key.h / 2.0, "startedAt": now})
        self.pressed_keys.add(key.id)
        if self.key_tester_enabled or self.heatmap_enabled:
            self.tested_keys.add(key.id); self.press_counts[key.id] = self.press_counts.get(key.id, 0) + 1
            self.recent_timestamps.append(time.time())
        self.update(); QTimer.singleShot(140, lambda kid=key.id: self._release_virtual(kid))

    def _release_virtual(self, key_id: str) -> None: self.pressed_keys.discard(key_id); self.update()

    def mousePressEvent(self, event: QMouseEvent) -> None:
        hit = self._hit_test(event.position())
        if not hit: return
        if event.button() == Qt.MouseButton.LeftButton:
            self.trigger_virtual_press(hit)
            if self.active_layer == "gaming" and self.game_lock_edit_mode:
                self.game_lock_toggled.emit(hit.id); return
            if self.active_section == "lighting" and self.lighting.get("mode") == "custom" and self.paint_brush_mode:
                self._drag_mode = "paint"; self.key_painted.emit(hit.id)
            else: self.key_clicked.emit(hit.id)
        elif event.button() == Qt.MouseButton.RightButton:
            if self.active_section == "lighting" and self.lighting.get("mode") == "custom":
                self._drag_mode = "erase"; self.key_erased.emit(hit.id)
            elif self.active_section == "keymap":
                self.key_clicked.emit(hit.id); self.key_reset_requested.emit(hit.id)

    def mouseMoveEvent(self, event: QMouseEvent) -> None:
        hit = self._hit_test(event.position()); new_hover = hit.id if hit else None
        if new_hover != self._hovered_key_id:
            self._hovered_key_id = new_hover
            self.setCursor(Qt.CursorShape.PointingHandCursor if hit else Qt.CursorShape.ArrowCursor)
            if hit:
                bindings = self.layer_bindings.get(self.active_layer, {}); b = bindings.get(hit.id)
                act_str = b.get("label", "") if b else f"По умолчанию ({hit.label})"
                rgb = self.latest_frame_colors.get(hit.id, (0, 0, 0)); hits = self.press_counts.get(hit.id, 0)
                extra = f" · Нажатий: {hits}" if self.heatmap_enabled else ""
                QToolTip.showText(event.globalPosition().toPoint(), f"Клавиша {hit.label} [{hit.id.upper()}]\nДействие: {act_str}\nRGB: #{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}{extra}", self)
            else: QToolTip.hideText()
            self.update()
        if hit and self._drag_mode == "paint": self.key_painted.emit(hit.id)
        elif hit and self._drag_mode == "erase": self.key_erased.emit(hit.id)

    def mouseReleaseEvent(self, event: QMouseEvent) -> None:
        if event.button() in (Qt.MouseButton.LeftButton, Qt.MouseButton.RightButton): self._drag_mode = None

    def leaveEvent(self, event) -> None:
        self._hovered_key_id = None; self._drag_mode = None; QToolTip.hideText()
        self.setCursor(Qt.CursorShape.ArrowCursor); self.update()

    def paintEvent(self, event) -> None:
        painter = QPainter(self); painter.setRenderHint(QPainter.RenderHint.Antialiasing, True)
        painter.setRenderHint(QPainter.RenderHint.TextAntialiasing, True)
        now_ms = time.perf_counter() * 1000.0
        if not self.lighting.get("paused", False): self._paused_ms = now_ms
        eval_ms = self._paused_ms
        unit, gap, plate_pad, ox, pad_x, pad_top, plate_w = self._metrics()
        plate_h = 6.35 * unit + plate_pad * 2; pad_bot = max(24.0, unit * 0.72)
        chassis_w = plate_w + pad_x * 2; chassis_h = plate_h + pad_top + pad_bot
        mode = self.lighting.get("mode", "wave"); side_led = self.lighting.get("sideLedEnabled", True) and mode != "off"
        chassis_rect = QRectF(ox, 2.0, chassis_w, chassis_h - 4.0)
        if side_led:
            pr, pg, pb = hex_to_rgb(self.lighting.get("primaryColor", "#E11D48"))
            painter.setPen(QPen(QColor(pr, pg, pb, 85), 4.0)); painter.setBrush(Qt.BrushStyle.NoBrush)
            painter.drawRoundedRect(chassis_rect.adjusted(1, 1, -1, -1), 16, 16)
        painter.setPen(QPen(QColor("#282D3A"), 1.2)); painter.setBrush(QColor("#14161D"))
        painter.drawRoundedRect(chassis_rect, 15, 15)
        plate_rect = QRectF(ox + pad_x, pad_top, plate_w, plate_h)
        painter.setPen(QPen(QColor("#1E222D"), 1.0)); painter.setBrush(QColor("#090A0D"))
        painter.drawRoundedRect(plate_rect, 10, 10)
        leds = [("NUM", True, QColor("#3B82F6")), ("CAPS", self.active_layer == "fn", QColor("#E11D48")),
                ("WIN", bool(self.hardware.get("winKeyLocked", False)), QColor("#F59E0B")),
                ("GAME", self.active_layer == "gaming", QColor("#10B981"))]
        led_base_x = ox + pad_x + plate_pad + 19.0 * unit + 4.0; led_y = pad_top + plate_pad + 0.20 * unit
        slot_w = (4.0 * unit - 8.0) / 4.0
        led_font = QFont("JetBrains Mono", max(5, int(round(unit * 0.15)))); led_font.setBold(True); painter.setFont(led_font)
        for idx, (lbl, is_on, col) in enumerate(leds):
            cx = led_base_x + idx * slot_w + slot_w / 2.0; pill = QRectF(cx - 6, led_y, 12, 4)
            painter.setPen(Qt.PenStyle.NoPen)
            if is_on:
                painter.setBrush(QColor(col.red(), col.green(), col.blue(), 100))
                painter.drawRoundedRect(pill.adjusted(-2, -2, 2, 2), 3, 3); painter.setBrush(col)
            else: painter.setBrush(QColor("#232732")); painter.drawRoundedRect(pill, 2, 2)
            painter.setPen(QColor("#5B6373"))
            painter.drawText(QRectF(cx - 18, led_y + 5, 36, 12), Qt.AlignmentFlag.AlignCenter, lbl)
        bindings = self.layer_bindings.get(self.active_layer, {})
        show_ru = bool(self.hardware.get("showRuLegends", True)); swap_caps_fn = bool(self.hardware.get("swapCapsFn", False))
        locked_keys = set(self.hardware.get("gameModeLockedKeys", []))
        max_hits = max([1] + list(self.press_counts.values()))
        scale_f = unit / self.BASE_UNIT
        font_main = QFont("JetBrains Mono", max(6, int(round(8 * scale_f)))); font_main.setWeight(QFont.Weight.DemiBold)
        font_small = QFont("JetBrains Mono", max(6, int(round(7 * scale_f))))
        font_tiny = QFont("JetBrains Mono", max(5, int(round(6 * scale_f))))
        font_ru = QFont("Plus Jakarta Sans", max(6, int(round(7 * scale_f))))
        for key in KD1B_KEYS:
            rect = self._key_rect(key); is_pressed = key.id in self.pressed_keys
            is_selected = self.selected_key_id == key.id; is_hovered = self._hovered_key_id == key.id
            is_tested = self.key_tester_enabled and (key.id in self.tested_keys)
            is_game_locked = self.active_layer == "gaming" and (key.id in locked_keys)
            binding = bindings.get(key.id); is_remapped = binding is not None
            is_disabled = is_remapped and binding.get("category") == "disabled"
            if is_pressed: rect = rect.translated(0, 1.8)
            (r, g, b), intensity = compute_key_rgb(key, self.lighting, eval_ms, self.pressed_keys, self.last_pressed_at, self.ripples, self.audio_bands)
            self.latest_frame_colors[key.id] = (r, g, b)
            if self.heatmap_enabled: (r, g, b), intensity = compute_heatmap_rgb(self.press_counts.get(key.id, 0), max_hits)
            if (mode != "off" or self.heatmap_enabled) and intensity > 0.03:
                halo_alpha = int(min(235, 70 + intensity * 165))
                painter.setPen(Qt.PenStyle.NoPen); painter.setBrush(QColor(r, g, b, halo_alpha))
                painter.drawRoundedRect(rect.adjusted(-1.4, -1.4, 1.4, 1.4), 6.0, 6.0)
            if key.group == "accent": cap_color = QColor("#1D1F27")
            elif key.group in ("mod", "nav", "fkey"): cap_color = QColor("#161820")
            else: cap_color = QColor("#1A1D26")
            if (mode != "off" or self.heatmap_enabled) and intensity > 0.05:
                tint = min(0.42 if self.heatmap_enabled else 0.36, intensity * 0.36)
                cap_color = QColor(int(cap_color.red() * (1.0 - tint) + r * tint), int(cap_color.green() * (1.0 - tint) + g * tint), int(cap_color.blue() * (1.0 - tint) + b * tint))
            if is_disabled or is_game_locked: cap_color.setAlpha(135)
            if is_selected: border_pen = QPen(QColor("#E11D48"), 1.6)
            elif is_game_locked: border_pen = QPen(QColor("#F59E0B"), 1.5)
            elif is_tested: border_pen = QPen(QColor("#10B981"), 1.4)
            elif is_hovered: border_pen = QPen(QColor("#64748B"), 1.3)
            elif (mode != "off" or self.heatmap_enabled) and intensity > 0.12: border_pen = QPen(QColor(r, g, b, int(min(220, 90 + intensity * 130))), 1.15)
            else: border_pen = QPen(QColor("#2B303D"), 1.0)
            painter.setPen(border_pen); painter.setBrush(cap_color); painter.drawRoundedRect(rect, 5.2, 5.2)
            if not is_pressed:
                painter.setPen(QPen(QColor(255, 255, 255, 18), 1.0))
                painter.drawLine(QPointF(rect.left() + 4, rect.top() + 1.2), QPointF(rect.right() - 4, rect.top() + 1.2))
            if binding: legend = binding.get("label", key.label)
            elif key.id == "caps" and swap_caps_fn: legend = "Fn"
            elif key.id == "fn" and swap_caps_fn: legend = "Caps"
            else: legend = key.label
            text_color = QColor("#F8FAFC") if (intensity > 0.22) else QColor("#CBD5E1")
            if is_disabled or is_game_locked: text_color.setAlpha(120)
            inner = rect.adjusted(3.5, 2.5, -3.5, -2.5)
            if key.id == "space":
                bar_color = QColor("#2A303E") if (mode == "off" and not self.heatmap_enabled) else QColor(r, g, b, 225)
                painter.setPen(Qt.PenStyle.NoPen); painter.setBrush(bar_color); bar_w = 2.0 * unit
                painter.drawRoundedRect(QRectF(rect.center().x() - bar_w / 2.0, rect.bottom() - 5.5, bar_w, 2.2), 1.1, 1.1)
            else:
                if len(legend) > 5: painter.setFont(font_tiny)
                elif len(legend) > 2: painter.setFont(font_small)
                else: painter.setFont(font_main)
                painter.setPen(text_color); painter.drawText(inner, Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignTop, legend)
            if self.heatmap_enabled and self.press_counts.get(key.id, 0) > 0:
                painter.setFont(font_tiny); painter.setPen(QColor("#FCD34D"))
                painter.drawText(inner, Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignBottom, str(self.press_counts[key.id]))
            else:
                if key.sub_label and not binding:
                    painter.setFont(font_tiny); painter.setPen(QColor("#64748B"))
                    painter.drawText(inner, Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignTop, key.sub_label)
                if show_ru and key.ru_label and not binding:
                    painter.setFont(font_ru); painter.setPen(QColor("#6E7787"))
                    painter.drawText(inner, Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignBottom, key.ru_label)
            if is_game_locked:
                painter.setPen(Qt.PenStyle.NoPen); painter.setBrush(QColor("#F59E0B"))
                painter.drawEllipse(QPointF(rect.right() - 4.2, rect.top() + 4.2), 2.5, 2.5)
            elif is_remapped:
                painter.setPen(Qt.PenStyle.NoPen); painter.setBrush(QColor("#E11D48"))
                painter.drawEllipse(QPointF(rect.right() - 4.0, rect.top() + 4.0), 2.2, 2.2)
        engrave_font = QFont("JetBrains Mono", max(6, int(round(7 * scale_f)))); engrave_font.setLetterSpacing(QFont.SpacingType.AbsoluteSpacing, 1.1)
        painter.setFont(engrave_font); painter.setPen(QColor("#5B6373")); bottom_y = chassis_rect.bottom() - 18
        painter.drawText(QRectF(ox + pad_x, bottom_y, chassis_w * 0.65, 15), Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignVCenter, "443 × 143 × 38 MM · 1370G · HOT-SWAP OPTICAL")
        painter.drawText(QRectF(ox + chassis_w * 0.5, bottom_y, chassis_w * 0.5 - pad_x, 15), Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignVCenter, "DARK PROJECT KD1B")

class KeyboardCanvasSection(QWidget):
    layer_changed = pyqtSignal(str); key_selected = pyqtSignal(str); key_painted = pyqtSignal(str)
    key_erased = pyqtSignal(str); key_reset_requested = pyqtSignal(str); game_lock_toggled = pyqtSignal(str)

    def __init__(self, parent=None) -> None:
        super().__init__(parent)
        root = QVBoxLayout(self); root.setContentsMargins(0, 0, 0, 0); root.setSpacing(10)
        toolbar_wrap = QHBoxLayout(); toolbar_wrap.setContentsMargins(2, 0, 2, 0); toolbar_wrap.setSpacing(8)
        self.layer_box = QFrame(); self.layer_box.setObjectName("CardPanel")
        layer_layout = QHBoxLayout(self.layer_box); layer_layout.setContentsMargins(4, 4, 4, 4); layer_layout.setSpacing(4)
        self.layer_buttons: Dict[str, QPushButton] = {}
        for lid, title in [("base", "Базовый слой"), ("fn", "Fn-слой"), ("gaming", "Игровой")]:
            btn = QPushButton(title); btn.setObjectName("SegmentBtn"); btn.setProperty("active", lid == "base")
            btn.setCursor(Qt.CursorShape.PointingHandCursor); btn.clicked.connect(lambda checked, l=lid: self._on_layer_btn(l))
            layer_layout.addWidget(btn); self.layer_buttons[lid] = btn
        toolbar_wrap.addWidget(self.layer_box)
        self.game_lock_btn = QPushButton("🔒 Блокировки G HUB"); self.game_lock_btn.setObjectName("SecondaryBtn")
        self.game_lock_btn.setCursor(Qt.CursorShape.PointingHandCursor); self.game_lock_btn.setVisible(False)
        self.game_lock_btn.clicked.connect(self._toggle_game_lock_mode); toolbar_wrap.addWidget(self.game_lock_btn)
        self.hw_summary = QLabel("Gateron Optical Brown · 1000 Гц"); self.hw_summary.setObjectName("DimLabel")
        toolbar_wrap.addWidget(self.hw_summary); toolbar_wrap.addStretch()
        self.kpm_lbl = QLabel("0 KPM"); self.kpm_lbl.setObjectName("MonoLabel")
        self.kpm_lbl.setStyleSheet("color: #F59E0B; font-size: 11px; padding: 0 6px;"); self.kpm_lbl.setVisible(False)
        toolbar_wrap.addWidget(self.kpm_lbl)
        self.reset_tested_btn = QPushButton("Сбросить (0/104)"); self.reset_tested_btn.setObjectName("SecondaryBtn")
        self.reset_tested_btn.setCursor(Qt.CursorShape.PointingHandCursor); self.reset_tested_btn.setVisible(False)
        self.reset_tested_btn.clicked.connect(self._reset_tested); toolbar_wrap.addWidget(self.reset_tested_btn)
        self.heatmap_btn = QPushButton("🔥 Тепловая карта"); self.heatmap_btn.setObjectName("BlueToggleBtn")
        self.heatmap_btn.setProperty("active", False); self.heatmap_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.heatmap_btn.clicked.connect(self._toggle_heatmap); toolbar_wrap.addWidget(self.heatmap_btn)
        self.tester_btn = QPushButton("Тест клавиш"); self.tester_btn.setObjectName("BlueToggleBtn")
        self.tester_btn.setProperty("active", False); self.tester_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.tester_btn.clicked.connect(self._toggle_tester); toolbar_wrap.addWidget(self.tester_btn)
        root.addLayout(toolbar_wrap)
        self.chassis = ChassisPainterWidget()
        self.chassis.key_clicked.connect(self._handle_key_click); self.chassis.key_painted.connect(self.key_painted.emit)
        self.chassis.key_erased.connect(self.key_erased.emit); self.chassis.key_reset_requested.connect(self.key_reset_requested.emit)
        self.chassis.game_lock_toggled.connect(self.game_lock_toggled.emit); root.addWidget(self.chassis)
        self.kpm_timer = QTimer(self); self.kpm_timer.setInterval(1000); self.kpm_timer.timeout.connect(self._sync_tester_counter)
        self.kpm_timer.start()

    def _on_layer_btn(self, layer_id: str) -> None: self.set_active_layer(layer_id); self.layer_changed.emit(layer_id)
    def set_active_layer(self, layer_id: str) -> None:
        self.chassis.active_layer = layer_id
        if layer_id != "gaming": self.chassis.game_lock_edit_mode = False
        self.game_lock_btn.setVisible(layer_id == "gaming")
        for lid, btn in self.layer_buttons.items():
            btn.setProperty("active", lid == layer_id); btn.style().unpolish(btn); btn.style().polish(btn)
        self.chassis.update()

    def _toggle_game_lock_mode(self) -> None:
        self.chassis.game_lock_edit_mode = not self.chassis.game_lock_edit_mode
        locked_cnt = len(self.chassis.hardware.get("gameModeLockedKeys", []))
        if self.chassis.game_lock_edit_mode:
            self.game_lock_btn.setObjectName("PrimaryBtn"); self.game_lock_btn.setText(f"🔒 Клик по клавише ({locked_cnt})")
        else:
            self.game_lock_btn.setObjectName("SecondaryBtn"); self.game_lock_btn.setText(f"🔒 Блокировки G HUB ({locked_cnt})")
        self.game_lock_btn.style().unpolish(self.game_lock_btn); self.game_lock_btn.style().polish(self.game_lock_btn)

    def _handle_key_click(self, key_id: str) -> None: self._sync_tester_counter(); self.key_selected.emit(key_id)
    def _toggle_tester(self) -> None:
        enabled = not self.chassis.key_tester_enabled; self.chassis.key_tester_enabled = enabled
        self.tester_btn.setText("Тест клавиш: Вкл" if enabled else "Тест клавиш"); self.tester_btn.setProperty("active", enabled)
        self.tester_btn.style().unpolish(self.tester_btn); self.tester_btn.style().polish(self.tester_btn)
        self._sync_tester_counter(); self.chassis.update()

    def _toggle_heatmap(self) -> None:
        enabled = not self.chassis.heatmap_enabled; self.chassis.heatmap_enabled = enabled
        self.heatmap_btn.setProperty("active", enabled)
        self.heatmap_btn.style().unpolish(self.heatmap_btn); self.heatmap_btn.style().polish(self.heatmap_btn)
        self._sync_tester_counter(); self.chassis.update()

    def _reset_tested(self) -> None:
        self.chassis.tested_keys.clear(); self.chassis.press_counts.clear(); self.chassis.recent_timestamps.clear()
        self._sync_tester_counter(); self.chassis.update()

    def _sync_tester_counter(self) -> None:
        count = len(self.chassis.tested_keys); total_hits = sum(self.chassis.press_counts.values())
        any_active = self.chassis.key_tester_enabled or self.chassis.heatmap_enabled
        self.kpm_lbl.setVisible(self.chassis.heatmap_enabled); self.kpm_lbl.setText(f"{self.chassis.get_kpm()} KPM · {total_hits} наж.")
        self.reset_tested_btn.setVisible(any_active and (count > 0 or total_hits > 0))
        self.reset_tested_btn.setText(f"Сбросить ({count}/104)")

    def sync_state(self, active_section: str, active_layer: str, selected_key_id: str, profile: Dict, paint_brush_mode: bool) -> None:
        self.chassis.active_section = active_section; self.chassis.selected_key_id = selected_key_id
        self.chassis.layer_bindings = profile.get("layers", {}); self.chassis.lighting = profile.get("lighting", {})
        self.chassis.hardware = profile.get("hardware", {}); self.chassis.paint_brush_mode = paint_brush_mode
        self.set_active_layer(active_layer)
        hw = profile.get("hardware", {}); sw = SWITCH_CATALOG.get(hw.get("switchType", "brown"), SWITCH_CATALOG["brown"])
        rate = hw.get("pollingRate", 1000); socd_tag = " · SOCD A↔D" if hw.get("socdEnabled") else ""
        self.hw_summary.setText(f"{sw['name']} · {rate} Гц{socd_tag}")
        locked_cnt = len(hw.get("gameModeLockedKeys", []))
        if not self.chassis.game_lock_edit_mode: self.game_lock_btn.setText(f"🔒 Блокировки G HUB ({locked_cnt})" if locked_cnt else "🔒 Блокировки G HUB")
        else: self.game_lock_btn.setText(f"🔒 Клик по клавише ({locked_cnt})")
        self._sync_tester_counter(); self.chassis.update()
