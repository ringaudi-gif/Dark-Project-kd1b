import React, { useEffect, useState } from 'react';
import { Ban, Copy, Keyboard, RotateCcw, Search, X, Zap } from 'lucide-react';
import { ACTION_CATALOG, KD1B_KEYS } from '../data/kd1bLayout';
import { KeyAction, LayerId, MacroDefinition } from '../types/keyboard';

type CatalogFilter = 'all' | 'fkey' | 'media' | 'mouse' | 'lighting' | 'layer' | 'macro';

const CAT_FILTERS: { id: CatalogFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'fkey', label: 'F1–F12 / Навигация' },
  { id: 'media', label: 'Мультимедиа' },
  { id: 'mouse', label: 'Мышь' },
  { id: 'lighting', label: 'Подсветка' },
  { id: 'layer', label: 'Слои и система' },
  { id: 'macro', label: 'Макросы' },
];

interface KeymapPanelProps {
  activeLayer: LayerId;
  selectedKeyId: string;
  layerBindings: Record<LayerId, Record<string, KeyAction>>;
  macros: MacroDefinition[];
  onAssignAction: (keyId: string, action: KeyAction) => void;
  onResetKey: (keyId: string) => void;
  onResetLayer: () => void;
  onCopyFromBase: () => void;
}

