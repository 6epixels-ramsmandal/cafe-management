import { useMemo, useState } from 'react';
import {
  Plus, Search, CalendarDays, Wallet, Clock3, CheckCircle2,
  Receipt, ChevronDown, X, Filter, ArrowRight, Tag, Check, Ban
} from 'lucide-react';

type ExpenseStatus = 'Paid' | 'Unpaid' | 'Pending approval' | 'Rejected';
type ExpenseCategory =
  | 'Utilities' | 'Rent' | 'Salaries' | 'Maintenance'
  | 'Transport' | 'Marketing' | 'Office supplies' | 'Other';

type Expense = {
  id: string;
  title: string;
  category: ExpenseCategory;
  date: string;
  payee: string;
  amount: number;
  method: string;
  status: ExpenseStatus;
  submittedBy: string;
  reference: string;
};

const initialExpenses: Expense[] = [
  { id: 'EXP-1082', title: 'Electricity bill', category: 'Utilities', date: '2026-12-22', payee: 'NEA Biratnagar', amount: 12500, method: 'Bank transfer', status: 'Paid', submittedBy: 'Administrator', reference: 'NEA-1222' },
  { id: 'EXP-1081', title: 'Monthly premises rent', category: 'Rent', date: '2026-12-20', payee: 'Property owner', amount: 25000, method: 'Bank transfer', status: 'Paid', submittedBy: 'Administrator', reference: 'RENT-DEC' },
  { id: 'EXP-1080', title: 'Plumbing repair', category: 'Maintenance', date: '2026-12-23', payee: 'Raju Maintenance', amount: 4500, method: 'Cash', status: 'Pending approval', submittedBy: 'Cashier', reference: '—' },
  { id: 'EXP-1079', title: 'Local delivery fuel', category: 'Transport', date: '2026-12-21', payee: 'Petrol pump', amount: 3200, method: 'Cash', status: 'Paid', submittedBy: 'Store manager', reference: 'FUEL-21' },
  { id: 'EXP-1078', title: 'Staff meal allowance', category: 'Salaries', date: '2026-12-19', payee: 'Staff reimbursement', amount: 6800, method: 'Cash', status: 'Unpaid', submittedBy: 'Store manager', reference: '—' },
  { id: 'EXP-1077', title: 'Social media promotion', category: 'Marketing', date: '2026-12-18', payee: 'Digital agency', amount: 4000, method: 'Digital wallet', status: 'Pending approval', submittedBy: 'Cashier', reference: '—' },
  { id: 'EXP-1076', title: 'Cleaning materials', category: 'Office supplies', date: '2026-12-17', payee: 'Local store', amount: 2150, method: 'Cash', status: 'Rejected', submittedBy: 'Cashier', reference: '—' },
  { id: 'EXP-1075', title: 'Water and internet', category: 'Utilities', date: '2026-12-15', payee: 'Service providers', amount: 3000, method: 'Bank transfer', status: 'Paid', submittedBy: 'Administrator', reference: 'BILL-15' },
];

const categories: { name: ExpenseCategory; amount: number; color: string }[] = [
  { name: 'Rent', amount: 25000, color: '#64836d' },
  { name: 'Utilities', amount: 15500, color: '#8ba99a' },
  { name: 'Salaries', amount: 6800, color: '#b4c6b8' },
  { name: 'Maintenance', amount: 4500, color: '#d2b47b' },
  { name: 'Transport', amount: 3200, color: '#a5a9bd' },
  { name: 'Marketing', amount: 4000, color: '#c7a5a0' },
  { name: 'Office supplies', amount: 2150, color: '#c5c9c3' },
];

