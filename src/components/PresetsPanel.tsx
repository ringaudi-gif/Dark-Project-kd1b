import React, { useRef, useState } from 'react';
import {
  AppWindow,
  Check,
  Download,
  FolderOpen,
  Play,
  Plus,
  RotateCcw,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { AVAILABLE_APPS, AppCatalogEntry } from '../data/presets';
import { AppPresetSlot } from '../types/keyboard';

interface PresetsPanelProps {
  presets: AppPresetSlot[];
  activePresetId: string | null;
  onSaveToPreset: (presetId: string) => void;
  onLoadPreset: (presetId: string) => void;
  onUpdatePresetMeta: (
    presetId: string,
    patch: Partial<Pick<AppPresetSlot, 'name' | 'selectedApps' | 'autoLoadOnApp'>>
  ) => void;
  onResetPresetSlot: (slotNumber: number) => void;
  onExportPresets: () => void;
  onImportPresets: (jsonText: string) => void;
  onLaunchAppTrigger: (appName: string) => void;
}

const OVERLAY_LABELS: Record<string, string> = {
  none: 'Без оверлея',
  flash: 'Вспышка',
  ripple: 'Волна',
  crosshair: 'Прицел',
  shockwave: 'Ударная волна',
  heatmap_pulse: 'Тепловой след',
  spark_burst: 'Разлёт искр',
  row_wave: 'Бегущая строка',
  starburst: 'Звезда X',
};

type AppCategoryFilter = 'Все' | AppCatalogEntry['category'];

export const PresetsPanel: React.FC<PresetsPanelProps> = ({
  presets,
  activePresetId,
  onSaveToPreset,
  onLoadPreset,
  onUpdatePresetMeta,
  onResetPresetSlot,
  onExportPresets,
  onImportPresets,
  onLaunchAppTrigger,
}) => {
  const [editingId, setEditingId] = useState<string>(presets[0]?.id || 'app-preset-1');
  const [appFilter, setAppFilter] = useState<AppCategoryFilter>('Все');
  const [customAppInput, setCustomAppInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedSlot = presets.find((p) => p.id === editingId) || presets[0];

  const handleToggleApp = (appName: string) => {
    if (!selectedSlot) return;
    const exists = selectedSlot.selectedApps.includes(appName);
    const nextApps = exists
      ? selectedSlot.selectedApps.filter((a) => a !== appName)
      : [...selectedSlot.selectedApps, appName];
    onUpdatePresetMeta(selectedSlot.id, { selectedApps: nextApps });
  };

  const handleAddCustomApp = () => {
    if (!selectedSlot) return;
    const trimmed = customAppInput.trim();
    if (!trimmed) return;
    if (!selectedSlot.selectedApps.includes(trimmed)) {
      onUpdatePresetMeta(selectedSlot.id, {
        selectedApps: [...selectedSlot.selectedApps, trimmed],
      });
    }
    setCustomAppInput('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportPresets(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredCatalog = AVAILABLE_APPS.filter(
    (app) => appFilter === 'Все' || app.category === appFilter
  );

  const customAppsOnly = selectedSlot
    ? selectedSlot.selectedApps.filter(
        (name) => !AVAILABLE_APPS.some((a) => a.name === name)
      )
    : [];

  const remappedCount = selectedSlot
    ? Object.keys(selectedSlot.layers.base || {}).length +
      Object.keys(selectedSlot.layers.fn || {}).length +
      Object.keys(selectedSlot.layers.gaming || {}).length
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left column: 5 Preset Slots */}
      <div className="lg:col-span-5 bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#232732]">
          <div>
            <h2 className="text-base font-semibold text-[#F1F3F7]">
              {presets.length} пресетов для приложений
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-0.5">
              Сохранение и загрузка подсветки, раскладки и параметров
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onExportPresets}
              title={`Экспортировать все ${presets.length} пресетов`}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-[#CBD5E1] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Экспорт</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Импортировать пресеты из JSON"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-[#CBD5E1] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Импорт</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
          {presets.map((slot) => {
            const isEditing = selectedSlot?.id === slot.id;
            const isLoaded = activePresetId === slot.id;
            const pal =
              slot.lighting.paletteColors?.length >= 2
                ? slot.lighting.paletteColors
                : [slot.lighting.primaryColor, slot.lighting.secondaryColor];
            const gradStops = pal
              .map(
                (c, i) =>
                  `${c} ${Math.round((i / Math.max(1, pal.length - 1)) * 100)}%`
              )
              .join(', ');

            return (
              <div
                key={slot.id}
                onClick={() => setEditingId(slot.id)}
                className={`relative overflow-hidden rounded-lg border p-3 transition-colors cursor-pointer ${
                  isEditing
                    ? 'bg-[#171A23] border-[#E11D48]'
                    : 'bg-[#0B0C0F] border-[#232732] hover:border-[#3F4658]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#E11D48]">
                        P{slot.slotNumber}
                      </span>
                      <span className="text-sm font-medium text-[#F1F3F7] truncate">
                        {slot.name}
                      </span>
                      {isLoaded && (
                        <span className="text-[11px] font-medium text-[#10B981] whitespace-nowrap shrink-0">
                          · Активен
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-[#9AA3B2] mt-1 truncate tabular-nums">
                      {slot.lighting.mode} ·{' '}
                      {OVERLAY_LABELS[slot.lighting.reactiveOverlay || 'none'] ||
                        'Без оверлея'}{' '}
                      · {slot.hardware.pollingRate} Гц
                    </div>

                    <div className="text-[11px] text-[#687182] mt-1 truncate">
                      {slot.selectedApps.length > 0
                        ? slot.selectedApps.join(' · ')
                        : 'Приложения не выбраны'}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onSaveToPreset(slot.id)}
                      title="Сохранить текущие настройки в этот слот"
                      className="px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-[#1A1D26] border border-[#2D3240] hover:border-[#475569] text-[#CBD5E1] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      Сохранить
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadPreset(slot.id)}
                      title="Загрузить пресет на клавиатуру"
                      className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border whitespace-nowrap cursor-pointer ${
                        isLoaded
                          ? 'bg-[#E11D48] border-[#E11D48] text-white'
                          : 'bg-[#1D2432] border-[#3B82F6]/60 hover:border-[#3B82F6] text-white'
                      }`}
                    >
                      Загрузить
                    </button>
                  </div>
                </div>

                <span
                  className="absolute left-0 right-0 bottom-0 h-[2px]"
                  style={{ background: `linear-gradient(90deg, ${gradStops})` }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Right column: Selected Preset Editor & App Selection */}
      {selectedSlot && (
        <div className="lg:col-span-7 bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#232732]">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-[#9AA3B2] mb-1">
                <span className="font-mono tabular-nums">
                  Слот #{selectedSlot.slotNumber} из {presets.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Обновлён {new Date(selectedSlot.savedAt).toLocaleDateString('ru-RU')}
                </span>
              </div>
              <input
                type="text"
                value={selectedSlot.name}
                onChange={(e) =>
                  onUpdatePresetMeta(selectedSlot.id, { name: e.target.value })
                }
                aria-label="Название пресета"
                className="w-full text-lg font-semibold bg-transparent text-[#F1F3F7] border-b border-transparent focus:border-[#E11D48] focus:outline-none pb-0.5"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSaveToPreset(selectedSlot.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Сохранить текущее</span>
              </button>
              <button
                type="button"
                onClick={() => onLoadPreset(selectedSlot.id)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#1D2432] border border-[#3B82F6] hover:bg-[#253044] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Загрузить пресет</span>
              </button>
              <button
                type="button"
                onClick={() => onResetPresetSlot(selectedSlot.slotNumber)}
                title="Сбросить слот к заводскому пресету"
                className="p-2 rounded-lg bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-[#9AA3B2] hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Snapshot configuration summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pb-4 border-b border-[#232732]">
            <div>
              <div className="text-[#687182]">Режим RGB</div>
              <div className="text-[#F1F3F7] font-medium mt-0.5 truncate">
                {selectedSlot.lighting.mode} ({selectedSlot.lighting.brightness}%)
              </div>
            </div>
            <div>
              <div className="text-[#687182]">Оверлей нажатий</div>
              <div className="text-[#F1F3F7] font-medium mt-0.5 truncate">
                {OVERLAY_LABELS[selectedSlot.lighting.reactiveOverlay || 'none']}
              </div>
            </div>
            <div>
              <div className="text-[#687182]">Опрос / SOCD</div>
              <div className="font-mono tabular-nums text-[#F1F3F7] mt-0.5">
                {selectedSlot.hardware.pollingRate} Гц ·{' '}
                {selectedSlot.hardware.socdEnabled ? 'SOCD Вкл' : 'Стандарт'}
              </div>
            </div>
            <div>
              <div className="text-[#687182]">Переназначения</div>
              <div className="font-mono tabular-nums text-[#F1F3F7] mt-0.5">
                {remappedCount} клавиш
              </div>
            </div>
          </div>

          {/* Application Selection */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AppWindow className="w-4 h-4 text-[#9AA3B2]" />
                <span className="text-sm font-medium text-[#F1F3F7]">
                  Выбранные приложения ({selectedSlot.selectedApps.length})
                </span>
              </div>

              <div className="flex items-center gap-1">
                {(['Все', 'Игра', 'Код', 'Творчество', 'Медиа'] as AppCategoryFilter[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setAppFilter(cat)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        appFilter === cat
                          ? 'bg-[#1D2432] border-[#3B82F6] text-white'
                          : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2] hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Catalog multi-select grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filteredCatalog.map((app) => {
                const isSelected = selectedSlot.selectedApps.includes(app.name);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => handleToggleApp(app.name)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E11D48]/12 border-[#E11D48] text-white'
                        : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{app.name}</div>
                      <div className="text-[10px] font-mono text-[#687182] truncate">
                        {app.processHint}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Custom apps + Add custom app */}
            {customAppsOnly.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {customAppsOnly.map((appName) => (
                  <button
                    key={appName}
                    type="button"
                    onClick={() => handleToggleApp(appName)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E11D48]/12 border border-[#E11D48] text-xs text-white cursor-pointer"
                  >
                    <span>{appName}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={customAppInput}
                onChange={(e) => setCustomAppInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomApp();
                }}
                placeholder="Добавить своё приложение или процесс (напр. Premiere, hl2.exe)"
                className="flex-1 px-3 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7] placeholder-[#687182] focus:outline-none focus:border-[#E11D48]"
              />
              <button
                type="button"
                onClick={handleAddCustomApp}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#1A1D26] border border-[#2D3240] hover:border-[#475569] text-[#F1F3F7] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить</span>
              </button>
            </div>
          </div>

          {/* Auto-load toggle + Quick Launch Simulation */}
          <div className="pt-4 border-t border-[#232732] space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#F1F3F7]">
                  Автозагрузка пресета для выбранных приложений
                </p>
                <p className="text-[11px] text-[#687182]">
                  При запуске любого из отмеченных приложений автоматически активируется слот #
                  {selectedSlot.slotNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdatePresetMeta(selectedSlot.id, {
                    autoLoadOnApp: !selectedSlot.autoLoadOnApp,
                  })
                }
                className={`w-10 h-5 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                  selectedSlot.autoLoadOnApp ? 'bg-[#E11D48]' : 'bg-[#232732]'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                    selectedSlot.autoLoadOnApp ? 'translate-x-5.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {selectedSlot.selectedApps.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[#687182]">
                  Проверить запуск приложения:
                </span>
                {selectedSlot.selectedApps.slice(0, 4).map((appName) => (
                  <button
                    key={appName}
                    type="button"
                    onClick={() => onLaunchAppTrigger(appName)}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] bg-[#0B0C0F] border border-[#232732] hover:border-[#3B82F6] text-[#CBD5E1] hover:text-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-3 h-3 text-[#10B981]" />
                    <span>{appName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
