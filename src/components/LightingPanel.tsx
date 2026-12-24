import React from 'react';
import { Paintbrush, Pause, Play, Sun } from 'lucide-react';
import { KEY_GROUPS } from '../data/kd1bLayout';
import { COLOR_SWATCHES } from '../data/presets';
import { LightingConfig, RgbDirection, RgbEffectMode } from '../types/keyboard';

interface LightingPanelProps {
  lighting: LightingConfig;
  onChangeLighting: (patch: Partial<LightingConfig>) => void;
  brushColor: string;
  onChangeBrushColor: (color: string) => void;
  paintBrushMode: boolean;
  onTogglePaintBrushMode: (val: boolean) => void;
  onPaintGroup: (keyIds: string[], color: string) => void;
  onClearPerKey: () => void;
}

const EFFECTS: { id: RgbEffectMode; label: string; desc: string; hotkey: string }[] = [
  { id: 'wave', label: 'Радужная волна', desc: 'Плавный спектр вдоль корпуса', hotkey: 'Fn + F5' },
  { id: 'aurora', label: 'Северное сияние', desc: 'Перелив двух выбранных цветов', hotkey: 'Fn + F5' },
  { id: 'reactive', label: 'Отклик клавиш', desc: 'Вспышка и затухание при нажатии', hotkey: 'Fn + F5' },
  { id: 'ripple', label: 'Круги по воде', desc: 'Волна от каждой нажатой клавиши', hotkey: 'Fn + F5' },
  { id: 'breathing', label: 'Дыхание', desc: 'Пульсация основного цвета', hotkey: 'Fn + F5' },
  { id: 'radar', label: 'Радар', desc: 'Вращающийся световой луч', hotkey: 'Fn + F6' },
  { id: 'rain', label: 'Цифровой дождь', desc: 'Падающие вертикальные шлейфы', hotkey: 'Fn + F6' },
  { id: 'spectrum', label: 'Цикл спектра', desc: 'Единая плавная смена оттенков', hotkey: 'Fn + F6' },
  { id: 'static', label: 'Статичный свет', desc: 'Ровная подсветка одним цветом', hotkey: 'Fn + F6' },
  { id: 'custom', label: 'Свой профиль (1–3)', desc: 'Поклавишная настройка (Fn+F10–F12)', hotkey: 'Fn + F10..F12' },
  { id: 'off', label: 'Выключена', desc: 'Отключить светодиоды матрицы', hotkey: 'Fn + F8' },
];

