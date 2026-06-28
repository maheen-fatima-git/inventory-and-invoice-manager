const db = require('./database');

function seed() {
  console.log('Seeding database...');

  // Start a transaction
  const executeSeed = db.transaction(() => {
    // Clear all existing data
    db.prepare('DELETE FROM invoice_line_items').run();
    db.prepare('DELETE FROM invoices').run();
    db.prepare('DELETE FROM stock_movements').run();
    db.prepare('DELETE FROM products').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM settings').run();

    // Reset auto-increment
    db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('products', 'stock_movements', 'customers', 'invoices', 'invoice_line_items')").run();

    // 1. Seed Settings
    db.prepare(`
      INSERT INTO settings (id, business_name, currency_symbol, address, phone, invoice_footer_note, logo_url)
      VALUES (1, 'Miniso Shop', '$', '456 Retail Boulevard, Suite 100', '(555) 019-9876', 'Thank you for shopping with us! Standard returns allowed within 14 days.', '')
    `).run();

    // 2. Seed Products
    const productsData = [
      { name: 'Notebook A5', sku: 'OFF-NB-A5', category: 'Office Supplies', unit: 'piece', cost_price: 1.50, selling_price: 3.00, low_stock_threshold: 10 },
      { name: 'Premium Stapler', sku: 'OFF-ST-PR', category: 'Office Supplies', unit: 'piece', cost_price: 5.00, selling_price: 10.00, low_stock_threshold: 5 },
      { name: 'Ballpoint Pen Blue', sku: 'OFF-PN-BL', category: 'Office Supplies', unit: 'pack', cost_price: 0.80, selling_price: 2.00, low_stock_threshold: 20 },
      { name: 'Paper Clips 100x', sku: 'OFF-CL-100', category: 'Office Supplies', unit: 'box', cost_price: 0.50, selling_price: 1.50, low_stock_threshold: 10 },
      { name: 'Bottled Water 500ml', sku: 'BEV-WT-500', category: 'Beverages & Snacks', unit: 'bottle', cost_price: 0.20, selling_price: 1.00, low_stock_threshold: 15 },
      { name: 'Organic Apple Juice', sku: 'BEV-AJ-ORG', category: 'Beverages & Snacks', unit: 'bottle', cost_price: 1.20, selling_price: 2.50, low_stock_threshold: 8 },
      { name: 'Potato Chips Salted', sku: 'BEV-PC-SLT', category: 'Beverages & Snacks', unit: 'bag', cost_price: 0.70, selling_price: 1.80, low_stock_threshold: 12 },
      { name: 'Liquid Hand Soap 250ml', sku: 'PC-HS-250', category: 'Personal Care', unit: 'bottle', cost_price: 1.10, selling_price: 3.00, low_stock_threshold: 6 },
      { name: 'Moisturizing Lotion', sku: 'PC-ML-150', category: 'Personal Care', unit: 'bottle', cost_price: 3.50, selling_price: 8.00, low_stock_threshold: 4 },
      { name: 'Pocket Hand Sanitizer', sku: 'PC-HS-PKT', category: 'Personal Care', unit: 'piece', cost_price: 0.40, selling_price: 1.20, low_stock_threshold: 15 },
      { name: 'Extension Cable 3m', sku: 'ELE-EC-3M', category: 'Electronics', unit: 'piece', cost_price: 4.00, selling_price: 9.00, low_stock_threshold: 5 },
      { name: 'Alkaline AA Batteries', sku: 'ELE-BT-AA', category: 'Electronics', unit: 'pack', cost_price: 1.80, selling_price: 4.50, low_stock_threshold: 12 },
      { name: 'USB-C Charging Cable', sku: 'ELE-USBC-1', category: 'Electronics', unit: 'piece', cost_price: 2.20, selling_price: 6.00, low_stock_threshold: 5 },
      { name: 'LED Desk Lamp', sku: 'ELE-LD-LMP', category: 'Electronics', unit: 'piece', cost_price: 12.00, selling_price: 25.00, low_stock_threshold: 3 },
      { name: 'HDMI Cable 1.5m', sku: 'ELE-HDMI-15', category: 'Electronics', unit: 'piece', cost_price: 1.50, selling_price: 4.00, low_stock_threshold: 4 }
    ];

    const productInsert = db.prepare(`
      INSERT INTO products (name, sku, category, unit, cost_price, selling_price, current_stock_quantity, low_stock_threshold, created_at, updated_at)
      VALUES (@name, @sku, @category, @unit, @cost_price, @selling_price, 0, @low_stock_threshold, datetime('now', '-21 days'), datetime('now', '-21 days'))
    `);

    const productIds = {};
    for (const p of productsData) {
      const info = productInsert.run(p);
      productIds[p.sku] = info.lastInsertRowid;
    }

    // 3. Seed Customers
    const customersData = [
      { name: 'John Doe', phone: '(555) 010-1234', address: '12 Main St, Cityville', running_balance: 0 },
      { name: 'Jane Smith', phone: '(555) 010-5678', address: '456 Oak Rd, Metroville', running_balance: 0 },
      { name: 'Bob Johnson', phone: '(555) 010-9012', address: '789 Pine Ave, Greenfield', running_balance: 0 },
      { name: 'Sarah Davis', phone: '(555) 010-3456', address: '321 Maple Dr, Lakeshore', running_balance: 0 }
    ];

    const customerInsert = db.prepare(`
      INSERT INTO customers (name, phone, address, running_balance)
      VALUES (@name, @phone, @address, @running_balance)
    `);

    const customerIds = [];
    for (const c of customersData) {
      const info = customerInsert.run(c);
      customerIds.push(info.lastInsertRowid);
    }

    // 4. Initial Stock-In (Purchase) for all products - 20 days ago
    const initialStocks = {
      'OFF-NB-A5': 80,
      'OFF-ST-PR': 20,
      'OFF-PN-BL': 150,
      'OFF-CL-100': 60,
      'BEV-WT-500': 200,
      'BEV-AJ-ORG': 50,
      'BEV-PC-SLT': 100,
      'PC-HS-250': 40,
      'PC-ML-150': 20,
      'PC-HS-PKT': 120,
      'ELE-EC-3M': 30,
      'ELE-BT-AA': 100,
      'ELE-USBC-1': 15,
      'ELE-LD-LMP': 15,
      'ELE-HDMI-15': 25
    };

    const stockMovementInsert = db.prepare(`
      INSERT INTO stock_movements (product_id, type, quantity, reason, date, note)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const updateProductStock = db.prepare(`
      UPDATE products SET current_stock_quantity = current_stock_quantity + ? WHERE id = ?
    `);

    const date20DaysAgo = new Date();
    date20DaysAgo.setDate(date20DaysAgo.getDate() - 20);
    const date20DaysAgoStr = date20DaysAgo.toISOString().split('T')[0];

    for (const [sku, qty] of Object.entries(initialStocks)) {
      const pId = productIds[sku];
      stockMovementInsert.run(pId, 'IN', qty, 'purchase', date20DaysAgoStr, 'Initial stock purchase');
      updateProductStock.run(qty, pId);
    }

    // 5. Seed Invoices and update stock/customer balances
    // Let's create about 8 historical invoices spanning the last 18 days
    const invoicesData = [
      {
        invoice_number: 'INV-00001',
        customer_id: customerIds[0], // John Doe
        daysAgo: 18,
        status: 'PAID',
        items: [
          { sku: 'OFF-NB-A5', qty: 5 },
          { sku: 'OFF-PN-BL', qty: 2 },
          { sku: 'BEV-WT-500', qty: 10 }
        ],
        discount: 2.00,
        taxPercent: 5,
        amount_paid: 24.15 // Exact amount paid (subtotal: 15+4+10 = 29. Discount 2. subtotal = 27. tax 5% = 1.35. total = 28.35. Paid: wait, let's calculate exact below)
      },
      {
        invoice_number: 'INV-00002',
        customer_id: customerIds[1], // Jane Smith
        daysAgo: 15,
        status: 'UNPAID',
        items: [
          { sku: 'OFF-ST-PR', qty: 1 },
          { sku: 'ELE-EC-3M', qty: 2 }
        ],
        discount: 0,
        taxPercent: 8,
        amount_paid: 0
      },
      {
        invoice_number: 'INV-00003',
        customer_id: null, // Walk-in Cash Sale
        daysAgo: 12,
        status: 'PAID',
        items: [
          { sku: 'BEV-PC-SLT', qty: 5 },
          { sku: 'BEV-AJ-ORG', qty: 4 },
          { sku: 'PC-HS-PKT', qty: 10 }
        ],
        discount: 1.00,
        taxPercent: 5,
        amount_paid: null // Paid fully
      },
      {
        invoice_number: 'INV-00004',
        customer_id: customerIds[2], // Bob Johnson
        daysAgo: 9,
        status: 'PARTIAL',
        items: [
          { sku: 'ELE-LD-LMP', qty: 1 },
          { sku: 'ELE-BT-AA', qty: 4 }
        ],
        discount: 5.00,
        taxPercent: 10,
        amount_paid: 20.00
      },
      {
        invoice_number: 'INV-00005',
        customer_id: customerIds[0], // John Doe
        daysAgo: 7,
        status: 'PAID',
        items: [
          { sku: 'PC-HS-250', qty: 3 },
          { sku: 'PC-ML-150', qty: 2 }
        ],
        discount: 0,
        taxPercent: 5,
        amount_paid: 26.25
      },
      {
        invoice_number: 'INV-00006',
        customer_id: customerIds[3], // Sarah Davis
        daysAgo: 5,
        status: 'UNPAID',
        items: [
          { sku: 'ELE-USBC-1', qty: 10 }, // This will drop stock to 5
          { sku: 'ELE-HDMI-15', qty: 3 }
        ],
        discount: 0,
        taxPercent: 5,
        amount_paid: 0
      },
      {
        invoice_number: 'INV-00007',
        customer_id: null, // Walk-in
        daysAgo: 3,
        status: 'PAID',
        items: [
          { sku: 'OFF-CL-100', qty: 2 },
          { sku: 'BEV-WT-500', qty: 20 },
          { sku: 'BEV-PC-SLT', qty: 10 }
        ],
        discount: 2.00,
        taxPercent: 5,
        amount_paid: null
      },
      {
        invoice_number: 'INV-00008',
        customer_id: customerIds[1], // Jane Smith
        daysAgo: 1,
        status: 'PARTIAL',
        items: [
          { sku: 'ELE-USBC-1', qty: 2 }, // Drops stock from 5 to 3 (below low stock threshold of 5!)
          { sku: 'PC-ML-150', qty: 1 },
          { sku: 'OFF-NB-A5', qty: 3 }
        ],
        discount: 0,
        taxPercent: 5,
        amount_paid: 10.00
      }
    ];

    const invoiceInsert = db.prepare(`
      INSERT INTO invoices (invoice_number, customer_id, date, status, subtotal, discount, tax, total, amount_paid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const lineItemInsert = db.prepare(`
      INSERT INTO invoice_line_items (invoice_id, product_id, quantity, unit_price_at_sale, line_total)
      VALUES (?, ?, ?, ?, ?)
    `);

    const decrementStock = db.prepare(`
      UPDATE products SET current_stock_quantity = current_stock_quantity - ? WHERE id = ?
    `);

    const adjustCustomerBalance = db.prepare(`
      UPDATE customers SET running_balance = running_balance + ? WHERE id = ?
    `);

    const selectProductPrices = db.prepare(`
      SELECT id, selling_price FROM products WHERE sku = ?
    `);

    for (const inv of invoicesData) {
      const invDate = new Date();
      invDate.setDate(invDate.getDate() - inv.daysAgo);
      const invDateStr = invDate.toISOString().split('T')[0];

      let subtotal = 0;
      const resolvedItems = inv.items.map(item => {
        const prod = selectProductPrices.get(item.sku);
        const totalLine = prod.selling_price * item.qty;
        subtotal += totalLine;
        return {
          id: prod.id,
          qty: item.qty,
          price: prod.selling_price,
          total: totalLine
        };
      });

      const tax = parseFloat(((subtotal - inv.discount) * (inv.taxPercent / 100)).toFixed(2));
      const total = parseFloat((subtotal - inv.discount + tax).toFixed(2));
      
      let amountPaid = inv.amount_paid;
      if (amountPaid === null) {
        amountPaid = total;
      }
      
      const unpaid = parseFloat((total - amountPaid).toFixed(2));

      // Determine correct status based on payment
      let status = inv.status;
      if (amountPaid === 0) {
        status = 'UNPAID';
      } else if (unpaid > 0) {
        status = 'PARTIAL';
      } else {
        status = 'PAID';
      }

      // Insert invoice
      const invInfo = invoiceInsert.run(
        inv.invoice_number,
        inv.customer_id,
        invDateStr,
        status,
        subtotal,
        inv.discount,
        tax,
        total,
        amountPaid
      );
      const invId = invInfo.lastInsertRowid;

      // Insert line items, decrement stock, insert stock OUT movement
      for (const rItem of resolvedItems) {
        lineItemInsert.run(invId, rItem.id, rItem.qty, rItem.price, rItem.total);
        decrementStock.run(rItem.qty, rItem.id);
        stockMovementInsert.run(
          rItem.id,
          'OUT',
          rItem.qty,
          'sale',
          invDateStr,
          `Invoice ${inv.invoice_number} sale`
        );
      }

      // If customer is selected, update their running balance with unpaid amount
      if (inv.customer_id && unpaid > 0) {
        adjustCustomerBalance.run(unpaid, inv.customer_id);
      }
    }

    // Add some random manual adjustments and stock-ins for realistic audit trail
    // Let's add manual adjustment: damage for Premium Stapler
    const staplerId = productIds['OFF-ST-PR'];
    stockMovementInsert.run(staplerId, 'ADJUSTMENT', -1, 'damage', date20DaysAgoStr, 'Damaged in transit, discarded.');
    decrementStock.run(1, staplerId);

    // Let's add standard Stock-In: purchase more AA batteries 5 days ago
    const date5DaysAgo = new Date();
    date5DaysAgo.setDate(date5DaysAgo.getDate() - 5);
    const date5DaysAgoStr = date5DaysAgo.toISOString().split('T')[0];
    const batteryId = productIds['ELE-BT-AA'];
    stockMovementInsert.run(batteryId, 'IN', 50, 'purchase', date5DaysAgoStr, 'Restock delivery from supplier');
    updateProductStock.run(50, batteryId);

  });
  executeSeed();

  console.log('Database seeded successfully!');
}

seed();
module.exports = seed;