export const KeymapPanel: React.FC<KeymapPanelProps> = ({
  activeLayer,
  selectedKeyId,
  layerBindings,
  macros,
  onAssignAction,
  onResetKey,
  onResetLayer,
  onCopyFromBase,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCat, setActiveCat] = useState<CatalogFilter>('all');
  const [listeningForKey, setListeningForKey] = useState(false);
  const [comboMods, setComboMods] = useState({
    ctrl: false,
    shift: false,
    alt: false,
    win: false,
  });

  const selectedKeyDef = KD1B_KEYS.find((k) => k.id === selectedKeyId) || KD1B_KEYS[0];
  const currentMap = layerBindings[activeLayer] || {};
  const currentBinding = currentMap[selectedKeyDef.id];

  useEffect(() => {
    if (!listeningForKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningForKey(false);
        return;
      }

      const rawLabel =
        e.key === ' '
          ? 'Space'
          : e.key === 'Control'
          ? 'Ctrl'
          : e.key === 'Shift'
          ? 'Shift'
          : e.key === 'Alt'
          ? 'Alt'
          : e.key === 'Meta'
          ? 'Win'
          : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;

      const modsPrefix: string[] = [];
      if ((comboMods.ctrl || e.ctrlKey) && rawLabel !== 'Ctrl') modsPrefix.push('Ctrl');
      if ((comboMods.shift || e.shiftKey) && rawLabel !== 'Shift') modsPrefix.push('Shift');
      if ((comboMods.alt || e.altKey) && rawLabel !== 'Alt') modsPrefix.push('Alt');
      if ((comboMods.win || e.metaKey) && rawLabel !== 'Win') modsPrefix.push('Win');

      const fullLabel = [...modsPrefix, rawLabel].join('+');
      onAssignAction(selectedKeyDef.id, {
        category: 'key',
        code: e.code,
        label: fullLabel,
      });
      setListeningForKey(false);
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [comboMods, listeningForKey, onAssignAction, selectedKeyDef.id]);

  const layerNames: Record<LayerId, string> = {
    base: 'Базовый слой',
    fn: 'Fn-слой (удерживая Fn)',
    gaming: 'Игровой слой',
  };

  const query = searchQuery.trim().toLowerCase();
  const showMacros =
    (activeCat === 'all' || activeCat === 'macro') &&
    macros.some((m) => !query || m.name.toLowerCase().includes(query));

  const visibleCatalogGroups = ACTION_CATALOG.map((group) => {
    if (activeCat !== 'all' && group.filterGroup !== activeCat) return null;
    const filtered = group.items.filter(
      (item) =>
        !query ||
        item.label.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query)
    );
    if (filtered.length === 0) return null;
    return { ...group, items: filtered };
  }).filter(Boolean) as typeof ACTION_CATALOG;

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
          <span className="font-mono text-xs text-[#9AA3B2] bg-[#0B0C0F] border border-[#232732] px-2 py-1 rounded">
            {selectedKeyDef.browserCode}
          </span>
        </div>

        <div className="py-4 space-y-3">
          <div>
            <p className="text-xs text-[#9AA3B2] mb-1">
              Текущее действие · {layerNames[activeLayer]}
            </p>
            <div className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-[#0B0C0F] border border-[#232732]">
              <span
                className={`text-sm font-medium ${
                  currentBinding ? 'text-[#E11D48]' : 'text-[#F1F3F7]'
                }`}
              >
                {currentBinding ? currentBinding.label : `По умолчанию (${selectedKeyDef.label})`}
              </span>
              {currentBinding && (
                <button
                  type="button"
                  onClick={() => onResetKey(selectedKeyDef.id)}
                  className="text-xs text-[#9AA3B2] hover:text-[#E11D48] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Сбросить
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setListeningForKey((prev) => !prev)}
            className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              listeningForKey
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#1A1D26] hover:bg-[#232734] text-[#F1F3F7] border border-[#2D3240]'
            }`}
          >
            <Keyboard className="w-4 h-4 shrink-0" />
            <span>
              {listeningForKey ? 'Нажмите клавишу (Esc — отмена)...' : 'Назначить нажатием'}
            </span>
          </button>

          {/* Combo modifier checkboxes */}
          <div className="flex items-center justify-between gap-2 px-1">
            {(
              [
                { id: 'ctrl', label: 'Ctrl' },
                { id: 'shift', label: 'Shift' },
                { id: 'alt', label: 'Alt' },
                { id: 'win', label: 'Win' },
              ] as const
            ).map((mod) => (
              <label
                key={mod.id}
                className="flex items-center gap-1.5 text-xs text-[#9AA3B2] hover:text-[#F1F3F7] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={comboMods[mod.id]}
                  onChange={(e) =>
                    setComboMods((prev) => ({ ...prev, [mod.id]: e.target.checked }))
                  }
                  className="accent-[#E11D48] rounded cursor-pointer"
                />
                <span>{mod.label}</span>
              </label>
            ))}
          </div>

          {/* Quick Disable + Reset Key */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onAssignAction(selectedKeyDef.id, {
                  category: 'disabled',
                  code: 'NONE',
                  label: 'Отключена',
                })
              }
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-[#0B0C0F] border border-[#232732] text-[#CBD5E1] hover:border-[#475569] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5 text-[#9AA3B2] shrink-0" />
              <span>Отключить</span>
            </button>
            <button
              type="button"
              onClick={() => onResetKey(selectedKeyDef.id)}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-[#0B0C0F] border border-[#232732] text-[#CBD5E1] hover:border-[#475569] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#9AA3B2] shrink-0" />
              <span>Сброс клавиши</span>
            </button>
          </div>

          {/* Layer operations */}
          <div className={`grid gap-2 ${activeLayer !== 'base' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={onResetLayer}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium text-[#9AA3B2] hover:text-[#F1F3F7] bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Сбросить слой</span>
            </button>
            {activeLayer !== 'base' && (
              <button
                type="button"
                onClick={onCopyFromBase}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium text-[#9AA3B2] hover:text-[#F1F3F7] bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span>Копировать из Base</span>
              </button>
            )}
          </div>
        </div>

        {/* Bound keys summary for current layer */}
        <div className="pt-4 border-t border-[#232732]">
          <div className="flex items-center justify-between text-xs text-[#9AA3B2] mb-2">
            <span>Переназначено в слое</span>
            <span className="font-mono tabular-nums">
              {Object.keys(currentMap).length}
            </span>
          </div>
          {Object.keys(currentMap).length === 0 ? (
            <p className="text-xs text-[#687182]">
              Все клавиши работают по заводской раскладке KD1b.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {Object.entries(currentMap).map(([kid, act]) => (
                <div
                  key={kid}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#0B0C0F] border border-[#232732] text-[11px]"
                >
                  <span className="font-mono text-[#CBD5E1] truncate">
                    {kid.toUpperCase()} → {act.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => onResetKey(kid)}
                    title="Сбросить клавишу"
                    className="text-[#687182] hover:text-[#E11D48] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right column: Action catalog with category filters */}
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

        {/* Category filter bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-3 pb-1">
          {CAT_FILTERS.map((cat) => {
            const active = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1D2432] border-[#3B82F6] text-white'
                    : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2] hover:text-[#F1F3F7] hover:border-[#3F4658]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="pt-3 space-y-5 max-h-[380px] overflow-y-auto pr-1">
          {/* Macros section */}
          {showMacros && (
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
                        className={`text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#E11D48]/15 border-[#E11D48] text-white'
                            : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569] hover:text-white'
                        }`}
                      >
                        <div className="truncate">{macro.name}</div>
                        <div className="text-[10px] text-[#687182] mt-0.5 tabular-nums">
                          Макрос · {macro.steps.length} шагов
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Standard categories */}
          {visibleCatalogGroups.map((group) => (
            <div key={group.title}>
              <h4 className="text-xs font-medium text-[#9AA3B2] mb-2">
                {group.title}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
                {group.items.map((item) => {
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
          ))}

          {!showMacros && visibleCatalogGroups.length === 0 && (
            <p className="text-xs text-[#687182] py-6 text-center">
              По запросу команды не найдены. Выберите категорию «Все» или измените поиск.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