export const LightingPanel: React.FC<LightingPanelProps> = ({
  lighting,
  onChangeLighting,
  brushColor,
  onChangeBrushColor,
  paintBrushMode,
  onTogglePaintBrushMode,
  onPaintGroup,
  onClearPerKey,
}) => {
  const directions: { id: RgbDirection; label: string }[] = [
    { id: 'ltr', label: 'Слева → Направо' },
    { id: 'rtl', label: 'Справа → Налево' },
    { id: 'ttb', label: 'Сверху ↓ Вниз' },
    { id: 'btt', label: 'Снизу ↑ Вверх' },
  ];

  const handleSelectCustomSlot = (slot: 1 | 2 | 3) => {
    const slotMap = lighting.customSlots?.[slot] || {};
    onChangeLighting({
      mode: 'custom',
      customSlot: slot,
      perKeyColors: slotMap,
    });
    onTogglePaintBrushMode(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Effect Grid */}
      <div className="lg:col-span-7 bg-[#12141A] border border-[#232732] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#232732]">
          <div>
            <h2 className="text-base font-semibold text-[#F1F3F7]">
              Эффекты RGB-подсветки KD1b
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-0.5">
              Режимы 1–5 (Fn+F5), режимы 6–10 (Fn+F6) и запись слотов (Fn+F10–F12)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeLighting({ paused: !lighting.paused })}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              lighting.paused
                ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569]'
            }`}
          >
            {lighting.paused ? (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Запустить (Fn+F7)</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Пауза (Fn+F7)</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 pt-4">
          {EFFECTS.map((ef) => {
            const active = lighting.mode === ef.id;
            return (
              <button
                key={ef.id}
                type="button"
                onClick={() => {
                  onChangeLighting({ mode: ef.id });
                  if (ef.id === 'custom') onTogglePaintBrushMode(true);
                }}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                    : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#3F4658]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{ef.label}</span>
                </div>
                <div className="text-[11px] text-[#687182] mt-1 leading-snug">
                  {ef.desc}
                </div>
                <div className="text-[10px] font-mono text-[#5B6373] mt-1.5">
                  {ef.hotkey}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Parameters & Per-key Painter */}
      <div className="lg:col-span-5 bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-5">
        <div className="pb-3 border-b border-[#232732] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#F1F3F7] flex items-center gap-2">
            <Sun className="w-4 h-4 text-[#9AA3B2]" />
            <span>Параметры свечения</span>
          </h3>
          <span className="font-mono text-xs text-[#9AA3B2]">
            {lighting.brightness}% · {lighting.speed}% ск.
          </span>
        </div>

        {/* Sliders */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#9AA3B2]">Яркость (Fn + «+» / «-»)</span>
              <span className="font-mono text-[#F1F3F7]">{lighting.brightness}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={lighting.brightness}
              onChange={(e) => onChangeLighting({ brightness: Number(e.target.value) })}
              className="w-full studio-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#9AA3B2]">Скорость (Fn + ↑ / ↓)</span>
              <span className="font-mono text-[#F1F3F7]">{lighting.speed}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={10}
              value={lighting.speed}
              onChange={(e) => onChangeLighting({ speed: Number(e.target.value) })}
              className="w-full studio-slider"
            />
          </div>
        </div>

        {/* Colors or Custom Slots */}
        {lighting.mode !== 'custom' ? (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#9AA3B2]">Основной цвет</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={lighting.primaryColor}
                  onChange={(e) => onChangeLighting({ primaryColor: e.target.value })}
                  className="w-7 h-7 rounded bg-transparent border border-[#2D3240] cursor-pointer"
                />
                <span className="font-mono text-xs text-[#CBD5E1] uppercase">
                  {lighting.primaryColor}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeLighting({ primaryColor: hex })}
                  aria-label={`Выбрать цвет ${hex}`}
                  className={`w-6 h-6 rounded-md border transition-transform cursor-pointer ${
                    lighting.primaryColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-[#2D3240]'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#9AA3B2]">Дополнительный цвет</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={lighting.secondaryColor}
                  onChange={(e) => onChangeLighting({ secondaryColor: e.target.value })}
                  className="w-7 h-7 rounded bg-transparent border border-[#2D3240] cursor-pointer"
                />
                <span className="font-mono text-xs text-[#CBD5E1] uppercase">
                  {lighting.secondaryColor}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            {/* 3 Custom Effect Slots Fn+F10/F11/F12 */}
            <div>
              <p className="text-xs text-[#9AA3B2] mb-2">
                Слоты пользовательской подсветки
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleSelectCustomSlot(slot)}
                    className={`py-1.5 px-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                      lighting.customSlot === slot
                        ? 'bg-[#E11D48] border-[#E11D48] text-white'
                        : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    Fn+F{9 + slot} (#{slot})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-[#F1F3F7] flex items-center gap-1.5">
                <Paintbrush className="w-3.5 h-3.5 text-[#E11D48]" />
                Кисть поклавишной окраски
              </span>
              <button
                type="button"
                onClick={() => onTogglePaintBrushMode(!paintBrushMode)}
                className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                  paintBrushMode
                    ? 'bg-[#E11D48] border-[#E11D48] text-white'
                    : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2]'
                }`}
              >
                {paintBrushMode ? 'Кисть активна' : 'Включить кисть'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="color"
                value={brushColor}
                onChange={(e) => onChangeBrushColor(e.target.value)}
                className="w-8 h-8 rounded bg-transparent border border-[#2D3240] cursor-pointer"
              />
              <div className="flex flex-wrap gap-1.5">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onChangeBrushColor(hex)}
                    className={`w-6 h-6 rounded border cursor-pointer ${
                      brushColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-white scale-110'
                        : 'border-[#2D3240]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="pt-1">
              <p className="text-xs text-[#9AA3B2] mb-2">Быстрая заливка зон KD1b</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onPaintGroup(KEY_GROUPS.wasd, brushColor)}
                  className="px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-md text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                >
                  WASD
                </button>
                <button
                  type="button"
                  onClick={() => onPaintGroup(KEY_GROUPS.fkeys, brushColor)}
                  className="px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-md text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                >
                  F1–F12
                </button>
                <button
                  type="button"
                  onClick={() => onPaintGroup(KEY_GROUPS.numpad, brushColor)}
                  className="px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-md text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                >
                  Numpad
                </button>
                <button
                  type="button"
                  onClick={() => onPaintGroup(KEY_GROUPS.arrows, brushColor)}
                  className="px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-md text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                >
                  Стрелки
                </button>
                <button
                  type="button"
                  onClick={() => onPaintGroup(KEY_GROUPS.modifiers, brushColor)}
                  className="px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-md text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                >
                  Модификаторы
                </button>
                <button
                  type="button"
                  onClick={onClearPerKey}
                  className="px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-md text-[#E11D48] hover:border-[#E11D48] cursor-pointer"
                >
                  Очистить
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Direction for wave */}
        {lighting.mode === 'wave' && (
          <div className="pt-2 border-t border-[#232732]">
            <p className="text-xs text-[#9AA3B2] mb-2">Направление волны</p>
            <div className="grid grid-cols-2 gap-2">
              {directions.map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  onClick={() => onChangeLighting({ direction: dir.id })}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                    lighting.direction === dir.id
                      ? 'bg-[#1D2432] border-[#3B82F6] text-white'
                      : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2] hover:text-white'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Side LED + Auto-sleep */}
        <div className="pt-3 border-t border-[#232732] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#F1F3F7]">Свечение под рамкой</p>
              <p className="text-[11px] text-[#687182]">Ореол подсветки по периметру KD1b</p>
            </div>
            <button
              type="button"
              onClick={() => onChangeLighting({ sideLedEnabled: !lighting.sideLedEnabled })}
              className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                lighting.sideLedEnabled ? 'bg-[#E11D48]' : 'bg-[#232732]'
              }`}
            >
              <span
                className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                  lighting.sideLedEnabled ? 'translate-x-5.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-[#9AA3B2]">Автосон подсветки</span>
            <select
              value={lighting.sleepMinutes}
              onChange={(e) =>
                onChangeLighting({ sleepMinutes: Number(e.target.value) as any })
              }
              className="bg-[#0B0C0F] border border-[#232732] rounded-lg px-2.5 py-1 text-xs text-[#F1F3F7] focus:outline-none focus:border-[#E11D48]"
            >
              <option value={0}>Никогда</option>
              <option value={1}>1 мин</option>
              <option value={5}>5 мин</option>
              <option value={15}>15 мин</option>
              <option value={30}>30 мин</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
