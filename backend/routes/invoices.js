const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { authenticateToken } = require('./auth');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

// GET invoices list - with filters
router.get('/', authenticateToken, (req, res) => {
  const { startDate, endDate, status, customer_id, search } = req.query;
  try {
    let query = `
      SELECT i.*, c.name as customer_name, c.phone as customer_phone
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (startDate) {
      query += ' AND i.date >= ?';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND i.date <= ?';
      params.push(endDate);
    }
    if (status) {
      query += ' AND i.status = ?';
      params.push(status);
    }
    if (customer_id) {
      query += ' AND i.customer_id = ?';
      params.push(customer_id);
    }
    if (search) {
      query += ' AND (i.invoice_number LIKE ? OR c.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY i.id DESC';
    const invoices = db.prepare(query).all(params);
    return res.json(invoices);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// GET single invoice details
router.get('/:id', authenticateToken, (req, res) => {
  const invoiceId = req.params.id;
  try {
    const invoice = db.prepare(`
      SELECT i.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.id = ?
    `).get(invoiceId);

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const items = db.prepare(`
      SELECT li.*, p.name as product_name, p.sku as product_sku, p.unit as product_unit
      FROM invoice_line_items li
      JOIN products p ON li.product_id = p.id
      WHERE li.invoice_id = ?
    `).all(invoiceId);

    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();

    return res.json({ invoice, items, settings });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// POST create invoice
router.post('/', authenticateToken, (req, res) => {
  const { customer_id, date, discount, tax_percent, amount_paid, items } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ message: 'At least one line item is required' });
  }

  try {
    let invoiceId;
    let finalInvoiceNumber;

    db.transaction(() => {
      // 1. Generate sequential invoice number
      const lastInvoice = db.prepare('SELECT invoice_number FROM invoices ORDER BY id DESC LIMIT 1').get();
      let nextSeq = 1;
      if (lastInvoice) {
        const match = lastInvoice.invoice_number.match(/INV-(\d+)/);
        if (match) {
          nextSeq = parseInt(match[1]) + 1;
        }
      }
      finalInvoiceNumber = `INV-${String(nextSeq).padStart(5, '0')}`;

      // 2. Validate stock and calculate totals
      let subtotal = 0;
      const lineItemsToInsert = [];

      for (const item of items) {
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
        if (!product) {
          throw new Error(`Product with ID ${item.product_id} not found`);
        }

        const qty = parseFloat(item.quantity);
        if (qty <= 0) {
          throw new Error(`Quantity for product "${product.name}" must be greater than zero`);
        }

        if (product.current_stock_quantity < qty) {
          throw new Error(`Insufficient stock for "${product.name}". Available: ${product.current_stock_quantity}, Requested: ${qty}`);
        }

        const unitPrice = parseFloat(item.unit_price || product.selling_price);
        const lineTotal = parseFloat((qty * unitPrice).toFixed(2));
        subtotal += lineTotal;

        lineItemsToInsert.push({
          product_id: product.id,
          product_name: product.name,
          quantity: qty,
          unit_price: unitPrice,
          line_total: lineTotal
        });
      }

      const discVal = parseFloat(discount || 0);
      const taxRate = parseFloat(tax_percent || 0);
      const taxVal = parseFloat(((subtotal - discVal) * (taxRate / 100)).toFixed(2));
      const totalVal = parseFloat((subtotal - discVal + taxVal).toFixed(2));
      const paidVal = parseFloat(amount_paid || 0);
      const unpaidVal = parseFloat((totalVal - paidVal).toFixed(2));

      // Determine Status
      let status = 'PAID';
      if (paidVal === 0) {
        status = 'UNPAID';
      } else if (unpaidVal > 0) {
        status = 'PARTIAL';
      }

      const invoiceDate = date || new Date().toISOString().split('T')[0];

      // 3. Insert Invoice
      const info = db.prepare(`
        INSERT INTO invoices (invoice_number, customer_id, date, status, subtotal, discount, tax, total, amount_paid)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        finalInvoiceNumber,
        customer_id || null,
        invoiceDate,
        status,
        subtotal,
        discVal,
        taxVal,
        totalVal,
        paidVal
      );
      invoiceId = info.lastInsertRowid;

      // 4. Insert items, update stock and stock_movements
      for (const li of lineItemsToInsert) {
        // Line item
        db.prepare(`
          INSERT INTO invoice_line_items (invoice_id, product_id, quantity, unit_price_at_sale, line_total)
          VALUES (?, ?, ?, ?, ?)
        `).run(invoiceId, li.product_id, li.quantity, li.unit_price, li.line_total);

        // Update product stock quantity
        db.prepare('UPDATE products SET current_stock_quantity = current_stock_quantity - ? WHERE id = ?')
          .run(li.quantity, li.product_id);

        // Record stock movement (OUT)
        db.prepare(`
          INSERT INTO stock_movements (product_id, type, quantity, reason, date, note)
          VALUES (?, 'OUT', ?, 'sale', ?, ?)
        `).run(li.product_id, li.quantity, invoiceDate, `Sale (Invoice ${finalInvoiceNumber})`);
      }

      // 5. Update customer running balance if customer is selected and there's unpaid balance
      if (customer_id && unpaidVal > 0) {
        db.prepare('UPDATE customers SET running_balance = running_balance + ? WHERE id = ?')
          .run(unpaidVal, customer_id);
      }
    })();

    const newInvoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
    return res.status(201).json(newInvoice);
  } catch (error) {
    return res.status(error.message.includes('Insufficient stock') ? 400 : 500).json({ message: error.message });
  }
});

