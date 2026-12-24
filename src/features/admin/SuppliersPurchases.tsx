import { useEffect, useMemo, useState, type FormEvent } from 'react';

import {

  AlertCircle, ArrowDownToLine, ArrowRight, Building2, Check,

  CheckCircle2, ChevronRight, Clock3, FileText, Package,

  LayoutGrid, List, Plus, Search, ShieldCheck, Truck, X

} from 'lucide-react';



type Tab = 'Overview' | 'Suppliers' | 'Purchase Orders' | 'Goods Received' | 'History';

type PurchaseStatus = 'Pending approval' | 'Ordered' | 'Partially received' | 'Received' | 'Rejected';



type Supplier = {

  id: number;

  name: string;

  contact: string;

  phone: string;

  category: string;

  balance: number;

  status: string;

  email?: string;

  address?: string;

  panNumber?: string;

  vatNumber?: string;

  bankAccountName?: string;

  bankName?: string;

  bankAccountNumber?: string;

  bankBranch?: string;

  bankAccountType?: string;

  portalEnabled?: boolean;

  loginId?: string;

  invitationStatus?: 'Not invited' | 'Invitation pending';

};



type CatalogueProduct = {

  sku: string;

  name: string;

  category: string;

  unit: string;

  unitCost: number;

  supplier: string;

  source: 'Supplier catalogue' | 'POS-linked';

  available: boolean;

};



type PurchaseLine = {

  sku: string;

  name: string;

  quantity: number;

  unit: string;

  unitCost: number;

  received: number;

};



const catalogueProducts: CatalogueProduct[] = [

  { sku: 'ING-001', name: 'Arabica coffee beans', category: 'Coffee', unit: 'kg', unitCost: 1500, supplier: 'Himalayan Coffee Co.', source: 'POS-linked', available: true },

  { sku: 'ING-014', name: 'Espresso blend', category: 'Coffee', unit: 'kg', unitCost: 700, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-015', name: 'Hot chocolate powder', category: 'Coffee', unit: 'kg', unitCost: 850, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-017', name: 'Decaf coffee beans', category: 'Coffee', unit: 'kg', unitCost: 1650, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-018', name: 'French roast coffee', category: 'Coffee', unit: 'kg', unitCost: 1450, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-019', name: 'Cold brew coffee blend', category: 'Coffee', unit: 'kg', unitCost: 1350, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-020', name: 'Instant coffee powder', category: 'Coffee', unit: 'kg', unitCost: 1100, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-021', name: 'Green tea leaves', category: 'Tea', unit: 'kg', unitCost: 950, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-022', name: 'Masala chai blend', category: 'Tea', unit: 'kg', unitCost: 780, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-023', name: 'English breakfast tea', category: 'Tea', unit: 'kg', unitCost: 820, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-024', name: 'Vanilla syrup', category: 'Syrups', unit: 'bottle', unitCost: 450, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-025', name: 'Caramel syrup', category: 'Syrups', unit: 'bottle', unitCost: 480, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },

  { sku: 'ING-026', name: 'Coffee paper filters', category: 'Accessories', unit: 'pack', unitCost: 280, supplier: 'Himalayan Coffee Co.', source: 'Supplier catalogue', available: true },



  { sku: 'ING-002', name: 'Fresh milk', category: 'Dairy', unit: 'litre', unitCost: 100, supplier: 'Local Dairy Supply', source: 'POS-linked', available: true },

  { sku: 'ING-009', name: 'Fresh cream', category: 'Dairy', unit: 'litre', unitCost: 140, supplier: 'Local Dairy Supply', source: 'Supplier catalogue', available: true },

  { sku: 'ING-016', name: 'Cheese slices', category: 'Dairy', unit: 'pack', unitCost: 320, supplier: 'Local Dairy Supply', source: 'Supplier catalogue', available: true },

  { sku: 'ING-004', name: 'All-purpose flour', category: 'Grocery', unit: 'kg', unitCost: 120, supplier: 'Main Market Traders', source: 'POS-linked', available: true },

  { sku: 'ING-005', name: 'White sugar', category: 'Grocery', unit: 'kg', unitCost: 190, supplier: 'Main Market Traders', source: 'POS-linked', available: true },

  { sku: 'ING-006', name: 'Table salt', category: 'Grocery', unit: 'kg', unitCost: 140, supplier: 'Main Market Traders', source: 'Supplier catalogue', available: true },

  { sku: 'PKG-001', name: 'Takeaway cups', category: 'Packaging', unit: 'pcs', unitCost: 15, supplier: 'Packaging House', source: 'POS-linked', available: true },

  { sku: 'PKG-002', name: 'Paper bags', category: 'Packaging', unit: 'pcs', unitCost: 6, supplier: 'Packaging House', source: 'Supplier catalogue', available: true },

  { sku: 'BEV-001', name: 'Mineral water 1L', category: 'Beverages', unit: 'case', unitCost: 240, supplier: 'Beverage Distributors', source: 'POS-linked', available: true },

  { sku: 'BEV-002', name: 'Orange juice', category: 'Beverages', unit: 'case', unitCost: 720, supplier: 'Beverage Distributors', source: 'Supplier catalogue', available: true },

];



const purchaseLines: Record<string, PurchaseLine[]> = {

  'PO-1048': [

    { sku: 'ING-001', name: 'Arabica coffee beans', quantity: 10, unit: 'kg', unitCost: 1500, received: 0 },

    { sku: 'ING-014', name: 'Espresso blend', quantity: 5, unit: 'kg', unitCost: 700, received: 0 },

  ],

  'PO-1047': [

    { sku: 'ING-002', name: 'Fresh milk', quantity: 40, unit: 'litre', unitCost: 100, received: 30 },

    { sku: 'ING-009', name: 'Fresh cream', quantity: 20, unit: 'litre', unitCost: 140, received: 10 },

  ],

  'PR-1046': [

    { sku: 'PKG-001', name: 'Takeaway cups', quantity: 200, unit: 'pcs', unitCost: 15, received: 0 },

    { sku: 'PKG-002', name: 'Paper bags', quantity: 200, unit: 'pcs', unitCost: 6, received: 0 },

  ],

  'PO-1045': [

    { sku: 'ING-004', name: 'All-purpose flour', quantity: 40, unit: 'kg', unitCost: 120, received: 40 },

    { sku: 'ING-005', name: 'White sugar', quantity: 40, unit: 'kg', unitCost: 190, received: 40 },

    { sku: 'ING-006', name: 'Table salt', quantity: 20, unit: 'kg', unitCost: 140, received: 20 },

  ],

};



type Purchase = {

  id: string;

  supplier: string;

  date: string;

  amount: number;

  status: PurchaseStatus;

  requestedBy: string;

  approver: string;

  store: string;

};



