import React, { createContext, useState, useContext, useEffect } from 'react';
import API from './api';
import { useAuth } from './auth';

const SettingsContext = createContext(null);

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({
    business_name: 'Store',
    currency_symbol: '$',
    address: '',
    phone: '',
    invoice_footer_note: '',
    logo_url: ''
  });
  const [loading, setLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  const fetchSettings = async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await API.get('/settings');
      setSettings(res.data);
    } catch (err) {
      console.error('Failed to load settings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [isAuthenticated]);

  const updateSettings = async (newSettings) => {
    try {
      const res = await API.put('/settings', newSettings);
      setSettings(res.data);
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to update settings.'
      };
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings: fetchSettings, updateSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
