import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import API from '../utils/api';
import { useSettings } from '../utils/settings';
import { 
  ArrowLeft, 
  Download, 
  Printer, 
  CreditCard, 
  CheckCircle,
  AlertTriangle,
  X,
  AlertCircle
} from 'lucide-react';

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Payment Record modal state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [newPaidAmount, setNewPaidAmount] = useState('');
  const [paymentError, setPaymentError] = useState('');

  const { settings } = useSettings();
  const currency = settings.currency_symbol || '$';

  const fetchInvoiceDetails = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/invoices/${id}`);
      setData(res.data);
    } catch (err) {
      setErrorMsg('Failed to load invoice details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoiceDetails();
  }, [id]);

  const showToast = (msg, type = 'success') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 4000);
    }
  };

  const handleDownloadPdf = async () => {
    if (!data) return;
    const invoiceNumber = data.invoice.invoice_number;
    try {
      const res = await API.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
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

  const handlePrint = () => {
    window.print();
  };

  const handleOpenPayment = () => {
    if (!data) return;
    setNewPaidAmount(String(data.invoice.amount_paid));
    setPaymentError('');
    setPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaymentError('');
    const amt = parseFloat(newPaidAmount);

    if (isNaN(amt) || amt < 0) {
      setPaymentError('Please enter a valid amount.');
      return;
    }
    if (amt > data.invoice.total) {
      setPaymentError(`Amount cannot exceed the invoice total of ${currency}${data.invoice.total.toFixed(2)}.`);
      return;
    }

    try {
      await API.put(`/invoices/${id}`, { amount_paid: amt });
      showToast(`Payment of ${currency}${amt.toFixed(2)} recorded successfully.`);
      setPaymentModalOpen(false);
      fetchInvoiceDetails();
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Failed to update payment.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (errorMsg && !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl flex items-center gap-2">
        <AlertTriangle size={18} />
        <span>{errorMsg}</span>
      </div>
    );
  }

  const { invoice, items, settings: invSettings } = data;
  const balanceDue = invoice.total - invoice.amount_paid;

  return (
    <div className="space-y-6">
      {/* Toast notifications */}
      {successMsg && (
        <div className="fixed bottom-4 right-4 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50">
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed bottom-4 right-4 bg-rose-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50">
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Action Header - Hidden during browser print */}
      <div className="flex flex-wrap justify-between items-center gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <Link to="/invoices" className="p-2 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 text-slate-500 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Invoice Details</h1>
            <p className="text-slate-500 mt-1">Invoice: <strong className="text-slate-800">{invoice.invoice_number}</strong></p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Printer size={16} />
            Print Invoice
          </button>
          <button
            onClick={handleDownloadPdf}
            className="px-4 py-2.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-600 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors"
          >
            <Download size={16} />
            Export PDF
          </button>
          {balanceDue > 0 && (
            <button
              onClick={handleOpenPayment}
              className="px-4 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-md shadow-brand-600/15 hover:shadow-brand-500/25 transition-all"
            >
              <CreditCard size={16} />
              Record Payment
            </button>
          )}
        </div>
      </div>

      {/* Invoice Page Sheet Container */}
      <div className="flex justify-center">
        <div className="w-full max-w-3xl bg-white border border-slate-200 p-8 md:p-12 rounded-2xl shadow-sm print:border-none print:shadow-none print:p-0 print:m-0">
          
          {/* Header Info */}
          <div className="flex justify-between items-start flex-wrap gap-6 border-b border-slate-100 pb-8">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-900 leading-none">{invSettings.business_name}</h2>
              <p className="text-sm text-slate-500 max-w-sm whitespace-pre-line">{invSettings.address}</p>
              <p className="text-sm text-slate-500">Phone: {invSettings.phone}</p>
            </div>
            <div className="text-right space-y-1.5">
              <h3 className="text-lg font-bold text-slate-400">INVOICE</h3>
              <p className="text-xl font-bold text-brand-600 tracking-tight font-mono">{invoice.invoice_number}</p>
              <p className="text-sm text-slate-500">Date: {invoice.date}</p>
              <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                invoice.status === 'PAID'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  : (invoice.status === 'UNPAID' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-amber-50 text-amber-700 border border-amber-100')
              }`}>
                {invoice.status}
              </span>
            </div>
          </div>

          {/* Customer / Billing details */}
          <div className="py-8 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-slate-400 font-semibold text-xs uppercase tracking-wider mb-2">Invoice To:</p>
              {invoice.customer_name ? (
                <div className="space-y-1">
                  <p className="font-bold text-slate-800 text-base">{invoice.customer_name}</p>
                  <p className="text-slate-600">Phone: {invoice.customer_phone}</p>
                  {invoice.customer_address && (
                    <p className="text-slate-500 whitespace-pre-line">Address: {invoice.customer_address}</p>
                  )}
                </div>
              ) : (
                <p className="text-slate-500 italic font-semibold text-sm">Walk-in Customer / Cash Sale</p>
              )}
            </div>
          </div>

          {/* Line items table */}
          <div className="border border-slate-100 rounded-xl overflow-hidden mb-8">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Qty</th>
                  <th className="px-5 py-3 text-right">Unit Price</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/20">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-500">{item.product_sku}</td>
                    <td className="px-5 py-3.5 text-slate-800 font-medium">{item.product_name}</td>
                    <td className="px-5 py-3.5 text-right text-slate-600 font-mono">{item.quantity} {item.product_unit || 'pcs'}</td>
                    <td className="px-5 py-3.5 text-right text-slate-600 font-mono">{currency}{item.unit_price_at_sale.toFixed(2)}</td>
                    <td className="px-5 py-3.5 text-right text-slate-800 font-bold font-mono">{currency}{item.line_total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary totals section */}
          <div className="flex justify-end text-sm">
            <div className="w-full md:w-80 space-y-3">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal:</span>
                <span className="font-semibold text-slate-800 font-mono">{currency}{invoice.subtotal.toFixed(2)}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span className="font-mono">-{currency}{invoice.discount.toFixed(2)}</span>
                </div>
              )}
              {invoice.tax > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Tax:</span>
                  <span className="font-mono">+{currency}{invoice.tax.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-3">
                <strong className="text-slate-800 text-base">Grand Total:</strong>
                <strong className="text-slate-900 text-lg font-mono">{currency}{invoice.total.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid:</span>
                <span className="font-semibold text-slate-800 font-mono">{currency}{invoice.amount_paid.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-slate-800 font-bold">
                <span>Balance Due:</span>
                <span className={`font-mono ${balanceDue > 0 ? 'text-rose-600 font-bold' : 'text-slate-600'}`}>
                  {currency}{balanceDue.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer note */}
          {invSettings.invoice_footer_note && (
            <div className="border-t border-slate-100 pt-6 mt-12 text-slate-400 text-xs text-center italic">
              {invSettings.invoice_footer_note}
            </div>
          )}

        </div>
      </div>

      {/* Record Payment Modal */}
      {paymentModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <CreditCard size={20} className="text-brand-600" />
                Record Invoice Payment
              </h3>
              <button onClick={() => setPaymentModalOpen(false)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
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
                  <strong className="text-slate-800">{currency}{invoice.total.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Paid:</span>
                  <span className="text-slate-600 font-semibold">{currency}{invoice.amount_paid.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5">
                  <span className="text-slate-700 font-medium">Balance Due:</span>
                  <strong className="text-rose-600 font-bold">{currency}{balanceDue.toFixed(2)}</strong>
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
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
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
