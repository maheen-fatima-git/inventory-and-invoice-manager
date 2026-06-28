import React from 'react';
import Sidebar from './Sidebar';
import { useSettings } from '../utils/settings';
import { useAuth } from '../utils/auth';

export default function Layout({ children }) {
  const { settings } = useSettings();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 pl-64 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="bg-white h-16 border-b border-slate-200 px-8 flex justify-between items-center sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold px-2.5 py-1 bg-slate-100 rounded text-slate-600">
              Active Business: {settings.business_name || 'Loading...'}
            </span>
            <span className="text-sm text-slate-400">|</span>
            <span className="text-sm text-slate-500">
              Currency: <strong className="text-slate-700">{settings.currency_symbol}</strong>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-400">Logged in as</p>
              <p className="text-sm font-medium text-slate-700">{user || 'Admin'}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-brand-500 text-white flex items-center justify-center font-semibold text-sm shadow-md shadow-brand-500/20">
              {(user || 'A')[0].toUpperCase()}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
