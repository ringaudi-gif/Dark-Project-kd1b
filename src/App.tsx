import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Cpu,
  Keyboard,
  Plus,
  Save,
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
import { PresetsPanel } from './components/PresetsPanel';
import { KD1B_KEYS, SWITCH_CATALOG } from './data/kd1bLayout';
import {
  INITIAL_APP_PRESETS,
  INITIAL_AUTO_SWITCH_RULES,
  INITIAL_MACROS,
  INITIAL_PROFILES,
} from './data/presets';
import { useWebHid } from './hooks/useWebHid';
import {
  ActiveRipple,
  AppPresetSlot,
  AutoSwitchRule,
  HardwareSettings,
  KD1BKeyDef,
  KeyAction,
  KeyboardProfile,
  LayerId,
  LightingConfig,
  MacroDefinition,
  WorkspaceSection,
} from './types/keyboard';
import {
  buildFactoryResetPacket,
  buildKeyMatrixPacket,
  buildMacroPacket,
  buildPlanarRgbFramePacket,
  buildProfileHardwarePacket,
  buildSlotSwitchPacket,
  buildTelemetryQuery,
} from './utils/ioneProtocol';
import { buildPlanarMatrixBuffer } from './utils/rgbEngine';

const STORAGE_KEYS = {
  profiles: 'dp_kd1b_104_profiles_v7',
  activeProfileId: 'dp_kd1b_104_active_profile_v7',
  macros: 'dp_kd1b_104_macros_v5',
  flashCount: 'dp_kd1b_104_flash_count_v5',
  autoRules: 'dp_kd1b_104_auto_rules_v5',
  appPresets: 'dp_kd1b_104_app_presets_v7',
  activePresetId: 'dp_kd1b_104_active_preset_v7',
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

function normalizeProfile(profile: KeyboardProfile): KeyboardProfile {
  const palette =
    Array.isArray(profile.lighting?.paletteColors) && profile.lighting.paletteColors.length >= 2
      ? profile.lighting.paletteColors.slice(0, 14)
      : [
          profile.lighting?.primaryColor || '#E11D48',
          profile.lighting?.secondaryColor || '#F97316',
        ];
  return {
    ...profile,
    lighting: {
      ...profile.lighting,
      paletteColors: palette,
      primaryColor: palette[0],
      secondaryColor: palette[palette.length - 1],
    },
  };
}

export default function App() {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('keymap');
  const [activeLayer, setActiveLayer] = useState<LayerId>('base');
  const [selectedKeyId, setSelectedKeyId] = useState<string>('w');

  const [profiles, setProfiles] = useState<KeyboardProfile[]>(() => {
    const loaded = loadJson<KeyboardProfile[]>(
      STORAGE_KEYS.profiles,
      loadJson<KeyboardProfile[]>('dp_kd1b_104_profiles_v4', INITIAL_PROFILES)
    );
    return Array.isArray(loaded) && loaded.length > 0
      ? loaded.map(normalizeProfile)
      : INITIAL_PROFILES;
  });
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    loadJson(
      STORAGE_KEYS.activeProfileId,
      loadJson('dp_kd1b_104_active_profile_v4', INITIAL_PROFILES[0].id)
    )
  );
  const [macros, setMacros] = useState<MacroDefinition[]>(() =>
    loadJson(
      STORAGE_KEYS.macros,
      loadJson('dp_kd1b_104_macros_v4', INITIAL_MACROS)
    )
  );
  const [flashWriteCount, setFlashWriteCount] = useState<number>(() =>
    loadJson(STORAGE_KEYS.flashCount, loadJson('dp_kd1b_104_flash_count_v4', 12))
  );
  const [autoRules, setAutoRules] = useState<AutoSwitchRule[]>(() =>
    loadJson(
      STORAGE_KEYS.autoRules,
      loadJson('dp_kd1b_104_auto_rules_v4', INITIAL_AUTO_SWITCH_RULES)
    )
  );
  const [appPresets, setAppPresets] = useState<AppPresetSlot[]>(() => {
    const loaded = loadJson<AppPresetSlot[]>(STORAGE_KEYS.appPresets, INITIAL_APP_PRESETS);
    return Array.isArray(loaded) && loaded.length === INITIAL_APP_PRESETS.length
      ? loaded
      : INITIAL_APP_PRESETS;
  });
  const [activePresetId, setActivePresetId] = useState<string | null>(() =>
    loadJson<string | null>(STORAGE_KEYS.activePresetId, null)
  );

  // Interactive Keyboard & Heatmap States
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(() => new Set());
  const [lastPressedAt, setLastPressedAt] = useState<Record<string, number>>({});
  const [ripples, setRipples] = useState<ActiveRipple[]>([]);
  const [keyTesterEnabled, setKeyTesterEnabled] = useState(false);
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  const [testedKeys, setTestedKeys] = useState<Set<string>>(() => new Set());
  const [pressCounts, setPressCounts] = useState<Record<string, number>>({});
  const [recentKeyTimestamps, setRecentKeyTimestamps] = useState<number[]>([]);

  // Audio Visualizer State (Web Audio API)
  const [micActive, setMicActive] = useState(false);
  const [audioBands, setAudioBands] = useState<number[] | undefined>(undefined);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioRafRef = useRef<number | null>(null);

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

  // Live KPM calculation over rolling 15-second window
  const kpm = useMemo(() => {
    const now = Date.now();
    const recent = recentKeyTimestamps.filter((ts) => now - ts < 15000);
    return recent.length * 4;
  }, [recentKeyTimestamps]);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
      localStorage.setItem(
        STORAGE_KEYS.activeProfileId,
        JSON.stringify(activeProfileId)
      );
      localStorage.setItem(STORAGE_KEYS.macros, JSON.stringify(macros));
      localStorage.setItem(STORAGE_KEYS.flashCount, JSON.stringify(flashWriteCount));
      localStorage.setItem(STORAGE_KEYS.autoRules, JSON.stringify(autoRules));
      localStorage.setItem(STORAGE_KEYS.appPresets, JSON.stringify(appPresets));
      localStorage.setItem(STORAGE_KEYS.activePresetId, JSON.stringify(activePresetId));
    } catch {
      // Ignore storage quota errors
    }
  }, [profiles, activeProfileId, macros, flashWriteCount, autoRules, appPresets, activePresetId]);

  const stopMic = useCallback(() => {
    if (audioRafRef.current !== null) cancelAnimationFrame(audioRafRef.current);
    audioRafRef.current = null;
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
    setAudioBands(undefined);
  }, []);

  const handleToggleMic = useCallback(async () => {
    if (micActive) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);

      audioStreamRef.current = stream;
      audioCtxRef.current = ctx;
      setMicActive(true);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const updateBands = () => {
        analyser.getByteFrequencyData(data);
        const bands: number[] = [];
        for (let i = 0; i < 23; i++) {
          const bin = Math.min(data.length - 1, Math.floor((i / 23) * (data.length * 0.75)));
          bands.push(data[bin] / 255);
        }
        setAudioBands(bands);
        audioRafRef.current = requestAnimationFrame(updateBands);
      };
      audioRafRef.current = requestAnimationFrame(updateBands);
    } catch {
      showToast('Доступ к микрофону не выдан — активен студийный ритм-спектр.');
      setMicActive(false);
    }
  }, [micActive, showToast, stopMic]);

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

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
      ...prev.filter((r) => now - r.startedAt < 3200),
      {
        id: now + Math.random(),
        originX: key.x + key.w / 2,
        originY: key.y + (key.h || 1) / 2,
        startedAt: now,
      },
    ]);
  }, []);

  const recordKeyHit = useCallback((keyId: string) => {
    const ts = Date.now();
    setPressCounts((prev) => ({ ...prev, [keyId]: (prev[keyId] || 0) + 1 }));
    setRecentKeyTimestamps((prev) => [...prev.filter((t) => ts - t < 15000), ts]);
  }, []);

  const triggerVirtualPress = useCallback(
    (key: KD1BKeyDef) => {
      spawnRipple(key);
      if (keyTesterEnabled || heatmapEnabled) {
        recordKeyHit(key.id);
        setTestedKeys((prev) => {
          const next = new Set(prev);
          next.add(key.id);
          return next;
        });
      }
      setPressedKeys((prev) => {
        const next = new Set(prev);
        next.add(key.id);
        return next;
      });
      window.setTimeout(() => {
        setPressedKeys((prev) => {
          const next = new Set(prev);
          next.delete(key.id);
          return next;
        });
      }, 150);
    },
    [heatmapEnabled, keyTesterEnabled, recordKeyHit, spawnRipple]
  );

  const handleSelectProfile = useCallback(
    async (prof: KeyboardProfile) => {
      setActiveProfileId(prof.id);
      await webHid.sendHidCommand(buildSlotSwitchPacket(prof.slotIndex));
    },
    [webHid]
  );

  const handleSaveToMemory = useCallback(async () => {
    const macroSlotMap: Record<string, number> = {};
    macros.slice(0, 16).forEach((m, idx) => {
      macroSlotMap[m.id] = idx;
    });
    const swapCapsFn = activeProfile.hardware.swapCapsFn;

    await webHid.sendHidCommand(buildProfileHardwarePacket(activeProfile));
    await webHid.sendHidCommand(
      buildKeyMatrixPacket(
        'base',
        KD1B_KEYS,
        activeProfile.layers.base || {},
        swapCapsFn,
        macroSlotMap
      )
    );
    await webHid.sendHidCommand(
      buildKeyMatrixPacket(
        'fn',
        KD1B_KEYS,
        activeProfile.layers.fn || {},
        swapCapsFn,
        macroSlotMap
      )
    );
    await webHid.sendHidCommand(
      buildKeyMatrixPacket(
        'gaming',
        KD1B_KEYS,
        activeProfile.layers.gaming || {},
        swapCapsFn,
        macroSlotMap
      )
    );
    await webHid.sendHidCommand(buildMacroPacket(macros));

    setFlashWriteCount((c) => c + 1);
    setHasUnsavedChanges(false);
    showToast(
      webHid.connected
        ? `Профиль «${activeProfile.name}» записан во флеш-память контроллера (0x08 0x02/03/05).`
        : `Профиль «${activeProfile.name}» сохранён; HID-пакеты сформированы.`
    );
  }, [activeProfile, macros, showToast, webHid]);

  // Global Hotkeys + Physical Keyboard Mirror (with SOCD A<->D visualization!)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
        e.preventDefault();
        handleSaveToMemory();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        e.preventDefault();
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (profiles[idx]) {
          handleSelectProfile(profiles[idx]);
          showToast(`Переключено на ${profiles[idx].name}`);
        }
        return;
      }

      if (e.altKey && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        e.preventDefault();
        const layers: LayerId[] = ['base', 'fn', 'gaming'];
        const nextLayer = layers[Number(e.code.replace('Digit', '')) - 1];
        setActiveLayer(nextLayer);
        return;
      }

      if (e.code === 'Escape') {
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT')) {
          activeEl.blur();
          return;
        }
      }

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

      if (keyTesterEnabled || heatmapEnabled) {
        e.preventDefault();
      }

      if (!e.repeat) {
        spawnRipple(keyDef);
        if (keyTesterEnabled || heatmapEnabled) {
          recordKeyHit(keyDef.id);
        }
      }

      setPressedKeys((prev) => {
        const next = new Set(prev);
        // SteelSeries Rapid Tap / SOCD A <-> D mirror
        if (activeProfile.hardware.socdEnabled) {
          if (keyDef.id === 'a') next.delete('d');
          if (keyDef.id === 'd') next.delete('a');
        }
        next.add(keyDef.id);
        return next;
      });

      if (keyTesterEnabled || heatmapEnabled) {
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
  }, [
    activeProfile.hardware.socdEnabled,
    handleSaveToMemory,
    handleSelectProfile,
    heatmapEnabled,
    keyTesterEnabled,
    profiles,
    recordKeyHit,
    showToast,
    spawnRipple,
  ]);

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

  const handleCopyLayerFromBase = () => {
    if (activeLayer === 'base') return;
    updateActiveProfile((profile) => ({
      ...profile,
      layers: {
        ...profile.layers,
        [activeLayer]: JSON.parse(JSON.stringify(profile.layers.base || {})),
      },
    }));
    showToast(`Назначения из Базового слоя скопированы в «${activeLayer}».`);
  };

  const handleToggleGameModeLock = (keyId: string) => {
    updateActiveProfile((profile) => {
      const list = profile.hardware.gameModeLockedKeys || [];
      const exists = list.includes(keyId);
      const nextList = exists ? list.filter((k) => k !== keyId) : [...list, keyId];
      return {
        ...profile,
        hardware: {
          ...profile.hardware,
          gameModeLockedKeys: nextList,
        },
      };
    });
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

  const handleEraseKeyColor = (keyId: string) => {
    updateActiveProfile((profile) => {
      const slot = profile.lighting.customSlot || 1;
      const updatedMap = {
        ...(profile.lighting.customSlots?.[slot] || profile.lighting.perKeyColors),
      };
      delete updatedMap[keyId];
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

  const handleCreateProfile = () => {
    const newProfile: KeyboardProfile = {
      ...JSON.parse(JSON.stringify(activeProfile)),
      id: `profile-${Date.now()}`,
      slotIndex: (profiles.length % 4) as 0 | 1 | 2 | 3,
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
      const imported: KeyboardProfile = normalizeProfile({
        ...parsed.profile,
        id: `profile-${Date.now()}`,
        slotIndex: (profiles.length % 4) as 0 | 1 | 2 | 3,
        name: `${parsed.profile.name || 'Импорт'} (копия)`,
        updatedAt: new Date().toISOString(),
      });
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

  const handleFactoryReset = async () => {
    await webHid.sendHidCommand(buildFactoryResetPacket());
    setFlashWriteCount((c) => c + 1);
    setProfiles(INITIAL_PROFILES);
    setActiveProfileId(INITIAL_PROFILES[0].id);
    setMacros(INITIAL_MACROS);
    setHasUnsavedChanges(false);
    showToast('Выполнен аппаратный сброс контроллера (0x08 0x09).');
  };

  const handlePingTelemetry = async () => {
    await webHid.sendHidCommand(buildTelemetryQuery());
    showToast(`Получена телеметрия MCU: ${webHid.chipFirmware}, пакет ${webHid.packetSize} байт.`);
  };

  const handleSendRgbFrameSample = async () => {
    const buf = buildPlanarMatrixBuffer(
      KD1B_KEYS,
      activeProfile.lighting,
      performance.now(),
      pressedKeys,
      lastPressedAt,
      ripples,
      audioBands
    );
    await webHid.sendHidCommand(buildPlanarRgbFramePacket(buf));
    showToast('Отправлен 378-байтный планарный RGB-кадр (R+G+B).');
  };

  const handleSaveAutoRule = (rule: AutoSwitchRule) => {
    setAutoRules((prev) => {
      const exists = prev.some((r) => r.id === rule.id);
      if (exists) return prev.map((r) => (r.id === rule.id ? rule : r));
      return [...prev, rule];
    });
  };

  const handleDeleteAutoRule = (id: string) => {
    setAutoRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSimulateProcessSwitch = (processName: string) => {
    const lower = processName.trim().toLowerCase();
    const matched = autoRules.find(
      (r) => r.enabled && lower.includes(r.processMatch.toLowerCase())
    );
    if (!matched) {
      showToast(`Для процесса «${processName}» нет активного правила.`);
      return;
    }
    const targetProf = profiles.find((p) => p.id === matched.profileId);
    if (targetProf) {
      handleSelectProfile(targetProf);
      showToast(
        `Обнаружен процесс «${matched.appName}» → активирован ${targetProf.name}`
      );
    }
  };

  const handleSaveToAppPreset = (presetId: string) => {
    const nowIso = new Date().toISOString();
    let savedName = '';
    setAppPresets((prev) =>
      prev.map((slot) => {
        if (slot.id !== presetId) return slot;
        savedName = slot.name;
        return {
          ...slot,
          lighting: JSON.parse(JSON.stringify(activeProfile.lighting)),
          layers: JSON.parse(JSON.stringify(activeProfile.layers)),
          hardware: JSON.parse(JSON.stringify(activeProfile.hardware)),
          savedAt: nowIso,
        };
      })
    );
    setActivePresetId(presetId);
    showToast(`Текущая конфигурация сохранена в «${savedName || 'пресет'}».`);
  };

  const handleLoadAppPreset = useCallback(
    (presetId: string) => {
      const target = appPresets.find((s) => s.id === presetId);
      if (!target) return;
      updateActiveProfile((prof) =>
        normalizeProfile({
          ...prof,
          lighting: JSON.parse(JSON.stringify(target.lighting)),
          layers: JSON.parse(JSON.stringify(target.layers)),
          hardware: JSON.parse(JSON.stringify(target.hardware)),
        })
      );
      setActivePresetId(presetId);
      showToast(`Загружен «${target.name}».`);
    },
    [appPresets, showToast, updateActiveProfile]
  );

  const handleUpdatePresetMeta = (
    presetId: string,
    patch: Partial<Pick<AppPresetSlot, 'name' | 'selectedApps' | 'autoLoadOnApp'>>
  ) => {
    setAppPresets((prev) =>
      prev.map((slot) => (slot.id === presetId ? { ...slot, ...patch } : slot))
    );
  };

  const handleResetPresetSlot = (slotNumber: number) => {
    const def = INITIAL_APP_PRESETS.find((s) => s.slotNumber === slotNumber);
    if (!def) return;
    setAppPresets((prev) =>
      prev.map((slot) =>
        slot.slotNumber === slotNumber ? JSON.parse(JSON.stringify(def)) : slot
      )
    );
    showToast(`Слот P${slotNumber} сброшен к заводским настройкам.`);
  };

  const handleExportAppPresets = () => {
    const payload = JSON.stringify({ appPresets }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dark-project-kd1b-app-presets-${appPresets.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Все ${appPresets.length} пресетов приложений экспортированы в JSON.`);
  };

  const handleImportAppPresets = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      const list = parsed?.appPresets;
      if (!Array.isArray(list) || list.length === 0) {
        showToast('Неверный формат файла пресетов.');
        return;
      }
      const next = INITIAL_APP_PRESETS.map((def, idx) => {
        const inc =
          list[idx] || list.find((item: any) => item?.slotNumber === def.slotNumber);
        if (!inc?.lighting || !inc?.layers || !inc?.hardware) return def;
        return {
          ...def,
          ...inc,
          id: def.id,
          slotNumber: def.slotNumber,
        };
      });
      setAppPresets(next);
      showToast(`${next.length} пресетов приложений успешно импортированы.`);
    } catch {
      showToast('Не удалось прочитать JSON-файл пресетов.');
    }
  };

  const handleLaunchAppTrigger = (appName: string) => {
    const lower = appName.trim().toLowerCase();
    const matched = appPresets.find(
      (slot) =>
        slot.autoLoadOnApp &&
        slot.selectedApps.some((a) => a.toLowerCase() === lower)
    );
    if (!matched) {
      showToast(`Для «${appName}» отключена автозагрузка в этом слоте.`);
      return;
    }
    handleLoadAppPreset(matched.id);
    showToast(`Запуск «${appName}» → загружен «${matched.name}»`);
  };

  const navItems: { id: WorkspaceSection; label: string; icon: React.ReactNode }[] = [
    { id: 'keymap', label: 'Клавиши', icon: <Keyboard className="w-4 h-4" /> },
    { id: 'lighting', label: 'Подсветка', icon: <Sun className="w-4 h-4" /> },
    { id: 'macros', label: 'Макросы', icon: <Zap className="w-4 h-4" /> },
    { id: 'presets', label: 'Пресеты', icon: <Bookmark className="w-4 h-4" /> },
    { id: 'firmware', label: 'Диагностика и ПО', icon: <Cpu className="w-4 h-4" /> },
  ];

  const switchMeta = SWITCH_CATALOG[activeProfile.hardware.switchType];

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0C0F] text-[#F1F3F7]">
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
            title="Горячая клавиша: Ctrl + S"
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

      <div className="flex-1 flex flex-col xl:flex-row">
        <aside className="w-full xl:w-[250px] shrink-0 border-b xl:border-b-0 xl:border-r border-[#1E222D] bg-[#0E1015] p-5 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div className="pb-5 border-b border-[#1E222D]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[#9AA3B2]">iONE Turing</span>
                <span className="font-mono text-[11px] text-[#687182]">
                  {webHid.chipFirmware}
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
                      {webHid.connecting ? 'Поиск 195D:2061...' : 'Подключить по WebHID'}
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
                  Бортовая память (Ctrl+1..4)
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
                {profiles.map((prof, idx) => {
                  const isCurrent = prof.id === activeProfile.id;
                  return (
                    <div
                      key={prof.id}
                      onClick={() => handleSelectProfile(prof)}
                      className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#171A23] border-[#E11D48] text-white'
                          : 'bg-[#0B0C0F] border-[#1E222D] text-[#9AA3B2] hover:text-[#F1F3F7] hover:border-[#2C3140]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {idx < 4 ? `M${idx + 1} · ` : ''}
                          {prof.name}
                        </div>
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

            <div className="pt-4 border-t border-[#1E222D]">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-medium text-[#9AA3B2]">
                  Пресеты (P1–P{appPresets.length})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSection('presets')}
                  className="text-[11px] text-[#9AA3B2] hover:text-white transition-colors cursor-pointer"
                >
                  Все ({appPresets.length}) →
                </button>
              </div>
              <div className="space-y-1 max-h-[220px] overflow-y-auto pr-0.5">
                {appPresets.map((slot) => {
                  const isAct = activePresetId === slot.id;
                  return (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] transition-colors ${
                        isAct
                          ? 'bg-[#171A23] border-[#E11D48] text-white'
                          : 'bg-[#0B0C0F] border-[#1E222D] text-[#9AA3B2] hover:border-[#2C3140]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadAppPreset(slot.id)}
                        title={`Загрузить: ${slot.name}${
                          slot.selectedApps.length
                            ? ` (${slot.selectedApps.join(', ')})`
                            : ''
                        }`}
                        className="min-w-0 flex-1 text-left truncate cursor-pointer hover:text-white"
                      >
                        <span className="font-mono text-[#E11D48] mr-1.5">
                          P{slot.slotNumber}
                        </span>
                        <span className="truncate">
                          {slot.name.replace(/^Пресет \d+\s*·\s*/, '')}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveToAppPreset(slot.id)}
                        title={`Сохранить текущие настройки в P${slot.slotNumber}`}
                        className="p-1 text-[#687182] hover:text-white transition-colors shrink-0 cursor-pointer"
                      >
                        <Save className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#1E222D] space-y-2 text-xs text-[#687182]">
            <div className="flex items-center justify-between">
              <span>Название:</span>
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
              <span>Записей флеш:</span>
              <span className="font-mono text-[#9AA3B2]">{flashWriteCount}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('firmware')}
              className="w-full mt-2 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-md bg-[#13161E] hover:bg-[#191D28] text-[#9AA3B2] hover:text-white transition-colors cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>USB-диагностика</span>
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
            onResetKey={handleResetKey}
            layerBindings={activeProfile.layers}
            lighting={activeProfile.lighting}
            hardware={activeProfile.hardware}
            onToggleGameModeLock={handleToggleGameModeLock}
            pressedKeys={pressedKeys}
            lastPressedAt={lastPressedAt}
            ripples={ripples}
            onTriggerVirtualPress={triggerVirtualPress}
            keyTesterEnabled={keyTesterEnabled}
            onToggleKeyTester={() => setKeyTesterEnabled((v) => !v)}
            heatmapEnabled={heatmapEnabled}
            onToggleHeatmap={() => setHeatmapEnabled((v) => !v)}
            testedKeys={testedKeys}
            pressCounts={pressCounts}
            kpm={kpm}
            onResetTestedKeys={() => {
              setTestedKeys(new Set());
              setPressCounts({});
              setRecentKeyTimestamps([]);
            }}
            paintBrushMode={paintBrushMode}
            onPaintKey={handlePaintKey}
            onEraseKeyColor={handleEraseKeyColor}
            audioBands={audioBands}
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
              onCopyFromBase={handleCopyLayerFromBase}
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
              micActive={micActive}
              onToggleMic={handleToggleMic}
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

          {activeSection === 'presets' && (
            <PresetsPanel
              presets={appPresets}
              activePresetId={activePresetId}
              onSaveToPreset={handleSaveToAppPreset}
              onLoadPreset={handleLoadAppPreset}
              onUpdatePresetMeta={handleUpdatePresetMeta}
              onResetPresetSlot={handleResetPresetSlot}
              onExportPresets={handleExportAppPresets}
              onImportPresets={handleImportAppPresets}
              onLaunchAppTrigger={handleLaunchAppTrigger}
            />
          )}

          {activeSection === 'firmware' && (
            <FirmwarePanel
              hardware={activeProfile.hardware}
              onChangeHardware={handleChangeHardware}
              chipFirmware={webHid.chipFirmware}
              packetSize={webHid.packetSize}
              connected={webHid.connected}
              flashWriteCount={flashWriteCount}
              packetLogs={webHid.packetLogs}
              onPingTelemetry={handlePingTelemetry}
              onSendRgbFrameSample={handleSendRgbFrameSample}
              onClearLogs={webHid.clearLogs}
              onExportProfile={handleExportProfile}
              onImportProfile={handleImportProfile}
              onFactoryReset={handleFactoryReset}
              profiles={profiles}
              autoRules={autoRules}
              onSaveAutoRule={handleSaveAutoRule}
              onDeleteAutoRule={handleDeleteAutoRule}
              onSimulateProcessSwitch={handleSimulateProcessSwitch}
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
