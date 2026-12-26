import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Mic,
  MicOff,
  Minus,
  Paintbrush,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { KEY_GROUPS } from '../data/kd1bLayout';
import { COLOR_SWATCHES, MULTI_COLOR_SCHEMES } from '../data/presets';
import {
  ColorSchemeCategory,
  LightingConfig,
  ReactiveOverlayMode,
  RgbDirection,
  RgbEffectMode,
} from '../types/keyboard';

interface LightingPanelProps {
  lighting: LightingConfig;
  onChangeLighting: (patch: Partial<LightingConfig>) => void;
  brushColor: string;
  onChangeBrushColor: (color: string) => void;
  paintBrushMode: boolean;
  onTogglePaintBrushMode: (val: boolean) => void;
  onPaintGroup: (keyIds: string[], color: string) => void;
  onClearPerKey: () => void;
  micActive: boolean;
  onToggleMic: () => void;
}

const EFFECTS: { id: RgbEffectMode; label: string; desc: string; palette: string[] }[] = [
  { id: 'wave', label: 'Радужная волна', desc: 'Плавный спектр', palette: ['#E11D48', '#3B82F6'] },
  {
    id: 'prism_flow',
    label: 'Призма-градиент',
    desc: 'Поток 2–14 цветов',
    palette: ['#EF4444', '#F97316', '#EAB308', '#10B981', '#3B82F6', '#A855F7'],
  },
  {
    id: 'aurora',
    label: 'Северное сияние',
    desc: 'Перелив палитры',
    palette: ['#10B981', '#06B6D4', '#3B82F6', '#8B5CF6'],
  },
  {
    id: 'vortex',
    label: 'Неоновый вихрь',
    desc: 'Воронка цветов',
    palette: ['#F72585', '#7209B7', '#3A0CA3', '#4361EE', '#4CC9F0'],
  },
  {
    id: 'plasma',
    label: 'Плазма',
    desc: 'Объёмный перелив',
    palette: ['#FF2A85', '#FF7B54', '#00F5D4', '#7B2CBF'],
  },
  {
    id: 'kaleidoscope',
    label: 'Калейдоскоп',
    desc: 'Зеркальный узор',
    palette: ['#06B6D4', '#EC4899', '#F59E0B', '#10B981'],
  },
  {
    id: 'audio',
    label: 'Аудио-эквалайзер',
    desc: 'LIGHTSYNC под звук',
    palette: ['#E11D48', '#F59E0B', '#06B6D4'],
  },
  {
    id: 'fire',
    label: 'Лава / Огонь',
    desc: 'Пламя снизу вверх',
    palette: ['#450A0A', '#DC2626', '#F97316', '#FACC15', '#FEF08A'],
  },
  {
    id: 'comet',
    label: 'Метеориты',
    desc: 'Болиды со шлейфом',
    palette: ['#F43F5E', '#F59E0B', '#8B5CF6'],
  },
  {
    id: 'tetris',
    label: 'Падающие блоки',
    desc: 'Заполнение рядов',
    palette: ['#06B6D4', '#EC4899', '#F59E0B', '#10B981'],
  },
  {
    id: 'heartbeat',
    label: 'Пульс / Кардио',
    desc: 'Удар от центра',
    palette: ['#E11D48', '#F43F5E', '#7F1D1D'],
  },
  {
    id: 'reactive',
    label: 'Отклик клавиш',
    desc: 'Вспышка при нажатии',
    palette: ['#E11D48', '#F59E0B', '#1E293B'],
  },
  {
    id: 'ripple',
    label: 'Круги на воде',
    desc: 'Волна от нажатия',
    palette: ['#06B6D4', '#8B5CF6', '#0F172A'],
  },
  {
    id: 'matrix',
    label: 'Матрица',
    desc: 'Цифровой поток',
    palette: ['#10B981', '#84CC16', '#064E3B'],
  },
  {
    id: 'starlight',
    label: 'Звёздное небо',
    desc: 'Мерцающие искры',
    palette: ['#F59E0B', '#EC4899', '#38BDF8', '#1E1B4B'],
  },
  {
    id: 'cyberpunk',
    label: 'Киберпанк Неон',
    desc: 'Розово-бирюзовый',
    palette: ['#EC4899', '#06B6D4'],
  },
  {
    id: 'breathing',
    label: 'Дыхание',
    desc: 'Смена цветов палитры',
    palette: ['#E11D48', '#8B5CF6', '#06B6D4'],
  },
  {
    id: 'radar',
    label: 'Радар',
    desc: 'Вращающийся луч',
    palette: ['#3B82F6', '#06B6D4', '#0F172A'],
  },
  {
    id: 'rain',
    label: 'Цифровой дождь',
    desc: 'Падающие шлейфы',
    palette: ['#0EA5E9', '#38BDF8', '#0F172A'],
  },
  {
    id: 'helix',
    label: 'Двойная спираль',
    desc: 'Встречные волны',
    palette: ['#A855F7', '#F59E0B'],
  },
  {
    id: 'spectrum',
    label: 'Цикл спектра',
    desc: 'Смена оттенков',
    palette: ['#8B5CF6', '#EC4899'],
  },
  {
    id: 'static',
    label: 'Статичный свет',
    desc: 'Ровный градиент',
    palette: ['#E11D48', '#F97316'],
  },
  {
    id: 'custom',
    label: 'Свой профиль (1–3)',
    desc: 'Кисть (Fn+F10–12)',
    palette: ['#E11D48', '#06B6D4'],
  },
  {
    id: 'off',
    label: 'Выкл',
    desc: 'Погасить подсветку',
    palette: ['#000000', '#000000'],
  },
];

