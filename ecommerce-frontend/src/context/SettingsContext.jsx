import { useState, useEffect, useCallback, useMemo } from 'react';
import { SettingsContext } from './contexts';
import settingsService from '../services/settingsService';

const DEFAULT_SETTINGS = {
  storeName: 'EcomFlow',
  storeLogoUrl: '',
  storeEmail: 'contact@ecomflow.ma',
  storeDescription: 'Plateforme E-Commerce & Gestion de Stock professionnelle',
  currency: 'MAD',
  language: 'fr',
  shippingFee: 0,
  freeShippingThreshold: 500,
  defaultLowStockThreshold: 10,
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await settingsService.getSettings();
      if (data) {
        setSettings((prev) => ({ ...prev, ...data }));
      }
    } catch {
      // Keep safe defaults when backend is unreachable
    }
  }, []);

  useEffect(() => {
    let active = true;
    settingsService
      .getSettings()
      .then((data) => {
        if (active && data) {
          setSettings((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      settings,
      setSettings,
      refreshSettings,
    }),
    [settings, refreshSettings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export default SettingsProvider;
