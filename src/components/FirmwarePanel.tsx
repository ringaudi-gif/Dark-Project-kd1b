import React, { useRef, useState } from 'react';
import {
  Activity,
  Copy,
  Download,
  FileText,
  Layers,
  Plus,
  RotateCcw,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import { KD1B_SPECS, SWITCH_CATALOG } from '../data/kd1bLayout';
import {
  AutoSwitchRule,
  GateronSwitchType,
  HardwareSettings,
  HidPacketLog,
  KeyboardProfile,
  PollingRate,
} from '../types/keyboard';

interface FirmwarePanelProps {
  hardware: HardwareSettings;
  onChangeHardware: (patch: Partial<HardwareSettings>) => void;
  chipFirmware: string;
  packetSize: 64 | 256;
  connected: boolean;
  flashWriteCount: number;
  packetLogs: HidPacketLog[];
  onPingTelemetry: () => void;
  onSendRgbFrameSample: () => void;
  onClearLogs: () => void;
  onExportProfile: () => void;
  onImportProfile: (jsonText: string) => void;
  onFactoryReset: () => void;
  profiles: KeyboardProfile[];
  autoRules: AutoSwitchRule[];
  onSaveAutoRule: (rule: AutoSwitchRule) => void;
  onDeleteAutoRule: (id: string) => void;
  onSimulateProcessSwitch: (processName: string) => void;
}

const OFFICIAL_FN_HOTKEYS = [
  { keys: 'Fn + F1', desc: 'Беззвучный режим' },
  { keys: 'Fn + F2 / F3', desc: 'Громкость ниже / выше' },
  { keys: 'Fn + F4', desc: 'Стоп воспроизведения' },
  { keys: 'Fn + F5 / F6', desc: 'Режимы подсветки 1–5 и 6–10' },
  { keys: 'Fn + F7', desc: 'Остановить / Запустить эффект' },
  { keys: 'Fn + F8', desc: 'Вкл. / Выкл. подсветку' },
  { keys: 'Fn + F9', desc: 'Текущий эффект' },
  { keys: 'Fn + F10 / F11 / F12', desc: 'Запись профилей подсветки 1, 2, 3' },
  { keys: 'Fn + «+» / «-»', desc: 'Яркость + / Яркость -' },
  { keys: 'Fn + ↑ / ↓', desc: 'Изменить скорость эффекта' },
  { keys: 'Fn + Win', desc: 'Блокировка клавиши Win' },
];

const UDEV_RULE =
  'SUBSYSTEM=="usb", ATTR{idVendor}=="195d", ATTR{idProduct}=="2061", MODE="0666", TAG+="uaccess"';

export const FirmwarePanel: React.FC<FirmwarePanelProps> = ({
  hardware,
  onChangeHardware,
  chipFirmware,
  packetSize,
  connected,
  flashWriteCount,
  packetLogs,
  onPingTelemetry,
  onSendRgbFrameSample,
  onClearLogs,
  onExportProfile,
  onImportProfile,
  onFactoryReset,
  profiles,
  autoRules,
  onSaveAutoRule,
  onDeleteAutoRule,
  onSimulateProcessSwitch,
}) => {
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [showPdfManual, setShowPdfManual] = useState(false);
  const [newAppName, setNewAppName] = useState('');
  const [newProcessMatch, setNewProcessMatch] = useState('');
  const [newRuleProfileId, setNewRuleProfileId] = useState(profiles[0]?.id || '');
  const [testProcessInput, setTestProcessInput] = useState('cs2');
  const [copiedUdev, setCopiedUdev] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSwitch = SWITCH_CATALOG[hardware.switchType];
  const pollingRates: PollingRate[] = [125, 250, 500, 1000];
  const switchTypes = Object.keys(SWITCH_CATALOG) as GateronSwitchType[];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportProfile(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddRule = () => {
    if (!newAppName.trim() || !newProcessMatch.trim()) return;
    onSaveAutoRule({
      id: `rule-${Date.now()}`,
      appName: newAppName.trim(),
      processMatch: newProcessMatch.trim().toLowerCase(),
      profileId: newRuleProfileId || profiles[0].id,
      enabled: true,
    });
    setNewAppName('');
    setNewProcessMatch('');
  };

  const handleCopyUdev = () => {
    navigator.clipboard?.writeText(UDEV_RULE);
    setCopiedUdev(true);
    window.setTimeout(() => setCopiedUdev(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Hardware performance & Optical Switches */}
        <div className="lg:col-span-6 bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-5">
          <div className="pb-3 border-b border-[#232732]">
            <h2 className="text-base font-semibold text-[#F1F3F7]">
              Аппаратные параметры KD1b
            </h2>
            <p className="text-xs text-[#9AA3B2] mt-0.5">
              {KD1B_SPECS.dimensions} · {KD1B_SPECS.weight} · {KD1B_SPECS.controller}
            </p>
          </div>

          {/* Gateron Optical Switch Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#9AA3B2]">Свитчи Gateron Optical (Hot-Swap)</span>
              <span className="font-mono text-xs text-[#CBD5E1]">
                {activeSwitch.force} · {activeSwitch.travel}
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {switchTypes.map((st) => {
                const sw = SWITCH_CATALOG[st];
                const active = hardware.switchType === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onChangeHardware({ switchType: st })}
                    className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D202A] border-[#E11D48] text-white'
                        : 'bg-[#0B0C0F] border-[#232732] text-[#9AA3B2] hover:border-[#475569]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/15"
                      style={{ backgroundColor: sw.colorHex }}
                    />
                    <span className="capitalize font-medium">
                      {st === 'white' ? 'Clear' : st}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#687182] mt-2">
              {activeSwitch.name} — {activeSwitch.type}, ресурс 100 млн нажатий.
            </p>
          </div>

          {/* Polling rate */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#9AA3B2]">Частота опроса USB</span>
              <span className="font-mono text-xs text-[#F1F3F7]">
                {hardware.pollingRate} Гц ({(1000 / hardware.pollingRate).toFixed(1)} мс)
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {pollingRates.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangeHardware({ pollingRate: rate })}
                  className={`py-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                    hardware.pollingRate === rate
                      ? 'bg-[#E11D48] border-[#E11D48] text-white'
                      : 'bg-[#0B0C0F] border-[#232732] text-[#CBD5E1] hover:border-[#475569]'
                  }`}
                >
                  {rate} Гц
                </button>
              ))}
            </div>
          </div>

          {/* Debounce slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#9AA3B2]">Фильтр дребезга контактов (Debounce)</span>
              <span className="font-mono text-xs text-[#F1F3F7]">{hardware.debounceMs} мс</span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              value={hardware.debounceMs}
              onChange={(e) => onChangeHardware({ debounceMs: Number(e.target.value) })}
              className="w-full studio-slider"
            />
          </div>

          {/* Toggle switches */}
          <div className="space-y-3 pt-2 border-t border-[#232732]">
            {[
              {
                key: 'socdEnabled' as const,
                title: 'Приоритет последнего нажатия A ↔ D (SOCD / Rapid Tap)',
                desc: 'Мгновенная смена направления стрейфа без взаимной блокировки клавиш',
              },
              {
                key: 'winKeyLocked' as const,
                title: 'Блокировка клавиши Win (Fn + Win)',
                desc: 'Защита от случайного сворачивания игры',
              },
              {
                key: 'nkroEnabled' as const,
                title: 'Полный Anti-Ghosting (NKRO)',
                desc: 'Одновременная регистрация любого числа нажатий по USB',
              },
              {
                key: 'swapCapsFn' as const,
                title: 'Поменять местами Caps Lock и Fn',
                desc: 'Удобный доступ к Fn-слою левой рукой',
              },
              {
                key: 'gamingDisableAltTab' as const,
                title: 'Отключить Alt + Tab в Игровом слое',
                desc: 'Блокирует переключение окон при активном игровом режиме',
              },
              {
                key: 'showRuLegends' as const,
                title: 'Отображать кириллицу на кейкапах',
                desc: 'Показывать русские символы на интерактивном макете',
              },
            ].map((item) => {
              const checked = hardware[item.key];
              return (
                <div key={item.key} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#F1F3F7]">{item.title}</p>
                    <p className="text-[11px] text-[#687182]">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeHardware({ [item.key]: !checked })}
                    className={`w-10 h-5 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                      checked ? 'bg-[#E11D48]' : 'bg-[#232732]'
                    }`}
                  >
                    <span
                      className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                        checked ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Backup / Restore */}
          <div className="pt-3 border-t border-[#232732] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onExportProfile}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-[#F1F3F7] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Экспорт JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-[#F1F3F7] rounded-lg cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Импорт JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {!confirmFactoryReset ? (
              <button
                type="button"
                onClick={() => setConfirmFactoryReset(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#9AA3B2] hover:text-[#E11D48] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Аппаратный сброс (0x08 0x09)</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onFactoryReset();
                    setConfirmFactoryReset(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-[#E11D48] text-white rounded-lg cursor-pointer"
                >
                  Подтвердить сброс
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmFactoryReset(false)}
                  className="px-2.5 py-1.5 text-xs text-[#9AA3B2] hover:text-white cursor-pointer"
                >
                  Отмена
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Real USB HID Packet Diagnostics & Flash Counter + Auto Profile Rules */}
        <div className="lg:col-span-6 space-y-6">
          {/* USB HID Diagnostics & Flash Write Counter */}
          <div className="bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-[#232732]">
              <div>
                <h2 className="text-base font-semibold text-[#F1F3F7] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#E11D48]" />
                  <span>Диагностика USB HID и флеш-памяти</span>
                </h2>
                <p className="text-xs text-[#9AA3B2] mt-0.5">
                  Контроллер iONE Turing · VID 0x195D : PID 0x2061 · IFACE 2
                </p>
              </div>
              <span className="font-mono text-xs text-[#CBD5E1]">
                {connected ? 'WebHID USB' : 'Студия'}
              </span>
            </div>

            {/* 3 Telemetry Counters */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <p className="text-[11px] text-[#687182]">Прошивка чипа</p>
                <p className="text-base font-mono font-semibold text-[#F1F3F7] mt-0.5">
                  {chipFirmware}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <p className="text-[11px] text-[#687182]">Размер отчёта</p>
                <p className="text-base font-mono font-semibold text-[#F1F3F7] mt-0.5">
                  {packetSize} байт
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <p className="text-[11px] text-[#687182]">Записей во флеш</p>
                <p className="text-base font-mono font-semibold text-[#10B981] mt-0.5">
                  {flashWriteCount}
                </p>
              </div>
            </div>

            {/* Diagnostic actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onPingTelemetry}
                  className="px-3 py-1.5 text-xs font-medium bg-[#1A1D26] border border-[#2D3240] hover:border-[#475569] text-[#F1F3F7] rounded-lg cursor-pointer"
                >
                  Телеметрия (0x08 0x20 0x87)
                </button>
                <button
                  type="button"
                  onClick={onSendRgbFrameSample}
                  className="px-3 py-1.5 text-xs font-medium bg-[#1A1D26] border border-[#2D3240] hover:border-[#475569] text-[#F1F3F7] rounded-lg cursor-pointer"
                >
                  Тест RGB-кадра (378 байт)
                </button>
              </div>
              {packetLogs.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLogs}
                  className="text-xs text-[#687182] hover:text-[#F1F3F7] cursor-pointer"
                >
                  Очистить лог
                </button>
              )}
            </div>

            {/* Packet Stream Log */}
            <div className="rounded-lg bg-[#08090C] border border-[#1E222D] p-2.5 max-h-44 overflow-y-auto space-y-1.5 font-mono text-[11px]">
              {packetLogs.length === 0 ? (
                <div className="py-5 text-center text-[#687182] font-sans">
                  Нажмите «Записать в память» (Ctrl+S) или кнопку телеметрии для просмотра USB-пакетов.
                </div>
              ) : (
                packetLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col gap-0.5 py-1 border-b border-[#151821] last:border-b-0"
                  >
                    <div className="flex items-center justify-between text-[#CBD5E1]">
                      <span>
                        <span className="text-[#687182]">{log.timestamp}</span>{' '}
                        <span className="text-[#E11D48]">{log.opcode}</span>{' '}
                        <span className="font-sans">{log.commandName}</span>
                      </span>
                      <span className="text-[#687182]">
                        {log.byteCount}B · {log.chunks} ч.
                      </span>
                    </div>
                    <div className="text-[10px] text-[#5B6373] truncate">
                      {log.hexPreview}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Linux udev rule helper */}
            <div className="pt-2 border-t border-[#232732]">
              <div className="flex items-center justify-between text-[11px] text-[#9AA3B2] mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  Правило udev для Linux / CachyOS (без sudo)
                </span>
                <button
                  type="button"
                  onClick={handleCopyUdev}
                  className="flex items-center gap-1 text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedUdev ? 'Скопировано' : 'Копировать'}</span>
                </button>
              </div>
              <code className="block p-2 rounded bg-[#08090C] border border-[#1E222D] text-[10px] font-mono text-[#9AA3B2] overflow-x-auto whitespace-nowrap">
                {UDEV_RULE}
              </code>
            </div>
          </div>

          {/* Auto Profile Switcher by App / Game */}
          <div className="bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#232732]">
              <div>
                <h3 className="text-base font-semibold text-[#F1F3F7] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#9AA3B2]" />
                  <span>Автопереключение профилей</span>
                </h3>
                <p className="text-xs text-[#9AA3B2] mt-0.5">
                  Привязка профилей к запуску игр и программ
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto">
              {autoRules.map((rule) => {
                const prof = profiles.find((p) => p.id === rule.profileId);
                return (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0B0C0F] border border-[#232732] text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[#F1F3F7] truncate">
                        {rule.appName}{' '}
                        <span className="font-mono text-[11px] text-[#687182]">
                          ({rule.processMatch})
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9AA3B2] truncate">
                        → {prof?.name || 'Профиль 1'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveAutoRule({ ...rule, enabled: !rule.enabled })
                        }
                        className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                          rule.enabled
                            ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                            : 'bg-[#161922] border-[#282D3A] text-[#687182]'
                        }`}
                      >
                        {rule.enabled ? 'Вкл' : 'Выкл'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAutoRule(rule.id)}
                        className="p-1 text-[#687182] hover:text-[#E11D48] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add new rule */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#232732]">
              <input
                type="text"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                placeholder="Программа (напр. Blender)"
                className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7]"
              />
              <input
                type="text"
                value={newProcessMatch}
                onChange={(e) => setNewProcessMatch(e.target.value)}
                placeholder="Процесс (blender)"
                className="sm:col-span-3 px-2.5 py-1.5 text-xs font-mono bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7]"
              />
              <select
                value={newRuleProfileId}
                onChange={(e) => setNewRuleProfileId(e.target.value)}
                className="sm:col-span-3 px-2 py-1.5 text-xs bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7]"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddRule}
                className="sm:col-span-2 flex items-center justify-center gap-1 py-1.5 px-2 text-xs font-medium bg-[#E11D48] hover:bg-[#BE123C] text-white rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Добавить</span>
              </button>
            </div>

            {/* Test matching */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-[#687182] whitespace-nowrap">
                Тест процесса:
              </span>
              <input
                type="text"
                value={testProcessInput}
                onChange={(e) => setTestProcessInput(e.target.value)}
                className="flex-1 px-2.5 py-1 text-xs font-mono bg-[#0B0C0F] border border-[#232732] rounded-lg text-[#F1F3F7]"
              />
              <button
                type="button"
                onClick={() => onSimulateProcessSwitch(testProcessInput)}
                className="px-3 py-1 text-xs bg-[#1A1D26] border border-[#2D3240] hover:border-[#475569] text-[#CBD5E1] rounded-lg cursor-pointer whitespace-nowrap"
              >
                Проверить автопереключение
              </button>
            </div>
          </div>

          {/* Official KD1b Fn Hotkeys & PDF Manual */}
          <div className="bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#232732]">
              <div>
                <h3 className="text-base font-semibold text-[#F1F3F7]">
                  Штатные комбинации и инструкция
                </h3>
                <p className="text-xs text-[#9AA3B2] mt-0.5">
                  Справочник горячих клавиш Dark Project KD1b
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPdfManual((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0C0F] border border-[#232732] hover:border-[#475569] text-[#F1F3F7] rounded-lg transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#E11D48]" />
                <span>{showPdfManual ? 'Скрыть PDF' : 'Открыть инструкцию PDF'}</span>
              </button>
            </div>

            {showPdfManual ? (
              <div className="space-y-2">
                <iframe
                  src={KD1B_SPECS.manualUrl}
                  title="Официальная инструкция Dark Project KD1b"
                  className="w-full h-[340px] rounded-lg border border-[#232732] bg-[#0B0C0F]"
                />
                <div className="flex justify-end">
                  <a
                    href={KD1B_SPECS.manualUrl}
                    download="Dark_Project_KD1b_Manual.pdf"
                    className="text-xs text-[#9AA3B2] hover:text-white underline"
                  >
                    Скачать PDF-файл руководства
                  </a>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                {OFFICIAL_FN_HOTKEYS.map((item) => (
                  <div
                    key={item.keys}
                    className="flex items-center justify-between gap-2 py-1.5 border-b border-[#1E222D]"
                  >
                    <span className="font-mono text-[#F1F3F7] whitespace-nowrap">
                      {item.keys}
                    </span>
                    <span className="text-[#9AA3B2] text-right truncate">
                      {item.desc}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