const EXTRA_STOP_POOL = [
  '#06B6D4', '#8B5CF6', '#10B981', '#F59E0B', '#EC4899', '#3B82F6',
  '#F43F5E', '#14B8A6', '#A855F7', '#F97316', '#EAB308', '#00FF66',
  '#00F0FF', '#FF007F', '#6366F1', '#D946EF',
];

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export const LightingPanel: React.FC<LightingPanelProps> = ({
  lighting,
  onChangeLighting,
  brushColor,
  onChangeBrushColor,
  paintBrushMode,
  onTogglePaintBrushMode,
  onPaintGroup,
  onClearPerKey,
  micActive,
  onToggleMic,
}) => {
  const palette =
    Array.isArray(lighting.paletteColors) && lighting.paletteColors.length >= 2
      ? lighting.paletteColors.slice(0, 14).map((c) => c.toUpperCase())
      : [
          (lighting.primaryColor || '#E11D48').toUpperCase(),
          (lighting.secondaryColor || '#F97316').toUpperCase(),
        ];

  const [activeStopIdx, setActiveStopIdx] = useState(0);
  const safeStopIdx = Math.min(activeStopIdx, palette.length - 1);
  const activeStopColor = palette[safeStopIdx] || '#E11D48';
  const [hexDraft, setHexDraft] = useState(activeStopColor);

  useEffect(() => {
    setHexDraft(activeStopColor);
  }, [activeStopColor, safeStopIdx]);

  const [schemeCategory, setSchemeCategory] = useState<'all' | ColorSchemeCategory>('all');
  const [schemeSearch, setSchemeSearch] = useState('');

  const filteredSchemes = MULTI_COLOR_SCHEMES.filter((scheme) => {
    const matchesCat = schemeCategory === 'all' || scheme.category === schemeCategory;
    const q = schemeSearch.trim().toLowerCase();
    if (!q) return matchesCat;
    const matchesName = scheme.name.toLowerCase().includes(q);
    const matchesOrigin = scheme.origin ? scheme.origin.toLowerCase().includes(q) : false;
    return matchesCat && (matchesName || matchesOrigin);
  });

  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: MULTI_COLOR_SCHEMES.length };
    for (const s of MULTI_COLOR_SCHEMES) {
      counts[s.category] = (counts[s.category] || 0) + 1;
    }
    return counts;
  }, []);

  const emitPalette = (nextPal: string[]) => {
    const clean = nextPal.slice(0, 14).map((c) => c.toUpperCase());
    onChangeLighting({
      paletteColors: clean,
      primaryColor: clean[0],
      secondaryColor: clean[clean.length - 1],
    });
  };

  const setActiveStopColor = (hex: string) => {
    const next = [...palette];
    next[safeStopIdx] = hex.toUpperCase();
    emitPalette(next);
  };

  const handleAddStop = () => {
    if (palette.length >= 14) return;
    const nextCol = EXTRA_STOP_POOL.find((c) => !palette.includes(c)) || '#38BDF8';
    const next = [...palette, nextCol];
    setActiveStopIdx(next.length - 1);
    emitPalette(next);
  };

  const handleRemoveStop = () => {
    if (palette.length <= 2) return;
    const next = [...palette];
    next.splice(safeStopIdx, 1);
    setActiveStopIdx(Math.max(0, Math.min(safeStopIdx, next.length - 1)));
    emitPalette(next);
  };

  const handleReversePalette = () => {
    emitPalette([...palette].reverse());
  };

  const handleHexInputChange = (val: string) => {
    const upper = val.toUpperCase();
    const cleaned = upper.startsWith('#') ? upper : `#${upper}`;
    if (!/^#[0-9A-F]{0,6}$/.test(cleaned)) return;
    setHexDraft(cleaned);
    if (cleaned.length === 7) {
      setActiveStopColor(cleaned);
    }
  };

  const handleHexBlur = () => {
    const s = hexDraft.trim().replace('#', '');
    if (s.length === 3 && /^[0-9A-F]{3}$/.test(s)) {
      const expanded = `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`;
      setHexDraft(expanded);
      setActiveStopColor(expanded);
    } else if (s.length === 6 && /^[0-9A-F]{6}$/.test(s)) {
      setActiveStopColor(`#${s}`);
    } else {
      setHexDraft(activeStopColor);
    }
  };

  const handleSelectEffect = (ef: (typeof EFFECTS)[number]) => {
    const patch: Partial<LightingConfig> = { mode: ef.id };
    if (!['off', 'custom', 'wave', 'spectrum'].includes(ef.id)) {
      const cols = [...ef.palette];
      patch.paletteColors = cols;
      patch.primaryColor = cols[0];
      patch.secondaryColor = cols[cols.length - 1];
      setActiveStopIdx(0);
    }
    if (ef.id !== 'off' && lighting.brightness === 0) {
      patch.brightness = 85;
    }
    onChangeLighting(patch);
    if (ef.id === 'custom') {
      onTogglePaintBrushMode(true);
    }
  };

  const handleSelectCustomSlot = (slot: 1 | 2 | 3) => {
    const slotMap = lighting.customSlots?.[slot] || {};
    onChangeLighting({
      mode: 'custom',
      customSlot: slot,
      perKeyColors: slotMap,
    });
    onTogglePaintBrushMode(true);
  };

  const directions: { id: RgbDirection; label: string }[] = [
    { id: 'ltr', label: 'Слева → Направо' },
    { id: 'rtl', label: 'Справа → Налево' },
    { id: 'ttb', label: 'Сверху ↓ Вниз' },
    { id: 'btt', label: 'Снизу ↑ Вверх' },
  ];

  const reactiveOverlays: { id: ReactiveOverlayMode; label: string; hint: string }[] = [
    { id: 'none', label: 'Нет', hint: 'Отключить оверлей' },
    { id: 'flash', label: 'Вспышка', hint: 'Вспышка нажатой клавиши' },
    { id: 'ripple', label: 'Волна', hint: 'Расходящееся кольцо' },
    { id: 'crosshair', label: 'Прицел', hint: 'Строка и столбец нажатия' },
    { id: 'shockwave', label: 'Ударная волна', hint: 'Быстрый импульс + эхо' },
    { id: 'heatmap_pulse', label: 'Тепловой след', hint: 'Накопление свечения вокруг нажатий' },
    { id: 'spark_burst', label: 'Разлёт искр', hint: 'Мерцающие искры вокруг клавиши' },
    { id: 'row_wave', label: 'Бегущая строка', hint: 'Два луча вдоль ряда клавиши' },
    { id: 'starburst', label: 'Звезда X', hint: 'Диагональные лучи крест-накрест' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: 24 Effects Grid + SteelSeries Dual-Layer Reactive Overlay */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-[#12141A] border border-[#232732] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#232732]">
            <div>
              <h2 className="text-base font-semibold text-[#F1F3F7]">
                24 режима подсветки (Prism + Multi-Gradient)
              </h2>
              <p className="text-xs text-[#9AA3B2] mt-0.5">
                Поддержка 2–14 цветных градиентов · Потоковый RGB-движок 60 FPS
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {lighting.mode === 'audio' && (
                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    micActive
                      ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                      : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569]'
                  }`}
                >
                  {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                  <span>{micActive ? 'Микрофон активен' : 'Захват звука'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onChangeLighting({ paused: !lighting.paused })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 pt-4 max-h-[380px] overflow-y-auto pr-1">
            {EFFECTS.map((ef) => {
              const active = lighting.mode === ef.id;
              return (
                <button
                  key={ef.id}
                  type="button"
                  onClick={() => handleSelectEffect(ef)}
                  className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                      : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#3F4658]'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{ef.label}</div>
                  <div className="text-[11px] text-[#687182] mt-0.5 leading-snug truncate">
                    {ef.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* SteelSeries Prism Dual-Layer Reactive Overlay */}
        <div className="bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#232732]">
            <div>
              <h3 className="text-sm font-semibold text-[#F1F3F7] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#F97316]" />
                <span>Реактивный слой нажатий (Prism Dual-Layer)</span>
              </h3>
              <p className="text-xs text-[#687182] mt-0.5">
                Накладывается поверх любого базового эффекта при каждом нажатии клавиши
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1.5">
              {reactiveOverlays.map((ov) => (
                <button
                  key={ov.id}
                  type="button"
                  title={ov.hint}
                  onClick={() => onChangeLighting({ reactiveOverlay: ov.id })}
                  className={`py-2 px-2 text-xs rounded-lg border transition-colors whitespace-nowrap truncate cursor-pointer ${
                    (lighting.reactiveOverlay || 'none') === ov.id
                      ? 'bg-[#E11D48] border-[#E11D48] text-white'
                      : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569]'
                  }`}
                >
                  {ov.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <span className="text-xs text-[#9AA3B2]">Цвет вспышки</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={lighting.reactiveColor || '#FFFFFF'}
                    onChange={(e) =>
                      onChangeLighting({ reactiveColor: e.target.value.toUpperCase() })
                    }
                    aria-label="Цвет реактивного слоя"
                    className="w-5 h-5 rounded bg-transparent border border-[#2D3240] cursor-pointer shrink-0"
                  />
                  <span className="font-mono tabular-nums text-xs text-[#CBD5E1] uppercase">
                    {lighting.reactiveColor || '#FFFFFF'}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#9AA3B2]">Шлейф эффекта</span>
                  <span className="font-mono tabular-nums text-[#F1F3F7]">
                    {lighting.reactiveDecayMs || 550} мс
                  </span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={1500}
                  step={50}
                  value={lighting.reactiveDecayMs || 550}
                  onChange={(e) =>
                    onChangeLighting({ reactiveDecayMs: Number(e.target.value) })
                  }
                  className="w-full studio-slider"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Parameters, 2-6 Gradient Stop Editor, 36 Swatches, 12 Schemes & Per-Key Painter */}
      <div className="lg:col-span-5 bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-5">
        <div className="pb-3 border-b border-[#232732] flex items-center justify-between">
          <h3 className="text-base font-semibold text-[#F1F3F7] flex items-center gap-2">
            <Sun className="w-4 h-4 text-[#9AA3B2]" />
            <span>Палитра и параметры</span>
          </h3>
          <span className="font-mono tabular-nums text-xs text-[#9AA3B2]">
            {lighting.brightness}% · {lighting.speed}% ск.
          </span>
        </div>

        {/* Sliders */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#9AA3B2]">Яркость (Fn + «+» / «-»)</span>
              <span className="font-mono tabular-nums text-[#F1F3F7]">{lighting.brightness}%</span>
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
              <span className="text-[#9AA3B2]">Скорость анимации (Fn + ↑ / ↓)</span>
              <span className="font-mono tabular-nums text-[#F1F3F7]">{lighting.speed}%</span>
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

        {/* 2-14 Gradient Stop Editor or Custom Per-Key Slots */}
        {lighting.mode !== 'custom' && lighting.mode !== 'off' && (
          <div className="space-y-4 pt-1">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#9AA3B2] tabular-nums">
                  Активные цвета градиента ({palette.length}/14)
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleAddStop}
                    disabled={palette.length >= 14}
                    className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#0B0C0F] border border-[#232732] text-[#CBD5E1] hover:border-[#475569] disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Цвет</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveStop}
                    disabled={palette.length <= 2}
                    title="Удалить выбранный слот"
                    className="p-1.5 rounded-md bg-[#0B0C0F] border border-[#232732] text-[#CBD5E1] hover:border-[#475569] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={handleReversePalette}
                    title="Развернуть порядок цветов"
                    className="p-1.5 rounded-md bg-[#0B0C0F] border border-[#232732] text-[#CBD5E1] hover:border-[#475569] cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Stop Buttons #1..#14 */}
              <div
                className="grid gap-1.5"
                style={{
                  gridTemplateColumns:
                    palette.length > 7
                      ? `repeat(${Math.ceil(palette.length / 2)}, minmax(0, 1fr))`
                      : `repeat(${palette.length}, minmax(0, 1fr))`,
                }}
              >
                {palette.map((col, idx) => {
                  const isAct = idx === safeStopIdx;
                  const lightBg = isLightHex(col);
                  return (
                    <button
                      key={`${idx}-${col}`}
                      type="button"
                      onClick={() => setActiveStopIdx(idx)}
                      className={`h-7 rounded-md font-mono text-[11px] font-semibold transition-all cursor-pointer ${
                        isAct ? 'ring-2 ring-white scale-[1.03]' : 'border border-[#2D3240] opacity-90 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: col,
                        color: lightBg ? '#0B0C0F' : '#FFFFFF',
                      }}
                    >
                      #{idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Active Stop Picker + HEX */}
              <div className="flex items-center justify-between gap-3 p-2 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <span className="text-xs text-[#9AA3B2] whitespace-nowrap">
                  Цвет слота #{safeStopIdx + 1}:
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={activeStopColor.length === 7 ? activeStopColor : '#E11D48'}
                    onChange={(e) => setActiveStopColor(e.target.value.toUpperCase())}
                    aria-label={`Выбор цвета слота #${safeStopIdx + 1}`}
                    className="w-6 h-6 rounded bg-transparent border border-[#2D3240] cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={hexDraft}
                    onChange={(e) => handleHexInputChange(e.target.value)}
                    onBlur={handleHexBlur}
                    maxLength={7}
                    aria-label="HEX цвет активного слота"
                    className="w-20 bg-[#12141A] border border-[#232732] rounded px-2 py-1 font-mono text-xs text-[#F1F3F7] focus:outline-none focus:border-[#E11D48] uppercase"
                  />
                </div>
              </div>
            </div>

            {/* 36 Swatches (9x4) */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#687182] mb-2">
                <span>Быстрая палитра (36 оттенков)</span>
                <span>Клик → слот #{safeStopIdx + 1}</span>
              </div>
              <div className="grid grid-cols-9 gap-1.5">
                {COLOR_SWATCHES.map((hex) => {
                  const isActiveCol = activeStopColor.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setActiveStopColor(hex)}
                      title={`${hex} → слот #${safeStopIdx + 1}`}
                      className={`h-5 rounded border transition-transform cursor-pointer ${
                        isActiveCol
                          ? 'border-white scale-110 z-10 ring-1 ring-white/50'
                          : 'border-[#2D3240] hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* 42 Multi-color gradient schemes with categories & search */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[#687182]">
                <span className="font-medium text-[#9AA3B2]">
                  Готовые цветовые схемы ({filteredSchemes.length} из {MULTI_COLOR_SCHEMES.length})
                </span>
                <span>2–14 оттенков · клик для загрузки</span>
              </div>

              {/* Search Bar & Category Filters */}
              <div className="space-y-1.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#687182]" />
                  <input
                    type="text"
                    value={schemeSearch}
                    onChange={(e) => setSchemeSearch(e.target.value)}
                    placeholder="Поиск палитры (напр. Razer, GMK, Synth, Неон)..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7] placeholder-[#687182] focus:outline-none focus:border-[#E11D48]"
                  />
                  {schemeSearch && (
                    <button
                      type="button"
                      onClick={() => setSchemeSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-[#687182] hover:text-white"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {(
                    [
                      { id: 'all', label: 'Все' },
                      { id: 'brands', label: 'Бренды' },
                      { id: 'gmk', label: 'GMK' },
                      { id: 'neon', label: 'Неон' },
                      { id: 'nature', label: 'Стихии' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSchemeCategory(cat.id)}
                      className={`px-2 py-1 text-[10px] font-medium rounded-md border whitespace-nowrap cursor-pointer transition-colors ${
                        schemeCategory === cat.id
                          ? 'bg-[#1D2432] border-[#3B82F6] text-white'
                          : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2] hover:text-white'
                      }`}
                    >
                      {cat.label} ({categoryCounts[cat.id] || 0})
                    </button>
                  ))}
                </div>
              </div>

              {/* Schemes Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[200px] overflow-y-auto pr-1">
                {filteredSchemes.map((scheme) => {
                  const gradStops = scheme.colors
                    .map(
                      (c, ci) =>
                        `${c} ${Math.round((ci / Math.max(1, scheme.colors.length - 1)) * 100)}%`
                    )
                    .join(', ');
                  return (
                    <button
                      key={scheme.name}
                      type="button"
                      onClick={() => {
                        setActiveStopIdx(0);
                        emitPalette(scheme.colors);
                      }}
                      title={`${scheme.name} (${scheme.colors.length} цв.) — ${scheme.origin || ''}`}
                      className="relative overflow-hidden px-2 pt-1.5 pb-2.5 rounded-lg bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-left transition-colors cursor-pointer group"
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-[11px] font-medium text-[#F1F3F7] truncate group-hover:text-white">
                          {scheme.name}
                        </span>
                        <span className="text-[9px] font-mono tabular-nums text-[#687182] shrink-0">
                          {scheme.colors.length}цв
                        </span>
                      </div>
                      {scheme.origin && (
                        <span className="block text-[9px] text-[#687182] truncate mt-0.5">
                          {scheme.origin}
                        </span>
                      )}
                      <span
                        className="absolute left-0 right-0 bottom-0 h-[3px]"
                        style={{ background: `linear-gradient(90deg, ${gradStops})` }}
                      />
                    </button>
                  );
                })}
                {filteredSchemes.length === 0 && (
                  <div className="col-span-3 py-6 text-center text-xs text-[#687182]">
                    Ни одной цветовой схемы не найдено по запросу «{schemeSearch}»
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {lighting.mode === 'custom' && (
          <div className="space-y-3 pt-1">
            <div>
              <p className="text-xs text-[#9AA3B2] mb-2">
                Слоты поклавишной подсветки (Fn + F10 / F11 / F12)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleSelectCustomSlot(slot)}
                    className={`py-1.5 px-2 text-xs font-mono rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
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
                Кисть (ЛКМ — красить, ПКМ — стереть)
              </span>
              <button
                type="button"
                onClick={() => onTogglePaintBrushMode(!paintBrushMode)}
                className={`px-2.5 py-1 text-xs rounded-md border whitespace-nowrap cursor-pointer ${
                  paintBrushMode
                    ? 'bg-[#E11D48] border-[#E11D48] text-white'
                    : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2]'
                }`}
              >
                {paintBrushMode ? 'Активна' : 'Включить'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="color"
                value={brushColor}
                onChange={(e) => onChangeBrushColor(e.target.value.toUpperCase())}
                className="w-8 h-8 rounded bg-transparent border border-[#2D3240] cursor-pointer shrink-0"
              />
              <div className="grid grid-cols-9 gap-1 flex-1">
                {COLOR_SWATCHES.slice(0, 18).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onChangeBrushColor(hex)}
                    className={`h-5 rounded border cursor-pointer ${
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

        {lighting.mode === 'wave' && (
          <div className="pt-2 border-t border-[#232732]">
            <p className="text-xs text-[#9AA3B2] mb-2">Направление волны</p>
            <div className="grid grid-cols-2 gap-2">
              {directions.map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  onClick={() => onChangeLighting({ direction: dir.id })}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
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
                onChangeLighting({ sleepMinutes: Number(e.target.value) as LightingConfig['sleepMinutes'] })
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