const money = (value: number) =>
  `NPR ${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const statusClass = (status: ExpenseStatus) => {
  if (status === 'Paid') return 'expense-status-paid';
  if (status === 'Pending approval') return 'expense-status-pending';
  if (status === 'Rejected') return 'expense-status-rejected';
  return 'expense-status-unpaid';
};

export function Expenses() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [expenses, setExpenses] = useState(initialExpenses);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [showModal, setShowModal] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    title: '', category: 'Utilities' as ExpenseCategory,
    date: '2026-12-24', payee: '', amount: '',
    method: 'Cash', status: 'Paid' as ExpenseStatus,
    reference: '', notes: ''
  });

  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const pending = expenses.filter(item => item.status === 'Pending approval');
  const paid = expenses.filter(item => item.status === 'Paid').reduce((sum, item) => sum + item.amount, 0);
  const unpaid = expenses.filter(item => item.status === 'Unpaid').reduce((sum, item) => sum + item.amount, 0);

  const filtered = useMemo(() => expenses.filter(item => {
    const query = search.toLowerCase();
    const matchesSearch = [item.id, item.title, item.payee, item.category, item.submittedBy]
      .some(value => value.toLowerCase().includes(query));
    return matchesSearch && (statusFilter === 'All statuses' || item.status === statusFilter);
  }), [expenses, search, statusFilter]);

  const addExpense = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.title.trim() || !form.payee.trim() || !Number.isFinite(amount) || amount <= 0) return;

    const record: Expense = {
      id: `EXP-${1083 + expenses.length - initialExpenses.length}`,
      title: form.title.trim(),
      category: form.category,
      date: form.date,
      payee: form.payee.trim(),
      amount,
      method: form.method,
      status: form.status,
      submittedBy: 'Administrator',
      reference: form.reference.trim() || '—',
    };
    setExpenses(current => [record, ...current]);
    setShowModal(false);
    setActiveTab('All expenses');
    setForm({
      title: '', category: 'Utilities', date: '2026-12-24',
      payee: '', amount: '', method: 'Cash', status: 'Paid',
      reference: '', notes: ''
    });
    setNotice('Expense added to the register.');
    window.setTimeout(() => setNotice(''), 3000);
  };

  const updateStatus = (id: string, status: ExpenseStatus) => {
    setExpenses(current => current.map(item => item.id === id ? { ...item, status } : item));
    setNotice(status === 'Paid' ? 'Expense approved.' : `Expense ${status.toLowerCase()}.`);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const tabs = ['Overview', 'All expenses', 'Approvals', 'Categories'];

  return (
    <div className="expenses-page">
      <div className="admin-page-heading expenses-heading">
        <div>
          <span className="admin-eyebrow">FINANCE / MANAGEMENT</span>
          <h1>Expenses</h1>
          <p>Track operating costs, manage payments and review expense requests.</p>
        </div>
        <button className="admin-primary-button" onClick={() => setShowModal(true)}>
          <Plus size={16}/> Add expense
        </button>
      </div>

      <div className="expenses-tabs" role="tablist" aria-label="Expense sections">
        {tabs.map(tab => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
            {tab === 'Approvals' && pending.length > 0 && <span>{pending.length}</span>}
          </button>
        ))}
      </div>

      {notice && <div className="expenses-notice"><CheckCircle2 size={16}/>{notice}</div>}

      {activeTab === 'Overview' && (
        <>
          <div className="expenses-kpi-grid">
            <div className="expenses-kpi-card">
              <div className="expenses-kpi-top"><span>Total recorded</span><Wallet size={17}/></div>
              <strong>{money(total)}</strong>
              <small><CalendarDays size={13}/> December 2026 · Demo data</small>
            </div>
            <div className="expenses-kpi-card">
              <div className="expenses-kpi-top"><span>Paid expenses</span><CheckCircle2 size={17}/></div>
              <strong>{money(paid)}</strong>
              <small>Completed payments</small>
            </div>
            <div className="expenses-kpi-card">
              <div className="expenses-kpi-top"><span>Pending approval</span><Clock3 size={17}/></div>
              <strong>{money(pending.reduce((sum, item) => sum + item.amount, 0))}</strong>
              <small>{pending.length} requests awaiting review</small>
            </div>
            <div className="expenses-kpi-card">
              <div className="expenses-kpi-top"><span>Unpaid balance</span><Receipt size={17}/></div>
              <strong>{money(unpaid)}</strong>
              <small>Recorded, payment outstanding</small>
            </div>
          </div>

          <div className="expenses-overview-grid">
            <section className="expenses-card expenses-trend-card">
              <div className="expenses-card-heading">
                <div><h2>Expense trend</h2><p>Illustrative monthly spending · NPR</p></div>
                <span className="expenses-period-label">Last 6 months <ChevronDown size={13}/></span>
              </div>
              <div className="expenses-chart">
                {[42, 58, 49, 76, 63, 88].map((height, index) => (
                  <div className="expenses-chart-column" key={index}>
                    <span className="expenses-chart-value">{['42k','58k','49k','76k','63k','85k'][index]}</span>
                    <div className="expenses-chart-track"><i style={{ height: `${height}%` }}/></div>
                    <small>{['Jul','Aug','Sep','Oct','Nov','Dec'][index]}</small>
                  </div>
                ))}
              </div>
              <div className="expenses-chart-foot"><span><i/> Monthly expense total</span><strong>{money(total)}</strong></div>
            </section>

            <section className="expenses-card expenses-category-card">
              <div className="expenses-card-heading">
                <div><h2>By category</h2><p>Recorded expense distribution</p></div>
                <button className="expenses-text-button" onClick={() => setActiveTab('Categories')}>View all <ArrowRight size={13}/></button>
              </div>
              <div className="expenses-category-list">
                {categories.slice(0, 5).map(item => (
                  <div className="expenses-category-row" key={item.name}>
                    <div className="expenses-category-label"><i style={{ background: item.color }}/><span>{item.name}</span><strong>{money(item.amount)}</strong></div>
                    <div className="expenses-category-track"><i style={{ width: `${item.amount / 56000 * 100}%`, background: item.color }}/></div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="expenses-card expenses-recent-card">
            <div className="expenses-card-heading">
              <div><h2>Recent expenses</h2><p>Latest recorded transactions</p></div>
              <button className="expenses-text-button" onClick={() => setActiveTab('All expenses')}>View register <ArrowRight size={13}/></button>
            </div>
            <ExpenseTable items={expenses.slice(0, 5)} onApprove={updateStatus}/>
          </section>
        </>
      )}

      {activeTab === 'All expenses' && (
        <section className="expenses-card expenses-register-card">
          <div className="expenses-register-toolbar">
            <div><h2>Expense register</h2><p>{filtered.length} records in this view</p></div>
            <div className="expenses-filters">
              <label className="expenses-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search expenses"/></label>
              <label className="expenses-select"><Filter size={14}/><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option>All statuses</option><option>Paid</option><option>Unpaid</option><option>Pending approval</option><option>Rejected</option></select></label>
            </div>
          </div>
          <ExpenseTable items={filtered} onApprove={updateStatus}/>
          {filtered.length === 0 && <div className="expenses-empty">No expenses match your search.</div>}
        </section>
      )}

      {activeTab === 'Approvals' && (
        <section className="expenses-card expenses-register-card">
          <div className="expenses-register-toolbar">
            <div><h2>Approval queue</h2><p>Review expenses submitted by staff members.</p></div>
            <span className="expenses-queue-count">{pending.length} awaiting review</span>
          </div>
          {pending.length ? <ExpenseTable items={pending} onApprove={updateStatus} approvalMode/> : <div className="expenses-empty"><CheckCircle2 size={24}/>All caught up. No pending expense requests.</div>}
        </section>
      )}

      {activeTab === 'Categories' && (
        <section className="expenses-card expenses-register-card">
          <div className="expenses-register-toolbar">
            <div><h2>Expense categories</h2><p>Classify and monitor operating costs.</p></div>
            <span className="expenses-queue-count">{categories.length} categories</span>
          </div>
          <div className="expenses-category-management">
            {categories.map(item => (
              <div className="expenses-category-manage-row" key={item.name}>
                <div className="expenses-category-manage-icon" style={{ background: `${item.color}20`, color: item.color }}><Tag size={17}/></div>
                <div><strong>{item.name}</strong><small>Operating expense</small></div>
                <strong>{money(item.amount)}</strong>
              </div>
            ))}
          </div>
          <p className="expenses-category-footnote">Category editing and custom category creation will be connected during the backend phase.</p>
        </section>
      )}

      {showModal && (
        <div className="admin-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setShowModal(false); }}>
          <section className="admin-modal expenses-modal">
            <div className="admin-modal-heading">
              <div><span className="admin-eyebrow">FINANCE / NEW RECORD</span><h2>Add expense</h2><p>Record an operating expense for your café.</p></div>
              <button type="button" aria-label="Close" onClick={() => setShowModal(false)}><X size={18}/></button>
            </div>
            <form className="expenses-form" onSubmit={addExpense}>
              <div className="expenses-form-grid">
                <label className="expenses-form-full">Expense title *<input required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Electricity bill"/></label>
                <label>Amount (NPR) *<input required min="1" type="number" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} placeholder="0.00"/></label>
                <label>Expense date *<input required type="date" value={form.date} onChange={event => setForm({ ...form, date: event.target.value })}/></label>
                <label>Category *<select value={form.category} onChange={event => setForm({ ...form, category: event.target.value as ExpenseCategory })}>{['Utilities','Rent','Salaries','Maintenance','Transport','Marketing','Office supplies','Other'].map(item => <option key={item}>{item}</option>)}</select></label>
                <label>Payee / recipient *<input required value={form.payee} onChange={event => setForm({ ...form, payee: event.target.value })} placeholder="Person or business name"/></label>
                <label>Payment method<select value={form.method} onChange={event => setForm({ ...form, method: event.target.value })}><option>Cash</option><option>Bank transfer</option><option>Card</option><option>Digital wallet</option></select></label>
                <label>Payment status<select value={form.status} onChange={event => setForm({ ...form, status: event.target.value as ExpenseStatus })}><option>Paid</option><option>Unpaid</option><option>Pending approval</option></select></label>
                <label className="expenses-form-full">Reference number<input value={form.reference} onChange={event => setForm({ ...form, reference: event.target.value })} placeholder="Optional transaction or bill reference"/></label>
                <label className="expenses-form-full">Notes<textarea rows={3} value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Additional details (optional)"/></label>
              </div>
              <div className="expenses-form-hint"><Receipt size={15}/> Receipt upload and document storage will be enabled during backend integration.</div>
              <div className="expenses-modal-footer"><span>* Required fields</span><div><button type="button" className="admin-cancel-button" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="admin-primary-button"><Plus size={15}/> Save expense</button></div></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function ExpenseTable({
  items,
  onApprove,
  approvalMode = false
}: {
  items: Expense[];
  onApprove: (id: string, status: ExpenseStatus) => void;
  approvalMode?: boolean;
}) {
  return (
    <div className="expenses-table-wrap">
      <table className="expenses-table">
        <thead><tr><th>Expense</th><th>Category</th><th>Date</th><th>Payee</th><th>Amount</th><th>Status</th>{approvalMode && <th>Action</th>}</tr></thead>
        <tbody>
          {items.map(item => (
            <tr key={item.id}>
              <td><strong>{item.title}</strong><small>{item.id} · {item.submittedBy}</small></td>
              <td>{item.category}</td>
              <td>{new Date(`${item.date}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
              <td>{item.payee}</td>
              <td><strong>{money(item.amount)}</strong></td>
              <td><span className={`expenses-status ${statusClass(item.status)}`}>{item.status}</span></td>
              {approvalMode && <td><div className="expenses-row-actions"><button title="Approve" onClick={() => onApprove(item.id, 'Paid')}><Check size={15}/></button><button title="Reject" onClick={() => onApprove(item.id, 'Rejected')}><Ban size={15}/></button></div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
