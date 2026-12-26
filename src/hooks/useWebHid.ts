import { useCallback, useRef, useState } from 'react';
import { HidPacketLog } from '../types/keyboard';
import {
  BuiltHidCommand,
  IONE_PID,
  IONE_VID,
  buildTelemetryQuery,
} from '../utils/ioneProtocol';

export interface HidConnectionState {
  supported: boolean;
  connected: boolean;
  deviceName: string;
  chipFirmware: string;
  packetSize: 64 | 256;
  mode: 'studio' | 'webhid';
  error: string | null;
  connecting: boolean;
}

export function useWebHid() {
  const isHidSupported =
    typeof navigator !== 'undefined' && 'hid' in navigator;

  const deviceRef = useRef<any>(null);

  const [state, setState] = useState<HidConnectionState>({
    supported: isHidSupported,
    connected: false,
    deviceName: 'Dark Project KD1b (Режим студии)',
    chipFirmware: 'v21.35',
    packetSize: 64,
    mode: 'studio',
    error: null,
    connecting: false,
  });

  const [packetLogs, setPacketLogs] = useState<HidPacketLog[]>([]);

  const appendLog = useCallback(
    (cmd: BuiltHidCommand, transport: 'webhid' | 'studio') => {
      const now = new Date();
      const timestamp = now.toTimeString().slice(0, 8);
      const entry: HidPacketLog = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp,
        opcode: cmd.opcode,
        commandName: cmd.commandName,
        byteCount: cmd.payload.length,
        chunks: cmd.chunks.length,
        hexPreview: cmd.hexPreview,
        transport,
      };
      setPacketLogs((prev) => [entry, ...prev].slice(0, 40));
    },
    []
  );

  const sendHidCommand = useCallback(
    async (cmd: BuiltHidCommand) => {
      const dev = deviceRef.current;
      if (dev && dev.opened) {
        try {
          for (const chunk of cmd.chunks) {
            await dev.sendReport(0, chunk);
          }
          appendLog(cmd, 'webhid');
          return true;
        } catch {
          appendLog(cmd, 'studio');
          return false;
        }
      } else {
        appendLog(cmd, 'studio');
        return true;
      }
    },
    [appendLog]
  );

  const connectHid = useCallback(async () => {
    if (!isHidSupported) {
      setState((prev) => ({
        ...prev,
        error:
          'WebHID не поддерживается текущим браузером. Используйте Chrome/Edge или продолжайте в режиме студии.',
      }));
      return;
    }

    setState((prev) => ({ ...prev, connecting: true, error: null }));

    try {
      const hid = (navigator as any).hid;
      const devices = await hid.requestDevice({
        filters: [
          { vendorId: IONE_VID, productId: IONE_PID },
          { vendorId: IONE_VID },
          { usagePage: 0xff00 },
        ],
      });

      if (!devices || devices.length === 0) {
        setState((prev) => ({
          ...prev,
          connecting: false,
          error: 'Устройство не выбрано. Активен режим студийного симулятора.',
        }));
        return;
      }

      const device = devices[0];
      if (!device.opened) {
        await device.open();
      }
      deviceRef.current = device;

      setState({
        supported: true,
        connected: true,
        deviceName: device.productName || 'Dark Project KD1b (iONE Turing)',
        chipFirmware: 'v21.35',
        packetSize: 64,
        mode: 'webhid',
        error: null,
        connecting: false,
      });

      await sendHidCommand(buildTelemetryQuery());
    } catch (err: any) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Доступ к USB HID отменён. При необходимости проверьте правила udev.'
          : 'Не удалось открыть HID-интерфейс (VID 0x195D : PID 0x2061). Активен режим студии.';
      setState((prev) => ({
        ...prev,
        connecting: false,
        error: msg,
      }));
    }
  }, [isHidSupported, sendHidCommand]);

  const disconnectHid = useCallback(async () => {
    if (deviceRef.current?.opened) {
      try {
        await deviceRef.current.close();
      } catch {
        // ignore close error
      }
    }
    deviceRef.current = null;
    setState({
      supported: isHidSupported,
      connected: false,
      deviceName: 'Dark Project KD1b (Режим студии)',
      chipFirmware: 'v21.35',
      packetSize: 64,
      mode: 'studio',
      error: null,
      connecting: false,
    });
  }, [isHidSupported]);

  const clearLogs = useCallback(() => {
    setPacketLogs([]);
  }, []);

  return {
    ...state,
    packetLogs,
    sendHidCommand,
    connectHid,
    disconnectHid,
    clearLogs,
  };
}
