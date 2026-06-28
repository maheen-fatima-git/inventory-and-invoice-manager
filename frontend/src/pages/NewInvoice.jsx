import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../utils/api';
import { useSettings } from '../utils/settings';
import { 
  Plus, 
  Trash2, 
  Search, 
  UserPlus, 
  AlertTriangle,
  ArrowLeft,
  X,
  PlusCircle,
  FileCheck
} from 'lucide-react';

export default function NewInvoice() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const currency = settings.currency_symbol || '$';

  // Master lists from API
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  
  // Invoice form states
  const [selectedCustomerId, setSelectedCustomerId] = useState(''); // empty = Walk-in
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [discount, setDiscount] = useState('0');
  const [taxPercent, setTaxPercent] = useState('0');
  const [amountPaid, setAmountPaid] = useState('0');
  const [lineItems, setLineItems] = useState([]); // Array of { product_id, quantity, unit_price, maxStock, name, sku, unit }

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', address: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const custRes = await API.get('/customers');
        setCustomers(custRes.data);

        // Fetch products. We don't filter search here to get full list for adder.
        const prodRes = await API.get('/products');
        setProducts(prodRes.data.products);
      } catch (err) {
        console.error(err);
        setErrorMsg('Failed to load customers or products.');
      }
    };
    fetchData();
  }, []);

  // Filter products for dropdown search
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addLineItem = (product) => {
    // Check if product already exists in line items
    const existing = lineItems.find(item => item.product_id === product.id);
    if (existing) {
      if (existing.quantity >= product.current_stock_quantity) {
        setErrorMsg(`Cannot add more. Insufficient stock for "${product.name}".`);
        setTimeout(() => setErrorMsg(''), 4000);
        return;
      }
      setLineItems(lineItems.map(item => 
        item.product_id === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      if (product.current_stock_quantity <= 0) {
        setErrorMsg(`"${product.name}" is out of stock.`);
        setTimeout(() => setErrorMsg(''), 4000);
        return;
      }
      setLineItems([...lineItems, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        unit: product.unit,
        quantity: 1,
        unit_price: product.selling_price,
        maxStock: product.current_stock_quantity
      }]);
    }
    setSearchQuery('');
    setShowProductDropdown(false);
  };

  const removeLineItem = (index) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const updateLineQty = (index, val) => {
    const qty = parseFloat(val);
    if (isNaN(qty) || qty <= 0) return;
    
    const item = lineItems[index];
    if (qty > item.maxStock) {
      setErrorMsg(`Insufficient stock for "${item.name}". Max available: ${item.maxStock}`);
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }
    setLineItems(lineItems.map((it, i) => i === index ? { ...it, quantity: qty } : it));
  };

  const updateLinePrice = (index, val) => {
    const price = parseFloat(val);
    if (isNaN(price) || price < 0) return;
    setLineItems(lineItems.map((it, i) => i === index ? { ...it, unit_price: price } : it));
  };

  // Totals calculations
  const subtotal = lineItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const discVal = parseFloat(discount) || 0;
  const taxRate = parseFloat(taxPercent) || 0;
  const taxVal = parseFloat(((subtotal - discVal) * (taxRate / 100)).toFixed(2));
  const total = Math.max(0, parseFloat((subtotal - discVal + taxVal).toFixed(2)));

  // Inline Customer Create
  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.phone) {
      setErrorMsg('Name and phone are required for new customer.');
      return;
    }
    try {
      const res = await API.post('/customers', newCustomer);
      setCustomers([...customers, res.data]);
      setSelectedCustomerId(res.data.id);
      setCustomerModalOpen(false);
      setNewCustomer({ name: '', phone: '', address: '' });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to create customer.');
    }
  };

  const handleSaveInvoice = async () => {
    if (lineItems.length === 0) {
      setErrorMsg('Please add at least one item to the invoice.');
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const payload = {
        customer_id: selectedCustomerId || null,
        date: invoiceDate,
        discount: discVal,
        tax_percent: taxRate,
        amount_paid: parseFloat(amountPaid) || 0,
        items: lineItems.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price
        }))
      };

      const res = await API.post('/invoices', payload);
      navigate(`/invoices/${res.data.id}`);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save invoice.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Error */}
      {errorMsg && (
        <div className="fixed bottom-4 right-4 bg-rose-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 flex items-center gap-2">
          <AlertTriangle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/invoices" className="p-2 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 text-slate-500 transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Create Invoice</h1>
          <p className="text-slate-500 mt-1">Add items, configure details, and issue an invoice transaction.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Items Builder */}
        <div className="lg:col-span-2 space-y-6">
          {/* Add product input bar */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative space-y-4">
            <h3 className="font-bold text-slate-800 text-sm">Add Items to Invoice</h3>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Search size={18} />
              </span>
              <input
                type="text"
                placeholder="Search products by SKU or name..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowProductDropdown(true);
                }}
                onFocus={() => setShowProductDropdown(true)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
              />
              {/* Product search suggestions */}
              {showProductDropdown && searchQuery && (
                <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-60 overflow-y-auto divide-y divide-slate-50">
                  {filteredProducts.length > 0 ? (
                    filteredProducts.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => addLineItem(p)}
                        className="p-3 hover:bg-slate-50 cursor-pointer flex justify-between items-center text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-800">{p.name}</p>
                          <p className="text-xs text-slate-400">SKU: {p.sku} • {p.category}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900">{currency}{p.selling_price.toFixed(2)}</p>
                          <p className="text-xs text-slate-500">Stock: {p.current_stock_quantity} {p.unit}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-slate-400 text-sm">No products found.</div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Line items table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-sm">Invoice Line Items</h3>
              <span className="px-2.5 py-0.5 bg-brand-50 text-brand-600 rounded-full font-bold text-xs">
                {lineItems.length} items
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    <th className="px-5 py-3.5">Item Info</th>
                    <th className="px-5 py-3.5 text-center w-32">Qty</th>
                    <th className="px-5 py-3.5 text-right w-36">Unit Price</th>
                    <th className="px-5 py-3.5 text-right w-32">Total</th>
                    <th className="px-5 py-3.5 text-center w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {lineItems.length > 0 ? (
                    lineItems.map((item, idx) => (
                      <tr key={item.product_id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">{item.name}</p>
                          <p className="text-xs text-slate-400 font-mono">SKU: {item.sku}</p>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max={item.maxStock}
                              value={item.quantity}
                              onChange={(e) => updateLineQty(idx, e.target.value)}
                              className="w-16 bg-slate-50 border border-slate-200 py-1.5 px-2 rounded-lg text-center text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-brand-500"
                            />
                            <span className="text-xs text-slate-400 font-medium">{item.unit}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="relative inline-block w-full">
                            <span className="absolute inset-y-0 left-2 flex items-center text-slate-400 text-xs pointer-events-none">{currency}</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unit_price}
                              onChange={(e) => updateLinePrice(idx, e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 py-1.5 pl-5 pr-2 rounded-lg text-right text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-brand-500"
                            />
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right font-bold text-slate-800">
                          {currency}{(item.quantity * item.unit_price).toFixed(2)}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            onClick={() => removeLineItem(idx)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-5 py-12 text-center text-slate-400 text-sm">
                        No items added to invoice. Search and click a product above to add.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Customer Info & Financial Summary */}
        <div className="space-y-6">
          
          {/* Customer Selection card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-800 text-sm">Customer Profile</h3>
              <button
                type="button"
                onClick={() => setCustomerModalOpen(true)}
                className="text-xs font-semibold text-brand-600 hover:text-brand-500 flex items-center gap-1"
              >
                <UserPlus size={14} /> New Customer
              </button>
            </div>
            
            <div>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-700 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
              >
                <option value="">Walk-in Customer / Cash Sale</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
            
            {/* Show details for selected customer */}
            {selectedCustomerId && (
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1 text-xs">
                {(() => {
                  const cust = customers.find(c => String(c.id) === String(selectedCustomerId));
                  if (!cust) return null;
                  return (
                    <>
                      <p className="font-semibold text-slate-800 text-sm">{cust.name}</p>
                      <p className="text-slate-500">Phone: {cust.phone}</p>
                      {cust.address && <p className="text-slate-500">Address: {cust.address}</p>}
                      <p className="text-amber-700 font-bold mt-1 bg-amber-50 inline-block px-2 py-0.5 rounded">Running Balance: {currency}{cust.running_balance.toFixed(2)}</p>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Invoice Date & Totals card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-6">
            <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-3">Invoice Details & Billing</h3>
            
            {/* Date Selection */}
            <div>
              <label className="block text-slate-500 text-xs font-semibold mb-1.5">Invoice Date</label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
              />
            </div>

            {/* Calculations Fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-500 text-xs font-semibold mb-1.5">Discount ({currency})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 text-xs font-semibold mb-1.5">Tax (Percent %)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all font-mono"
                />
              </div>
            </div>

            {/* Billing Summary List */}
            <div className="space-y-2 border-t border-slate-100 pt-4.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal:</span>
                <span className="font-semibold text-slate-800">{currency}{subtotal.toFixed(2)}</span>
              </div>
              {discVal > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount:</span>
                  <span>-{currency}{discVal.toFixed(2)}</span>
                </div>
              )}
              {taxVal > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({taxRate}%):</span>
                  <span>+{currency}{taxVal.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2.5 mt-2.5">
                <strong className="text-slate-800 text-base">Grand Total:</strong>
                <strong className="text-slate-900 text-xl tracking-tight">{currency}{total.toFixed(2)}</strong>
              </div>
            </div>

            {/* Payment Received Input */}
            <div className="border-t border-slate-100 pt-4.5">
              <label className="block text-slate-700 text-xs font-bold uppercase tracking-wider mb-2">Amount Paid ({currency}) *</label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={total}
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 py-3 px-4 rounded-xl text-lg font-bold text-brand-600 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all font-mono"
                />
              </div>
              <div className="flex justify-between items-center text-xs mt-2 font-medium">
                <button
                  onClick={() => setAmountPaid(String(total))}
                  className="text-brand-600 hover:underline"
                >
                  Paid Fully
                </button>
                <span className="text-slate-400">
                  Unpaid (On Account): <strong className="text-slate-700">{currency}{(total - (parseFloat(amountPaid) || 0)).toFixed(2)}</strong>
                </span>
              </div>
            </div>

            {/* Save Buttons */}
            <button
              onClick={handleSaveInvoice}
              disabled={loading}
              className="w-full bg-brand-600 hover:bg-brand-500 text-white font-semibold py-3.5 px-4 rounded-xl text-sm shadow-lg shadow-brand-600/15 hover:shadow-brand-500/25 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <FileCheck size={18} />
                  Save & Issue Invoice
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Customer Quick Create Modal */}
      {customerModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <PlusCircle size={20} className="text-brand-600" />
                Add Customer Profile
              </h3>
              <button onClick={() => setCustomerModalOpen(false)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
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
                  onClick={() => setCustomerModalOpen(false)}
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
