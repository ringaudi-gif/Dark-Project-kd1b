import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, Search, Zap } from 'lucide-react';
import { ACTION_CATALOG, KD1B_KEYS } from '../data/kd1bLayout';
import { KeyAction, LayerId, MacroDefinition } from '../types/keyboard';

interface KeymapPanelProps {
  activeLayer: LayerId;
  selectedKeyId: string;
  layerBindings: Record<LayerId, Record<string, KeyAction>>;
  macros: MacroDefinition[];
  onAssignAction: (keyId: string, action: KeyAction) => void;
  onResetKey: (keyId: string) => void;
  onResetLayer: () => void;
}

export const KeymapPanel: React.FC<KeymapPanelProps> = ({
  activeLayer,
  selectedKeyId,
  layerBindings,
  macros,
  onAssignAction,
  onResetKey,
  onResetLayer,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [listeningForKey, setListeningForKey] = useState(false);

  const selectedKeyDef = KD1B_KEYS.find((k) => k.id === selectedKeyId) || KD1B_KEYS[0];
  const currentBinding = layerBindings[activeLayer]?.[selectedKeyDef.id];

  useEffect(() => {
    if (!listeningForKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const label =
        e.key === ' '
          ? 'Space'
          : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;
      onAssignAction(selectedKeyDef.id, {
        category: 'key',
        code: e.code,
        label,
      });
      setListeningForKey(false);
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [listeningForKey, onAssignAction, selectedKeyDef.id]);

  const layerNames: Record<LayerId, string> = {
    base: 'Базовый слой',
    fn: 'Fn-слой (удерживая Fn)',
    gaming: 'Игровой слой',
  };

  const query = searchQuery.trim().toLowerCase();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left column: Selected key inspector */}
      <div className="lg:col-span-4 bg-[#12141A] border border-[#232732] rounded-xl p-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#232732]">
          <div>
            <p className="text-xs text-[#9AA3B2]">Выбранная клавиша</p>
            <h2 className="text-xl font-semibold text-[#F1F3F7] mt-0.5">
              {selectedKeyDef.label}
              {selectedKeyDef.ruLabel ? ` · ${selectedKeyDef.ruLabel}` : ''}
            </h2>
          </div>
          <span className="font-mono text-xs text-[#687182]">
            {selectedKeyDef.browserCode}
          </span>
        </div>

        <div className="py-4 space-y-4">
          <div>
            <p className="text-xs text-[#9AA3B2] mb-1">Текущее действие · {layerNames[activeLayer]}</p>
            <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-[#0B0C0F] border border-[#232732]">
              <span className="text-sm font-medium text-[#F1F3F7]">
                {currentBinding ? currentBinding.label : `По умолчанию (${selectedKeyDef.label})`}
              </span>
              {currentBinding && (
                <button
                  type="button"
                  onClick={() => onResetKey(selectedKeyDef.id)}
                  className="text-xs text-[#9AA3B2] hover:text-[#E11D48] transition-colors cursor-pointer"
                >
                  Сбросить
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setListeningForKey((prev) => !prev)}
              className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                listeningForKey
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-[#1A1D26] hover:bg-[#232734] text-[#F1F3F7] border border-[#2D3240]'
              }`}
            >
              <Keyboard className="w-4 h-4" />
              <span>
                {listeningForKey ? 'Нажмите любую клавишу...' : 'Назначить нажатием'}
              </span>
            </button>

            <button
              type="button"
              onClick={onResetLayer}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-medium text-[#9AA3B2] hover:text-[#F1F3F7] hover:bg-[#181B23] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить весь слой</span>
            </button>
          </div>
        </div>

        {/* Bound keys summary for current layer */}
        <div className="pt-4 border-t border-[#232732]">
          <div className="flex items-center justify-between text-xs text-[#9AA3B2] mb-2">
            <span>Переназначено в слое</span>
            <span className="font-mono">
              {Object.keys(layerBindings[activeLayer] || {}).length}
            </span>
          </div>
          {Object.keys(layerBindings[activeLayer] || {}).length === 0 ? (
            <p className="text-xs text-[#687182]">
              Все клавиши работают по заводской раскладке KD1b.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pt-1">
              {Object.entries(layerBindings[activeLayer]).map(([kid, act]) => (
                <button
                  key={kid}
                  type="button"
                  onClick={() => onResetKey(kid)}
                  title="Нажмите, чтобы сбросить"
                  className="text-[11px] font-mono px-2 py-1 rounded bg-[#1A1D26] border border-[#2B303D] text-[#CBD5E1] hover:border-[#E11D48] transition-colors cursor-pointer"
                >
                  {kid.toUpperCase()} → {act.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right column: Action catalog */}
      <div className="lg:col-span-8 bg-[#12141A] border border-[#232732] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#232732]">
          <div>
            <h3 className="text-base font-semibold text-[#F1F3F7]">
              Каталог функций и макросов
            </h3>
            <p className="text-xs text-[#9AA3B2] mt-0.5">
              Нажмите на действие, чтобы привязать его к клавише «{selectedKeyDef.label}»
            </p>
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-[#687182] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск команды..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7] placeholder-[#687182] focus:outline-none focus:border-[#E11D48]"
            />
          </div>
        </div>

        <div className="pt-4 space-y-5 max-h-[360px] overflow-y-auto pr-1">
          {/* Macros section */}
          {macros.length > 0 && (
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#9AA3B2] mb-2">
                <Zap className="w-3.5 h-3.5 text-[#E11D48]" />
                <span>Мои макросы</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {macros
                  .filter((m) => !query || m.name.toLowerCase().includes(query))
                  .map((macro) => {
                    const isActive = currentBinding?.macroId === macro.id;
                    return (
                      <button
                        key={macro.id}
                        type="button"
                        onClick={() =>
                          onAssignAction(selectedKeyDef.id, {
                            category: 'macro',
                            code: `MACRO_${macro.id}`,
                            label: macro.name,
                            macroId: macro.id,
                          })
                        }
                        className={`text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors truncate cursor-pointer ${
                          isActive
                            ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                            : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569] hover:text-white'
                        }`}
                      >
                        {macro.name}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Standard categories */}
          {ACTION_CATALOG.map((group) => {
            const filtered = group.items.filter(
              (item) =>
                !query ||
                item.label.toLowerCase().includes(query) ||
                item.code.toLowerCase().includes(query)
            );
            if (filtered.length === 0) return null;

            return (
              <div key={group.title}>
                <h4 className="text-xs font-medium text-[#9AA3B2] mb-2">
                  {group.title}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
                  {filtered.map((item) => {
                    const isActive = currentBinding?.code === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => onAssignAction(selectedKeyDef.id, item)}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors truncate cursor-pointer ${
                          isActive
                            ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                            : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569] hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
