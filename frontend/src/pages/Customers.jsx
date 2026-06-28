import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import { useSettings } from '../utils/settings';
import { 
  Plus, 
  Search, 
  User, 
  Phone, 
  MapPin, 
  FileText, 
  X, 
  ChevronRight,
  TrendingDown,
  AlertTriangle
} from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');

  // Drawer / Subview for Customer Details
  const [activeCustomerId, setActiveCustomerId] = useState(null);
  const [customerDetails, setCustomerDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Create Customer Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', address: '' });

  const { settings } = useSettings();
  const currency = settings.currency_symbol || '$';

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await API.get('/customers', { params: { search } });
      setCustomers(res.data);
    } catch (err) {
      setError('Failed to load customers.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const showToast = (msg, type = 'success') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setError(msg);
      setTimeout(() => setError(''), 4000);
    }
  };

  const handleOpenDetails = async (id) => {
    setActiveCustomerId(id);
    setCustomerDetails(null);
    setDetailsLoading(true);
    try {
      const res = await API.get(`/customers/${id}`);
      setCustomerDetails(res.data);
    } catch (err) {
      showToast('Failed to load customer profile details.', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.phone) {
      showToast('Name and phone are required.', 'error');
      return;
    }
    try {
      const res = await API.post('/customers', newCustomer);
      showToast(`Customer "${newCustomer.name}" created successfully.`);
      setCreateModalOpen(false);
      setNewCustomer({ name: '', phone: '', address: '' });
      fetchCustomers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create customer.', 'error');
    }
  };

  return (
    <div className="space-y-6 relative min-h-[80vh]">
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
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Customers</h1>
          <p className="text-slate-500 mt-1">Manage client profiles, check ledger statements, and inspect unpaid running balances.</p>
        </div>
        <button
          onClick={() => setCreateModalOpen(true)}
          className="bg-brand-600 hover:bg-brand-500 text-white px-4.5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 flex items-center gap-2 hover:shadow-brand-500/25 transition-all duration-200"
        >
          <Plus size={16} />
          Add Customer
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Customer list section */}
        <div className={`${activeCustomerId ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4 transition-all duration-300`}>
          {/* Filters Bar */}
          <div className="bg-white p-4.5 rounded-2xl border border-slate-100 shadow-sm flex items-center">
            <div className="relative w-full">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Search size={18} />
              </span>
              <input
                type="text"
                placeholder="Search customers by name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
              />
            </div>
          </div>

          {/* Customers Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="px-6 py-4">Customer Name</th>
                    <th className="px-6 py-4">Phone Number</th>
                    <th className="px-6 py-4">Billing Address</th>
                    <th className="px-6 py-4 text-right">Outstanding Balance</th>
                    <th className="px-6 py-4 text-center w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {customers.length > 0 ? (
                    customers.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => handleOpenDetails(c.id)}
                        className={`cursor-pointer hover:bg-slate-50/70 transition-colors ${
                          activeCustomerId === c.id ? 'bg-brand-50/30' : ''
                        }`}
                      >
                        <td className="px-6 py-4.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-sm">
                              {c.name[0].toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-800">{c.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4.5 text-slate-500 font-mono">{c.phone}</td>
                        <td className="px-6 py-4.5 text-slate-400 max-w-xs truncate">{c.address || '-'}</td>
                        <td className="px-6 py-4.5 text-right font-bold">
                          <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${
                            c.running_balance > 0 
                              ? 'bg-rose-50 border border-rose-100 text-rose-700 font-bold' 
                              : 'bg-slate-50 border border-slate-200 text-slate-500 font-semibold'
                          }`}>
                            {currency}{c.running_balance.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4.5 text-center">
                          <ChevronRight size={18} className="text-slate-400" />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-slate-400 text-sm">
                        {loading ? 'Fetching customers...' : 'No customers found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Customer ledger and statements drawer */}
        {activeCustomerId && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col min-h-[500px] animate-in fade-in slide-in-from-right duration-250">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-base">Customer Ledger</h3>
              <button 
                onClick={() => setActiveCustomerId(null)} 
                className="p-1 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex-1 flex items-center justify-center py-20">
                <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : customerDetails ? (
              <div className="p-6 space-y-6 flex-1 overflow-y-auto max-h-[60vh]">
                {/* Details Header Card */}
                <div className="space-y-3 pb-5 border-b border-slate-100">
                  <h4 className="text-xl font-bold text-slate-800">{customerDetails.customer.name}</h4>
                  <div className="space-y-2 text-sm text-slate-500">
                    <div className="flex items-center gap-2">
                      <Phone size={15} />
                      <span className="font-mono">{customerDetails.customer.phone}</span>
                    </div>
                    {customerDetails.customer.address && (
                      <div className="flex items-start gap-2">
                        <MapPin size={15} className="mt-0.5" />
                        <span>{customerDetails.customer.address}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mt-4 flex justify-between items-center">
                    <span className="text-sm font-semibold text-slate-500">Ledger Balance Owed:</span>
                    <strong className="text-lg text-rose-600 font-extrabold font-mono">
                      {currency}{customerDetails.customer.running_balance.toFixed(2)}
                    </strong>
                  </div>
                </div>

                {/* Ledger History List */}
                <div className="space-y-4">
                  <h5 className="font-bold text-slate-700 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <FileText size={14} /> Invoice History
                  </h5>
                  
                  <div className="space-y-3">
                    {customerDetails.invoices.length > 0 ? (
                      customerDetails.invoices.map((inv) => (
                        <div key={inv.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl hover:bg-slate-100/50 transition-colors flex justify-between items-center">
                          <div className="space-y-0.5">
                            <Link to={`/invoices/${inv.id}`} className="font-mono text-xs font-bold text-brand-600 hover:underline">
                              {inv.invoice_number}
                            </Link>
                            <p className="text-[10px] text-slate-400">{inv.date}</p>
                            <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              inv.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700'
                                : (inv.status === 'UNPAID' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')
                            }`}>
                              {inv.status}
                            </span>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-slate-800 text-sm">{currency}{inv.total.toFixed(2)}</p>
                            <p className="text-[10px] text-slate-400">Paid: {currency}{inv.amount_paid.toFixed(2)}</p>
                            {inv.total - inv.amount_paid > 0 && (
                              <p className="text-[10px] text-rose-500 font-bold">Owes: {currency}{(inv.total - inv.amount_paid).toFixed(2)}</p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-400 text-center py-6">No invoices issued for this customer.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-400 text-sm">Failed to retrieve ledger data.</div>
            )}
          </div>
        )}
      </div>

      {/* Customer Create Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <PlusCircle size={20} className="text-brand-600" />
                Add Customer Profile
              </h3>
              <button onClick={() => setCreateModalOpen(false)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateCustomer} className="p-6 space-y-4">
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  placeholder="e.g. Alice Smith"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                />
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  placeholder="e.g. (555) 019-1234"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                />
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Billing Address (Optional)</label>
                <textarea
                  value={newCustomer.address}
                  onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                  placeholder="e.g. 123 Elm St, Townsville"
                  rows="2.5"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4.5 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 transition-colors"
                >
                  Create Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export const PlusCircle = (props) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M8 12h8" />
    <path d="M12 8v8" />
  </svg>
);
