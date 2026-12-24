import { useCallback, useState } from 'react';

export interface HidConnectionState {
  supported: boolean;
  connected: boolean;
  deviceName: string;
  mode: 'studio' | 'webhid';
  error: string | null;
  connecting: boolean;
}

export function useWebHid() {
  const isHidSupported =
    typeof navigator !== 'undefined' && 'hid' in navigator;

  const [state, setState] = useState<HidConnectionState>({
    supported: isHidSupported,
    connected: false,
    deviceName: 'Dark Project KD1b (Режим студии)',
    mode: 'studio',
    error: null,
    connecting: false,
  });

  const connectHid = useCallback(async () => {
    if (!isHidSupported) {
      setState((prev) => ({
        ...prev,
        error:
          'WebHID не поддерживается в текущем браузере. Используйте Chrome/Edge по HTTPS или продолжайте в режиме студии.',
      }));
      return;
    }

    setState((prev) => ({ ...prev, connecting: true, error: null }));

    try {
      const hid = (navigator as any).hid;
      // Request HID device (allowing standard keyboard/vendor interfaces)
      const devices = await hid.requestDevice({
        filters: [
          { vendorId: 0x0c45 }, // SONiX / Dark Project OEM VID
          { vendorId: 0x320f }, // Alternate SONiX VID
          { vendorId: 0x258a }, // SINO WEALTH VID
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

      setState({
        supported: true,
        connected: true,
        deviceName: device.productName || 'Dark Project KD1b USB',
        mode: 'webhid',
        error: null,
        connecting: false,
      });
    } catch (err: any) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Доступ к USB HID отменён пользователем.'
          : 'Не удалось открыть HID-интерфейс клавиатуры. Работаем в режиме студии.';
      setState((prev) => ({
        ...prev,
        connecting: false,
        error: msg,
      }));
    }
  }, [isHidSupported]);

  const disconnectHid = useCallback(() => {
    setState({
      supported: isHidSupported,
      connected: false,
      deviceName: 'Dark Project KD1b (Режим студии)',
      mode: 'studio',
      error: null,
      connecting: false,
    });
  }, [isHidSupported]);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    connectHid,
    disconnectHid,
    clearError,
  };
}
