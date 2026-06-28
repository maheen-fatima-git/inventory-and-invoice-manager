# Inventory & Invoicing Manager

A premium, generic, and fully configurable web application for small businesses to manage physical inventory and issue invoices. This application is industry-neutral and can be completely reconfigured for any retail, stationery, hardware, electronics, pharmacy, grocery, bakery, or service-with-supplies business directly via the in-app settings with **zero code changes**.

---

## Technical Stack
- **Frontend**: React (Vite) + Tailwind CSS + Lucide Icons + Recharts
- **Backend**: Node.js + Express (REST API)
- **Database**: SQLite (managed via `better-sqlite3` file-based database)
- **PDF Export**: Pure JS server-side PDF generation using `pdf-lib`

---

## Core Features
1. **Settings Module**: Full control over business name, currency symbol, address, contact phone, and custom invoice footer notes. Changing these updates the entire application (including active calculations and exported PDFs) in real-time.
2. **Inventory Management**:
   - Searchable, category-filtered product list with visual low-stock indicator badges.
   - Autocomplete-assisted product creation (utilizing existing categories/units in your database, while remaining completely free-text).
   - "Stock In" replenishment action.
   - Audited "Stock Adjustments" for damages, theft, loss, or corrections with reason codes and explanations.
   - Comprehensive timeline audit trail (stock history log) per product.
3. **Invoicing Engine**:
   - Interactive transaction builder to add multiple line items, search products, override prices, and adjust quantities.
   - Auto-calculates subtotal, custom currency discounts, tax percentages, grand totals, and payment balances.
   - Dynamic customer ledger linking invoices and keeping customer running balances automatically updated inside SQLite transactions.
   - Integrated client-side PDF export pulling live configurations from Settings.
4. **Insightful Dashboard**:
   - Financial summaries for Today, This Week, and This Month.
   - High-fidelity 30-day interactive revenue Area Chart.
   - Top 5 best-selling products by quantity and revenue.
   - Current total inventory asset value (calculated from live stock quantity × cost price).
   - Low-stock warning alert panel.
   - Total outstanding receivables sum.

---

## Setup & Running Guide

### 1. Prerequisites
Ensure you have **Node.js (v18 or higher)** installed on your machine.

### 2. Environment Configuration
Create a `.env` file in the `backend/` directory. You can copy the template from the project root:
```bash
cp .env.example backend/.env
```
Inside `backend/.env`, you can customize the hardcoded admin login credentials:
```env
PORT=5000
ADMIN_USERNAME=admin
ADMIN_PASSWORD=adminpassword
JWT_SECRET=supersecretjwtkeychangeinprod
DATABASE_PATH=./db/inventory.db
```

### 3. Installation
Install dependencies for both the backend and frontend.

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 4. Database Seeding (Required for Demo)
To seed the database with a pre-populated list of general-store products (e.g., notebooks, batteries, chargers, hand soap), sample customers, and three weeks of backdated sales history:
```bash
cd ../backend
npm run seed
```

### 5. Running the Application
The application can be run in two modes:

#### Option A: Single-Server Deployment (Recommended for Local Use)
Vite can compile the frontend directly, and the Express backend will serve both the API and the React frontend on a single port (`http://localhost:5000`):
```bash
# 1. Compile the React frontend
cd frontend
npm run build

# 2. Run the backend server
cd ../backend
npm run start
```
Now open your browser and navigate to: **[http://localhost:5000](http://localhost:5000)**

#### Option B: Separate Development Servers
You can run the frontend Vite dev server and Express server concurrently:
```bash
# Terminal 1: Start Express backend
cd backend
npm run dev

# Terminal 2: Start Vite frontend dev server
cd frontend
npm run dev
```

---

## Intended Business Workflow
To prepare this application for a real business:
1. Log in with the administrator credentials (default: `admin` / `adminpassword`).
2. Head to the **Settings** page and enter your actual Business Name, address, phone, currency symbol, and invoice note. Saving this instantly propagates your branding onto all headers, metrics, and PDFs.
3. Go to the **Inventory** module and remove/edit the placeholder seed items, adding your real inventory items with custom SKUs, pricing structure, and low-stock thresholds.
4. Begin registering your **Customers** and issuing invoices in the **Invoicing** flow.

---

## Future Enhancements (Out of Scope)
The following features are explicitly out of scope for this version but make excellent future additions:
- **Multi-user Roles & Permissions**: Multi-tier access for cashiers, inventory managers, and administrators.
- **Multi-store / Multi-branch Syncing**: Real-time cross-location inventory reconciliation.
- **Payment Gateway Integration**: Direct Stripe, PayPal, or card terminal integrations for automatic transaction settlement.
- **Direct Communication Integrations**: Automatic email or SMS notifications for invoice receipts or payment reminders.
- **Hardware Integrations**: Direct interface hooks for physical barcode scanners and thermal receipt printers.
