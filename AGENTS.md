# ShopLedger

## Stack
- Node.js CommonJS server using Express and body-parser (`server.js`).
- Browser UI: HTML, CSS, and JavaScript in `public/`.
- Persistent application data is JSON in `data/db.json`, accessed through `lib/store.js`.

## Module map
### `routes/`
- `routes/products.js` — serves product and active coupon lists.
- `routes/orders.js` — lists, retrieves, places, and cancels orders.
- `routes/customers.js` — lists customers and settlements; records Khata settlements.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.

### `lib/`
- `lib/coupons.js` — normalizes, validates, and calculates coupon discounts.
- `lib/dates.js` — formats today's date, normalizes date keys, and derives fiscal years.
- `lib/inventory.js` — finds products, checks stock, reserves/releases stock, and summarizes inventory.
- `lib/invoice.js` — calculates invoice figures and renders printable invoice HTML.
- `lib/ledger.js` — customer balances, Khata order charges/reversals, and settlements.
- `lib/orders.js` — creates, finds, cancels, and filters orders.
- `lib/pricing.js` — subtotal, coupon discount, and tax-inclusive order totals.
- `lib/reports.js` — dashboard summary and reconciliation of stored order figures against invoice figures.
- `lib/store.js` — reads/writes `data/db.json` and appends audit entries.
- `lib/tax.js` — resolves GST rates from item GST/HSN and splits tax into CGST/SGST.

## Commands
- Start the app: `npm start` (runs `node server.js`; defaults to port 3000 unless `PORT` is set).
- Run tests: `node --test` (Node's built-in test runner).

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Invoice total and GST breakdown do not match what the customer was billed. Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
