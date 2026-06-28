import React, { useState, useEffect } from 'react';
import API from '../utils/api';
import { useSettings } from '../utils/settings';
import { 
  Plus, 
  Search, 
  ArrowUpRight, 
  Settings2, 
  History, 
  Edit3, 
  Trash2, 
  AlertTriangle,
  X,
  PlusCircle,
  MinusCircle,
  FileText
} from 'lucide-react';

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);

  // Modals
  const [activeModal, setActiveModal] = useState(null); // 'add' | 'edit' | 'stockIn' | 'adjust' | 'history'
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [movementsLoading, setMovementsLoading] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '', sku: '', category: '', unit: '', cost_price: '', selling_price: '', initial_stock: '0', low_stock_threshold: '0'
  });
  const [stockInData, setStockInData] = useState({ quantity: '', note: '' });
  const [adjustData, setAdjustData] = useState({ quantity: '', reason: 'correction', note: '' });

  // Autocomplete helpers
  const [focusedField, setFocusedField] = useState(null); // 'category' | 'unit'

  const { settings } = useSettings();
  const currency = settings.currency_symbol || '$';

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await API.get('/products', {
        params: {
          search,
          category: selectedCategory,
          lowStock: lowStockFilter ? 'true' : 'false'
        }
      });
      setProducts(res.data.products);
      setCategories(res.data.categories);
      setUnits(res.data.units);
    } catch (err) {
      setError('Failed to fetch products.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [search, selectedCategory, lowStockFilter]);

  const showToast = (msg, type = 'success') => {
    if (type === 'success') {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      setError(msg);
      setTimeout(() => setError(''), 4000);
    }
  };

  const handleOpenAddModal = () => {
    setFormData({
      name: '', sku: '', category: '', unit: '', cost_price: '', selling_price: '', initial_stock: '0', low_stock_threshold: '5'
    });
    setActiveModal('add');
  };

  const handleOpenEditModal = (product) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      category: product.category,
      unit: product.unit,
      cost_price: String(product.cost_price),
      selling_price: String(product.selling_price),
      low_stock_threshold: String(product.low_stock_threshold)
    });
    setActiveModal('edit');
  };

  const handleOpenStockInModal = (product) => {
    setSelectedProduct(product);
    setStockInData({ quantity: '', note: '' });
    setActiveModal('stockIn');
  };

  const handleOpenAdjustModal = (product) => {
    setSelectedProduct(product);
    setAdjustData({ quantity: '', reason: 'correction', note: '' });
    setActiveModal('adjust');
  };

  const handleOpenHistoryModal = async (product) => {
    setSelectedProduct(product);
    setActiveModal('history');
    setMovementsLoading(true);
    try {
      const res = await API.get(`/products/${product.id}/movements`);
      setMovements(res.data.movements);
    } catch (err) {
      showToast('Failed to load stock movements.', 'error');
    } finally {
      setMovementsLoading(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (activeModal === 'add') {
        await API.post('/products', formData);
        showToast(`Product "${formData.name}" added successfully.`);
      } else {
        await API.put(`/products/${selectedProduct.id}`, formData);
        showToast(`Product "${formData.name}" updated successfully.`);
      }
      setActiveModal(null);
      fetchProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save product.', 'error');
    }
  };

  const handleDeleteProduct = async (productId, name) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await API.delete(`/products/${productId}`);
      showToast(`Product "${name}" deleted.`);
      fetchProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete product.', 'error');
    }
  };

  const handleStockInSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post(`/products/${selectedProduct.id}/stock-in`, stockInData);
      showToast(`Added ${stockInData.quantity} ${selectedProduct.unit} to stock.`);
      setActiveModal(null);
      fetchProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to replenish stock.', 'error');
    }
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    try {
      await API.post(`/products/${selectedProduct.id}/stock-adjust`, adjustData);
      showToast(`Adjusted stock of "${selectedProduct.name}" by ${adjustData.quantity}.`);
      setActiveModal(null);
      fetchProducts();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to adjust stock.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Messages */}
      {successMsg && (
        <div className="fixed bottom-4 right-4 bg-emerald-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 flex items-center gap-2">
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="fixed bottom-4 right-4 bg-rose-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 flex items-center gap-2">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Inventory</h1>
          <p className="text-slate-500 mt-1">Manage products, stock quantities, pricing, and audit logs.</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="bg-brand-600 hover:bg-brand-500 text-white px-4.5 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 flex items-center gap-2 hover:shadow-brand-500/25 transition-all duration-200"
        >
          <Plus size={16} />
          Add Product
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4.5 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="relative w-full md:flex-1">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
            <Search size={18} />
          </span>
          <input
            type="text"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
          />
        </div>
        <div className="w-full md:w-48">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-slate-700 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all duration-200"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 cursor-pointer select-none text-sm text-slate-600 bg-slate-50 border border-slate-200 py-2.5 px-4.5 rounded-xl w-full md:w-auto">
          <input
            type="checkbox"
            checked={lowStockFilter}
            onChange={(e) => setLowStockFilter(e.target.checked)}
            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 w-4.5 h-4.5"
          />
          Low Stock Only
        </label>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4.5">SKU / Code</th>
                <th className="px-6 py-4.5">Product Name</th>
                <th className="px-6 py-4.5">Category</th>
                <th className="px-6 py-4.5 text-right">Cost Price</th>
                <th className="px-6 py-4.5 text-right">Selling Price</th>
                <th className="px-6 py-4.5 text-center">Current Stock</th>
                <th className="px-6 py-4.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {products.length > 0 ? (
                products.map((p) => {
                  const isLowStock = p.current_stock_quantity <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-500">{p.sku}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">{p.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 bg-slate-100 rounded-lg text-xs font-medium text-slate-600">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-slate-600 font-medium">{currency}{p.cost_price.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right text-slate-900 font-bold">{currency}{p.selling_price.toFixed(2)}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs border ${
                          isLowStock
                            ? 'bg-rose-50 border-rose-100 text-rose-700'
                            : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                        }`}>
                          {isLowStock && <AlertTriangle size={12} />}
                          {p.current_stock_quantity} {p.unit}
                        </span>
                        {isLowStock && (
                          <div className="text-[10px] text-rose-500 mt-1">Threshold: {p.low_stock_threshold}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center items-center gap-2">
                          <button
                            onClick={() => handleOpenStockInModal(p)}
                            title="Stock In"
                            className="p-2 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                          >
                            <ArrowUpRight size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenAdjustModal(p)}
                            title="Adjustment"
                            className="p-2 bg-amber-50 border border-amber-100 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors"
                          >
                            <Settings2 size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenHistoryModal(p)}
                            title="Audit Log"
                            className="p-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                          >
                            <History size={15} />
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(p)}
                            title="Edit"
                            className="p-2 bg-brand-50 border border-brand-100 text-brand-600 rounded-lg hover:bg-brand-100 transition-colors"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            title="Delete"
                            className="p-2 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-400 text-sm">
                    {loading ? 'Fetching products...' : 'No products found. Add a new product to get started!'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODALS */}

      {/* Add / Edit Product Modal */}
      {(activeModal === 'add' || activeModal === 'edit') && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg">{activeModal === 'add' ? 'Add New Product' : 'Edit Product'}</h3>
              <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Wireless Mouse"
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">SKU / Code *</label>
                  <input
                    type="text"
                    required
                    disabled={activeModal === 'edit'}
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase().replace(/\s+/g, '-') })}
                    placeholder="e.g. ELE-MS-WRL"
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white disabled:opacity-50 transition-all font-mono"
                  />
                </div>
                
                {/* Category with Autocomplete */}
                <div className="relative">
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Category *</label>
                  <input
                    type="text"
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    onFocus={() => setFocusedField('category')}
                    onBlur={() => setTimeout(() => setFocusedField(null), 200)}
                    placeholder="e.g. Electronics"
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                  />
                  {focusedField === 'category' && categories.length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-40 overflow-y-auto">
                      {categories.filter(c => c.toLowerCase().includes(formData.category.toLowerCase())).map(c => (
                        <div
                          key={c}
                          onMouseDown={() => setFormData({ ...formData, category: c })}
                          className="px-3.5 py-2 hover:bg-slate-50 cursor-pointer text-sm text-slate-700"
                        >
                          {c}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Unit with Autocomplete */}
                <div className="relative">
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Unit *</label>
                  <input
                    type="text"
                    required
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    onFocus={() => setFocusedField('unit')}
                    onBlur={() => setTimeout(() => setFocusedField(null), 200)}
                    placeholder="e.g. piece, pack, kg"
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                  />
                  {focusedField === 'unit' && units.length > 0 && (
                    <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 max-h-40 overflow-y-auto">
                      {units.filter(u => u.toLowerCase().includes(formData.unit.toLowerCase())).map(u => (
                        <div
                          key={u}
                          onMouseDown={() => setFormData({ ...formData, unit: u })}
                          className="px-3.5 py-2 hover:bg-slate-50 cursor-pointer text-sm text-slate-700"
                        >
                          {u}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Low Stock Alert *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.low_stock_threshold}
                    onChange={(e) => setFormData({ ...formData, low_stock_threshold: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Cost Price ({currency}) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.cost_price}
                    onChange={(e) => setFormData({ ...formData, cost_price: e.target.value })}
                    placeholder="0.00"
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Selling Price ({currency}) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.selling_price}
                    onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                    placeholder="0.00"
                    className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                  />
                </div>
                
                {activeModal === 'add' && (
                  <div className="col-span-2">
                    <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Initial Stock Quantity</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.initial_stock}
                      onChange={(e) => setFormData({ ...formData, initial_stock: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                    />
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4.5 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 transition-colors"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock In (Replenish) Modal */}
      {activeModal === 'stockIn' && selectedProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <PlusCircle size={20} className="text-emerald-500" />
                Stock In: {selectedProduct.name}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleStockInSubmit} className="p-6 space-y-4">
              <div>
                <p className="text-sm text-slate-500">Replenish stock for this item. Current stock: <strong className="text-slate-800">{selectedProduct.current_stock_quantity} {selectedProduct.unit}</strong></p>
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Quantity to Add ({selectedProduct.unit}) *</label>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  required
                  value={stockInData.quantity}
                  onChange={(e) => setStockInData({ ...stockInData, quantity: e.target.value })}
                  placeholder="e.g. 50"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                />
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Note (Reference / Invoice / Supplier)</label>
                <input
                  type="text"
                  value={stockInData.note}
                  onChange={(e) => setStockInData({ ...stockInData, note: e.target.value })}
                  placeholder="e.g. Purchase order PO-99221"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4.5 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 transition-colors"
                >
                  Confirm Stock In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {activeModal === 'adjust' && selectedProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <MinusCircle size={20} className="text-amber-500" />
                Stock Adjustment: {selectedProduct.name}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="p-6 space-y-4">
              <div>
                <p className="text-sm text-slate-500">Record a discrepancy, theft, loss, damage or count correction. Current stock: <strong className="text-slate-800">{selectedProduct.current_stock_quantity} {selectedProduct.unit}</strong></p>
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Adjustment Quantity (use negative for deduction) *</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={adjustData.quantity}
                  onChange={(e) => setAdjustData({ ...adjustData, quantity: e.target.value })}
                  placeholder="e.g. -2 for damage, or 5 for correction"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Reason Category *</label>
                <select
                  value={adjustData.reason}
                  onChange={(e) => setAdjustData({ ...adjustData, reason: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                >
                  <option value="correction">Inventory Count Correction</option>
                  <option value="damage">Damaged Stock</option>
                  <option value="loss">Loss / Theft</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 text-xs font-semibold uppercase mb-1.5">Detailed Explanation *</label>
                <textarea
                  required
                  value={adjustData.note}
                  onChange={(e) => setAdjustData({ ...adjustData, note: e.target.value })}
                  placeholder="Explain why this adjustment is being made (required)"
                  rows="3"
                  className="w-full bg-slate-50 border border-slate-200 py-2.5 px-3.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4.5 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-sm font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl text-sm font-semibold shadow-md shadow-brand-600/15 transition-colors"
                >
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Audit History Modal */}
      {activeModal === 'history' && selectedProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[85vh]">
            <div className="px-6 py-4.5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <History size={20} className="text-brand-600" />
                  Audit Trail: {selectedProduct.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">SKU: {selectedProduct.sku}</p>
              </div>
              <button onClick={() => setActiveModal(null)} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-400">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {movementsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : movements.length > 0 ? (
                <div className="relative border-l border-slate-200 ml-4 pl-6 space-y-6">
                  {movements.map((mv) => {
                    const isPositive = mv.quantity > 0 || mv.type === 'IN';
                    return (
                      <div key={mv.id} className="relative">
                        {/* Dot indicator */}
                        <span className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-white shadow-sm flex items-center justify-center ${
                          mv.type === 'IN' 
                            ? 'bg-emerald-500' 
                            : (mv.type === 'OUT' ? 'bg-rose-500' : 'bg-amber-500')
                        }`} />
                        
                        <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl hover:bg-slate-100/50 transition-colors">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${
                                mv.type === 'IN'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : (mv.type === 'OUT' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')
                              }`}>
                                {mv.type}
                              </span>
                              <span className="text-slate-400 text-xs ml-2">Reason: <strong>{mv.reason}</strong></span>
                            </div>
                            <span className="text-slate-500 font-bold text-sm">
                              {mv.quantity > 0 ? `+${mv.quantity}` : mv.quantity} {selectedProduct.unit}
                            </span>
                          </div>
                          {mv.note && <p className="text-xs text-slate-600 mt-2 font-medium bg-white/70 p-2 rounded-lg border border-slate-100">{mv.note}</p>}
                          <p className="text-[10px] text-slate-400 mt-2">Date: {mv.date}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 text-sm">No stock movement logs found.</div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end bg-slate-50/50">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
