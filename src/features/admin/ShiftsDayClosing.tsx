import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Plus, Clock3, Users, Wallet, CircleDollarSign,
  CheckCircle2, AlertCircle, CalendarDays,
  Search, X, ChevronRight, Banknote, CreditCard, Smartphone,
  ClipboardList, LockKeyhole, Play, StopCircle, Eye, Check,
  RotateCcw
} from 'lucide-react';

type ShiftStatus = 'Active' | 'Closing submitted' | 'Closed';
type PaymentSummary = {
  cash: number;
  card: number;
  digital: number;
};
type Shift = {
  id: string;
  staff: string;
  role: string;
  register: string;
  startedAt: string;
  openingFloat: number;
  payments: PaymentSummary;
  refunds: number;
  cashExpenses: number;
  cashDrops: number;
  countedCash?: number;
  status: ShiftStatus;
  closingNote?: string;
  approvedBy?: string;
};

const initialShifts: Shift[] = [
  {
    id: 'SH-2048', staff: 'Aarav Sharma', role: 'Administrator',
    register: 'Main counter', startedAt: '08:02 AM',
    openingFloat: 5000,
    payments: { cash: 12450, card: 6800, digital: 4250 },
    refunds: 300, cashExpenses: 450, cashDrops: 2000,
    status: 'Active'
  },
  {
    id: 'SH-2047', staff: 'Priya Rai', role: 'Cashier',
    register: 'Main counter', startedAt: '09:15 AM',
    openingFloat: 3000,
    payments: { cash: 8200, card: 5400, digital: 3100 },
    refunds: 0, cashExpenses: 250, cashDrops: 1000,
    status: 'Active'
  },
  {
    id: 'SH-2046', staff: 'Suman Thapa', role: 'Cashier',
    register: 'Side counter', startedAt: '07:45 AM',
    openingFloat: 3000,
    payments: { cash: 6300, card: 2200, digital: 1800 },
    refunds: 150, cashExpenses: 0, cashDrops: 500,
    countedCash: 8650,
    status: 'Closing submitted'
  }
];

const history = [
  { date: '23 Dec 2026', shifts: 3, sales: 42650, cash: 12100, variance: 0, closedBy: 'Administrator' },
  { date: '22 Dec 2026', shifts: 3, sales: 38900, cash: 9800, variance: -50, closedBy: 'Store manager' },
  { date: '21 Dec 2026', shifts: 2, sales: 35400, cash: 11200, variance: 0, closedBy: 'Administrator' },
  { date: '20 Dec 2026', shifts: 3, sales: 48200, cash: 15300, variance: 100, closedBy: 'Store manager' }
];

