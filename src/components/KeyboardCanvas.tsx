import React, { useEffect, useRef, useState } from 'react';
import { KD1B_KEYS, SWITCH_CATALOG } from '../data/kd1bLayout';
import {
  ActiveRipple,
  HardwareSettings,
  KD1BKeyDef,
  KeyAction,
  LayerId,
  LightingConfig,
  WorkspaceSection,
} from '../types/keyboard';
import { computeKeyRgb } from '../utils/rgbEngine';

interface KeyboardCanvasProps {
  activeSection: WorkspaceSection;
  activeLayer: LayerId;
  onChangeLayer: (layer: LayerId) => void;
  selectedKeyId: string;
  onSelectKey: (keyId: string) => void;
  layerBindings: Record<LayerId, Record<string, KeyAction>>;
  lighting: LightingConfig;
  hardware: HardwareSettings;
  pressedKeys: Set<string>;
  lastPressedAt: Record<string, number>;
  ripples: ActiveRipple[];
  onTriggerVirtualPress: (key: KD1BKeyDef) => void;
  keyTesterEnabled: boolean;
  onToggleKeyTester: () => void;
  testedKeys: Set<string>;
  onResetTestedKeys: () => void;
  paintBrushMode?: boolean;
  onPaintKey?: (keyId: string) => void;
}

