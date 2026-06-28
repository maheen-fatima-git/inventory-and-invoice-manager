import React, { useState, useEffect } from 'react';
import { useSettings } from '../utils/settings';
import { 
  Building, 
  MapPin, 
  Phone, 
  Heart, 
  DollarSign, 
  Save, 
  AlertTriangle,
  Store,
  CheckCircle2
} from 'lucide-react';

export default function Settings() {
  const { settings, updateSettings, loading } = useSettings();
  
  // Local form states
  const [formData, setFormData] = useState({
    business_name: '',
    currency_symbol: '',
    address: '',
    phone: '',
    invoice_footer_note: '',
    logo_url: ''
  });

  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        business_name: settings.business_name || '',
        currency_symbol: settings.currency_symbol || '',
        address: settings.address || '',
        phone: settings.phone || '',
        invoice_footer_note: settings.invoice_footer_note || '',
        logo_url: settings.logo_url || ''
      });
    }
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToastMsg('');
    setErrorMsg('');

    const res = await updateSettings(formData);
    setSaving(false);
    if (res.success) {
      setToastMsg('Business settings updated successfully!');
      setTimeout(() => setToastMsg(''), 4000);
    } else {
      setErrorMsg(res.message);
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Toast notifications */}
      {toastMsg && (
        <div className="fixed bottom-4 right-4 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 flex items-center gap-2">
          <CheckCircle2 size={18} />
          <span>{toastMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed bottom-4 right-4 bg-rose-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 flex items-center gap-2">
          <AlertTriangle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-slate-500 mt-1">Configure business profile details, currency formats, and printed invoice footers.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        
        {/* Form Column */}
        <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <h3 className="font-bold text-slate-800 text-base border-b border-slate-100 pb-3 flex items-center gap-2">
            <Store size={18} className="text-brand-600" />
            Business Profile Details
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Business Name */}
              <div className="md:col-span-2">
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Business Name *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Building size={16} />
                  </span>
                  <input
                    type="text"
                    required
                    value={formData.business_name}
                    onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                    placeholder="e.g. Cornerstone General Store"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
                  />
                </div>
              </div>

              {/* Currency Symbol */}
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Currency Symbol *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <DollarSign size={16} />
                  </span>
                  <input
                    type="text"
                    required
                    maxLength="5"
                    value={formData.currency_symbol}
                    onChange={(e) => setFormData({ ...formData, currency_symbol: e.target.value })}
                    placeholder="e.g. $, €, £, AG$"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200 font-bold"
                  />
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Business Phone *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Phone size={16} />
                  </span>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="e.g. (555) 019-9876"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
                  />
                </div>
              </div>

              {/* Address */}
              <div className="md:col-span-2">
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Business Address *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 pt-2.5 flex items-start text-slate-400 pointer-events-none">
                    <MapPin size={16} />
                  </span>
                  <textarea
                    required
                    rows="3"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="e.g. 456 Retail Boulevard, Suite 100&#10;Cityville, STATE 12345"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
                  />
                </div>
              </div>

              {/* Invoice Footer */}
              <div className="md:col-span-2">
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Invoice Footer Note *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 pt-2.5 flex items-start text-slate-400 pointer-events-none">
                    <Heart size={16} />
                  </span>
                  <textarea
                    required
                    rows="2.5"
                    value={formData.invoice_footer_note}
                    onChange={(e) => setFormData({ ...formData, invoice_footer_note: e.target.value })}
                    placeholder="e.g. Thank you for your business!"
                    className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-brand-600 hover:bg-brand-500 text-white font-semibold py-2.5 px-6 rounded-xl text-sm shadow-md shadow-brand-600/15 hover:shadow-brand-500/25 transition-all duration-200 flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Save size={16} />
                    Save Settings
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Live Preview Column */}
        <div className="space-y-6">
          <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-widest leading-none">Live Header Preview</h4>
            <div className="p-4 bg-slate-800/50 border border-slate-800 rounded-xl space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400">Active Business:</span>
                <span className="font-bold text-white max-w-[120px] truncate">{formData.business_name || 'Store Name'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400">Currency Symbol:</span>
                <strong className="text-brand-400 font-extrabold">{formData.currency_symbol || '$'}</strong>
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 text-xs text-slate-500">
            <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider leading-none">Invoice Footer Preview</h4>
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl italic text-center font-medium text-slate-600">
              "{formData.invoice_footer_note || 'Thank you for your business!'}"
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