const initialSuppliers: Supplier[] = [

  { id: 1, name: 'Himalayan Coffee Co.', contact: 'Suman Rai', phone: '9800001201', category: 'Coffee & beverages', balance: 12500, status: 'Active' },

  { id: 2, name: 'Local Dairy Supply', contact: 'Ramesh Yadav', phone: '9800001202', category: 'Dairy & chilled', balance: 8400, status: 'Active' },

  { id: 3, name: 'Main Market Traders', contact: 'Anita Shah', phone: '9800001203', category: 'Grocery & staples', balance: 0, status: 'Active' },

  { id: 4, name: 'Packaging House', contact: 'Bikash Gupta', phone: '9800001204', category: 'Packaging', balance: 3200, status: 'Active' },

  { id: 5, name: 'Beverage Distributors', contact: 'Milan Das', phone: '9800001205', category: 'Beverages', balance: 0, status: 'Active' },

];



const initialPurchases: Purchase[] = [

  { id: 'PO-1048', supplier: 'Himalayan Coffee Co.', date: '24 Dec 2026', amount: 18500, status: 'Ordered', requestedBy: 'Administrator', approver: 'Direct purchase', store: 'Main outlet' },

  { id: 'PO-1047', supplier: 'Local Dairy Supply', date: '24 Dec 2026', amount: 6800, status: 'Partially received', requestedBy: 'Store manager', approver: 'Store manager', store: 'Main outlet' },

  { id: 'PR-1046', supplier: 'Packaging House', date: '23 Dec 2026', amount: 4200, status: 'Pending approval', requestedBy: 'Inventory admin', approver: 'Super admin', store: 'Main outlet' },

  { id: 'PO-1045', supplier: 'Main Market Traders', date: '22 Dec 2026', amount: 12400, status: 'Received', requestedBy: 'Administrator', approver: 'Direct purchase', store: 'Main outlet' },

];



const initialReceipts = [

  { id: 'GRN-208', po: 'PO-1047', supplier: 'Local Dairy Supply', date: '24 Dec 2026', items: 'Fresh milk, cream', status: 'Partial receipt' },

  { id: 'GRN-207', po: 'PO-1045', supplier: 'Main Market Traders', date: '22 Dec 2026', items: 'Flour, sugar, salt', status: 'Completed' },

];



