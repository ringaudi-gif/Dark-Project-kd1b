import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { KD1B_SPECS, SWITCH_CATALOG } from '../data/kd1bLayout';
import {
  FirmwareInfo,
  GateronSwitchType,
  HardwareSettings,
  PollingRate,
} from '../types/keyboard';

interface FirmwarePanelProps {
  hardware: HardwareSettings;
  onChangeHardware: (patch: Partial<HardwareSettings>) => void;
  firmware: FirmwareInfo;
  installedVersion: string;
  onFirmwareUpdated: (newVersion: string) => void;
  onExportProfile: () => void;
  onImportProfile: (jsonText: string) => void;
  onFactoryReset: () => void;
}

const FLASH_STAGES = [
  'Перевод контроллера SONiX в режим загрузчика...',
  'Стирание секторов энергонезависимой памяти...',
  'Запись образа прошивки v1.5.0 (64 КБ)...',
  'Верификация контрольной суммы SHA-256...',
  'Перезагрузка клавиатуры и восстановление профилей...',
];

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

export const FirmwarePanel: React.FC<FirmwarePanelProps> = ({
  hardware,
  onChangeHardware,
  firmware,
  installedVersion,
  onFirmwareUpdated,
  onExportProfile,
  onImportProfile,
  onFactoryReset,
}) => {
  const [flashing, setFlashing] = useState(false);
  const [flashProgress, setFlashProgress] = useState(0);
  const [flashStageIdx, setFlashStageIdx] = useState(0);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [showPdfManual, setShowPdfManual] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isUpToDate = installedVersion === firmware.latestVersion;
  const activeSwitch = SWITCH_CATALOG[hardware.switchType];

  const startFirmwareFlash = () => {
    if (flashing || isUpToDate) return;
    setFlashing(true);
    setFlashProgress(0);
    setFlashStageIdx(0);

    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, step * 5);
      setFlashProgress(pct);
      setFlashStageIdx(Math.min(FLASH_STAGES.length - 1, Math.floor(pct / 21)));

      if (pct >= 100) {
        window.clearInterval(interval);
        setFlashing(false);
        onFirmwareUpdated(firmware.latestVersion);
      }
    }, 160);
  };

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

  const pollingRates: PollingRate[] = [125, 250, 500, 1000];
  const switchTypes = Object.keys(SWITCH_CATALOG) as GateronSwitchType[];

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
              {KD1B_SPECS.dimensions} · {KD1B_SPECS.weight} · Кабель {KD1B_SPECS.cableLength} · {KD1B_SPECS.voltage}
            </p>
          </div>

          {/* Gateron Optical Switch Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#9AA3B2]">Установленные свитчи (Hot-Swap)</span>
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
                    <span className="capitalize font-medium">{st}</span>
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
            <div className="flex justify-between text-[11px] text-[#687182] mt-1">
              <span>1 мс (макс. скорость)</span>
              <span>20 мс (макс. защита)</span>
            </div>
          </div>

          {/* Toggle switches */}
          <div className="space-y-3 pt-2 border-t border-[#232732]">
            {[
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
                <span>Сброс до заводских</span>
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

        {/* Right: Firmware Update Manager + Official Fn Hotkeys */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#12141A] border border-[#232732] rounded-xl p-5 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-[#232732]">
              <div>
                <h2 className="text-base font-semibold text-[#F1F3F7]">
                  Прошивка контроллера
                </h2>
                <p className="text-xs text-[#9AA3B2] mt-0.5">
                  Микроконтроллер {firmware.mcuName} · Загрузчик {firmware.bootloaderVersion}
                </p>
              </div>
              <Cpu className="w-4 h-4 text-[#9AA3B2]" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <p className="text-[11px] text-[#687182]">Установленная версия</p>
                <p className="text-lg font-mono font-semibold text-[#F1F3F7] mt-1">
                  v{installedVersion}
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#0B0C0F] border border-[#232732]">
                <p className="text-[11px] text-[#687182]">Доступное обновление</p>
                <p className="text-lg font-mono font-semibold text-[#10B981] mt-1">
                  v{firmware.latestVersion}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#9AA3B2] mb-2">
                Изменения в версии v{firmware.latestVersion} от {firmware.releaseDate}
              </p>
              <ul className="space-y-2 text-xs text-[#CBD5E1]">
                {firmware.changelog.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-mono text-[#687182] mt-0.5">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-[#232732]">
              {flashing ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F1F3F7]">{FLASH_STAGES[flashStageIdx]}</span>
                    <span className="font-mono text-[#E11D48]">{flashProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#0B0C0F] overflow-hidden border border-[#232732]">
                    <div
                      className="h-full bg-[#E11D48] transition-all duration-150"
                      style={{ width: `${flashProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#9AA3B2]">
                    Не отключайте USB-кабель от клавиатуры до завершения проверки памяти.
                  </p>
                </div>
              ) : isUpToDate ? (
                <div className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#10B981]/10 border border-[#10B981]/30">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#10B981]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Установлена актуальная версия прошивки v{installedVersion}</span>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startFirmwareFlash}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Обновить прошивку до v{firmware.latestVersion}
                </button>
              )}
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
                  Справочник горячих клавиш из руководства Dark Project KD1b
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
                  className="w-full h-[360px] rounded-lg border border-[#232732] bg-[#0B0C0F]"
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
