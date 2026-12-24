import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Minus, Trash2, ShoppingBag, ReceiptText, Clock3, UserRound, CreditCard, Banknote, Smartphone, Utensils, ChevronDown, X, CheckCircle2, Printer, RotateCcw } from 'lucide-react';
import { posApi } from '../../lib/api';
import type { CartLine, Category, MenuItem, PaymentMethod } from '../../types/pos';

const money = (n: number) => `रु ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function PosPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>('cash');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [table, setTable] = useState('Takeaway');
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState('0');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ invoice: string; orderId: number } | null>(null);
  const [error, setError] = useState('');
  const [shiftOpen, setShiftOpen] = useState(true);

  useEffect(() => { posApi.getCatalog().then(data => { setCategories(data.categories); setItems(data.items); setShiftOpen(data.shiftOpen); }).catch(e => setError(e.message)); }, []);
  const filtered = useMemo(() => items.filter(item => item.is_available && (category === 'all' || String(item.category_id) === category) && `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase())), [items, category, query]);
  const subtotal = cart.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const discountable = cart.reduce((sum, line) => sum + (line.item.allow_discount ? line.item.price * line.quantity : 0), 0);
  const requestedDiscount = Math.max(0, Number(discountValue) || 0);
  const discount = Math.min(discountable, discountType === 'percent' ? discountable * Math.min(requestedDiscount, 100) / 100 : requestedDiscount);
  const total = Math.max(0, subtotal - discount);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const add = (item: MenuItem) => setCart(current => { const found = current.find(line => line.item.id === item.id); return found ? current.map(line => line.item.id === item.id ? { ...line, quantity: line.quantity + 1 } : line) : [...current, { item, quantity: 1 }]; });
  const changeQty = (id: number, delta: number) => setCart(current => current.map(line => line.item.id === id ? { ...line, quantity: line.quantity + delta } : line).filter(line => line.quantity > 0));
  const clear = () => { setCart([]); setCustomer(''); setPhone(''); setDiscountValue('0'); setPayment('cash'); setTable('Takeaway'); };
  const checkout = async () => {
    if (!cart.length || busy) return;
    if (payment === 'credit' && !phone.trim()) { setError('A customer phone number is required for credit sales.'); return; }
    setBusy(true); setError('');
    try {
      const result = await posApi.createOrder({ cart: cart.map(({ item, quantity }) => ({ id: item.id, price: item.price, quantity })), customer_name: customer.trim() || 'Walk-in', customer_phone: phone.trim(), payment_method: payment, discount_type: discountType, discount_value: requestedDiscount, table_no: table, status: 'paid' });
      if (!result.success) throw new Error(result.message || 'Unable to complete order');
      setReceipt({ invoice: result.invoice_no || '—', orderId: result.order_id || 0 });
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to complete order'); }
    finally { setBusy(false); }
  };

  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Utensils size={19}/></div><div><strong>Serophero</strong><span>CANTEEN MANAGEMENT</span></div></div><div className="topbar-right"><div className="shift-pill"><span className="live-dot"/> Shift active <ChevronDown size={14}/></div><div className="top-icon"><Clock3 size={18}/></div><div className="profile"><div className="avatar">AD</div><div><b>Administrator</b><small>Admin</small></div><ChevronDown size={14}/></div></div></header>
    <main className="workspace"><section className="page-heading"><div><div className="eyebrow">SALES / POINT OF SALE</div><h1>New order</h1><p>Build an order, review the bill and take payment.</p></div><button className="secondary-btn" onClick={() => { setCart([]); setError(''); }}><RotateCcw size={15}/> New sale</button></section>
      <div className="pos-layout"><section className="catalog-panel"><div className="catalog-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search menu items..."/><kbd>⌘ K</kbd></div><button className="orders-btn"><ReceiptText size={16}/> Orders</button></div>
        <div className="category-row"><button className={category === 'all' ? 'category active' : 'category'} onClick={() => setCategory('all')}>All items <span>{items.length}</span></button>{categories.map(c => <button key={c.id} className={category === String(c.id) ? 'category active' : 'category'} onClick={() => setCategory(String(c.id))}>{c.name}</button>)}</div>
        <div className="catalog-meta"><span>MENU ITEMS <b>{filtered.length}</b></span><span>Tap an item to add it to the order</span></div>
        <div className="product-grid">{filtered.map(item => <button key={item.id} className="product-card" onClick={() => add(item)}><div className={`product-art art-${item.category_id}`}><span>{item.category_name}</span><div className="food-symbol">{item.category_id === 3 ? '☕' : item.category_id === 2 ? '🥟' : item.category_id === 4 ? '🥞' : '🍛'}</div><div className="add-fab"><Plus size={17}/></div></div><div className="product-info"><div><h3>{item.name}</h3><p>{item.description}</p></div><div className="product-bottom"><strong>{money(item.price)}</strong>{item.scheme_percentage > 0 && <span className="scheme-tag">{item.scheme_percentage}% scheme</span>}</div></div></button>)}</div>
        {!filtered.length && <div className="empty-state">No available items match your search.</div>}
      </section>
      <aside className="order-panel"><div className="order-head"><div><div className="eyebrow">CURRENT TRANSACTION</div><h2>Order details</h2></div><span className="order-count">{count} items</span></div>
        <div className="order-context"><label>ORDER TYPE</label><div className="select-wrap"><select value={table} onChange={e => setTable(e.target.value)}><option>Takeaway</option><option>Table 01</option><option>Table 02</option><option>Table 03</option><option>Table 04</option><option>Delivery</option></select><ChevronDown size={15}/></div></div>
        <div className="cart-list">{cart.length ? cart.map(({ item, quantity }) => <div className="cart-line" key={item.id}><div className={`cart-thumb art-${item.category_id}`}>{item.category_id === 3 ? '☕' : item.category_id === 2 ? '🥟' : item.category_id === 4 ? '🥞' : '🍛'}</div><div className="cart-description"><b>{item.name}</b><small>{money(item.price)} / item</small><div className="qty-control"><button onClick={() => changeQty(item.id, -1)} aria-label={`Decrease ${item.name}`}><Minus size={12}/></button><span>{quantity}</span><button onClick={() => changeQty(item.id, 1)} aria-label={`Increase ${item.name}`}><Plus size={12}/></button></div></div><div className="line-total"><b>{money(item.price * quantity)}</b><button className="remove-btn" onClick={() => setCart(current => current.filter(line => line.item.id !== item.id))} aria-label={`Remove ${item.name}`}><Trash2 size={14}/></button></div></div>) : <div className="cart-empty"><div className="empty-bag"><ShoppingBag size={24}/></div><b>Your order is empty</b><span>Select items from the menu to get started.</span></div>}</div>
        <div className="customer-fields"><div className="section-label"><UserRound size={15}/> CUSTOMER <span>OPTIONAL</span></div><input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Customer name"/><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone number" inputMode="tel"/></div>
        <div className="discount-row"><div><b>Discount</b><small>Applied to eligible items</small></div><div className="discount-input"><select value={discountType} onChange={e => setDiscountType(e.target.value as 'fixed' | 'percent')}><option value="fixed">रु</option><option value="percent">%</option></select><input type="number" min="0" value={discountValue} onChange={e => setDiscountValue(e.target.value)} aria-label="Discount value"/></div></div>
        <div className="bill-summary"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Discount</span><b className="discount-amount">− {money(discount)}</b></div><div className="grand-total"><span>Total due</span><strong>{money(total)}</strong></div></div>
        <div className="payment-section"><div className="section-label">PAYMENT METHOD</div><div className="payment-options"><button className={payment === 'cash' ? 'payment-option selected' : 'payment-option'} onClick={() => setPayment('cash')}><Banknote size={17}/><span>Cash</span></button><button className={payment === 'card' ? 'payment-option selected' : 'payment-option'} onClick={() => setPayment('card')}><CreditCard size={17}/><span>Card</span></button><button className={payment === 'upi' ? 'payment-option selected' : 'payment-option'} onClick={() => setPayment('upi')}><Smartphone size={17}/><span>QR / UPI</span></button><button className={payment === 'credit' ? 'payment-option selected' : 'payment-option'} onClick={() => setPayment('credit')}><UserRound size={17}/><span>Credit</span></button></div></div>
        {error && <div className="error-message">{error}</div>}
        <button className="checkout-btn" disabled={!cart.length || busy || !shiftOpen} onClick={checkout}>{busy ? 'Processing order…' : <>Complete order <span>{money(total)}</span></>}</button><p className="secure-note">Order totals are recalculated and validated by the server.</p>
      </aside></div>
    </main>
    {receipt && <div className="modal-backdrop" role="presentation"><div className="success-modal" role="dialog" aria-modal="true" aria-labelledby="success-title"><button className="modal-close" onClick={() => { setReceipt(null); clear(); }} aria-label="Close"><X size={18}/></button><div className="success-icon"><CheckCircle2 size={30}/></div><h2 id="success-title">Order completed</h2><p>The order has been submitted successfully.</p><div className="receipt-info"><span>Invoice number</span><b>{receipt.invoice}</b><span>Order ID</span><b>#{receipt.orderId}</b><span>Amount paid</span><b>{money(total)}</b></div><button className="checkout-btn" onClick={() => window.print()}><Printer size={17}/> Print receipt</button><button className="secondary-btn full" onClick={() => { setReceipt(null); clear(); }}>Start new order</button></div></div>}
  </div>;
}
