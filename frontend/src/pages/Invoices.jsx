import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { useSettings } from '../utils/settings';
import { 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Download, 
  CreditCard,
  X,
  AlertCircle,
  TrendingDown
} from 'lucide-react';

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal payment
  const [paymentInvoice, setPaymentInvoice] = useState(null);
  const [newPaidAmount, setNewPaidAmount] = useState('');
  const [paymentError, setPaymentError] = useState('');

  const { settings } = useSettings();
  const currency = settings.currency_symbol || '$';

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await API.get('/invoices', {
        params: { search, status, startDate, endDate }
      });
      setInvoices(res.data);
    } catch (err) {
      setError('Failed to load invoices.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [search, status, startDate, endDate]);

  const showToast = (msg, type = 'success') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setError(msg);
      setTimeout(() => setError(''), 4000);
    }
  };

  const handleOpenPayment = (invoice) => {
    setPaymentInvoice(invoice);
    setNewPaidAmount(String(invoice.amount_paid));
    setPaymentError('');
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaymentError('');
    const amt = parseFloat(newPaidAmount);
    
    if (isNaN(amt) || amt < 0) {
      setPaymentError('Please enter a valid amount.');
      return;
    }
    if (amt > paymentInvoice.total) {
      setPaymentError(`Amount cannot exceed the invoice total of ${currency}${paymentInvoice.total.toFixed(2)}.`);
      return;
    }

    try {
      await API.put(`/invoices/${paymentInvoice.id}`, { amount_paid: amt });
      showToast(`Payment of ${currency}${amt.toFixed(2)} recorded on ${paymentInvoice.invoice_number}.`);
      setPaymentInvoice(null);
      fetchInvoices();
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Failed to update payment.');
    }
  };

  const handleDownloadPdf = async (invoiceId, invoiceNumber) => {
    try {
      const res = await API.get(`/invoices/${invoiceId}/pdf`, { responseType: 'blob' });
      // Create local URL for the blob
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast('Failed to download PDF.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast notifications */}
      {successMsg && (
        <div className="fixed bottom-4 right-4 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50">
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="fixed bottom-4 right-4 bg-rose-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50">
          <span>{error}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Invoices</h1>
          <p className="text-slate-500 mt-1">Review sales records, track unpaid receivables, and export PDFs.</p>
        </div>
        <Link
          to="/invoices/new"
          className="bg-brand-600 hover:bg-brand-500 text-white px-4.5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 flex items-center gap-2 hover:shadow-brand-500/25 transition-all duration-200"
        >
          <Plus size={16} />
          Create Invoice
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4.5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          {/* Search */}
          <div className="relative w-full md:flex-grow">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
              <Search size={17} />
            </span>
            <input
              type="text"
              placeholder="Search by invoice number or customer name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
            />
          </div>
          {/* Status Dropdown */}
          <div className="w-full md:w-48">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
            >
              <option value="">All Statuses</option>
              <option value="PAID">Paid</option>
              <option value="PARTIAL">Partial</option>
              <option value="UNPAID">Unpaid</option>
            </select>
          </div>
        </div>

        {/* Date Ranges */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <span>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 py-1.5 px-3 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <span>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 py-1.5 px-3 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          {(startDate || endDate || status || search) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setStatus('');
                setSearch('');
              }}
              className="text-xs text-rose-500 font-semibold hover:underline ml-auto"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Invoice List Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4.5">Invoice #</th>
                <th className="px-6 py-4.5">Date</th>
                <th className="px-6 py-4.5">Customer</th>
                <th className="px-6 py-4.5">Status</th>
                <th className="px-6 py-4.5 text-right">Total Amount</th>
                <th className="px-6 py-4.5 text-right">Amount Paid</th>
                <th className="px-6 py-4.5 text-right">Balance Due</th>
                <th className="px-6 py-4.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {invoices.length > 0 ? (
                invoices.map((inv) => {
                  const balance = inv.total - inv.amount_paid;
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-brand-600">
                        <Link to={`/invoices/${inv.id}`} className="hover:underline">
                          {inv.invoice_number}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-slate-500">{inv.date}</td>
                      <td className="px-6 py-4">
                        {inv.customer_name ? (
                          <div>
                            <p className="font-semibold text-slate-800">{inv.customer_name}</p>
                            <p className="text-xs text-slate-400">{inv.customer_phone}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Walk-in Customer</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : (inv.status === 'UNPAID' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-slate-900 font-bold">{currency}{inv.total.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right text-slate-600 font-medium">{currency}{inv.amount_paid.toFixed(2)}</td>
                      <td className={`px-6 py-4 text-right font-bold ${balance > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                        {currency}{balance.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center items-center gap-2">
                          <Link
                            to={`/invoices/${inv.id}`}
                            title="View Invoice Details"
                            className="p-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                          >
                            <Eye size={15} />
                          </Link>
                          <button
                            onClick={() => handleDownloadPdf(inv.id, inv.invoice_number)}
                            title="Download PDF"
                            className="p-2 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                          >
                            <Download size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenPayment(inv)}
                            title="Record Payment"
                            className="p-2 bg-brand-50 border border-brand-100 text-brand-600 rounded-lg hover:bg-brand-100 transition-colors"
                          >
                            <CreditCard size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center text-slate-400 text-sm">
                    {loading ? 'Fetching invoices...' : 'No invoices found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {paymentInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <CreditCard size={20} className="text-brand-600" />
                Record Payment: {paymentInvoice.invoice_number}
              </h3>
              <button onClick={() => setPaymentInvoice(null)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
              {paymentError && (
                <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle size={16} />
                  <span>{paymentError}</span>
                </div>
              )}
              <div className="bg-slate-50 p-4.5 rounded-xl space-y-1.5 text-sm border border-slate-100">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Total:</span>
                  <strong className="text-slate-800">{currency}{paymentInvoice.total.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Paid:</span>
                  <span className="text-slate-600 font-semibold">{currency}{paymentInvoice.amount_paid.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5">
                  <span className="text-slate-700 font-medium">Balance Due:</span>
                  <strong className="text-rose-600 font-bold">{currency}{(paymentInvoice.total - paymentInvoice.amount_paid).toFixed(2)}</strong>
                </div>
              </div>

              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Updated Total Amount Paid ({currency}) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={newPaidAmount}
                  onChange={(e) => setNewPaidAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all font-semibold text-slate-800"
                />
                <p className="text-[10px] text-slate-400 mt-1">Entering {currency}{paymentInvoice.total.toFixed(2)} will mark the invoice as fully PAID.</p>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPaymentInvoice(null)}
                  className="px-4.5 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 transition-colors"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
