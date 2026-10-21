import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeCart, stockFor, totals, validateCoupon } from '../src/lib/commerce';
import { catalogue } from '../src/lib/catalogue-service';
describe('cart integrity and pricing', () => {
  it('calculates unit prices, quantities, shipping and capped discounts', () => {
    const cart = [
      { productId: 'legacy-jersey', size: 'M', quantity: 2 },
      { productId: 'velocity-pro', size: '9', quantity: 1 },
    ];
    assert.deepEqual(totals(cart), { subtotal: 26497, shipping: 0, discount: 0, total: 26497 });
    assert.deepEqual(totals(cart, 'ZEUS10'), {
      subtotal: 26497,
      shipping: 0,
      discount: 1500,
      total: 24997,
    });
    assert.deepEqual(totals([]), { subtotal: 0, shipping: 0, discount: 0, total: 0 });
    assert.deepEqual(totals([{ productId: 'classic-cap', size: 'One size', quantity: 1 }]), {
      subtotal: 1999,
      shipping: 199,
      discount: 0,
      total: 2198,
    });
  });
  it('rejects unknown, unavailable and invalid persisted items, merges duplicates and caps stock', () => {
    assert.deepEqual(
      sanitizeCart([
        null,
        { productId: 'missing', size: 'M', quantity: 1 },
        { productId: 'legacy-jersey', size: 'XXL', quantity: 1 },
        { productId: 'legacy-jersey', size: 'M', quantity: -2 },
        { productId: 'legacy-jersey', size: 'M', quantity: 3 },
        { productId: 'legacy-jersey', size: 'M', quantity: 3 },
        { productId: 'legacy-jersey', size: 'XL', quantity: 9 },
      ]),
      [
        { productId: 'legacy-jersey', size: 'M', quantity: 5 },
        { productId: 'legacy-jersey', size: 'XL', quantity: 2 },
      ],
    );
    assert.deepEqual(sanitizeCart({ corrupt: true }), []);
    assert.equal(stockFor('legacy-jersey', 'XXL'), 0);
  });
  it('validates coupons and removes eligibility when subtotal falls below threshold', () => {
    assert.equal(validateCoupon(' zeus10 ', 8999), null);
    assert.ok(validateCoupon('INVALID', 8999));
    assert.ok(validateCoupon('ZEUS10', 4999));
    assert.equal(
      totals([{ productId: 'frame-01', size: 'One size', quantity: 1 }], 'ZEUS10').discount,
      0,
    );
  });
});
describe('catalogue adapter', () => {
  it('combines case-insensitive search, category and collection filters', () => {
    assert.equal(catalogue.list({ query: '  LEGACY ', category: 'Jerseys' }).length, 1);
    assert.equal(catalogue.list({ query: 'legacy', category: 'Footwear' }).length, 0);
    assert.ok(catalogue.list({ collection: 'urban' }).every((p) => p.collection === 'urban'));
    assert.equal(catalogue.get('non-existent'), undefined);
  });
});