// PUT update invoice payment (amount paid, which changes status)
router.put('/:id', authenticateToken, (req, res) => {
  const invoiceId = req.params.id;
  const { amount_paid } = req.body;

  if (amount_paid === undefined || parseFloat(amount_paid) < 0) {
    return res.status(400).json({ message: 'Amount paid must be a valid number >= 0' });
  }

  try {
    db.transaction(() => {
      const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
      if (!invoice) {
        throw new Error('Invoice not found');
      }

      const newPaid = parseFloat(amount_paid);
      if (newPaid > invoice.total) {
        throw new Error(`Amount paid (${newPaid}) cannot exceed invoice total (${invoice.total})`);
      }

      const oldUnpaid = parseFloat((invoice.total - invoice.amount_paid).toFixed(2));
      const newUnpaid = parseFloat((invoice.total - newPaid).toFixed(2));
      const unpaidDiff = parseFloat((newUnpaid - oldUnpaid).toFixed(2));

      // Determine new status
      let newStatus = 'PAID';
      if (newPaid === 0) {
        newStatus = 'UNPAID';
      } else if (newUnpaid > 0) {
        newStatus = 'PARTIAL';
      }

      // Update invoice
      db.prepare('UPDATE invoices SET amount_paid = ?, status = ? WHERE id = ?')
        .run(newPaid, newStatus, invoiceId);

      // Update customer running balance if customer is linked
      if (invoice.customer_id && unpaidDiff !== 0) {
        db.prepare('UPDATE customers SET running_balance = running_balance + ? WHERE id = ?')
          .run(unpaidDiff, invoice.customer_id);
      }
    })();

    const updated = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
    return res.json(updated);
  } catch (error) {
    const code = error.message === 'Invoice not found' ? 404 : (error.message.includes('cannot exceed') ? 400 : 500);
    return res.status(code).json({ message: error.message });
  }
});

