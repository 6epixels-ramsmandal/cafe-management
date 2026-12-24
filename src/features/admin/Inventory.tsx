import { useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, Boxes,
  ChevronRight, ClipboardList, Filter,
  History, Package, Pencil, Plus, Search, SlidersHorizontal,
  TrendingDown, X
} from 'lucide-react';

type Category = 'Ingredient' | 'Finished product' | 'Consumable';
type StockStatus = 'In stock' | 'Low stock' | 'Out of stock';

type StockItem = {
  id: number;
  sku: string;
  name: string;
  category: Category;
  unit: string;
  quantity: number;
  minimum: number;
  target: number;
  cost: number;
  supplier: string;
};

type Movement = {
  id: number;
  item: string;
  type: string;
  quantity: string;
  date: string;
  note: string;
};

const initialItems: StockItem[] = [
  { id: 1, sku: 'ING-001', name: 'Arabica coffee beans', category: 'Ingredient', unit: 'kg', quantity: 8.4, minimum: 5, target: 12, cost: 1450, supplier: 'Himalayan Coffee Co.' },
  { id: 2, sku: 'ING-002', name: 'Fresh milk', category: 'Ingredient', unit: 'L', quantity: 4, minimum: 8, target: 20, cost: 110, supplier: 'Local Dairy Supply' },
  { id: 3, sku: 'ING-003', name: 'Chocolate syrup', category: 'Ingredient', unit: 'L', quantity: 0, minimum: 2, target: 6, cost: 650, supplier: 'Cafe Essentials' },
  { id: 4, sku: 'ING-004', name: 'All-purpose flour', category: 'Ingredient', unit: 'kg', quantity: 18, minimum: 8, target: 25, cost: 95, supplier: 'Main Market Traders' },
  { id: 5, sku: 'ING-005', name: 'White sugar', category: 'Ingredient', unit: 'kg', quantity: 12, minimum: 5, target: 18, cost: 105, supplier: 'Main Market Traders' },
  { id: 6, sku: 'FIN-001', name: 'Bottled mineral water', category: 'Finished product', unit: 'pcs', quantity: 36, minimum: 24, target: 60, cost: 25, supplier: 'Beverage Distributors' },
  { id: 7, sku: 'CON-001', name: 'Takeaway paper cups', category: 'Consumable', unit: 'pcs', quantity: 185, minimum: 100, target: 300, cost: 8, supplier: 'Packaging House' },
  { id: 8, sku: 'CON-002', name: 'Paper napkins', category: 'Consumable', unit: 'pack', quantity: 3, minimum: 5, target: 12, cost: 85, supplier: 'Packaging House' },
];

const initialMovements: Movement[] = [
  { id: 1, item: 'Arabica coffee beans', type: 'POS consumption', quantity: '-540 g', date: 'Today, 10:42 AM', note: 'Sales consumption · POS' },
  { id: 2, item: 'Fresh milk', type: 'Purchase received', quantity: '+10 L', date: 'Today, 9:15 AM', note: 'Purchase receipt · Mock PO-1042' },
  { id: 3, item: 'Paper napkins', type: 'Stock adjustment', quantity: '-2 pack', date: 'Yesterday, 5:30 PM', note: 'Damaged packaging' },
  { id: 4, item: 'Chocolate syrup', type: 'Wastage', quantity: '-250 ml', date: 'Yesterday, 2:10 PM', note: 'Spillage recorded' },
];

