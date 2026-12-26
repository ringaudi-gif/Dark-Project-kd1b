import React, { useEffect, useRef, useState } from 'react';
import { Circle, Clock, Link2, Plus, Square, Trash2 } from 'lucide-react';
import { KD1B_KEYS } from '../data/kd1bLayout';
import { MacroDefinition, MacroRepeatMode, MacroStep } from '../types/keyboard';

interface MacrosPanelProps {
  macros: MacroDefinition[];
  selectedKeyId: string;
  onSaveMacro: (macro: MacroDefinition) => void;
  onDeleteMacro: (id: string) => void;
  onBindMacroToSelectedKey: (macro: MacroDefinition) => void;
}

export const MacrosPanel: React.FC<MacrosPanelProps> = ({
  macros,
  selectedKeyId,
  onSaveMacro,
  onDeleteMacro,
  onBindMacroToSelectedKey,
}) => {
  const [activeMacroId, setActiveMacroId] = useState<string>(macros[0]?.id || '');
  const [isRecording, setIsRecording] = useState(false);
  const [manualKey, setManualKey] = useState('Space');
  const [manualDelay, setManualDelay] = useState(30);
  const lastEventTimeRef = useRef<number>(0);

  const activeMacro = macros.find((m) => m.id === activeMacroId) || macros[0];
  const selectedKeyDef = KD1B_KEYS.find((k) => k.id === selectedKeyId) || KD1B_KEYS[0];

  useEffect(() => {
    if (!activeMacro && macros.length > 0) {
      setActiveMacroId(macros[0].id);
    }
  }, [activeMacro, macros]);

  // Real keyboard macro recorder
  useEffect(() => {
    if (!isRecording || !activeMacro) return;

    lastEventTimeRef.current = performance.now();

    const pushKeyEvent = (type: 'keydown' | 'keyup', e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        if (type === 'keydown') setIsRecording(false);
        return;
      }
      if (e.repeat) return;

      const now = performance.now();
      const delta = Math.round(now - lastEventTimeRef.current);
      lastEventTimeRef.current = now;

      const nextSteps = [...activeMacro.steps];
      if (nextSteps.length > 0 && delta >= 5) {
        nextSteps.push({
          id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'delay',
          label: 'Пауза',
          delayMs: Math.min(delta, 5000),
        });
      }

      const keyLabel =
        e.key === ' '
          ? 'Space'
          : e.key.length === 1
          ? e.key.toUpperCase()
          : e.key;

      nextSteps.push({
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        key: e.code,
        label: keyLabel,
      });

      onSaveMacro({ ...activeMacro, steps: nextSteps });
    };

    const onDown = (e: KeyboardEvent) => pushKeyEvent('keydown', e);
    const onUp = (e: KeyboardEvent) => pushKeyEvent('keyup', e);

    window.addEventListener('keydown', onDown, { capture: true });
    window.addEventListener('keyup', onUp, { capture: true });
    return () => {
      window.removeEventListener('keydown', onDown, { capture: true });
      window.removeEventListener('keyup', onUp, { capture: true });
    };
  }, [isRecording, activeMacro, onSaveMacro]);

  const handleCreateMacro = () => {
    const newMacro: MacroDefinition = {
      id: `macro-${Date.now()}`,
      name: `Новый макрос ${macros.length + 1}`,
      description: 'Пользовательская последовательность команд',
      repeatMode: 'once',
      createdAt: new Date().toISOString().slice(0, 10),
      steps: [],
    };
    onSaveMacro(newMacro);
    setActiveMacroId(newMacro.id);
  };

  const handleAddManualStep = () => {
    if (!activeMacro) return;
    const steps: MacroStep[] = [
      ...activeMacro.steps,
      {
        id: `st-${Date.now()}-d`,
        type: 'keydown',
        key: manualKey,
        label: manualKey,
      },
      {
        id: `st-${Date.now()}-p`,
        type: 'delay',
        label: 'Пауза',
        delayMs: manualDelay,
      },
      {
        id: `st-${Date.now()}-u`,
        type: 'keyup',
        key: manualKey,
        label: manualKey,
      },
    ];
    onSaveMacro({ ...activeMacro, steps });
  };

  const handleAddDelayOnly = () => {
    if (!activeMacro) return;
    onSaveMacro({
      ...activeMacro,
      steps: [
        ...activeMacro.steps,
        {
          id: `st-${Date.now()}-delay`,
          type: 'delay',
          label: 'Пауза',
          delayMs: manualDelay,
        },
      ],
    });
  };

  const handleUpdateStepDelay = (stepId: string, delayMs: number) => {
    if (!activeMacro) return;
    onSaveMacro({
      ...activeMacro,
      steps: activeMacro.steps.map((s) =>
        s.id === stepId ? { ...s, delayMs: Math.max(1, delayMs) } : s
      ),
    });
  };

  const handleDeleteStep = (stepId: string) => {
    if (!activeMacro) return;
    onSaveMacro({
      ...activeMacro,
      steps: activeMacro.steps.filter((s) => s.id !== stepId),
    });
  };

  const totalDurationMs = activeMacro
    ? activeMacro.steps.reduce((acc, s) => acc + (s.delayMs || 0), 0)
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Macro list */}
      <div className="lg:col-span-4 bg-[#12141A] border border-[#232732] rounded-xl p-5">
        <div className="flex items-center justify-between pb-4 border-b border-[#232732]">
          <div>
            <h2 className="text-base font-semibold text-[#F1F3F7]">
              Библиотека макросов
            </h2>
            <p className="text-xs text-[#687182] mt-0.5">
              Хранение в памяти клавиатуры
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateMacro}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#E11D48] hover:bg-[#BE123C] text-white rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Создать</span>
          </button>
        </div>

        <div className="pt-3 space-y-2 max-h-[340px] overflow-y-auto">
          {macros.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#687182]">
              Список макросов пуст. Нажмите «Создать», чтобы записать первую команду.
            </div>
          ) : (
            macros.map((m) => {
              const selected = activeMacro?.id === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => {
                    setIsRecording(false);
                    setActiveMacroId(m.id);
                  }}
                  className={`p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-[#1A1D26] border-[#E11D48]'
                      : 'bg-[#0B0C0F] border-[#232732] hover:border-[#3A4152]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#F1F3F7] truncate">
                      {m.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#687182] mt-0.5">
                      {m.steps.length} шагов ·{' '}
                      {m.repeatMode === 'once'
                        ? '1 раз'
                        : m.repeatMode === 'hold'
                        ? 'Удержание'
                        : 'Цикл'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteMacro(m.id);
                    }}
                    aria-label="Удалить макрос"
                    className="p-1.5 text-[#687182] hover:text-[#E11D48] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Macro Timeline & Recorder */}
      <div className="lg:col-span-8 bg-[#12141A] border border-[#232732] rounded-xl p-5">
        {activeMacro ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#232732]">
              <div className="flex-1 min-w-0">
                <input
                  type="text"
                  value={activeMacro.name}
                  onChange={(e) =>
                    onSaveMacro({ ...activeMacro, name: e.target.value })
                  }
                  className="bg-transparent text-lg font-semibold text-[#F1F3F7] focus:outline-none border-b border-transparent focus:border-[#E11D48] w-full"
                />
                <p className="text-xs text-[#687182] font-mono mt-0.5">
                  Суммарная длительность: {totalDurationMs} мс · Шагов: {activeMacro.steps.length}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsRecording((r) => !r)}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    isRecording
                      ? 'bg-[#E11D48] text-white'
                      : 'bg-[#1A1D26] border border-[#2D3240] text-[#F1F3F7] hover:bg-[#242834]'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Остановить запись</span>
                    </>
                  ) : (
                    <>
                      <Circle className="w-3.5 h-3.5 text-[#E11D48] fill-[#E11D48]" />
                      <span>Записать с клавиатуры</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onBindMacroToSelectedKey(activeMacro)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1D2432] border border-[#3B82F6]/50 hover:border-[#3B82F6] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Назначить на «{selectedKeyDef.label}»</span>
                </button>
              </div>
            </div>

            {/* Playback mode + manual builder */}
            <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-[#232732]">
              <div className="flex items-center gap-1 bg-[#0B0C0F] border border-[#232732] rounded-lg p-1">
                {(
                  [
                    { id: 'once', label: 'Один раз' },
                    { id: 'hold', label: 'Пока зажата' },
                    { id: 'toggle', label: 'Повтор вкл/выкл' },
                  ] as { id: MacroRepeatMode; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      onSaveMacro({ ...activeMacro, repeatMode: mode.id })
                    }
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                      activeMacro.repeatMode === mode.id
                        ? 'bg-[#1D202A] text-white'
                        : 'text-[#687182] hover:text-[#CBD5E1]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={manualKey}
                  onChange={(e) => setManualKey(e.target.value)}
                  className="bg-[#0B0C0F] border border-[#232732] rounded-lg px-2.5 py-1.5 text-xs text-[#F1F3F7]"
                >
                  <option value="Space">Space</option>
                  <option value="Enter">Enter</option>
                  <option value="Shift">Shift</option>
                  <option value="Ctrl">Ctrl</option>
                  <option value="Alt">Alt</option>
                  <option value="E">E</option>
                  <option value="Q">Q</option>
                  <option value="R">R</option>
                  <option value="F">F</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={manualDelay}
                  onChange={(e) => setManualDelay(Number(e.target.value))}
                  className="w-16 bg-[#0B0C0F] border border-[#232732] rounded-lg px-2 py-1.5 text-xs font-mono text-[#F1F3F7]"
                />
                <span className="text-xs text-[#687182]">мс</span>
                <button
                  type="button"
                  onClick={handleAddManualStep}
                  className="px-2.5 py-1.5 text-xs bg-[#1A1D26] border border-[#2D3240] rounded-lg text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  + Клавиша
                </button>
                <button
                  type="button"
                  onClick={handleAddDelayOnly}
                  className="px-2.5 py-1.5 text-xs bg-[#1A1D26] border border-[#2D3240] rounded-lg text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  + Пауза
                </button>
              </div>
            </div>

            {/* Steps Timeline */}
            <div className="pt-4 max-h-[260px] overflow-y-auto space-y-1.5 pr-1">
              {isRecording && (
                <div className="px-3 py-2 rounded-lg bg-[#E11D48]/10 border border-[#E11D48]/40 text-xs text-[#FCA5A5] mb-2">
                  Идёт запись: нажимайте любые клавиши на вашей клавиатуре — задержки фиксируются автоматически.
                </div>
              )}

              {activeMacro.steps.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#687182]">
                  Макрос пока пуст. Нажмите «Записать с клавиатуры» или добавьте шаги вручную.
                </div>
              ) : (
                activeMacro.steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B0C0F] border border-[#1E222D] text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#687182] w-6">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {step.type === 'delay' ? (
                        <span className="flex items-center gap-1.5 text-[#9AA3B2]">
                          <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
                          <span>Задержка</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <span
                            className={`font-mono text-[11px] ${
                              step.type === 'keydown'
                                ? 'text-[#10B981]'
                                : 'text-[#60A5FA]'
                            }`}
                          >
                            {step.type === 'keydown' ? '↓ Нажать' : '↑ Отпустить'}
                          </span>
                          <span className="font-mono font-medium text-[#F1F3F7] px-2 py-0.5 bg-[#171A22] border border-[#282D3A] rounded">
                            {step.label}
                          </span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {step.type === 'delay' && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={step.delayMs || 20}
                            onChange={(e) =>
                              handleUpdateStepDelay(step.id, Number(e.target.value))
                            }
                            className="w-16 px-2 py-0.5 bg-[#14161D] border border-[#282D3A] rounded font-mono text-right text-[#F1F3F7]"
                          />
                          <span className="text-[#687182] font-mono">мс</span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.id)}
                        className="p-1 text-[#687182] hover:text-[#E11D48] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          <div className="py-12 text-center text-sm text-[#687182]">
            Выберите или создайте макрос слева.
          </div>
        )}
      </div>
    </div>
  );
};
