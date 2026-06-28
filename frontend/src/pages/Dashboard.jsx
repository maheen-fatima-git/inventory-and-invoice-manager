import React, { useEffect, useState } from 'react';
import API from '../utils/api';
import { useSettings } from '../utils/settings';
import { 
  TrendingUp, 
  DollarSign, 
  Layers, 
  Users2, 
  AlertTriangle,
  ArrowRight,
  TrendingDown,
  ShoppingBag
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { settings } = useSettings();
  const currency = settings.currency_symbol || '$';

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const res = await API.get('/dashboard');
        setData(res.data);
      } catch (err) {
        setError('Failed to load dashboard metrics.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-12 h-12 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
        {error || 'No data found.'}
      </div>
    );
  }

  const { metrics, lowStockItems, chartData, topProductsQty, topProductsRevenue } = data;

  const metricCards = [
    {
      title: "Today's Revenue",
      value: `${currency}${metrics.revenueToday.toLocaleString()}`,
      description: "Direct sales made today",
      icon: DollarSign,
      color: "bg-indigo-50 text-indigo-600 border-indigo-100"
    },
    {
      title: "This Week's Revenue",
      value: `${currency}${metrics.revenueThisWeek.toLocaleString()}`,
      description: "Trailing 7-day revenue",
      icon: TrendingUp,
      color: "bg-emerald-50 text-emerald-600 border-emerald-100"
    },
    {
      title: "This Month's Revenue",
      value: `${currency}${metrics.revenueThisMonth.toLocaleString()}`,
      description: "Calendar month revenue",
      icon: ShoppingBag,
      color: "bg-blue-50 text-blue-600 border-blue-100"
    },
    {
      title: "Total Inventory Value",
      value: `${currency}${metrics.inventoryValue.toLocaleString()}`,
      description: "Sum of stock × cost price",
      icon: Layers,
      color: "bg-violet-50 text-violet-600 border-violet-100"
    },
    {
      title: "Outstanding Receivables",
      value: `${currency}${metrics.receivables.toLocaleString()}`,
      description: "Total unpaid invoice balances",
      icon: Users2,
      color: "bg-rose-50 text-rose-600 border-rose-100"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Overview</h1>
        <p className="text-slate-500 mt-1">Here is a snapshot of your shop's operations and sales.</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all duration-200">
              <div className="flex justify-between items-start">
                <p className="text-sm font-medium text-slate-500">{card.title}</p>
                <div className={`p-2 rounded-xl border ${card.color}`}>
                  <Icon size={18} />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{card.value}</h3>
                <p className="text-xs text-slate-400 mt-1">{card.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Revenue Trend</h3>
            <p className="text-sm text-slate-500">Total daily sales over the last 30 days</p>
          </div>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="formattedDate" 
                tickLine={false} 
                axisLine={false} 
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(value) => `${currency}${value}`}
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <Tooltip 
                formatter={(value) => [`${currency}${value.toLocaleString()}`, 'Revenue']}
                labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)' }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top 5 Products */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Best Sellers</h3>
              <p className="text-sm text-slate-500">Top 5 performers by revenue (last 30 days)</p>
            </div>
            <Link to="/inventory" className="text-xs font-semibold text-brand-600 hover:text-brand-500 flex items-center gap-1">
              View Inventory <ArrowRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Product Name</th>
                  <th className="pb-3 font-semibold">SKU</th>
                  <th className="pb-3 font-semibold text-right">Qty Sold</th>
                  <th className="pb-3 font-semibold text-right">Revenue Generated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm">
                {topProductsRevenue.length > 0 ? (
                  topProductsRevenue.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4.5 font-medium text-slate-800">{p.name}</td>
                      <td className="py-4.5 text-slate-500">{p.sku}</td>
                      <td className="py-4.5 text-right text-slate-600">{p.total_qty} {p.unit || 'pcs'}</td>
                      <td className="py-4.5 text-right font-semibold text-slate-900">{currency}{p.total_revenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="py-8 text-center text-slate-400 text-sm">No sales data recorded in this period.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6 flex flex-col">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Low Stock Warning</h3>
              <p className="text-sm text-slate-500">Items at or below thresholds</p>
            </div>
            <span className="px-2.5 py-0.5 bg-rose-50 text-rose-600 rounded-full font-bold text-xs">
              {lowStockItems.length} alerts
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[300px]">
            {lowStockItems.length > 0 ? (
              lowStockItems.map((item) => (
                <div key={item.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center hover:bg-slate-100/50 transition-colors">
                  <div className="overflow-hidden pr-2">
                    <p className="font-semibold text-slate-800 text-sm truncate">{item.name}</p>
                    <p className="text-xs text-slate-400 truncate">SKU: {item.sku} • {item.category}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 border border-amber-100 text-amber-700 font-bold rounded-lg text-xs">
                      <AlertTriangle size={12} />
                      {item.current_stock_quantity} {item.unit || 'pcs'}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1">Min: {item.low_stock_threshold}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mb-3">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-slate-700">All stock is optimal</p>
                <p className="text-xs mt-0.5">No products require attention.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