const money = (value: number) =>
  `NPR ${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

function getStatus(item: StockItem): StockStatus {
  if (item.quantity <= 0) return 'Out of stock';
  if (item.quantity <= item.minimum) return 'Low stock';
  return 'In stock';
}

export function Inventory() {
  const [items, setItems] = useState(initialItems);
  const [movements, setMovements] = useState(initialMovements);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All categories');
  const [status, setStatus] = useState('All status');
  const [activeTab, setActiveTab] = useState('Stock items');
  const [selected, setSelected] = useState<StockItem | null>(null);
  const [dialog, setDialog] = useState<'item' | 'adjustment' | null>(null);
  const [editing, setEditing] = useState<StockItem | null>(null);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    name: '', sku: '', category: 'Ingredient' as Category, unit: 'kg',
    quantity: '0', minimum: '0', target: '0', cost: '0', supplier: ''
  });
  const [adjustment, setAdjustment] = useState({
    itemId: '', direction: 'increase', quantity: '', reason: 'Purchase received', note: ''
  });

  const filtered = useMemo(() => items.filter(item => {
    const matchesQuery = `${item.name} ${item.sku}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === 'All categories' || item.category === category;
    const matchesStatus = status === 'All status' || getStatus(item) === status;
    return matchesQuery && matchesCategory && matchesStatus;
  }), [items, query, category, status]);

  const lowCount = items.filter(item => getStatus(item) === 'Low stock').length;
  const outCount = items.filter(item => getStatus(item) === 'Out of stock').length;
  const valuation = items.reduce((sum, item) => sum + item.quantity * item.cost, 0);

  function openNewItem() {
    setEditing(null);
    setForm({ name: '', sku: '', category: 'Ingredient', unit: 'kg', quantity: '0', minimum: '0', target: '0', cost: '0', supplier: '' });
    setDialog('item');
  }

  function openEditItem(item: StockItem) {
    setEditing(item);
    setForm({
      name: item.name, sku: item.sku, category: item.category, unit: item.unit,
      quantity: String(item.quantity), minimum: String(item.minimum),
      target: String(item.target), cost: String(item.cost), supplier: item.supplier
    });
    setDialog('item');
  }

  function saveItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: StockItem = {
      id: editing?.id ?? Math.max(0, ...items.map(item => item.id)) + 1,
      name: form.name.trim(), sku: form.sku.trim().toUpperCase(),
      category: form.category, unit: form.unit,
      quantity: Number(form.quantity), minimum: Number(form.minimum),
      target: Number(form.target), cost: Number(form.cost),
      supplier: form.supplier.trim() || 'Not assigned'
    };
    if (editing) {
      setItems(current => current.map(item => item.id === editing.id ? next : item));
    } else {
      setItems(current => [next, ...current]);
      setMovements(current => [{
        id: Date.now(), item: next.name, type: 'Opening balance',
        quantity: `+${next.quantity} ${next.unit}`, date: 'Just now',
        note: 'New item opening balance'
      }, ...current]);
    }
    setDialog(null);
    setNotice(editing ? 'Stock item updated.' : 'Stock item added.');
  }

  function saveAdjustment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const item = items.find(entry => entry.id === Number(adjustment.itemId));
    const amount = Number(adjustment.quantity);
    if (!item || !Number.isFinite(amount) || amount <= 0) return;
    const delta = adjustment.direction === 'increase' ? amount : -amount;
    if (item.quantity + delta < 0) {
      setNotice('Adjustment cannot make available stock negative.');
      return;
    }
    setItems(current => current.map(entry =>
      entry.id === item.id ? { ...entry, quantity: entry.quantity + delta } : entry
    ));
    setMovements(current => [{
      id: Date.now(), item: item.name,
      type: adjustment.reason,
      quantity: `${delta > 0 ? '+' : ''}${delta} ${item.unit}`,
      date: 'Just now', note: adjustment.note || 'Manual stock adjustment'
    }, ...current]);
    setDialog(null);
    setSelected(null);
    setNotice('Stock adjustment recorded in mock data.');
  }

  return (
    <div className="inventory-page">
      <div className="admin-page-heading inventory-heading">
        <div>
          <span className="admin-eyebrow">OPERATIONS / STOCK CONTROL</span>
          <h1>Inventory</h1>
          <p>Monitor stock levels, movements and replenishment for your outlet.</p>
        </div>
        <div className="inventory-heading-actions">
          <button className="admin-subtle-button" onClick={() => { setDialog('adjustment'); setAdjustment({ itemId: String(items[0]?.id ?? ''), direction: 'increase', quantity: '', reason: 'Purchase received', note: '' }); }}>
            <SlidersHorizontal size={15}/> Adjust stock
          </button>
          <button className="admin-primary-button" onClick={openNewItem}><Plus size={15}/> Add item</button>
        </div>
      </div>

      <div className="inventory-demo-note"><AlertTriangle size={15}/> Demo workspace · Changes are temporary and stored only in this page session.</div>

      <div className="admin-metrics inventory-metrics">
        <div className="admin-metric"><div className="admin-metric-top">Total stock items <Package size={16}/></div><strong>{items.length}</strong><small>Across all categories</small></div>
        <div className="admin-metric"><div className="admin-metric-top">Stock valuation <Boxes size={16}/></div><strong>{money(valuation)}</strong><small>Based on illustrative unit costs</small></div>
        <div className="admin-metric"><div className="admin-metric-top">Low stock <TrendingDown size={16}/></div><strong className="inventory-warning-value">{lowCount}</strong><small>At or below minimum level</small></div>
        <div className="admin-metric"><div className="admin-metric-top">Out of stock <AlertTriangle size={16}/></div><strong className="inventory-danger-value">{outCount}</strong><small>Items requiring attention</small></div>
      </div>

      <div className="inventory-alert-strip">
        <div><span className="inventory-alert-dot warning"/><strong>{lowCount} low-stock items</strong><span>Need replenishment review</span></div>
        <div><span className="inventory-alert-dot danger"/><strong>{outCount} out of stock</strong><span>Check availability before sale</span></div>
        <button onClick={() => { setStatus('Low stock'); setActiveTab('Stock items'); }}>Review alerts <ChevronRight size={14}/></button>
      </div>

      <section className="admin-panel inventory-list-panel">
        <div className="inventory-tabs">
          {['Stock items', 'Movements'].map(tab => (
            <button key={tab} className={activeTab === tab ? 'active' : ''} onClick={() => setActiveTab(tab)}>
              {tab === 'Stock items' ? <Package size={15}/> : <History size={15}/>}
              {tab}
              {tab === 'Stock items' && <span>{items.length}</span>}
            </button>
          ))}
        </div>

        {activeTab === 'Stock items' ? (
          <>
            <div className="inventory-toolbar">
              <label className="admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search item name or SKU..."/></label>
              <select className="admin-filter" value={category} onChange={event => setCategory(event.target.value)}>
                <option>All categories</option><option>Ingredient</option><option>Finished product</option><option>Consumable</option>
              </select>
              <select className="admin-filter" value={status} onChange={event => setStatus(event.target.value)}>
                <option>All status</option><option>In stock</option><option>Low stock</option><option>Out of stock</option>
              </select>
              <button className="admin-subtle-button" onClick={() => { setQuery(''); setCategory('All categories'); setStatus('All status'); }}><Filter size={14}/> Clear</button>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table inventory-table">
                <thead><tr><th>STOCK ITEM</th><th>CATEGORY</th><th>AVAILABLE</th><th>MINIMUM</th><th>UNIT COST</th><th>STATUS</th><th/></tr></thead>
                <tbody>
                  {filtered.map(item => (
                    <tr key={item.id} onClick={() => setSelected(item)}>
                      <td><div className="inventory-item-cell"><span className="inventory-item-icon"><Package size={16}/></span><div><strong>{item.name}</strong><small>{item.sku}</small></div></div></td>
                      <td><span className="inventory-category">{item.category}</span></td>
                      <td><strong className="inventory-quantity">{item.quantity.toLocaleString()} {item.unit}</strong></td>
                      <td>{item.minimum} {item.unit}</td>
                      <td>{money(item.cost)}</td>
                      <td><span className={`inventory-status ${getStatus(item).toLowerCase().replaceAll(' ', '-')}`}>{getStatus(item)}</span></td>
                      <td><button className="inventory-row-action" aria-label={`Edit ${item.name}`} onClick={event => { event.stopPropagation(); openEditItem(item); }}><Pencil size={14}/></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && <div className="admin-empty-table"><Package size={22}/><strong>No stock items found</strong><span>Try changing your search or filters.</span></div>}
            </div>
            <div className="inventory-table-footer">Showing {filtered.length} of {items.length} stock items <span>Mock inventory data</span></div>
          </>
        ) : (
          <div className="inventory-movements">
            <div className="inventory-movement-heading"><div><h2>Recent stock movements</h2><p>Every quantity change is recorded with a reason.</p></div><span>{movements.length} records</span></div>
            {movements.map(movement => (
              <div className="inventory-movement-row" key={movement.id}>
                <span className={`inventory-movement-icon ${movement.quantity.startsWith('+') ? 'increase' : 'decrease'}`}>
                  {movement.quantity.startsWith('+') ? <ArrowDownLeft size={16}/> : <ArrowUpRight size={16}/>}
                </span>
                <div><strong>{movement.item}</strong><small>{movement.type} · {movement.note}</small></div>
                <b className={movement.quantity.startsWith('+') ? 'positive' : 'negative'}>{movement.quantity}</b>
                <time>{movement.date}</time>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="inventory-footnote"><ClipboardList size={15}/> Recipe-based POS consumption, physical stock counts and reorder planning will be added in the next Inventory stages.</div>

      {selected && (
        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section className="admin-modal inventory-detail-modal">
            <div className="admin-modal-heading"><div><span className="admin-eyebrow">STOCK ITEM / {selected.sku}</span><h2>{selected.name}</h2><p>{selected.category} · {selected.supplier}</p></div><button onClick={() => setSelected(null)}><X size={18}/></button></div>
            <div className="inventory-detail-grid">
              <div><span>Available quantity</span><strong>{selected.quantity} {selected.unit}</strong></div>
              <div><span>Stock status</span><strong>{getStatus(selected)}</strong></div>
              <div><span>Minimum level</span><strong>{selected.minimum} {selected.unit}</strong></div>
              <div><span>Target stock</span><strong>{selected.target} {selected.unit}</strong></div>
              <div><span>Unit cost</span><strong>{money(selected.cost)}</strong></div>
              <div><span>Stock value</span><strong>{money(selected.quantity * selected.cost)}</strong></div>
            </div>
            <div className="admin-modal-actions"><button className="admin-cancel-button" onClick={() => { setAdjustment({ itemId: String(selected.id), direction: 'increase', quantity: '', reason: 'Purchase received', note: '' }); setSelected(null); setDialog('adjustment'); }}>Adjust stock</button><button className="admin-primary-button" onClick={() => openEditItem(selected)}>Edit item <Pencil size={14}/></button></div>
          </section>
        </div>
      )}

      {dialog && (
        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section className="admin-modal inventory-form-modal">
            <div className="admin-modal-heading"><div><span className="admin-eyebrow">INVENTORY MANAGEMENT</span><h2>{dialog === 'item' ? (editing ? 'Edit stock item' : 'Add stock item') : 'Adjust stock'}</h2><p>{dialog === 'item' ? 'Maintain the item master and stock thresholds.' : 'Record a manual stock increase or decrease.'}</p></div><button onClick={() => setDialog(null)}><X size={18}/></button></div>
            {dialog === 'item' ? (
              <form onSubmit={saveItem}>
                <div className="inventory-form-grid">
                  <label>Item name<input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="e.g. Fresh milk"/></label>
                  <label>SKU<input required value={form.sku} onChange={event => setForm({ ...form, sku: event.target.value })} placeholder="e.g. ING-009"/></label>
                  <label>Category<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value as Category })}><option>Ingredient</option><option>Finished product</option><option>Consumable</option></select></label>
                  <label>Unit<select value={form.unit} onChange={event => setForm({ ...form, unit: event.target.value })}><option>kg</option><option>g</option><option>L</option><option>ml</option><option>pcs</option><option>pack</option></select></label>
                  <label>Opening / current quantity<input type="number" min="0" step="0.001" required value={form.quantity} onChange={event => setForm({ ...form, quantity: event.target.value })}/></label>
                  <label>Minimum stock<input type="number" min="0" step="0.001" required value={form.minimum} onChange={event => setForm({ ...form, minimum: event.target.value })}/></label>
                  <label>Target stock<input type="number" min="0" step="0.001" required value={form.target} onChange={event => setForm({ ...form, target: event.target.value })}/></label>
                  <label>Unit cost (NPR)<input type="number" min="0" step="0.01" required value={form.cost} onChange={event => setForm({ ...form, cost: event.target.value })}/></label>
                  <label className="inventory-form-wide">Preferred supplier<input value={form.supplier} onChange={event => setForm({ ...form, supplier: event.target.value })} placeholder="Supplier name"/></label>
                </div>
                <div className="admin-modal-actions"><button type="button" className="admin-cancel-button" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="admin-primary-button">{editing ? 'Save changes' : 'Add item'}</button></div>
                <p className="admin-modal-footnote">Demo only. New item quantities are recorded as opening balances.</p>
              </form>
            ) : (
              <form onSubmit={saveAdjustment}>
                <label>Stock item<select required value={adjustment.itemId} onChange={event => setAdjustment({ ...adjustment, itemId: event.target.value })}>{items.map(item => <option key={item.id} value={item.id}>{item.name} · {item.quantity} {item.unit}</option>)}</select></label>
                <label>Movement type<select value={adjustment.direction} onChange={event => setAdjustment({ ...adjustment, direction: event.target.value })}><option value="increase">Increase stock</option><option value="decrease">Decrease stock</option></select></label>
                <label>Reason<select value={adjustment.reason} onChange={event => setAdjustment({ ...adjustment, reason: event.target.value })}><option>Purchase received</option><option>Wastage</option><option>Physical count correction</option><option>Other adjustment</option></select></label>
                <label>Quantity<input type="number" min="0.001" step="0.001" required value={adjustment.quantity} onChange={event => setAdjustment({ ...adjustment, quantity: event.target.value })} placeholder="Enter quantity"/></label>
                <label>Note <span>(optional)</span><input value={adjustment.note} onChange={event => setAdjustment({ ...adjustment, note: event.target.value })} placeholder="Reason or reference"/></label>
                <div className="admin-modal-actions"><button type="button" className="admin-cancel-button" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="admin-primary-button">Record adjustment</button></div>
              </form>
            )}
          </section>
        </div>
      )}

      {notice && <div className="admin-notice" role="status">{notice}<button onClick={() => setNotice('')}><X size={14}/></button></div>}
    </div>
  );
}