const money = (amount: number) =>
  `NPR ${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const expectedCash = (shift: Shift) =>
  shift.openingFloat + shift.payments.cash - shift.refunds - shift.cashExpenses - shift.cashDrops;

const totalSales = (shift: Shift) =>
  shift.payments.cash + shift.payments.card + shift.payments.digital;

export function ShiftsDayClosing() {
  const [tab, setTab] = useState('Overview');
  const [shifts, setShifts] = useState(initialShifts);
  const [selected, setSelected] = useState<Shift | null>(null);
  const [showStart, setShowStart] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [counted, setCounted] = useState('');
  const [closingNote, setClosingNote] = useState('');
  const [staffName, setStaffName] = useState('');
  const [register, setRegister] = useState('Main counter');
  const [openingFloat, setOpeningFloat] = useState('3000');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  const active = shifts.filter(item => item.status === 'Active');
  const pending = shifts.filter(item => item.status === 'Closing submitted');

  const todaySales = shifts.reduce((sum, item) => sum + totalSales(item), 0);
  const todayCash = shifts.reduce((sum, item) => sum + item.payments.cash, 0);
  const expectedTotal = shifts.reduce((sum, item) => sum + expectedCash(item), 0);
  const totalFloat = shifts.reduce((sum, item) => sum + item.openingFloat, 0);

  const selectedShift = selected ? shifts.find(item => item.id === selected.id) ?? selected : null;

  const filteredShifts = useMemo(() => shifts.filter(item =>
    [item.id, item.staff, item.role, item.register, item.status]
      .some(value => value.toLowerCase().includes(search.toLowerCase()))
  ), [shifts, search]);

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const startShift = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(openingFloat);
    if (!staffName.trim() || !Number.isFinite(amount) || amount < 0) return;

    const next: Shift = {
      id: `SH-${2049 + shifts.length - initialShifts.length}`,
      staff: staffName.trim(),
      role: 'Cashier',
      register,
      startedAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      openingFloat: amount,
      payments: { cash: 0, card: 0, digital: 0 },
      refunds: 0,
      cashExpenses: 0,
      cashDrops: 0,
      status: 'Active'
    };
    setShifts(current => [next, ...current]);
    setShowStart(false);
    setStaffName('');
    setOpeningFloat('3000');
    setTab('Live shifts');
    notify('Shift started. Opening float recorded.');
  };

  const openClose = (shift: Shift) => {
    setSelected(shift);
    setCounted(String(expectedCash(shift)));
    setClosingNote('');
    setShowClose(true);
  };

  const submitClose = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedShift) return;
    const amount = Number(counted);
    if (!Number.isFinite(amount) || amount < 0) return;

    setShifts(current => current.map(item =>
      item.id === selectedShift.id
        ? { ...item, countedCash: amount, closingNote, status: 'Closing submitted' }
        : item
    ));
    setShowClose(false);
    notify('Closing submitted for approval.');
  };

  const approveClose = (shift: Shift) => {
    setShifts(current => current.map(item =>
      item.id === shift.id
        ? { ...item, status: 'Closed', approvedBy: 'Administrator' }
        : item
    ));
    setSelected(null);
    notify('Shift closing approved and recorded.');
  };

  const resetDemo = () => {
    setShifts(initialShifts);
    setSelected(null);
    notify('Demo shift data restored.');
  };

  const tabs = ['Overview', 'Live shifts', 'Day closing', 'History'];

  return (
    <div className="shifts-page">
      <div className="admin-page-heading shifts-heading">
        <div>
          <span className="admin-eyebrow">OPERATIONS / DAILY CONTROL</span>
          <h1>Shifts &amp; Day Closing</h1>
          <p>Monitor staff shifts, reconcile payments and complete daily cash closing.</p>
        </div>
        <div className="shifts-heading-actions">
          <span className="shifts-date-label"><CalendarDays size={14}/> 24 December 2026</span>
          <button className="admin-primary-button" onClick={() => setShowStart(true)}>
            <Play size={15}/> Start shift
          </button>
        </div>
      </div>

      <div className="shifts-tabs" role="tablist" aria-label="Shift sections">
        {tabs.map(item => (
          <button key={item} role="tab" aria-selected={tab === item}
            className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>
            {item}
            {item === 'Day closing' && pending.length > 0 && <span>{pending.length}</span>}
          </button>
        ))}
      </div>

      {notice && <div className="shifts-notice"><CheckCircle2 size={16}/>{notice}</div>}

      {tab === 'Overview' && (
        <>
          <div className="shifts-day-banner">
            <div className="shifts-day-icon"><Clock3 size={20}/></div>
            <div><strong>Today's operations are in progress</strong><span>Business day · 24 December 2026 · Main outlet, Biratnagar</span></div>
            <span className="shifts-live-indicator"><i/> Live operations</span>
          </div>

          <div className="shifts-kpis">
            <Kpi icon={<Users size={17}/>} label="Active shifts" value={String(active.length)} detail={`${shifts.length} shifts recorded today`}/>
            <Kpi icon={<CircleDollarSign size={17}/>} label="Today's sales" value={money(todaySales)} detail="Cash, card and digital"/>
            <Kpi icon={<Wallet size={17}/>} label="Expected cash" value={money(expectedTotal)} detail="Opening float and cash movement"/>
            <Kpi icon={<ClipboardList size={17}/>} label="Awaiting approval" value={String(pending.length)} detail="Submitted shift closings"/>
          </div>

          <div className="shifts-overview-grid">
            <section className="shifts-card">
              <div className="shifts-card-heading">
                <div><h2>Live shift activity</h2><p>Staff currently operating a register</p></div>
                <button className="shifts-link-button" onClick={() => setTab('Live shifts')}>View all <ChevronRight size={14}/></button>
              </div>
              <div className="shifts-activity-list">
                {active.map(item => <ShiftActivity key={item.id} shift={item} onClick={() => setSelected(item)}/>)}
                {active.length === 0 && <div className="shifts-empty">No active shifts right now.</div>}
              </div>
            </section>

            <section className="shifts-card">
              <div className="shifts-card-heading"><div><h2>Payment breakdown</h2><p>Sales by payment method</p></div></div>
              <div className="shifts-payment-list">
                <PaymentLine icon={<Banknote size={16}/>} label="Cash" amount={todayCash} total={todaySales}/>
                <PaymentLine icon={<CreditCard size={16}/>} label="Card" amount={shifts.reduce((sum, item) => sum + item.payments.card, 0)} total={todaySales}/>
                <PaymentLine icon={<Smartphone size={16}/>} label="Digital wallet" amount={shifts.reduce((sum, item) => sum + item.payments.digital, 0)} total={todaySales}/>
              </div>
              <div className="shifts-payment-total"><span>Total recorded sales</span><strong>{money(todaySales)}</strong></div>
            </section>
          </div>

          <section className="shifts-card">
            <div className="shifts-card-heading">
              <div><h2>Closing attention</h2><p>Items requiring action before the business day is completed</p></div>
              <span className="shifts-attention-count">{pending.length} pending</span>
            </div>
            {pending.length ? pending.map(item => (
              <div className="shifts-pending-row" key={item.id}>
                <div className="shifts-pending-icon"><AlertCircle size={17}/></div>
                <div><strong>{item.staff} · {item.id}</strong><small>Closing submitted · Counted cash {money(item.countedCash ?? 0)}</small></div>
                <button onClick={() => { setSelected(item); setTab('Day closing'); }}>Review <ChevronRight size={14}/></button>
              </div>
            )) : <div className="shifts-empty">No submitted closings waiting for review.</div>}
          </section>
        </>
      )}

      {tab === 'Live shifts' && (
        <section className="shifts-card shifts-register">
          <div className="shifts-card-heading">
            <div><h2>Shift register</h2><p>Review active and completed staff shifts for today.</p></div>
            <button className="admin-primary-button" onClick={() => setShowStart(true)}><Plus size={15}/> Start shift</button>
          </div>
          <label className="shifts-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search staff, shift or register"/></label>
          <div className="shifts-table-wrap">
            <table className="shifts-table">
              <thead><tr><th>Staff member</th><th>Register</th><th>Started</th><th>Opening float</th><th>Sales</th><th>Status</th><th/></tr></thead>
              <tbody>
                {filteredShifts.map(item => (
                  <tr key={item.id}>
                    <td><strong>{item.staff}</strong><small>{item.id} · {item.role}</small></td>
                    <td>{item.register}</td>
                    <td>{item.startedAt}</td>
                    <td>{money(item.openingFloat)}</td>
                    <td><strong>{money(totalSales(item))}</strong></td>
                    <td><span className={`shifts-status ${item.status === 'Active' ? 'is-active' : item.status === 'Closed' ? 'is-closed' : 'is-pending'}`}>{item.status}</span></td>
                    <td><button className="shifts-view-button" onClick={() => setSelected(item)}><Eye size={14}/> Details</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredShifts.length === 0 && <div className="shifts-empty">No matching shifts.</div>}
          </div>
        </section>
      )}

      {tab === 'Day closing' && (
        <div className="shifts-closing-layout">
          <section className="shifts-card">
            <div className="shifts-card-heading"><div><h2>Closing review</h2><p>Review shift submissions and reconcile counted cash.</p></div><span className="shifts-attention-count">{pending.length} awaiting review</span></div>
            {pending.length ? pending.map(item => (
              <div className="shifts-review-card" key={item.id}>
                <div className="shifts-review-top"><div><strong>{item.staff}</strong><small>{item.id} · {item.register} · Started {item.startedAt}</small></div><span className="shifts-status is-pending">Submitted</span></div>
                <div className="shifts-review-metrics">
                  <div><small>Expected cash</small><strong>{money(expectedCash(item))}</strong></div>
                  <div><small>Counted cash</small><strong>{money(item.countedCash ?? 0)}</strong></div>
                  <div><small>Variance</small><strong className={(item.countedCash ?? 0) - expectedCash(item) === 0 ? 'variance-zero' : 'variance-alert'}>{money((item.countedCash ?? 0) - expectedCash(item))}</strong></div>
                </div>
                {item.closingNote && <p className="shifts-review-note">Note: {item.closingNote}</p>}
                <div className="shifts-review-actions"><button className="shifts-outline-button" onClick={() => setSelected(item)}>View details</button><button className="admin-primary-button" onClick={() => approveClose(item)}><Check size={15}/> Approve closing</button></div>
              </div>
            )) : <div className="shifts-empty"><CheckCircle2 size={22}/>No pending closings. All submitted shifts have been reviewed.</div>}
          </section>
          <section className="shifts-card shifts-closing-summary">
            <h2>Day summary</h2><p>Current business-day reconciliation</p>
            <SummaryLine label="Opening floats" value={money(totalFloat)}/>
            <SummaryLine label="Cash sales" value={money(todayCash)}/>
            <SummaryLine label="Cash refunds" value={money(shifts.reduce((sum, item) => sum + item.refunds, 0))}/>
            <SummaryLine label="Cash expenses" value={money(shifts.reduce((sum, item) => sum + item.cashExpenses, 0))}/>
            <SummaryLine label="Cash drops" value={money(shifts.reduce((sum, item) => sum + item.cashDrops, 0))}/>
            <div className="shifts-summary-total"><span>Expected cash on hand</span><strong>{money(expectedTotal)}</strong></div>
            <div className="shifts-summary-note"><LockKeyhole size={15}/> Day closing is completed only after all active shifts are closed and pending submissions are reviewed.</div>
          </section>
        </div>
      )}

      {tab === 'History' && (
        <section className="shifts-card">
          <div className="shifts-card-heading"><div><h2>Closing history</h2><p>Previously reconciled business days.</p></div><button className="shifts-outline-button" onClick={resetDemo}><RotateCcw size={14}/> Reset demo</button></div>
          <div className="shifts-table-wrap">
            <table className="shifts-table">
              <thead><tr><th>Business date</th><th>Shifts</th><th>Total sales</th><th>Cash recorded</th><th>Variance</th><th>Closed by</th><th>Status</th></tr></thead>
              <tbody>{history.map(item => <tr key={item.date}><td><strong>{item.date}</strong></td><td>{item.shifts}</td><td>{money(item.sales)}</td><td>{money(item.cash)}</td><td><strong className={item.variance === 0 ? 'variance-zero' : 'variance-alert'}>{item.variance > 0 ? '+' : ''}{money(item.variance)}</strong></td><td>{item.closedBy}</td><td><span className="shifts-status is-closed">Closed</span></td></tr>)}</tbody>
            </table>
          </div>
          <p className="shifts-history-note">Historical entries are illustrative demo records and are not connected to a live POS or payment ledger.</p>
        </section>
      )}

      {selectedShift && !showClose && (
        <div className="shifts-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section className="shifts-detail-panel">
            <div className="shifts-modal-heading"><div><span className="admin-eyebrow">SHIFT DETAILS / {selectedShift.id}</span><h2>{selectedShift.staff}</h2><p>{selectedShift.role} · {selectedShift.register}</p></div><button onClick={() => setSelected(null)} aria-label="Close"><X size={18}/></button></div>
            <div className="shifts-detail-status"><span className={`shifts-status ${selectedShift.status === 'Active' ? 'is-active' : selectedShift.status === 'Closed' ? 'is-closed' : 'is-pending'}`}>{selectedShift.status}</span><span>Started {selectedShift.startedAt}</span></div>
            <div className="shifts-detail-grid">
              <SummaryLine label="Opening float" value={money(selectedShift.openingFloat)}/>
              <SummaryLine label="Cash sales" value={money(selectedShift.payments.cash)}/>
              <SummaryLine label="Card sales" value={money(selectedShift.payments.card)}/>
              <SummaryLine label="Digital sales" value={money(selectedShift.payments.digital)}/>
              <SummaryLine label="Refunds" value={money(selectedShift.refunds)}/>
              <SummaryLine label="Cash expenses" value={money(selectedShift.cashExpenses)}/>
              <SummaryLine label="Cash drops" value={money(selectedShift.cashDrops)}/>
              <SummaryLine label="Expected cash" value={money(expectedCash(selectedShift))}/>
            </div>
            {selectedShift.countedCash !== undefined && <div className="shifts-counted-box"><span>Counted cash</span><strong>{money(selectedShift.countedCash)}</strong><small>Variance: {money(selectedShift.countedCash - expectedCash(selectedShift))}</small></div>}
            {selectedShift.status === 'Active' && <button className="admin-primary-button shifts-full-button" onClick={() => openClose(selectedShift)}><StopCircle size={15}/> Submit shift closing</button>}
            {selectedShift.status === 'Closing submitted' && <button className="admin-primary-button shifts-full-button" onClick={() => approveClose(selectedShift)}><Check size={15}/> Approve closing</button>}
            {selectedShift.status === 'Closed' && <div className="shifts-closed-note"><CheckCircle2 size={15}/> Approved by {selectedShift.approvedBy ?? 'Administrator'}</div>}
          </section>
        </div>
      )}

      {showStart && (
        <div className="shifts-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setShowStart(false); }}>
          <section className="shifts-modal">
            <div className="shifts-modal-heading"><div><span className="admin-eyebrow">DAILY OPERATIONS / NEW SHIFT</span><h2>Start a shift</h2><p>Assign a staff member and record the opening cash float.</p></div><button onClick={() => setShowStart(false)} aria-label="Close"><X size={18}/></button></div>
            <form onSubmit={startShift} className="shifts-form">
              <label>Staff member *<input required value={staffName} onChange={event => setStaffName(event.target.value)} placeholder="Enter staff member name"/></label>
              <label>Register<select value={register} onChange={event => setRegister(event.target.value)}><option>Main counter</option><option>Side counter</option><option>Takeaway counter</option></select></label>
              <label>Opening cash float (NPR) *<input required type="number" min="0" value={openingFloat} onChange={event => setOpeningFloat(event.target.value)}/></label>
              <div className="shifts-form-hint"><Wallet size={15}/> Count and confirm the cash in the drawer before starting the shift.</div>
              <div className="shifts-modal-actions"><button type="button" className="shifts-outline-button" onClick={() => setShowStart(false)}>Cancel</button><button type="submit" className="admin-primary-button"><Play size={15}/> Start shift</button></div>
            </form>
          </section>
        </div>
      )}

      {showClose && selectedShift && (
        <div className="shifts-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setShowClose(false); }}>
          <section className="shifts-modal">
            <div className="shifts-modal-heading"><div><span className="admin-eyebrow">SHIFT CLOSING / {selectedShift.id}</span><h2>Reconcile cash</h2><p>Enter the physical cash count before submitting this shift.</p></div><button onClick={() => setShowClose(false)} aria-label="Close"><X size={18}/></button></div>
            <div className="shifts-reconcile-box">
              <div><span>Expected cash</span><strong>{money(expectedCash(selectedShift))}</strong></div>
              <small>Opening float + cash sales − refunds − cash expenses − cash drops</small>
            </div>
            <form onSubmit={submitClose} className="shifts-form">
              <label>Physically counted cash (NPR) *<input required type="number" min="0" value={counted} onChange={event => setCounted(event.target.value)}/></label>
              <div className="shifts-variance-preview"><span>Current variance</span><strong className={Number(counted || 0) - expectedCash(selectedShift) === 0 ? 'variance-zero' : 'variance-alert'}>{money(Number(counted || 0) - expectedCash(selectedShift))}</strong></div>
              <label>Closing notes<textarea rows={3} value={closingNote} onChange={event => setClosingNote(event.target.value)} placeholder="Explain any cash difference or operational issue (optional)"/></label>
              <div className="shifts-form-hint"><AlertCircle size={15}/> Submission sends this closing for review. It does not silently approve a cash variance.</div>
              <div className="shifts-modal-actions"><button type="button" className="shifts-outline-button" onClick={() => setShowClose(false)}>Cancel</button><button type="submit" className="admin-primary-button"><Check size={15}/> Submit closing</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function Kpi({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <div className="shifts-kpi"><div className="shifts-kpi-top"><span>{label}</span>{icon}</div><strong>{value}</strong><small>{detail}</small></div>;
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return <div className="shifts-summary-line"><span>{label}</span><strong>{value}</strong></div>;
}

function PaymentLine({ icon, label, amount, total }: { icon: React.ReactNode; label: string; amount: number; total: number }) {
  const percentage = total > 0 ? amount / total * 100 : 0;
  return <div className="shifts-payment-line"><div className="shifts-payment-label">{icon}<span>{label}</span><strong>{money(amount)}</strong></div><div className="shifts-payment-track"><i style={{ width: `${percentage}%` }}/></div></div>;
}

function ShiftActivity({ shift, onClick }: { shift: Shift; onClick: () => void }) {
  return <button className="shifts-activity-row" onClick={onClick}><span className="shifts-avatar">{shift.staff.split(' ').map(part => part[0]).slice(0, 2).join('')}</span><span className="shifts-activity-person"><strong>{shift.staff}</strong><small>{shift.register} · Started {shift.startedAt}</small></span><span className="shifts-activity-sales">{money(totalSales(shift))}<small>Sales</small></span><ChevronRight size={15}/></button>;
}
