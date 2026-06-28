const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('./auth');

router.get('/', authenticateToken, (req, res) => {
  try {
    // 1. Total Revenue: Today, This Week (last 7 days), This Month (start of calendar month)
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Today
    const todayRev = db.prepare(`
      SELECT SUM(total) as val FROM invoices WHERE date = ?
    `).get(todayStr);

    // This Week (last 7 days)
    const weekRev = db.prepare(`
      SELECT SUM(total) as val FROM invoices WHERE date >= DATE(?, '-6 days')
    `).get(todayStr);

    // This Month (calendar month)
    const monthStartStr = todayStr.substring(0, 7) + '-01';
    const monthRev = db.prepare(`
      SELECT SUM(total) as val FROM invoices WHERE date >= ?
    `).get(monthStartStr);

    // 2. Total Inventory Value (cost_price * current_stock_quantity)
    const inventoryVal = db.prepare(`
      SELECT SUM(current_stock_quantity * cost_price) as val FROM products
    `).get();

    // 3. Outstanding Receivables (unpaid portion of all invoices)
    const receivablesVal = db.prepare(`
      SELECT SUM(total - amount_paid) as val FROM invoices WHERE status != 'PAID'
    `).get();

    // 4. Low Stock Alerts Panel (quantity <= threshold)
    const lowStockItems = db.prepare(`
      SELECT id, name, sku, category, current_stock_quantity, low_stock_threshold, unit
      FROM products
      WHERE current_stock_quantity <= low_stock_threshold
      ORDER BY current_stock_quantity ASC
    `).all();

    // 5. 30-Day Revenue Chart Data
    // Fetch last 30 days of invoice totals grouped by date
    const chartDataRaw = db.prepare(`
      SELECT date, SUM(total) as revenue
      FROM invoices
      WHERE date >= DATE(?, '-29 days')
      GROUP BY date
      ORDER BY date ASC
    `).all(todayStr);

    // Fill in missing dates with 0 revenue to render a smooth chart
    const chartData = [];
    const dateMap = new Map(chartDataRaw.map(item => [item.date, item.revenue]));

    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      
      chartData.push({
        date: dateStr,
        formattedDate: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        revenue: dateMap.has(dateStr) ? parseFloat(dateMap.get(dateStr).toFixed(2)) : 0
      });
    }

    // 6. Top 5 Best Selling Products (by quantity and by revenue)
    // By Quantity
    const topProductsQty = db.prepare(`
      SELECT p.name, p.sku, SUM(li.quantity) as total_qty, SUM(li.line_total) as total_revenue, p.unit
      FROM invoice_line_items li
      JOIN products p ON li.product_id = p.id
      JOIN invoices i ON li.invoice_id = i.id
      WHERE i.date >= DATE(?, '-29 days')
      GROUP BY li.product_id
      ORDER BY total_qty DESC
      LIMIT 5
    `).all(todayStr);

    // By Revenue
    const topProductsRevenue = db.prepare(`
      SELECT p.name, p.sku, SUM(li.quantity) as total_qty, SUM(li.line_total) as total_revenue, p.unit
      FROM invoice_line_items li
      JOIN products p ON li.product_id = p.id
      JOIN invoices i ON li.invoice_id = i.id
      WHERE i.date >= DATE(?, '-29 days')
      GROUP BY li.product_id
      ORDER BY total_revenue DESC
      LIMIT 5
    `).all(todayStr);

    return res.json({
      metrics: {
        revenueToday: parseFloat((todayRev.val || 0).toFixed(2)),
        revenueThisWeek: parseFloat((weekRev.val || 0).toFixed(2)),
        revenueThisMonth: parseFloat((monthRev.val || 0).toFixed(2)),
        inventoryValue: parseFloat((inventoryVal.val || 0).toFixed(2)),
        receivables: parseFloat((receivablesVal.val || 0).toFixed(2))
      },
      lowStockItems,
      chartData,
      topProductsQty,
      topProductsRevenue
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