const money = (value: number) =>

  `NPR ${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;



const statusClass = (status: string) =>

  status.toLowerCase().replaceAll(' ', '-');



export function SuppliersPurchases() {

  const [tab, setTab] = useState<Tab>(() => {

    const saved = window.localStorage.getItem('subhashree-purchases-active-tab');

    const validTabs: Tab[] = ['Overview', 'Suppliers', 'Purchase Orders', 'Goods Received', 'History'];

    return validTabs.includes(saved as Tab) ? saved as Tab : 'Overview';

  });



  useEffect(() => {

    window.localStorage.setItem('subhashree-purchases-active-tab', tab);

  }, [tab]);

  const [suppliers, setSuppliers] = useState(initialSuppliers);

  const [purchases, setPurchases] = useState(initialPurchases);

  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);

  const [submissionConfirmation, setSubmissionConfirmation] = useState<Purchase | null>(null);

  const [lineItems, setLineItems] = useState<Record<string, PurchaseLine[]>>(purchaseLines);

  const [catalogueSupplier, setCatalogueSupplier] = useState<Supplier | null>(null);

  const [catalogueQuery, setCatalogueQuery] = useState('');

  const [catalogueCategory, setCatalogueCategory] = useState('All');

  const [cart, setCart] = useState<Record<string, number>>({});

  const [catalogueView, setCatalogueView] = useState<'list' | 'grid'>('list');

  const [editingPurchase, setEditingPurchase] = useState(false);

  const [editLines, setEditLines] = useState<PurchaseLine[]>([]);

  const [receipts] = useState(initialReceipts);

  const [query, setQuery] = useState('');

  const [dialog, setDialog] = useState(false);

  const [supplierDialog, setSupplierDialog] = useState(false);

  const [supplierStep, setSupplierStep] = useState<'Profile' | 'Business details' | 'Portal access'>('Profile');

  const [supplierForm, setSupplierForm] = useState({

    name: '',

    contact: '',

    phone: '',

    email: '',

    category: '',

    address: '',

    panNumber: '',

    vatNumber: '',

    bankAccountName: '',

    bankName: '',

    bankAccountNumber: '',

    bankBranch: '',

    bankAccountType: '',

    portalEnabled: false,

    loginId: '',

    balance: '0',

    status: 'Active',

  });

  const [notice, setNotice] = useState('');

  const [hasPurchasePermission, setHasPurchasePermission] = useState(true);

  const [approvalLevel, setApprovalLevel] = useState('Store manager');

  const [form, setForm] = useState({

    supplier: initialSuppliers[0].name,

    amount: '',

    note: '',

    store: 'Main outlet',

  });



  const pending = purchases.filter(item => item.status === 'Pending approval');

  const outstanding = suppliers.reduce((sum, item) => sum + item.balance, 0);

  const purchaseValue = purchases.reduce((sum, item) => sum + item.amount, 0);



  const filteredSuppliers = useMemo(() => suppliers.filter(item =>

    `${item.name} ${item.contact} ${item.category}`.toLowerCase().includes(query.toLowerCase())

  ), [suppliers, query]);



  const filteredPurchases = useMemo(() => purchases.filter(item =>

    `${item.id} ${item.supplier} ${item.status}`.toLowerCase().includes(query.toLowerCase())

  ), [purchases, query]);



  function submitPurchase(event: FormEvent<HTMLFormElement>) {

    event.preventDefault();

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) return;



    const id = `PR-${1050 + purchases.length}`;

    const next: Purchase = {

      id: hasPurchasePermission ? id.replace('PR-', 'PO-') : id,

      supplier: form.supplier,

      date: '24 Dec 2026',

      amount,

      status: hasPurchasePermission ? 'Ordered' : 'Pending approval',

      requestedBy: 'Administrator',

      approver: hasPurchasePermission ? 'Direct purchase' : approvalLevel,

      store: form.store,

    };



    setPurchases(current => [next, ...current]);

    setDialog(false);

    setTab('Purchase Orders');

    setNotice(hasPurchasePermission

      ? 'Purchase order created. It is ready to be sent to the supplier.'

      : `Purchase request submitted to ${approvalLevel} for approval.`);

    setForm({ supplier: initialSuppliers[0].name, amount: '', note: '', store: 'Main outlet' });

  }



  function decidePurchase(id: string, approved: boolean) {

    setPurchases(current => current.map(item => item.id === id

      ? { ...item, status: approved ? 'Ordered' : 'Rejected', approver: 'Administrator' }

      : item

    ));

    setNotice(approved ? `${id} approved and ready to order.` : `${id} rejected.`);

  }



  function openCatalogue(item: Supplier) {

    setCatalogueSupplier(item);

    setCatalogueQuery('');

    setCatalogueCategory('All');

    setCart({});

  }



  function addCatalogueItem(product: CatalogueProduct) {

    setCart(current => ({

      ...current,

      [product.sku]: (current[product.sku] || 0) + 1,

    }));

  }



  function updateCatalogueQuantity(sku: string, quantity: number) {

    setCart(current => {

      const next = { ...current };

      if (quantity <= 0) delete next[sku];

      else next[sku] = quantity;

      return next;

    });

  }



  function submitCatalogueOrder() {

    if (!catalogueSupplier) return;



    const lines = catalogueProducts

      .filter(product => product.supplier === catalogueSupplier.name && cart[product.sku] > 0)

      .map(product => ({

        sku: product.sku,

        name: product.name,

        quantity: cart[product.sku],

        unit: product.unit,

        unitCost: product.unitCost,

        received: 0,

      }));



    if (!lines.length) {

      setNotice('Add at least one product before submitting.');

      return;

    }



    const total = lines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0);

    const referenceNumber = 1050 + purchases.length;

    const id = `${hasPurchasePermission ? 'PO' : 'PR'}-${referenceNumber}`;



    const next: Purchase = {

      id,

      supplier: catalogueSupplier.name,

      date: '24 Dec 2026',

      amount: total,

      status: hasPurchasePermission ? 'Ordered' : 'Pending approval',

      requestedBy: 'Administrator',

      approver: hasPurchasePermission ? 'Direct purchase' : approvalLevel,

      store: 'Main outlet',

    };



    setLineItems(current => ({ ...current, [id]: lines }));

    setPurchases(current => [next, ...current]);

    setSubmissionConfirmation(next);

    setSelectedPurchase(null);

    setEditingPurchase(false);

    setEditLines(lines.map(line => ({ ...line })));

    setCatalogueSupplier(null);

    setTab('Overview');

    setCart({});

    setNotice(hasPurchasePermission

      ? `${id} created. It is ready to be sent to the supplier.`

      : `${id} submitted to ${approvalLevel} for approval.`);

  }



  function openPurchase(item: Purchase) {

    setSelectedPurchase(item);

    setEditingPurchase(false);

    setEditLines((lineItems[item.id] || []).map(line => ({ ...line })));

  }



  function savePurchaseLines() {

    if (!selectedPurchase || selectedPurchase.status !== 'Pending approval') return;



    if (editLines.some(line =>

      !Number.isFinite(line.quantity) ||

      line.quantity < line.received ||

      line.quantity <= 0

    )) {

      setNotice('Check quantities. They must be positive and cannot be below quantities already received.');

      return;

    }



    const total = editLines.reduce(

      (sum, line) => sum + line.quantity * line.unitCost, 0

    );



    setLineItems(current => ({

      ...current,

      [selectedPurchase.id]: editLines.map(line => ({ ...line })),

    }));



    setPurchases(current => current.map(item =>

      item.id === selectedPurchase.id

        ? { ...item, amount: total }

        : item

    ));



    setSelectedPurchase(current => current

      ? { ...current, amount: total }

      : current

    );



    setEditingPurchase(false);

    setNotice(`${selectedPurchase.id} updated. It remains pending approval.`);

  }



  function addSupplier(event: FormEvent<HTMLFormElement>) {

    event.preventDefault();



    const name = supplierForm.name.trim();

    const duplicate = suppliers.some(

      item => item.name.trim().toLowerCase() === name.toLowerCase()

    );



    if (duplicate) {

      setNotice('A supplier with this name already exists.');

      return;

    }



    const balance = Number(supplierForm.balance);

    if (!Number.isFinite(balance) || balance < 0) {

      setNotice('Enter a valid non-negative outstanding balance.');

      return;

    }



    const nextSupplier: Supplier = {

      id: Math.max(0, ...suppliers.map(item => item.id)) + 1,

      name,

      contact: supplierForm.contact.trim(),

      phone: supplierForm.phone.trim(),

      category: supplierForm.category.trim() || 'Uncategorised',

      balance,

      status: supplierForm.status,

      email: supplierForm.email.trim(),

      address: supplierForm.address.trim(),

      panNumber: supplierForm.panNumber.trim(),

      vatNumber: supplierForm.vatNumber.trim(),

      bankAccountName: supplierForm.bankAccountName.trim(),

      bankName: supplierForm.bankName.trim(),

      bankAccountNumber: supplierForm.bankAccountNumber.trim(),

      bankBranch: supplierForm.bankBranch.trim(),

      bankAccountType: supplierForm.bankAccountType,

      portalEnabled: supplierForm.portalEnabled,

      loginId: supplierForm.portalEnabled ? supplierForm.loginId.trim() : '',

      invitationStatus: supplierForm.portalEnabled ? 'Invitation pending' : 'Not invited',

    };



    setSuppliers(current => [nextSupplier, ...current]);

    setQuery('');

    setSupplierDialog(false);

    setTab('Suppliers');

    setNotice(`${name} added to the supplier list.`);

    setSupplierStep('Profile');

    setSupplierForm({

      name: '',

      contact: '',

      phone: '',

      email: '',

      category: '',

      address: '',

      panNumber: '',

      vatNumber: '',

      bankAccountName: '',

      bankName: '',

      bankAccountNumber: '',

      bankBranch: '',

      bankAccountType: '',

      portalEnabled: false,

      loginId: '',

      balance: '0',

      status: 'Active',

    });

  }



  const tabs: Tab[] = ['Overview', 'Suppliers', 'Purchase Orders', 'Goods Received', 'History'];



  return (

    <div className="purchases-page">

      <div className="admin-page-heading purchases-heading">

        <div>

          <span className="admin-eyebrow">OPERATIONS / PROCUREMENT</span>

          <h1>Suppliers & Purchases</h1>

          <p>Manage supplier relationships, purchasing and goods received.</p>

        </div>

        <button className="admin-primary-button" onClick={() => setDialog(true)}>

          <Plus size={15}/> New purchase

        </button>

      </div>



      <div className="purchases-demo-note">

        <AlertCircle size={15}/>

        Demo workspace · All records and actions are temporary mock data.

      </div>



      <section className="purchases-permission">

        <div className="purchases-permission-icon"><ShieldCheck size={18}/></div>

        <div className="purchases-permission-copy">

          <strong>Purchase authorisation</strong>

          <span>{hasPurchasePermission

            ? 'This user can create and send purchase orders directly.'

            : `Requests are routed to ${approvalLevel} before an order can be placed.`}</span>

        </div>

        <label className="purchases-permission-toggle">

          <input type="checkbox" checked={hasPurchasePermission} onChange={event => setHasPurchasePermission(event.target.checked)}/>

          <span>Purchase permission</span>

        </label>

        {!hasPurchasePermission && (

          <select value={approvalLevel} onChange={event => setApprovalLevel(event.target.value)}>

            <option>Store manager</option>

            <option>Super admin</option>

          </select>

        )}

      </section>



      <div className="admin-metrics purchases-metrics">

        <div className="admin-metric"><div className="admin-metric-top">Active suppliers <Building2 size={16}/></div><strong>{suppliers.length}</strong><small>Registered suppliers</small></div>

        <div className="admin-metric"><div className="admin-metric-top">Pending approvals <Clock3 size={16}/></div><strong className="purchases-warning">{pending.length}</strong><small>Awaiting a decision</small></div>

        <div className="admin-metric"><div className="admin-metric-top">Purchase value <FileText size={16}/></div><strong>{money(purchaseValue)}</strong><small>Illustrative order value</small></div>

        <div className="admin-metric"><div className="admin-metric-top">Supplier balance <Truck size={16}/></div><strong>{money(outstanding)}</strong><small>Illustrative outstanding balance</small></div>

      </div>



      <section className="admin-panel purchases-panel">

        <div className="purchases-tabs">

          {tabs.map(item => (

            <button key={item} className={tab === item ? 'active' : ''} onClick={() => { setTab(item); setQuery(''); }}>

              {item}

              {item === 'Purchase Orders' && pending.length > 0 && <span className="purchases-tab-count">{pending.length}</span>}

            </button>

          ))}

        </div>



        {tab === 'Overview' && (

          <div className="purchases-overview">

            <div className="purchases-overview-grid">

              <div className="purchases-overview-main">

                <div className="purchases-section-heading"><div><h2>Procurement overview</h2><p>Recent activity across your outlet.</p></div><button onClick={() => setTab('Purchase Orders')}>View orders <ChevronRight size={14}/></button></div>

                <div className="purchases-quick-stats">

                  <div><span>Purchase orders</span><strong>{purchases.length}</strong></div>

                  <div><span>Goods receipts</span><strong>{receipts.length}</strong></div>

                  <div><span>Awaiting approval</span><strong>{pending.length}</strong></div>

                </div>

                <div className="purchases-section-heading purchases-subheading"><div><h2>Recent purchase orders</h2><p>Latest supplier commitments.</p></div></div>

                <PurchaseRows items={purchases.slice(0, 4)} onApprove={decidePurchase} onView={openPurchase}/>

              </div>

              <aside className="purchases-approval-card">

                <div className="purchases-approval-icon"><Clock3 size={18}/></div>

                <span className="admin-eyebrow">ACTION REQUIRED</span>

                <strong>{pending.length} pending {pending.length === 1 ? 'request' : 'requests'}</strong>

                <p>Requests submitted by users without direct purchase permission.</p>

                {pending.length > 0 ? pending.slice(0, 2).map(item => (

                  <div className="purchases-pending-mini" key={item.id}>

                    <div><b>{item.id}</b><span>{item.supplier}</span></div>

                    <strong>{money(item.amount)}</strong>

                  </div>

                )) : <p className="purchases-no-pending">No requests waiting for approval.</p>}

                <button onClick={() => setTab('Purchase Orders')}>Review requests <ArrowRight size={14}/></button>

              </aside>

            </div>

            <div className="purchases-process-note"><ShieldCheck size={16}/><span><strong>Permission-led workflow</strong> — authorised users purchase directly; other users submit requests to their designated store manager or super admin.</span></div>

          </div>

        )}



        {tab === 'Suppliers' && (

          <div className="purchases-list">

            <div className="purchases-toolbar">

              <label className="admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search suppliers or contact..."/></label>

              <button className="admin-primary-button" onClick={() => setSupplierDialog(true)}><Plus size={14}/> Add supplier</button>

            </div>

            <div className="admin-table-wrap">

              <table className="admin-table purchases-table">

                <thead><tr><th>SUPPLIER</th><th>CONTACT PERSON</th><th>PHONE</th><th>CATEGORY</th><th>OUTSTANDING</th><th>STATUS</th><th>CATALOGUE</th></tr></thead>

                <tbody>{filteredSuppliers.map(item => (

                  <tr key={item.id}>

                    <td><div className="purchases-supplier-cell"><span><Building2 size={16}/></span><strong>{item.name}</strong></div></td>

                    <td>{item.contact}</td><td>{item.phone}</td><td>{item.category}</td><td><strong>{money(item.balance)}</strong></td>

                    <td><span className="purchases-status received">{item.status}</span></td>

                    <td><button className="purchases-catalogue-open" onClick={() => openCatalogue(item)}>Open catalogue <ChevronRight size={13}/></button></td>

                  </tr>

                ))}</tbody>

              </table>

              {filteredSuppliers.length === 0 && <div className="purchases-empty">No suppliers match your search.</div>}

            </div>

            <div className="purchases-table-footer">Showing {filteredSuppliers.length} of {suppliers.length} suppliers <span>Mock supplier records</span></div>

          </div>

        )}



        {tab === 'Purchase Orders' && (

          <div className="purchases-list">

            <div className="purchases-toolbar">

              <label className="admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search order, supplier or status..."/></label>

              <button className="admin-primary-button" onClick={() => setDialog(true)}><Plus size={14}/> New purchase</button>

            </div>

            <div className="admin-table-wrap">

              <table className="admin-table purchases-table">

                <thead><tr><th>REFERENCE</th><th>SUPPLIER</th><th>DATE</th><th>REQUESTED BY</th><th>AMOUNT</th><th>STATUS</th><th/></tr></thead>

                <tbody>{filteredPurchases.map(item => (

                  <tr key={item.id}>

                    <td><strong>{item.id}</strong><small className="purchases-store">{item.store}</small></td>

                    <td>{item.supplier}</td><td>{item.date}</td><td>{item.requestedBy}</td><td><strong>{money(item.amount)}</strong></td>

                    <td><span className={`purchases-status ${statusClass(item.status)}`}>{item.status}</span></td>

                    <td>

                      <div className="purchases-row-actions">

                        <button className="purchases-view-po" onClick={() => openPurchase(item)}>View items</button>

                        {item.status === 'Pending approval' && <>

                          <button title="Approve request" onClick={() => decidePurchase(item.id, true)}><Check size={14}/></button>

                          <button title="Reject request" onClick={() => decidePurchase(item.id, false)}><X size={14}/></button>

                        </>}

                      </div>

                    </td>

                  </tr>

                ))}</tbody>

              </table>

              {filteredPurchases.length === 0 && <div className="purchases-empty">No purchase orders match your search.</div>}

            </div>

            <div className="purchases-table-footer">Showing {filteredPurchases.length} of {purchases.length} records <span>Approval actions are simulated</span></div>

          </div>

        )}



        {tab === 'Goods Received' && (

          <div className="purchases-list">

            <div className="purchases-section-heading"><div><h2>Goods received notes</h2><p>Track deliveries against their purchase orders.</p></div><span className="purchases-record-count">{receipts.length} receipts</span></div>

            <div className="admin-table-wrap">

              <table className="admin-table purchases-table">

                <thead><tr><th>RECEIPT</th><th>PURCHASE ORDER</th><th>SUPPLIER</th><th>RECEIVED DATE</th><th>ITEMS</th><th>STATUS</th></tr></thead>

                <tbody>{receipts.map(item => <tr key={item.id}><td><strong>{item.id}</strong></td><td>{item.po}</td><td>{item.supplier}</td><td>{item.date}</td><td>{item.items}</td><td><span className={`purchases-status ${item.status === 'Completed' ? 'received' : 'partially-received'}`}>{item.status}</span></td></tr>)}</tbody>

              </table>

            </div>

            <div className="purchases-process-note"><Package size={16}/><span>Goods receipt will later record accepted, rejected and short-delivered quantities, then update Inventory.</span></div>

          </div>

        )}



        {tab === 'History' && (

          <div className="purchases-list">

            <div className="purchases-section-heading"><div><h2>Purchase history</h2><p>Completed and rejected purchasing activity.</p></div></div>

            <PurchaseRows items={purchases.filter(item => ['Received', 'Rejected'].includes(item.status))} onApprove={decidePurchase}/>

            <div className="purchases-process-note"><ArrowDownToLine size={16}/><span>Historical exports and supplier statements will be available in the integrated version.</span></div>

          </div>

        )}

      </section>





      {catalogueSupplier && (

        <div className="admin-modal-backdrop">

          <section className="admin-modal purchases-catalogue-modal">

            <div className="admin-modal-heading">

              <div>

                <span className="admin-eyebrow">SUPPLIER CATALOGUE</span>

                <h2>{catalogueSupplier.name}</h2>

                <p>{catalogueSupplier.category} · {catalogueSupplier.contact} · {catalogueSupplier.phone}</p>

              </div>

              <button onClick={() => setCatalogueSupplier(null)}><X size={18}/></button>

            </div>



            <div className="purchases-catalogue-toolbar">

              <label className="admin-search">

                <Search size={15}/>

                <input value={catalogueQuery} onChange={event => setCatalogueQuery(event.target.value)} placeholder="Search products or SKU..."/>

              </label>

              <select value={catalogueCategory} onChange={event => setCatalogueCategory(event.target.value)}>

                <option>All</option>

                {[...new Set(catalogueProducts.filter(product => product.supplier === catalogueSupplier.name).map(product => product.category))].map(category => <option key={category}>{category}</option>)}

              </select>

            </div>



            <div className="purchases-catalogue-layout">

              <div className="purchases-catalogue-products">

                <div className="purchases-catalogue-caption">

                  <div className="purchases-catalogue-caption-title">

                    <strong>Available products</strong>

                    <span>{catalogueProducts.filter(product =>

                      product.supplier === catalogueSupplier.name &&

                      (catalogueCategory === 'All' || product.category === catalogueCategory) &&

                      `${product.name} ${product.sku} ${product.category}`.toLowerCase().includes(catalogueQuery.toLowerCase())

                    ).length} products</span>

                  </div>

                  <div className="purchases-catalogue-view-switch" role="group" aria-label="Product display">

                    <button

                      type="button"

                      className={catalogueView === 'list' ? 'active' : ''}

                      aria-label="List view"

                      aria-pressed={catalogueView === 'list'}

                      onClick={() => setCatalogueView('list')}

                    ><List size={16}/></button>

                    <button

                      type="button"

                      className={catalogueView === 'grid' ? 'active' : ''}

                      aria-label="Grid view"

                      aria-pressed={catalogueView === 'grid'}

                      onClick={() => setCatalogueView('grid')}

                    ><LayoutGrid size={16}/></button>

                  </div>

                </div>

                <div className={`purchases-catalogue-product-list ${catalogueView}`}>

                  {catalogueProducts

                    .filter(product =>

                      product.supplier === catalogueSupplier.name &&

                      (catalogueCategory === 'All' || product.category === catalogueCategory) &&

                      `${product.name} ${product.sku} ${product.category}`.toLowerCase().includes(catalogueQuery.toLowerCase())

                    )

                    .map(product => (

                      <div className="purchases-catalogue-product" key={product.sku}>

                        <div className="purchases-catalogue-product-icon" aria-hidden="true">

                          <Package size={catalogueView === 'grid' ? 27 : 18}/>

                        </div>

                        <div className="purchases-catalogue-product-info">

                          <strong>{product.name}</strong>

                          <span>{product.sku} · {product.category} · {product.source}</span>

                          <b>{money(product.unitCost)} / {product.unit}</b>

                        </div>

                        {cart[product.sku] > 0 ? (

                          <div className="purchases-product-quantity" aria-label={`Quantity for ${product.name}`}>

                            <button

                              type="button"

                              aria-label={`Decrease ${product.name} quantity`}

                              onClick={() => updateCatalogueQuantity(product.sku, cart[product.sku] - 1)}

                            >−</button>

                            <span aria-live="polite">{cart[product.sku]}</span>

                            <button

                              type="button"

                              aria-label={`Increase ${product.name} quantity`}

                              onClick={() => updateCatalogueQuantity(product.sku, cart[product.sku] + 1)}

                            >+</button>

                          </div>

                        ) : (

                          <button type="button" onClick={() => addCatalogueItem(product)}>

                            <Plus size={14}/> Add

                          </button>

                        )}

                      </div>

                    ))}

                </div>

                {catalogueProducts.filter(product =>

                  product.supplier === catalogueSupplier.name &&

                  (catalogueCategory === 'All' || product.category === catalogueCategory) &&

                  `${product.name} ${product.sku} ${product.category}`.toLowerCase().includes(catalogueQuery.toLowerCase())

                ).length === 0 && <div className="purchases-empty">No products match this search.</div>}

                <p className="purchases-catalogue-footnote">POS-linked means this product is also represented in the illustrative cafe menu. Purchase cost is independent of its POS selling price.</p>

              </div>



              <aside className="purchases-catalogue-cart">

                <div className="purchases-catalogue-caption">

                  <strong>Order cart</strong>

                  <span>{Object.values(cart).reduce((sum, quantity) => sum + quantity, 0)} units</span>

                </div>

                <div className="purchases-cart-items">

                  {catalogueProducts.filter(product => product.supplier === catalogueSupplier.name && cart[product.sku] > 0).map(product => (

                    <div className="purchases-cart-line" key={product.sku}>

                      <div><strong>{product.name}</strong><span>{money(product.unitCost)} / {product.unit}</span></div>

                      <input aria-label={`Quantity for ${product.name}`} type="number" min="0" step="1" value={cart[product.sku]} onChange={event => updateCatalogueQuantity(product.sku, Number(event.target.value))}/>

                      <b>{money(product.unitCost * cart[product.sku])}</b>

                    </div>

                  ))}

                  {catalogueProducts.filter(product => product.supplier === catalogueSupplier.name && cart[product.sku] > 0).length === 0 && (

                    <div className="purchases-cart-empty"><Package size={22}/><span>Your cart is empty</span><small>Add products to build this order.</small></div>

                  )}

                </div>

                <div className="purchases-cart-total">

                  <span>Order total</span>

                  <strong>{money(catalogueProducts.filter(product => product.supplier === catalogueSupplier.name).reduce((sum, product) => sum + product.unitCost * (cart[product.sku] || 0), 0))}</strong>

                </div>

                <div className={`purchases-routing-preview ${hasPurchasePermission ? 'direct' : 'approval'}`}>

                  {hasPurchasePermission ? <CheckCircle2 size={15}/> : <Clock3 size={15}/>}

                  <span>{hasPurchasePermission ? 'Direct purchase · PO will be created' : `Approval required · ${approvalLevel}`}</span>

                </div>

                <button className="admin-primary-button purchases-submit-order" disabled={!Object.values(cart).some(quantity => quantity > 0)} onClick={submitCatalogueOrder}>

                  Submit order <ArrowRight size={14}/>

                </button>

              </aside>

            </div>

          </section>

        </div>

      )}



      {submissionConfirmation && (

        <div

          className="admin-modal-backdrop"

          onMouseDown={event => {

            if (event.target === event.currentTarget) {

              setSubmissionConfirmation(null);

              setTab('Overview');

            }

          }}

        >

          <section className="admin-modal purchases-confirmation-modal">

            <div className="purchases-confirmation-icon">

              <CheckCircle2 size={28}/>

            </div>

            <span className="admin-eyebrow">

              {submissionConfirmation.status === 'Pending approval' ? 'REQUEST SUBMITTED' : 'PURCHASE ORDER CREATED'}

            </span>

            <h2>

              {submissionConfirmation.status === 'Pending approval'

                ? 'Your request is awaiting approval'

                : 'Your order has been created'}

            </h2>

            <p className="purchases-confirmation-description">

              {submissionConfirmation.status === 'Pending approval'

                ? `Your request has been sent to ${submissionConfirmation.approver}.`

                : 'The purchase order is ready for supplier processing.'}

            </p>



            <div className="purchases-confirmation-reference">

              <span>REFERENCE NUMBER</span>

              <strong>{submissionConfirmation.id}</strong>

            </div>



            <div className="purchases-confirmation-details">

              <div><span>Supplier</span><strong>{submissionConfirmation.supplier}</strong></div>

              <div><span>Outlet</span><strong>{submissionConfirmation.store}</strong></div>

              <div><span>Items</span><strong>{(lineItems[submissionConfirmation.id] || []).length} products</strong></div>

              <div><span>Order total</span><strong>{money(submissionConfirmation.amount)}</strong></div>

              <div><span>Status</span><strong>{submissionConfirmation.status}</strong></div>

            </div>



            <button

              className="admin-primary-button purchases-confirmation-action"

              onClick={() => {

                setSubmissionConfirmation(null);

                setTab('Overview');

              }}

            >

              Back to Suppliers & Purchases

              <ArrowRight size={15}/>

            </button>

          </section>

        </div>

      )}



      {selectedPurchase && (

        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedPurchase(null); }}>

          <section className="admin-modal purchases-po-detail">

            <div className="admin-modal-heading">

              <div>

                <span className="admin-eyebrow">PURCHASE ORDER DETAILS</span>

                <h2>{selectedPurchase.id}</h2>

                <p>{selectedPurchase.supplier} · {selectedPurchase.store} · {selectedPurchase.date}</p>

              </div>

              <button onClick={() => setSelectedPurchase(null)}><X size={18}/></button>

            </div>

            <div className="purchases-po-summary">

              <div><span>Order total</span><strong>{money(editingPurchase ? editLines.reduce((sum, line) => sum + line.quantity * line.unitCost, 0) : selectedPurchase.amount)}</strong></div>

              <div><span>Order status</span><strong>{selectedPurchase.status}</strong></div>

              <div><span>Requested by</span><strong>{selectedPurchase.requestedBy}</strong></div>

            </div>

            <div className="purchases-po-lines-heading">

              <div><h3>Items in this order</h3><p>Ordered quantity compared with goods received.</p></div>

              <span>{(lineItems[selectedPurchase.id] || []).length} line items</span>

            </div>

            <div className="admin-table-wrap">

              <table className="admin-table purchases-table purchases-line-table">

                <thead><tr><th>ITEM / SKU</th><th>ORDERED</th><th>RECEIVED</th><th>PENDING</th><th>UNIT COST</th><th>LINE TOTAL</th></tr></thead>

                <tbody>

                  {(editingPurchase ? editLines : (lineItems[selectedPurchase.id] || [])).map((line, index) => (

                    <tr key={line.sku}>

                      <td><strong>{line.name}</strong><small className="purchases-store">{line.sku}</small></td>

                      <td>

                        {editingPurchase ? (

                          <div className="purchases-quantity-control">

                            <input

                              aria-label={`Ordered quantity for ${line.name}`}

                              type="number"

                              min={Math.max(0.01, line.received)}

                              step="any"

                              value={line.quantity}

                              onChange={event => {

                                const value = Number(event.target.value);

                                setEditLines(current => current.map((entry, i) =>

                                  i === index ? { ...entry, quantity: value } : entry

                                ));

                              }}

                            />

                            <span>{line.unit}</span>

                          </div>

                        ) : `${line.quantity} ${line.unit}`}

                      </td>

                      <td>{line.received} {line.unit}</td>

                      <td><strong>{line.quantity - line.received} {line.unit}</strong></td>

                      <td>{money(line.unitCost)}</td>

                      <td><strong>{money(line.quantity * line.unitCost)}</strong></td>

                    </tr>

                  ))}

                </tbody>

              </table>

              {(lineItems[selectedPurchase.id] || []).length === 0 && (

                <div className="purchases-empty">No item-level mock data is available for this record yet.</div>

              )}

            </div>

            <div className="purchases-po-footer">

              <span>Receiving progress is illustrative mock data for this frontend phase.</span>

              <div className="purchases-po-footer-actions">

                {selectedPurchase.status === 'Pending approval' && !editingPurchase && (

                  <button className="purchases-edit-request" onClick={() => {

                    setEditLines((lineItems[selectedPurchase.id] || []).map(line => ({ ...line })));

                    setEditingPurchase(true);

                  }}>Edit request</button>

                )}

                {editingPurchase && <>

                  <button className="purchases-edit-request" onClick={() => setEditingPurchase(false)}>Cancel</button>

                  <button className="admin-primary-button" onClick={savePurchaseLines}>Save changes</button>

                </>}

                {!editingPurchase && (

                  <button className="admin-primary-button" onClick={() => setSelectedPurchase(null)}>Close details</button>

                )}

              </div>

            </div>

          </section>

        </div>

      )}



      {supplierDialog && (

        <div className="admin-modal-backdrop">

          <section className="admin-modal purchases-supplier-form-modal">

            <div className="admin-modal-heading">

              <div>

                <span className="admin-eyebrow">SUPPLIER MANAGEMENT</span>

                <h2>Add supplier</h2>

                <p>Register a supplier. You can complete the profile later.</p>

              </div>

              <button type="button" onClick={() => setSupplierDialog(false)}><X size={18}/></button>

            </div>



            <form onSubmit={addSupplier} className="purchases-supplier-form">

            <div className="supplier-form-tabs">

              {(['Profile', 'Business details', 'Portal access'] as const).map((step, index) => (

                <button

                  type="button"

                  key={step}

                  className={supplierStep === step ? 'active' : ''}

                  onClick={() => setSupplierStep(step)}

                >

                  <span>{String(index + 1).padStart(2, '0')}</span>

                  {step}

                </button>

              ))}

            </div>

              {supplierStep === 'Profile' && (

                <div className="supplier-form-panel">

                  <div className="supplier-form-intro">

                    <strong>Basic information</strong>

                    <span>Only the supplier name is required to create a record.</span>

                  </div>

                  <label>

                    Supplier / business name *

                    <input

                      required

                      autoFocus

                      value={supplierForm.name}

                      onChange={event => setSupplierForm(current => ({ ...current, name: event.target.value }))}

                      placeholder="e.g. Himalayan Coffee Co."

                    />

                  </label>

                  <div className="purchases-supplier-form-grid">

                    <label>

                      Contact person

                      <input

                        value={supplierForm.contact}

                        onChange={event => setSupplierForm(current => ({ ...current, contact: event.target.value }))}

                        placeholder="Full name"

                      />

                    </label>

                    <label>

                      Phone number

                      <input

                        type="tel"

                        value={supplierForm.phone}

                        onChange={event => setSupplierForm(current => ({ ...current, phone: event.target.value }))}

                        placeholder="98XXXXXXXX"

                      />

                    </label>

                    <label>

                      Email address

                      <input

                        type="email"

                        value={supplierForm.email}

                        onChange={event => setSupplierForm(current => ({ ...current, email: event.target.value }))}

                        placeholder="Business email"

                      />

                    </label>

                    <label>

                      Category

                      <select

                        value={supplierForm.category}

                        onChange={event => setSupplierForm(current => ({ ...current, category: event.target.value }))}

                      >

                        <option value="">Select category</option>

                        <option>Coffee & beverages</option>

                        <option>Dairy & chilled</option>

                        <option>Grocery & staples</option>

                        <option>Packaging</option>

                        <option>Beverages</option>

                        <option>Equipment & supplies</option>

                        <option>Other</option>

                      </select>

                    </label>

                  </div>

                  <label>

                    Business address

                    <input

                      value={supplierForm.address}

                      onChange={event => setSupplierForm(current => ({ ...current, address: event.target.value }))}

                      placeholder="Street, area, city"

                    />

                  </label>

                </div>

              )}



              {supplierStep === 'Business details' && (

                <div className="supplier-form-panel">

                  <div className="supplier-form-intro">

                    <strong>Tax & billing information</strong>

                    <span>Optional. These details can be added when available.</span>

                  </div>

                  <div className="purchases-supplier-form-grid">

                    <label>

                      PAN registration number

                      <input

                        value={supplierForm.panNumber}

                        onChange={event => setSupplierForm(current => ({ ...current, panNumber: event.target.value }))}

                        placeholder="Enter PAN number"

                      />

                    </label>

                    <label>

                      VAT registration number

                      <input

                        value={supplierForm.vatNumber}

                        onChange={event => setSupplierForm(current => ({ ...current, vatNumber: event.target.value }))}

                        placeholder="If VAT registered"

                      />

                    </label>

                  </div>

                  <div className="supplier-form-hint">

                    <ShieldCheck size={16}/>

                    <span>Tax details will be available for supplier billing and purchase documentation.</span>

                  </div>



                  <div className="supplier-form-intro supplier-bank-intro">

                    <strong>Bank & payment details</strong>

                    <span>Optional. Used for supplier payments and account reconciliation.</span>

                  </div>

                  <div className="purchases-supplier-form-grid">

                    <label>

                      Account holder name

                      <input

                        value={supplierForm.bankAccountName}

                        onChange={event => setSupplierForm(current => ({ ...current, bankAccountName: event.target.value }))}

                        placeholder="Name on bank account"

                      />

                    </label>

                    <label>

                      Bank name

                      <input

                        value={supplierForm.bankName}

                        onChange={event => setSupplierForm(current => ({ ...current, bankName: event.target.value }))}

                        placeholder="Enter bank name"

                      />

                    </label>

                    <label>

                      Account number

                      <input

                        value={supplierForm.bankAccountNumber}

                        onChange={event => setSupplierForm(current => ({ ...current, bankAccountNumber: event.target.value }))}

                        placeholder="Enter account number"

                      />

                    </label>

                    <label>

                      Branch

                      <input

                        value={supplierForm.bankBranch}

                        onChange={event => setSupplierForm(current => ({ ...current, bankBranch: event.target.value }))}

                        placeholder="Branch name"

                      />

                    </label>

                    <label>

                      Account type

                      <select

                        value={supplierForm.bankAccountType}

                        onChange={event => setSupplierForm(current => ({ ...current, bankAccountType: event.target.value }))}

                      >

                        <option value="">Select account type</option>

                        <option value="Current">Current</option>

                        <option value="Savings">Savings</option>

                        <option value="Other">Other</option>

                      </select>

                    </label>

                  </div>

                  <div className="supplier-form-hint">

                    <ShieldCheck size={16}/>

                    <span>Bank information is stored with the supplier profile. Account verification will be handled in a future backend phase.</span>

                  </div>

                </div>

              )}



              {supplierStep === 'Portal access' && (

                <div className="supplier-form-panel supplier-portal-panel">

                  <div className="supplier-form-intro">

                    <strong>Supplier portal</strong>

                    <span>Give this supplier a dedicated workspace to manage their business with Subhashree.</span>

                  </div>



                  <div className="supplier-portal-access-card">

                    <div className="supplier-portal-access-copy">

                      <div className="supplier-portal-access-title">

                        <strong>Enable supplier portal</strong>

                        <span className="supplier-optional-tag">OPTIONAL</span>

                      </div>

                      <small>Allow the supplier to access their own account and workspace.</small>

                    </div>

                    <label className="supplier-portal-switch" aria-label="Enable supplier portal access">

                      <input

                        type="checkbox"

                        checked={supplierForm.portalEnabled}

                        onChange={event => setSupplierForm(current => ({ ...current, portalEnabled: event.target.checked }))}

                      />

                      <span className="supplier-portal-switch-track" />

                    </label>

                  </div>



                  {supplierForm.portalEnabled ? (

                    <div className="supplier-portal-enabled-fields">

                      <label>

                        Login ID *

                        <input

                          required

                          value={supplierForm.loginId}

                          onChange={event => setSupplierForm(current => ({ ...current, loginId: event.target.value }))}

                          placeholder="Business email or phone number"

                        />

                      </label>

                      <div className="supplier-form-hint">

                        <ShieldCheck size={16}/>

                        <span>The supplier will receive a secure invitation and set their own password. Invitation delivery and authentication will be connected in the backend phase.</span>

                      </div>

                    </div>

                  ) : (

                    <div className="supplier-portal-disabled-note">

                      <Package size={17}/>

                      <span>Portal access can be enabled later without changing supplier or purchase records.</span>

                    </div>

                  )}





                  <div className="supplier-portal-capabilities">

                    <div className="supplier-portal-section-heading">

                      <strong>What suppliers can manage</strong>

                      <span>Portal capabilities</span>

                    </div>

                    <div className="supplier-portal-feature-grid">

                      <div className="supplier-portal-feature">

                        <Package size={17}/>

                        <span>Product catalogue</span>

                      </div>

                      <div className="supplier-portal-feature">

                        <Package size={17}/>

                        <span>Purchase orders</span>

                      </div>

                      <div className="supplier-portal-feature">

                        <Package size={17}/>

                        <span>Stock availability</span>

                      </div>

                      <div className="supplier-portal-feature">

                        <Package size={17}/>

                        <span>Business insights</span>

                      </div>

                    </div>

                  </div>                </div>

              )}



              <div className="supplier-form-footer">

                <span>Fields can be completed later.</span>

                <div>

                  {supplierStep !== 'Profile' && (

                    <button

                      type="button"

                      className="admin-cancel-button"

                      onClick={() => setSupplierStep(supplierStep === 'Portal access' ? 'Business details' : 'Profile')}

                    >

                      Back

                    </button>

                  )}

                  {supplierStep !== 'Portal access' ? (

                    <button

                      type="button"

                      className="admin-primary-button"

                      onClick={() => setSupplierStep(supplierStep === 'Profile' ? 'Business details' : 'Portal access')}

                    >

                      Continue <ArrowRight size={14}/>

                    </button>

                  ) : (

                    <button type="submit" className="admin-primary-button">

                      <Plus size={14}/> Save supplier

                    </button>

                  )}

                </div>

              </div>

            </form>

          </section>

        </div>

      )}



      {dialog && (

        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setDialog(false); }}>

          <section className="admin-modal purchases-modal">

            <div className="admin-modal-heading"><div><span className="admin-eyebrow">PROCUREMENT</span><h2>{hasPurchasePermission ? 'Create purchase order' : 'Submit purchase request'}</h2><p>{hasPurchasePermission ? 'This order can be sent directly to the supplier.' : `This request will be routed to ${approvalLevel} for approval.`}</p></div><button onClick={() => setDialog(false)}><X size={18}/></button></div>

            <form onSubmit={submitPurchase}>

              <label>Supplier<select required value={form.supplier} onChange={event => setForm({ ...form, supplier: event.target.value })}>{suppliers.map(item => <option key={item.id}>{item.name}</option>)}</select></label>

              <label>Outlet / store<select value={form.store} onChange={event => setForm({ ...form, store: event.target.value })}><option>Main outlet</option><option>Branch outlet</option></select></label>

              <label>Estimated order amount (NPR)<input required type="number" min="1" step="0.01" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} placeholder="Enter estimated amount"/></label>

              <label>Purchase notes<textarea value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} placeholder="Items, quantities or delivery instructions"/></label>

              <div className={`purchases-routing-preview ${hasPurchasePermission ? 'direct' : 'approval'}`}>

                {hasPurchasePermission ? <CheckCircle2 size={17}/> : <Clock3 size={17}/>}

                <span>{hasPurchasePermission ? 'Direct purchase — no approval required.' : `Approval required — routed to ${approvalLevel}.`}</span>

              </div>

              <div className="admin-modal-actions"><button type="button" className="admin-cancel-button" onClick={() => setDialog(false)}>Cancel</button><button type="submit" className="admin-primary-button">{hasPurchasePermission ? 'Create purchase order' : 'Submit for approval'}</button></div>

              <p className="admin-modal-footnote">Demo only. No supplier communication or payment will be initiated.</p>

            </form>

          </section>

        </div>

      )}



      {notice && <div className="admin-notice" role="status">{notice}<button onClick={() => setNotice('')}><X size={14}/></button></div>}

    </div>

  );

}



function PurchaseRows({ items, onApprove, onView }: { items: Purchase[]; onApprove: (id: string, approved: boolean) => void; onView?: (item: Purchase) => void }) {

  return (

    <div className="purchases-recent-list">

      {items.length === 0 && <div className="purchases-empty">No records to display.</div>}

      {items.map(item => (

        <div className="purchases-recent-row" key={item.id}>

          <span className="purchases-recent-icon"><FileText size={16}/></span>

          <button className="purchases-recent-info purchases-recent-view" onClick={() => onView?.(item)} aria-label={`View details for ${item.id}`}><strong>{item.id} · {item.supplier}</strong><small>{item.date} · {item.requestedBy}</small></button>

          <strong className="purchases-recent-amount">{money(item.amount)}</strong>

          <span className={`purchases-status ${statusClass(item.status)}`}>{item.status}</span>

          {item.status === 'Pending approval' && <button className="purchases-inline-approve" onClick={() => onApprove(item.id, true)}>Approve</button>}

        </div>

      ))}

    </div>

  );

}
