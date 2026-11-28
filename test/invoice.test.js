'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, hsn, gstRate, qty = 1) {
  return {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    sku: name.toUpperCase().replace(/\s+/g, '-'),
    price,
    qty,
    hsn,
    gstRate
  };
}

function assertCurrentFigures(order, expectedInvoice, expectedPricing) {
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceFigures, expectedInvoice);
  assert.deepEqual(
    {
      subtotal: billedFigures.subtotal,
      discount: billedFigures.discount,
      tax: billedFigures.tax,
      cgst: billedFigures.cgst,
      sgst: billedFigures.sgst,
      total: billedFigures.total
    },
    expectedPricing
  );
}

test('CURRENT BEHAVIOUR: #1001 invoice figures for 5% and 12% items without a coupon', () => {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      item('Rice', 640, '1006', 5),
      item('Ghee', 200, '0405', 12)
    ]
  };

  assertCurrentFigures(order, {
    subtotal: 840,
    discount: 0,
    tax: 56,
    cgst: 28,
    sgst: 28,
    total: 896,
    rows: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 32 },
      { name: 'Ghee', sku: 'GHEE', hsn: '0405', qty: 1, price: 200, gstPercent: 12, line: 200, lineTax: 24 }
    ]
  }, {
    subtotal: 840,
    discount: 0,
    tax: 56,
    cgst: 28,
    sgst: 28,
    total: 896
  });
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before GST', () => {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [item('Rice', 1000, '1006', 5)]
  };

  assertCurrentFigures(order, {
    subtotal: 1000,
    discount: 100,
    tax: 45,
    cgst: 22.5,
    sgst: 22.5,
    total: 945,
    rows: [
      { name: 'Rice', sku: 'RICE', hsn: '1006', qty: 1, price: 1000, gstPercent: 5, line: 1000, lineTax: 45 }
    ]
  }, {
    subtotal: 1000,
    discount: 100,
    tax: 45,
    cgst: 22.5,
    sgst: 22.5,
    total: 945
  });
});

test('CURRENT BEHAVIOUR: #1004 invoice applies SAVE10 cap before GST on ₹2,240', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [item('Coffee', 2240, '0901', 18)]
  };

  assertCurrentFigures(order, {
    subtotal: 2240,
    discount: 150,
    tax: 376.2,
    cgst: 188.1,
    sgst: 188.1,
    total: 2466.2,
    rows: [
      { name: 'Coffee', sku: 'COFFEE', hsn: '0901', qty: 1, price: 2240, gstPercent: 18, line: 2240, lineTax: 376.2 }
    ]
  }, {
    subtotal: 2240,
    discount: 150,
    tax: 376.2,
    cgst: 188.1,
    sgst: 188.1,
    total: 2466.2
  });
});

test('CURRENT BEHAVIOUR: #1008 all-18% invoice figures without a coupon', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      item('Tea', 100, '0902', 18),
      item('Syrup', 50, '2106', 18)
    ]
  };

  assertCurrentFigures(order, {
    subtotal: 150,
    discount: 0,
    tax: 27,
    cgst: 13.5,
    sgst: 13.5,
    total: 177,
    rows: [
      { name: 'Tea', sku: 'TEA', hsn: '0902', qty: 1, price: 100, gstPercent: 18, line: 100, lineTax: 18 },
      { name: 'Syrup', sku: 'SYRUP', hsn: '2106', qty: 1, price: 50, gstPercent: 18, line: 50, lineTax: 9 }
    ]
  }, {
    subtotal: 150,
    discount: 0,
    tax: 27,
    cgst: 13.5,
    sgst: 13.5,
    total: 177
  });
});

test('INVOICE MATCHES CHECKOUT: capped SAVE10 is allocated before 5% and 12% GST', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      item('Rice', 1240, '1006', 5),
      item('Spices', 1000, '0904', 12)
    ]
  };
  const checkout = pricing.computeTotals(order.items, order.coupon);
  const invoiceFigures = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total
    },
    { subtotal: 2240, discount: 150, tax: 169.81, cgst: 84.91, sgst: 84.9, total: 2259.81 }
  );
  assert.deepEqual(
    {
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total
    },
    {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total
    }
  );
  assert.deepEqual(
    invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })),
    checkout.lines.map(({ gstPercent, tax }) => ({ gstPercent, lineTax: tax }))
  );
});