export const KeyboardCanvas: React.FC<KeyboardCanvasProps> = ({
  activeSection,
  activeLayer,
  onChangeLayer,
  selectedKeyId,
  onSelectKey,
  layerBindings,
  lighting,
  hardware,
  pressedKeys,
  lastPressedAt,
  ripples,
  onTriggerVirtualPress,
  keyTesterEnabled,
  onToggleKeyTester,
  testedKeys,
  onResetTestedKeys,
  paintBrushMode,
  onPaintKey,
}) => {
  const [tickMs, setTickMs] = useState<number>(() => performance.now());
  const pausedOffsetRef = useRef<number>(performance.now());
  const rafRef = useRef<number | null>(null);
  const [isPaintingDrag, setIsPaintingDrag] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (lighting.paused) {
      pausedOffsetRef.current = tickMs;
      return;
    }

    if (
      prefersReduced ||
      lighting.mode === 'off' ||
      lighting.mode === 'static' ||
      lighting.mode === 'custom'
    ) {
      setTickMs(performance.now());
      if (lighting.mode !== 'reactive' && lighting.mode !== 'ripple') {
        return;
      }
    }

    let running = true;
    const loop = (now: number) => {
      if (!running) return;
      setTickMs(now);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      running = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [lighting.mode, lighting.speed, lighting.brightness, lighting.paused]);

  useEffect(() => {
    const stopDrag = () => setIsPaintingDrag(false);
    window.addEventListener('mouseup', stopDrag);
    return () => window.removeEventListener('mouseup', stopDrag);
  }, []);

  const handleKeyClick = (key: KD1BKeyDef) => {
    onTriggerVirtualPress(key);
    if (
      activeSection === 'lighting' &&
      lighting.mode === 'custom' &&
      paintBrushMode &&
      onPaintKey
    ) {
      onPaintKey(key.id);
      return;
    }
    onSelectKey(key.id);
  };

  const handleKeyMouseEnter = (key: KD1BKeyDef) => {
    if (
      isPaintingDrag &&
      activeSection === 'lighting' &&
      lighting.mode === 'custom' &&
      paintBrushMode &&
      onPaintKey
    ) {
      onPaintKey(key.id);
    }
  };

  const unitSize = 40; // 23u * 40px = 920px crisp full-size keyboard
  const gap = 3;
  const plateWidth = 23 * unitSize + 14;
  const plateHeight = 6.35 * unitSize + 14;

  const sideGlowColor =
    lighting.mode === 'off' || !lighting.sideLedEnabled
      ? 'transparent'
      : lighting.primaryColor;

  const switchMeta = SWITCH_CATALOG[hardware.switchType];

  return (
    <section className="flex flex-col items-center w-full select-none">
      {/* Toolbar directly above chassis */}
      <div className="w-full max-w-[970px] flex flex-wrap items-center justify-between gap-3 mb-3 px-1">
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#12141A] border border-[#232732] rounded-lg p-1">
            {(
              [
                { id: 'base', label: 'Базовый слой' },
                { id: 'fn', label: 'Fn-слой' },
                { id: 'gaming', label: 'Игровой' },
              ] as { id: LayerId; label: string }[]
            ).map((layer) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => onChangeLayer(layer.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeLayer === layer.id
                    ? 'bg-[#E11D48] text-white'
                    : 'text-[#9AA3B2] hover:text-[#F1F3F7]'
                }`}
              >
                {layer.label}
              </button>
            ))}
          </div>

          <span className="hidden md:inline text-xs text-[#687182]">
            104 клавиши · {switchMeta.name} · {hardware.pollingRate} Гц
          </span>
        </div>

        <div className="flex items-center gap-2">
          {keyTesterEnabled && testedKeys.size > 0 && (
            <button
              type="button"
              onClick={onResetTestedKeys}
              className="px-2.5 py-1.5 text-xs font-medium text-[#9AA3B2] hover:text-white bg-[#12141A] border border-[#232732] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Сбросить ({testedKeys.size}/104)
            </button>
          )}
          <button
            type="button"
            onClick={onToggleKeyTester}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              keyTesterEnabled
                ? 'bg-[#1D2432] border-[#3B82F6] text-white'
                : 'bg-[#12141A] border-[#232732] text-[#9AA3B2] hover:text-[#F1F3F7]'
            }`}
          >
            {keyTesterEnabled ? 'Тест клавиш: Вкл' : 'Тест клавиш'}
          </button>
        </div>
      </div>

      {/* Full-Size 104-Key Dark Project KD1b CNC Chassis */}
      <div className="w-full overflow-x-auto pb-2 flex justify-center">
        <div
          className="relative rounded-2xl px-4 pt-3 pb-4 bg-[#14161D] border border-[#282D3A] transition-shadow duration-200"
          style={{
            boxShadow:
              lighting.sideLedEnabled && lighting.mode !== 'off'
                ? `0 24px 60px rgba(0,0,0,0.72), 0 0 38px -14px ${sideGlowColor}55`
                : '0 24px 60px rgba(0,0,0,0.72)',
          }}
        >
          {/* Recessed Switch Plate */}
          <div
            className="relative rounded-xl bg-[#090A0D] border border-[#1E222D]"
            style={{
              width: `${plateWidth}px`,
              height: `${plateHeight}px`,
            }}
          >
            {/* Hardware Status LEDs above Numpad (matching real KD1b layout) */}
            <div
              className="absolute flex items-center justify-between px-1.5"
              style={{
                left: `${7 + 19 * unitSize}px`,
                top: `${7 + 0.25 * unitSize}px`,
                width: `${4 * unitSize}px`,
              }}
            >
              {[
                { label: 'NUM', active: true, color: '#3B82F6' },
                { label: 'CAPS', active: activeLayer === 'fn', color: '#E11D48' },
                { label: 'WIN', active: hardware.winKeyLocked, color: '#F59E0B' },
                { label: 'GAME', active: activeLayer === 'gaming', color: '#10B981' },
              ].map((led) => (
                <div key={led.label} className="flex flex-col items-center gap-1">
                  <span
                    className="w-2.5 h-1 rounded-full transition-colors"
                    style={{
                      backgroundColor: led.active ? led.color : '#232732',
                      boxShadow: led.active ? `0 0 8px ${led.color}` : 'none',
                    }}
                  />
                  <span className="text-[8px] font-mono text-[#5B6373] tracking-wider">
                    {led.label}
                  </span>
                </div>
              ))}
            </div>

            {KD1B_KEYS.map((key) => {
              const isPressed = pressedKeys.has(key.id);
              const isSelected = selectedKeyId === key.id;
              const isTested = keyTesterEnabled && testedKeys.has(key.id);
              const binding = layerBindings[activeLayer]?.[key.id];
              const isRemapped = Boolean(binding);

              const { rgbString, intensity } = computeKeyRgb(
                key,
                lighting,
                lighting.paused ? pausedOffsetRef.current : tickMs,
                pressedKeys,
                lastPressedAt,
                ripples
              );

              const left = 7 + key.x * unitSize + gap / 2;
              const top = 7 + key.y * unitSize + gap / 2;
              const width = key.w * unitSize - gap;
              const height = (key.h || 1) * unitSize - gap;

              const keycapBg =
                key.group === 'accent'
                  ? 'bg-[#1D1F27]'
                  : key.group === 'mod' || key.group === 'nav' || key.group === 'fkey'
                  ? 'bg-[#161820]'
                  : 'bg-[#1A1D26]';

              const primaryLegend = binding
                ? binding.label
                : key.id === 'caps' && hardware.swapCapsFn
                ? 'Fn'
                : key.id === 'fn' && hardware.swapCapsFn
                ? 'Caps'
                : key.label;

              const isDisabledKey = binding?.category === 'disabled';

              return (
                <button
                  key={key.id}
                  type="button"
                  onMouseDown={() => {
                    if (
                      activeSection === 'lighting' &&
                      lighting.mode === 'custom' &&
                      paintBrushMode
                    ) {
                      setIsPaintingDrag(true);
                    }
                  }}
                  onMouseEnter={() => handleKeyMouseEnter(key)}
                  onClick={() => handleKeyClick(key)}
                  aria-label={`Клавиша ${key.label}`}
                  className={`absolute rounded-[6px] transition-transform duration-75 focus:outline-none cursor-pointer group ${
                    isPressed ? 'translate-y-[2px]' : 'translate-y-0'
                  }`}
                  style={{
                    left: `${left}px`,
                    top: `${top}px`,
                    width: `${width}px`,
                    height: `${height}px`,
                    boxShadow:
                      lighting.mode !== 'off' && intensity > 0.04
                        ? `0 0 ${Math.round(6 + intensity * 8)}px ${rgbString}66, inset 0 0 0 1px ${rgbString}44`
                        : 'inset 0 0 0 1px rgba(255,255,255,0.05)',
                  }}
                >
                  {/* Switch plate RGB underglow base */}
                  <span
                    className="absolute inset-0 rounded-[6px] pointer-events-none"
                    style={{
                      backgroundColor:
                        lighting.mode === 'off' ? '#12141B' : rgbString,
                      opacity: lighting.mode === 'off' ? 0.5 : 0.35 + intensity * 0.45,
                    }}
                  />

                  {/* Sculpted Keycap Top Surface */}
                  <span
                    className={`relative flex flex-col justify-between w-full h-full rounded-[5px] p-1 border transition-colors ${keycapBg} ${
                      isSelected
                        ? 'border-[#E11D48] ring-1 ring-[#E11D48]'
                        : isTested
                        ? 'border-[#10B981]'
                        : 'border-[#2B303D] group-hover:border-[#495168]'
                    } ${isDisabledKey ? 'opacity-45' : ''}`}
                    style={{
                      boxShadow: isPressed
                        ? 'inset 0 2px 4px rgba(0,0,0,0.85)'
                        : 'inset 0 1px 0 rgba(255,255,255,0.07), 0 2px 0 #0B0C10',
                    }}
                  >
                    <span className="flex items-start justify-between w-full leading-none">
                      <span
                        className={`font-mono font-medium truncate ${
                          primaryLegend.length > 5
                            ? 'text-[7.5px]'
                            : primaryLegend.length > 2
                            ? 'text-[8.5px]'
                            : 'text-[10px]'
                        }`}
                        style={{
                          color:
                            lighting.mode !== 'off' && intensity > 0.2
                              ? '#F8FAFC'
                              : '#CBD5E1',
                          textShadow:
                            lighting.mode !== 'off' && intensity > 0.25
                              ? `0 0 7px ${rgbString}`
                              : 'none',
                        }}
                      >
                        {key.id === 'space' ? '' : primaryLegend}
                      </span>

                      {key.subLabel && !binding && (
                        <span className="text-[7.5px] font-mono text-[#64748B] leading-none">
                          {key.subLabel}
                        </span>
                      )}

                      {isRemapped && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#E11D48] shrink-0"
                          title={`Переназначено: ${binding.label}`}
                        />
                      )}
                    </span>

                    <span className="flex items-end justify-between w-full leading-none">
                      {key.id === 'space' ? (
                        <span
                          className="mx-auto w-20 h-[2px] rounded-full mb-0.5"
                          style={{
                            backgroundColor:
                              lighting.mode === 'off' ? '#2A303E' : rgbString,
                            opacity: lighting.mode === 'off' ? 1 : 0.85,
                          }}
                        />
                      ) : hardware.showRuLegends && key.ruLabel && !binding ? (
                        <span className="text-[8px] font-sans text-[#6E7787] leading-none ml-auto">
                          {key.ruLabel}
                        </span>
                      ) : (
                        <span />
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Bezel Dark Project Engraving matching Page 4 */}
          <div className="flex items-center justify-between pt-2.5 px-1 text-[10px] font-mono text-[#5B6373] tracking-widest">
            <span>443 × 143 × 38 MM · 1370G · HOT-SWAP OPTICAL</span>
            <span>DARK PROJECT KD1B</span>
          </div>
        </div>
      </div>
    </section>
  );
};
