import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cpu,
  Keyboard,
  Plus,
  Sliders,
  Sun,
  Trash2,
  Usb,
  Zap,
} from 'lucide-react';
import { FirmwarePanel } from './components/FirmwarePanel';
import { KeyboardCanvas } from './components/KeyboardCanvas';
import { KeymapPanel } from './components/KeymapPanel';
import { LightingPanel } from './components/LightingPanel';
import { MacrosPanel } from './components/MacrosPanel';
import { KD1B_KEYS, SWITCH_CATALOG } from './data/kd1bLayout';
import {
  INITIAL_MACROS,
  INITIAL_PROFILES,
  KD1B_FIRMWARE,
} from './data/presets';
import { useWebHid } from './hooks/useWebHid';
import {
  ActiveRipple,
  HardwareSettings,
  KD1BKeyDef,
  KeyAction,
  KeyboardProfile,
  LayerId,
  LightingConfig,
  MacroDefinition,
  WorkspaceSection,
} from './types/keyboard';

const STORAGE_KEYS = {
  profiles: 'dp_kd1b_104_profiles_v2',
  activeProfileId: 'dp_kd1b_104_active_profile_v2',
  macros: 'dp_kd1b_104_macros_v2',
  firmware: 'dp_kd1b_104_fw_version_v2',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('keymap');
  const [activeLayer, setActiveLayer] = useState<LayerId>('base');
  const [selectedKeyId, setSelectedKeyId] = useState<string>('w');

  const [profiles, setProfiles] = useState<KeyboardProfile[]>(() =>
    loadJson(STORAGE_KEYS.profiles, INITIAL_PROFILES)
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    loadJson(STORAGE_KEYS.activeProfileId, INITIAL_PROFILES[0].id)
  );
  const [macros, setMacros] = useState<MacroDefinition[]>(() =>
    loadJson(STORAGE_KEYS.macros, INITIAL_MACROS)
  );
  const [installedFw, setInstalledFw] = useState<string>(() =>
    loadJson(STORAGE_KEYS.firmware, KD1B_FIRMWARE.currentVersion)
  );

  // Interactive Keyboard States
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(() => new Set());
  const [lastPressedAt, setLastPressedAt] = useState<Record<string, number>>({});
  const [ripples, setRipples] = useState<ActiveRipple[]>([]);
  const [keyTesterEnabled, setKeyTesterEnabled] = useState(false);
  const [testedKeys, setTestedKeys] = useState<Set<string>>(() => new Set());

  // Lighting Per-Key Brush State
  const [brushColor, setBrushColor] = useState('#E11D48');
  const [paintBrushMode, setPaintBrushMode] = useState(true);

  // Sync / Toast feedback
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const webHid = useWebHid();

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
      localStorage.setItem(
        STORAGE_KEYS.activeProfileId,
        JSON.stringify(activeProfileId)
      );
      localStorage.setItem(STORAGE_KEYS.macros, JSON.stringify(macros));
      localStorage.setItem(STORAGE_KEYS.firmware, JSON.stringify(installedFw));
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles, activeProfileId, macros, installedFw]);

  const updateActiveProfile = useCallback(
    (updater: (profile: KeyboardProfile) => KeyboardProfile) => {
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === activeProfile.id
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        )
      );
      setHasUnsavedChanges(true);
    },
    [activeProfile.id]
  );

  const spawnRipple = useCallback((key: KD1BKeyDef) => {
    const now = performance.now();
    setLastPressedAt((prev) => ({ ...prev, [key.id]: now }));
    setRipples((prev) => [
      ...prev.filter((r) => now - r.startedAt < 1500),
      {
        id: now + Math.random(),
        originX: key.x + key.w / 2,
        originY: key.y + (key.h || 1) / 2,
        startedAt: now,
      },
    ]);
  }, []);

  const triggerVirtualPress = useCallback(
    (key: KD1BKeyDef) => {
      spawnRipple(key);
      setPressedKeys((prev) => {
        const next = new Set(prev);
        next.add(key.id);
        return next;
      });
      if (keyTesterEnabled) {
        setTestedKeys((prev) => {
          const next = new Set(prev);
          next.add(key.id);
          return next;
        });
      }
      window.setTimeout(() => {
        setPressedKeys((prev) => {
          const next = new Set(prev);
          next.delete(key.id);
          return next;
        });
      }, 150);
    },
    [keyTesterEnabled, spawnRipple]
  );

  // Physical Keyboard real-time mirror
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const keyDef = KD1B_KEYS.find((k) => k.browserCode === e.code);
      if (!keyDef) return;

      if (keyTesterEnabled) {
        e.preventDefault();
      }

      if (!e.repeat) {
        spawnRipple(keyDef);
      }

      setPressedKeys((prev) => {
        const next = new Set(prev);
        next.add(keyDef.id);
        return next;
      });

      if (keyTesterEnabled) {
        setTestedKeys((prev) => {
          const next = new Set(prev);
          next.add(keyDef.id);
          return next;
        });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keyDef = KD1B_KEYS.find((k) => k.browserCode === e.code);
      if (!keyDef) return;
      setPressedKeys((prev) => {
        const next = new Set(prev);
        next.delete(keyDef.id);
        return next;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [keyTesterEnabled, spawnRipple]);

  // Handlers
  const handleAssignAction = (keyId: string, action: KeyAction) => {
    updateActiveProfile((profile) => ({
      ...profile,
      layers: {
        ...profile.layers,
        [activeLayer]: {
          ...profile.layers[activeLayer],
          [keyId]: action,
        },
      },
    }));
  };

  const handleResetKey = (keyId: string) => {
    updateActiveProfile((profile) => {
      const nextLayer = { ...profile.layers[activeLayer] };
      delete nextLayer[keyId];
      return {
        ...profile,
        layers: {
          ...profile.layers,
          [activeLayer]: nextLayer,
        },
      };
    });
  };

  const handleResetLayer = () => {
    updateActiveProfile((profile) => ({
      ...profile,
      layers: {
        ...profile.layers,
        [activeLayer]: {},
      },
    }));
    showToast('Раскладка выбранного слоя сброшена.');
  };

  const handleChangeLighting = (patch: Partial<LightingConfig>) => {
    updateActiveProfile((profile) => ({
      ...profile,
      lighting: { ...profile.lighting, ...patch },
    }));
  };

  const handlePaintKey = (keyId: string) => {
    updateActiveProfile((profile) => {
      const slot = profile.lighting.customSlot || 1;
      const updatedMap = {
        ...(profile.lighting.customSlots?.[slot] || profile.lighting.perKeyColors),
        [keyId]: brushColor,
      };
      return {
        ...profile,
        lighting: {
          ...profile.lighting,
          perKeyColors: updatedMap,
          customSlots: {
            ...profile.lighting.customSlots,
            [slot]: updatedMap,
          },
        },
      };
    });
  };

  const handlePaintGroup = (keyIds: string[], color: string) => {
    updateActiveProfile((profile) => {
      const slot = profile.lighting.customSlot || 1;
      const nextMap = {
        ...(profile.lighting.customSlots?.[slot] || profile.lighting.perKeyColors),
      };
      for (const id of keyIds) nextMap[id] = color;
      return {
        ...profile,
        lighting: {
          ...profile.lighting,
          perKeyColors: nextMap,
          customSlots: {
            ...profile.lighting.customSlots,
            [slot]: nextMap,
          },
        },
      };
    });
  };

  const handleClearPerKey = () => {
    updateActiveProfile((profile) => {
      const slot = profile.lighting.customSlot || 1;
      return {
        ...profile,
        lighting: {
          ...profile.lighting,
          perKeyColors: {},
          customSlots: {
            ...profile.lighting.customSlots,
            [slot]: {},
          },
        },
      };
    });
  };

  const handleChangeHardware = (patch: Partial<HardwareSettings>) => {
    updateActiveProfile((profile) => ({
      ...profile,
      hardware: { ...profile.hardware, ...patch },
    }));
  };

  const handleSaveMacro = (macro: MacroDefinition) => {
    setMacros((prev) => {
      const exists = prev.some((m) => m.id === macro.id);
      if (exists) return prev.map((m) => (m.id === macro.id ? macro : m));
      return [...prev, macro];
    });
    setHasUnsavedChanges(true);
  };

  const handleDeleteMacro = (id: string) => {
    setMacros((prev) => prev.filter((m) => m.id !== id));
    setHasUnsavedChanges(true);
  };

  const handleBindMacroToSelectedKey = (macro: MacroDefinition) => {
    handleAssignAction(selectedKeyId, {
      category: 'macro',
      code: `MACRO_${macro.id}`,
      label: macro.name,
      macroId: macro.id,
    });
    showToast(`Макрос «${macro.name}» привязан к клавише.`);
  };

  const handleSaveToMemory = () => {
    setHasUnsavedChanges(false);
    showToast(
      webHid.connected
        ? `Профиль «${activeProfile.name}» записан во флеш-память KD1b.`
        : `Профиль «${activeProfile.name}» сохранён в конфигурации студии.`
    );
  };

  const handleCreateProfile = () => {
    const newProfile: KeyboardProfile = {
      ...JSON.parse(JSON.stringify(activeProfile)),
      id: `profile-${Date.now()}`,
      name: `Профиль ${profiles.length + 1}`,
      updatedAt: new Date().toISOString(),
    };
    setProfiles((prev) => [...prev, newProfile]);
    setActiveProfileId(newProfile.id);
    showToast(`Создан профиль «${newProfile.name}».`);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((p) => p.id !== id);
    setProfiles(next);
    if (activeProfileId === id) {
      setActiveProfileId(next[0].id);
    }
  };

  const handleExportProfile = () => {
    const payload = JSON.stringify({ profile: activeProfile, macros }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dark-project-kd1b-${activeProfile.name
      .toLowerCase()
      .replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Конфигурация экспортирована в JSON.');
  };

  const handleImportProfile = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed?.profile?.lighting || !parsed?.profile?.layers) {
        showToast('Неверный формат файла профиля KD1b.');
        return;
      }
      const imported: KeyboardProfile = {
        ...parsed.profile,
        id: `profile-${Date.now()}`,
        name: `${parsed.profile.name || 'Импорт'} (копия)`,
        updatedAt: new Date().toISOString(),
      };
      setProfiles((prev) => [...prev, imported]);
      setActiveProfileId(imported.id);
      if (Array.isArray(parsed.macros)) {
        setMacros((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const additions = parsed.macros.filter((m: MacroDefinition) => !ids.has(m.id));
          return [...prev, ...additions];
        });
      }
      showToast(`Профиль «${imported.name}» импортирован.`);
    } catch {
      showToast('Не удалось прочитать JSON-файл.');
    }
  };

  const handleFactoryReset = () => {
    setProfiles(INITIAL_PROFILES);
    setActiveProfileId(INITIAL_PROFILES[0].id);
    setMacros(INITIAL_MACROS);
    setHasUnsavedChanges(false);
    showToast('Восстановлены заводские настройки Dark Project KD1b.');
  };

  const navItems: { id: WorkspaceSection; label: string; icon: React.ReactNode }[] = [
    { id: 'keymap', label: 'Клавиши', icon: <Keyboard className="w-4 h-4" /> },
    { id: 'lighting', label: 'Подсветка', icon: <Sun className="w-4 h-4" /> },
    { id: 'macros', label: 'Макросы', icon: <Zap className="w-4 h-4" /> },
    { id: 'firmware', label: 'Прошивка', icon: <Cpu className="w-4 h-4" /> },
  ];

  const switchMeta = SWITCH_CATALOG[activeProfile.hardware.switchType];

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0C0F] text-[#F1F3F7]">
      {/* Strict 3-Zone Top Bar */}
      <header className="h-16 px-6 border-b border-[#1E222D] bg-[#0E1015] flex items-center justify-between gap-8 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveSection('keymap');
          }}
          className="font-display text-lg font-semibold tracking-tight text-[#F1F3F7] whitespace-nowrap shrink-0"
        >
          Dark Project KD1b
        </a>

        <nav className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#F1F3F7]'
                    : 'text-[#9AA3B2] hover:text-[#F1F3F7]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[#E11D48]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleSaveToMemory}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
              hasUnsavedChanges
                ? 'bg-[#E11D48] hover:bg-[#BE123C] text-white'
                : 'bg-[#1A1D26] hover:bg-[#232734] text-[#F1F3F7] border border-[#2B303D]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {hasUnsavedChanges ? 'Записать в память' : 'Сохранено'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col xl:flex-row">
        <aside className="w-full xl:w-[250px] shrink-0 border-b xl:border-b-0 xl:border-r border-[#1E222D] bg-[#0E1015] p-5 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div className="pb-5 border-b border-[#1E222D]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[#9AA3B2]">Устройство</span>
                <span className="font-mono text-[11px] text-[#687182]">
                  v{installedFw}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#F1F3F7] truncate">
                {webHid.deviceName}
              </p>
              <p className="text-xs text-[#687182] mt-0.5 truncate">
                {switchMeta.name} · {activeProfile.hardware.pollingRate} Гц
              </p>

              <div className="mt-3">
                {webHid.connected ? (
                  <button
                    type="button"
                    onClick={webHid.disconnectHid}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] hover:bg-[#10B981]/20 transition-colors cursor-pointer"
                  >
                    <Usb className="w-3.5 h-3.5" />
                    <span>Отключить WebHID</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={webHid.connectHid}
                    disabled={webHid.connecting}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium bg-[#161922] hover:bg-[#1E222E] border border-[#282D3A] text-[#F1F3F7] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Usb className="w-3.5 h-3.5 text-[#9AA3B2]" />
                    <span>
                      {webHid.connecting ? 'Поиск USB...' : 'Подключить по WebHID'}
                    </span>
                  </button>
                )}
              </div>

              {webHid.error && (
                <p className="text-[11px] text-[#F59E0B] mt-2 leading-snug">
                  {webHid.error}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#9AA3B2]">
                  Профили памяти
                </span>
                <button
                  type="button"
                  onClick={handleCreateProfile}
                  title="Создать профиль"
                  className="p-1 text-[#9AA3B2] hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                {profiles.map((prof) => {
                  const isCurrent = prof.id === activeProfile.id;
                  return (
                    <div
                      key={prof.id}
                      onClick={() => setActiveProfileId(prof.id)}
                      className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#171A23] border-[#E11D48] text-white'
                          : 'bg-[#0B0C0F] border-[#1E222D] text-[#9AA3B2] hover:text-[#F1F3F7] hover:border-[#2C3140]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">{prof.name}</div>
                        <div className="text-[11px] text-[#687182] truncate">
                          {prof.lighting.mode === 'off'
                            ? 'Без подсветки'
                            : `${prof.lighting.brightness}% RGB`}
                          {' · '}
                          {prof.hardware.pollingRate} Гц
                        </div>
                      </div>
                      {profiles.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteProfile(prof.id);
                          }}
                          aria-label="Удалить профиль"
                          className="opacity-0 group-hover:opacity-100 p-1 text-[#687182] hover:text-[#E11D48] transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E222D] space-y-2 text-xs text-[#687182]">
            <div className="flex items-center justify-between">
              <span>Профиль:</span>
              <input
                type="text"
                value={activeProfile.name}
                onChange={(e) =>
                  updateActiveProfile((p) => ({ ...p, name: e.target.value }))
                }
                aria-label="Название активного профиля"
                className="w-32 text-right bg-transparent text-[#CBD5E1] border-b border-transparent focus:border-[#E11D48] focus:outline-none truncate"
              />
            </div>
            <div className="flex items-center justify-between">
              <span>Комбинации Fn:</span>
              <span className="font-mono text-[#9AA3B2]">
                {Object.keys(activeProfile.layers.fn || {}).length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('firmware')}
              className="w-full mt-2 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md bg-[#13161E] hover:bg-[#191D28] text-[#9AA3B2] hover:text-white transition-colors cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Инструкция и прошивка</span>
            </button>
          </div>
        </aside>

        <main className="flex-1 p-5 sm:p-6 lg:p-7 space-y-7 max-w-[1280px] mx-auto w-full">
          <KeyboardCanvas
            activeSection={activeSection}
            activeLayer={activeLayer}
            onChangeLayer={setActiveLayer}
            selectedKeyId={selectedKeyId}
            onSelectKey={setSelectedKeyId}
            layerBindings={activeProfile.layers}
            lighting={activeProfile.lighting}
            hardware={activeProfile.hardware}
            pressedKeys={pressedKeys}
            lastPressedAt={lastPressedAt}
            ripples={ripples}
            onTriggerVirtualPress={triggerVirtualPress}
            keyTesterEnabled={keyTesterEnabled}
            onToggleKeyTester={() => setKeyTesterEnabled((v) => !v)}
            testedKeys={testedKeys}
            onResetTestedKeys={() => setTestedKeys(new Set())}
            paintBrushMode={paintBrushMode}
            onPaintKey={handlePaintKey}
          />

          {activeSection === 'keymap' && (
            <KeymapPanel
              activeLayer={activeLayer}
              selectedKeyId={selectedKeyId}
              layerBindings={activeProfile.layers}
              macros={macros}
              onAssignAction={handleAssignAction}
              onResetKey={handleResetKey}
              onResetLayer={handleResetLayer}
            />
          )}

          {activeSection === 'lighting' && (
            <LightingPanel
              lighting={activeProfile.lighting}
              onChangeLighting={handleChangeLighting}
              brushColor={brushColor}
              onChangeBrushColor={setBrushColor}
              paintBrushMode={paintBrushMode}
              onTogglePaintBrushMode={setPaintBrushMode}
              onPaintGroup={handlePaintGroup}
              onClearPerKey={handleClearPerKey}
            />
          )}

          {activeSection === 'macros' && (
            <MacrosPanel
              macros={macros}
              selectedKeyId={selectedKeyId}
              onSaveMacro={handleSaveMacro}
              onDeleteMacro={handleDeleteMacro}
              onBindMacroToSelectedKey={handleBindMacroToSelectedKey}
            />
          )}

          {activeSection === 'firmware' && (
            <FirmwarePanel
              hardware={activeProfile.hardware}
              onChangeHardware={handleChangeHardware}
              firmware={KD1B_FIRMWARE}
              installedVersion={installedFw}
              onFirmwareUpdated={(v) => {
                setInstalledFw(v);
                showToast(`Прошивка успешно обновлена до версии v${v}.`);
              }}
              onExportProfile={handleExportProfile}
              onImportProfile={handleImportProfile}
              onFactoryReset={handleFactoryReset}
            />
          )}
        </main>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#171A23] border border-[#2E3444] text-xs font-medium text-[#F1F3F7] shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