// GET generate PDF
router.get('/:id/pdf', authenticateToken, async (req, res) => {
  const invoiceId = req.params.id;
  try {
    const invoice = db.prepare(`
      SELECT i.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.id = ?
    `).get(invoiceId);

    if (!invoice) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const items = db.prepare(`
      SELECT li.*, p.name as product_name, p.sku as product_sku, p.unit as product_unit
      FROM invoice_line_items li
      JOIN products p ON li.product_id = p.id
      WHERE li.invoice_id = ?
    `).all(invoiceId);

    const settings = db.prepare('SELECT * FROM settings WHERE id = 1').get();

    // Create a new PDF document using pdf-lib
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]);
    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const currency = settings.currency_symbol || '$';

    let currentY = 750;
    
    // Helper function to write text
    const writeText = (text, options = {}) => {
      const { size = 10, font = helvetica, color = rgb(0.1, 0.1, 0.1), x = 50, yOffset = 15, alignRight = false } = options;
      let drawX = x;
      if (alignRight) {
        const width = font.widthOfTextAtSize(text, size);
        drawX = 550 - width;
      }
      page.drawText(String(text), {
        x: drawX,
        y: currentY,
        size,
        font,
        color
      });
      if (options.newline !== false) {
        currentY -= yOffset;
      }
    };

    // Draw Header (Business Details)
    writeText(settings.business_name, { size: 24, font: helveticaBold, color: rgb(0.2, 0.25, 0.6), yOffset: 25 });
    writeText(settings.address, { size: 10, color: rgb(0.4, 0.4, 0.4) });
    writeText(`Phone: ${settings.phone}`, { size: 10, color: rgb(0.4, 0.4, 0.4), yOffset: 30 });

    // Header Separator
    page.drawLine({
      start: { x: 50, y: currentY + 10 },
      end: { x: 550, y: currentY + 10 },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8)
    });

    // Invoice Metadata (Invoice Number, Date, Status)
    const originalY = currentY;
    writeText('INVOICE TO:', { size: 10, font: helveticaBold, color: rgb(0.3, 0.3, 0.3), newline: false });
    
    currentY = originalY;
    writeText(`INVOICE: ${invoice.invoice_number}`, { size: 12, font: helveticaBold, alignRight: true });
    writeText(`Date: ${invoice.date}`, { size: 10, alignRight: true });
    writeText(`Status: ${invoice.status}`, { size: 10, font: helveticaBold, color: invoice.status === 'PAID' ? rgb(0.1, 0.5, 0.1) : (invoice.status === 'UNPAID' ? rgb(0.7, 0.1, 0.1) : rgb(0.7, 0.5, 0.1)), alignRight: true });

    // Customer Info (under INVOICE TO)
    currentY = originalY - 15;
    if (invoice.customer_name) {
      writeText(invoice.customer_name, { size: 12, font: helveticaBold });
      writeText(`Phone: ${invoice.customer_phone}`, { size: 10 });
      if (invoice.customer_address) {
        writeText(`Address: ${invoice.customer_address}`, { size: 10 });
      }
    } else {
      writeText('Walk-in Customer / Cash Sale', { size: 12, font: helveticaBold });
    }

    // Set Y after metadata and customer details
    currentY = Math.min(currentY, originalY - 60) - 20;

    // Table Header
    page.drawRectangle({
      x: 50,
      y: currentY - 5,
      width: 500,
      height: 20,
      color: rgb(0.92, 0.94, 0.98)
    });

    const colSKU = 55;
    const colName = 150;
    const colQty = 340;
    const colPrice = 430;
    const colTotal = 500;

    writeText('SKU/Code', { size: 9, font: helveticaBold, x: colSKU, newline: false });
    writeText('Item Name', { size: 9, font: helveticaBold, x: colName, newline: false });
    writeText('Qty/Unit', { size: 9, font: helveticaBold, x: colQty, newline: false });
    writeText('Unit Price', { size: 9, font: helveticaBold, x: colPrice, newline: false });
    writeText('Total', { size: 9, font: helveticaBold, x: colTotal, alignRight: true });
    currentY -= 20;

    // Table Body
    for (const item of items) {
      // Check if page overflow (very basic check)
      if (currentY < 120) {
        // Add new page if necessary
        // For simplicity in standard invoices, they are 1 page.
      }

      writeText(item.product_sku, { size: 9, x: colSKU, newline: false });
      writeText(item.product_name, { size: 9, x: colName, newline: false });
      writeText(`${item.quantity} ${item.product_unit || 'pcs'}`, { size: 9, x: colQty, newline: false });
      writeText(`${currency}${item.unit_price_at_sale.toFixed(2)}`, { size: 9, x: colPrice, newline: false });
      writeText(`${currency}${item.line_total.toFixed(2)}`, { size: 9, x: colTotal, alignRight: true });
      currentY -= 18;

      // Draw subtle row separator line
      page.drawLine({
        start: { x: 50, y: currentY + 10 },
        end: { x: 550, y: currentY + 10 },
        thickness: 0.5,
        color: rgb(0.9, 0.9, 0.9)
      });
    }

    currentY -= 10;

    // Draw Totals section
    const rightAlignX = 420;
    writeText('Subtotal:', { size: 10, x: rightAlignX, newline: false });
    writeText(`${currency}${invoice.subtotal.toFixed(2)}`, { size: 10, x: colTotal, alignRight: true });

    if (invoice.discount > 0) {
      writeText('Discount:', { size: 10, x: rightAlignX, newline: false });
      writeText(`-${currency}${invoice.discount.toFixed(2)}`, { size: 10, x: colTotal, alignRight: true });
    }

    if (invoice.tax > 0) {
      writeText('Tax:', { size: 10, x: rightAlignX, newline: false });
      writeText(`${currency}${invoice.tax.toFixed(2)}`, { size: 10, x: colTotal, alignRight: true });
    }

    writeText('Grand Total:', { size: 11, font: helveticaBold, x: rightAlignX, newline: false });
    writeText(`${currency}${invoice.total.toFixed(2)}`, { size: 11, font: helveticaBold, x: colTotal, alignRight: true });

    writeText('Amount Paid:', { size: 10, x: rightAlignX, newline: false });
    writeText(`${currency}${invoice.amount_paid.toFixed(2)}`, { size: 10, x: colTotal, alignRight: true });

    const balanceDue = invoice.total - invoice.amount_paid;
    writeText('Balance Due:', { size: 10, font: helveticaBold, x: rightAlignX, color: balanceDue > 0 ? rgb(0.7, 0.1, 0.1) : rgb(0.1, 0.1, 0.1), newline: false });
    writeText(`${currency}${balanceDue.toFixed(2)}`, { size: 10, font: helveticaBold, x: colTotal, color: balanceDue > 0 ? rgb(0.7, 0.1, 0.1) : rgb(0.1, 0.1, 0.1), alignRight: true });

    // Draw Footer Note at the bottom of the page
    page.drawLine({
      start: { x: 50, y: 80 },
      end: { x: 550, y: 80 },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8)
    });

    page.drawText(settings.invoice_footer_note, {
      x: 50,
      y: 60,
      size: 9,
      font: helvetica,
      color: rgb(0.5, 0.5, 0.5)
    });

    // Serialize the PDF to bytes
    const pdfBytes = await pdfDoc.save();

    res.contentType('application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${invoice.invoice_number}.pdf"`);
    return res.send(Buffer.from(pdfBytes));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
