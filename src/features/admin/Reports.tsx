import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Download,
  Filter,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

type ReportTab = 'Overview' | 'Sales' | 'Menu performance' | 'Inventory' | 'Staff & shifts';
type Period = 'Today' | '7 days' | '30 days' | 'This month';

const periods: Period[] = ['Today', '7 days', '30 days', 'This month'];

const salesSeries: Record<Period, { label: string; revenue: number; orders: number }[]> = {
  Today: [
    { label: '8 AM', revenue: 1800, orders: 6 },
    { label: '10 AM', revenue: 3200, orders: 10 },
    { label: '12 PM', revenue: 6100, orders: 19 },
    { label: '2 PM', revenue: 4800, orders: 14 },
    { label: '4 PM', revenue: 3600, orders: 11 },
    { label: '6 PM', revenue: 5200, orders: 16 },
    { label: '8 PM', revenue: 3750, orders: 10 },
  ],
  '7 days': [
    { label: 'Mon', revenue: 18500, orders: 54 },
    { label: 'Tue', revenue: 22400, orders: 67 },
    { label: 'Wed', revenue: 19800, orders: 59 },
    { label: 'Thu', revenue: 28450, orders: 86 },
    { label: 'Fri', revenue: 31200, orders: 94 },
    { label: 'Sat', revenue: 26700, orders: 81 },
    { label: 'Sun', revenue: 29500, orders: 89 },
  ],
  '30 days': [
    { label: 'Week 1', revenue: 142000, orders: 410 },
    { label: 'Week 2', revenue: 158000, orders: 465 },
    { label: 'Week 3', revenue: 149000, orders: 438 },
    { label: 'Week 4', revenue: 176000, orders: 512 },
  ],
  'This month': [
    { label: 'Week 1', revenue: 142000, orders: 410 },
    { label: 'Week 2', revenue: 158000, orders: 465 },
    { label: 'Week 3', revenue: 149000, orders: 438 },
    { label: 'Week 4', revenue: 176000, orders: 512 },
  ],
};

const menuRows = [
  { name: 'Cappuccino', category: 'Coffee', sold: 286, revenue: 85800, share: 24 },
  { name: 'Chicken Momo', category: 'Main course', sold: 214, revenue: 64200, share: 18 },
  { name: 'Cold Coffee', category: 'Beverages', sold: 198, revenue: 59400, share: 16 },
  { name: 'Masala Tea', category: 'Tea', sold: 176, revenue: 17600, share: 12 },
  { name: 'Veg Sandwich', category: 'Snacks', sold: 142, revenue: 42600, share: 11 },
  { name: 'French Fries', category: 'Snacks', sold: 118, revenue: 35400, share: 9 },
];

const inventoryRows = [
  { name: 'Arabica coffee beans', category: 'Beverages', opening: '12.5 kg', used: '8.2 kg', closing: '4.3 kg', status: 'Low stock' },
  { name: 'Whole milk', category: 'Dairy', opening: '42 L', used: '31 L', closing: '11 L', status: 'Healthy' },
  { name: 'Chicken', category: 'Fresh food', opening: '18 kg', used: '14.5 kg', closing: '3.5 kg', status: 'Low stock' },
  { name: 'Paper cups', category: 'Packaging', opening: '850 pcs', used: '420 pcs', closing: '430 pcs', status: 'Healthy' },
  { name: 'Cooking oil', category: 'Kitchen', opening: '20 L', used: '12 L', closing: '8 L', status: 'Healthy' },
];

const staffRows = [
  { name: 'Aarav Sharma', role: 'Cashier', orders: 42, sales: 14250, hours: '8.0 hrs', variance: 0 },
  { name: 'Priya Rai', role: 'Barista', orders: 36, sales: 11800, hours: '7.5 hrs', variance: 0 },
  { name: 'Suman Thapa', role: 'Cashier', orders: 29, sales: 9650, hours: '8.0 hrs', variance: -50 },
  { name: 'Anita Shah', role: 'Waiter', orders: 24, sales: 7820, hours: '6.5 hrs', variance: 0 },
];

const paymentRows = [
  { name: 'Cash', amount: 68400, share: 48, color: 'cash' },
  { name: 'Digital wallet', amount: 42750, share: 30, color: 'wallet' },
  { name: 'Card / Bank', amount: 31350, share: 22, color: 'card' },
];

const formatNpr = (value: number) => `रु ${value.toLocaleString('en-IN')}`;

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) =>
    row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function Reports() {
  const [tab, setTab] = useState<ReportTab>('Overview');
  const [period, setPeriod] = useState<Period>('7 days');
  const [search, setSearch] = useState('');

  const series = salesSeries[period];
  const totalRevenue = series.reduce((sum, item) => sum + item.revenue, 0);
  const totalOrders = series.reduce((sum, item) => sum + item.orders, 0);
  const averageOrder = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;
  const maxRevenue = Math.max(...series.map((item) => item.revenue));

  const filteredMenu = useMemo(
    () => menuRows.filter((row) =>
      `${row.name} ${row.category}`.toLowerCase().includes(search.toLowerCase())
    ),
    [search]
  );

  const filteredInventory = useMemo(
    () => inventoryRows.filter((row) =>
      `${row.name} ${row.category} ${row.status}`.toLowerCase().includes(search.toLowerCase())
    ),
    [search]
  );

  const filteredStaff = useMemo(
    () => staffRows.filter((row) =>
      `${row.name} ${row.role}`.toLowerCase().includes(search.toLowerCase())
    ),
    [search]
  );

  const exportReport = () => {
    if (tab === 'Sales' || tab === 'Overview') {
      downloadCsv('subhashree-sales-report.csv', [
        ['Period', period],
        ['Metric', 'Value'],
        ['Total revenue', totalRevenue],
        ['Total orders', totalOrders],
        ['Average order value', averageOrder],
        [],
        ['Interval', 'Revenue (NPR)', 'Orders'],
        ...series.map((item) => [item.label, item.revenue, item.orders]),
      ]);
    } else if (tab === 'Menu performance') {
      downloadCsv('subhashree-menu-performance.csv', [
        ['Item', 'Category', 'Units sold', 'Revenue (NPR)', 'Sales share (%)'],
        ...filteredMenu.map((row) => [row.name, row.category, row.sold, row.revenue, row.share]),
      ]);
    } else if (tab === 'Inventory') {
      downloadCsv('subhashree-inventory-report.csv', [
        ['Item', 'Category', 'Opening stock', 'Consumed', 'Closing stock', 'Status'],
        ...filteredInventory.map((row) => [row.name, row.category, row.opening, row.used, row.closing, row.status]),
      ]);
    } else {
      downloadCsv('subhashree-staff-performance.csv', [
        ['Staff member', 'Role', 'Orders', 'Sales (NPR)', 'Hours', 'Cash variance (NPR)'],
        ...filteredStaff.map((row) => [row.name, row.role, row.orders, row.sales, row.hours, row.variance]),
      ]);
    }
  };

  return (
    <div className="reports-page">
      <div className="admin-page-heading reports-heading">
        <div>
          <span className="admin-eyebrow">FINANCE / BUSINESS INTELLIGENCE</span>
          <h1>Reports</h1>
          <p>Understand performance across sales, menu, inventory and your team.</p>
        </div>
        <div className="reports-heading-actions">
          <label className="reports-period-select">
            <CalendarDays size={15} />
            <select value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
              {periods.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <ChevronDown size={13} />
          </label>
          <button className="admin-primary-button" onClick={exportReport}>
            <Download size={15} /> Export report
          </button>
        </div>
      </div>

      <div className="reports-demo-notice">
        <Activity size={14} />
        <span>Preview mode · Illustrative data for frontend development. Figures are not connected to live transactions.</span>
      </div>

      <div className="reports-toolbar">
        <div className="reports-tabs" role="tablist" aria-label="Report categories">
          {(['Overview', 'Sales', 'Menu performance', 'Inventory', 'Staff & shifts'] as ReportTab[]).map((item) => (
            <button
              key={item}
              role="tab"
              aria-selected={tab === item}
              className={tab === item ? 'is-active' : ''}
              onClick={() => { setTab(item); setSearch(''); }}
            >
              {item}
            </button>
          ))}
        </div>
        <span className="reports-outlet-label">Main outlet <span>·</span> Biratnagar</span>
      </div>

      {(tab === 'Overview' || tab === 'Sales') && (
        <>
          <section className="reports-kpis">
            <article className="reports-kpi">
              <div className="reports-kpi-top"><span>Total revenue</span><Wallet size={17} /></div>
              <strong>{formatNpr(totalRevenue)}</strong>
              <small className="reports-positive"><ArrowUpRight size={12} /> 12.4% <span>vs previous period</span></small>
            </article>
            <article className="reports-kpi">
              <div className="reports-kpi-top"><span>Orders completed</span><ShoppingBag size={17} /></div>
              <strong>{totalOrders.toLocaleString('en-IN')}</strong>
              <small className="reports-positive"><ArrowUpRight size={12} /> 8.2% <span>vs previous period</span></small>
            </article>
            <article className="reports-kpi">
              <div className="reports-kpi-top"><span>Average order value</span><TrendingUp size={17} /></div>
              <strong>{formatNpr(averageOrder)}</strong>
              <small className="reports-positive"><ArrowUpRight size={12} /> 3.8% <span>vs previous period</span></small>
            </article>
            <article className="reports-kpi">
              <div className="reports-kpi-top"><span>Items per order</span><Package size={17} /></div>
              <strong>2.4</strong>
              <small className="reports-neutral">Average basket size</small>
            </article>
          </section>

          <div className="reports-main-grid">
            <section className="reports-card reports-sales-card">
              <div className="reports-card-heading">
                <div><h2>Sales performance</h2><p>Revenue generated across the selected period</p></div>
                <span className="reports-chart-legend"><i /> Revenue</span>
              </div>
              <div className="reports-chart">
                <div className="reports-y-axis">
                  <span>{formatNpr(maxRevenue).replace('रु ', '')}</span>
                  <span>{formatNpr(maxRevenue * .66).replace('रु ', '')}</span>
                  <span>{formatNpr(maxRevenue * .33).replace('रु ', '')}</span>
                  <span>0</span>
                </div>
                <div className="reports-chart-area">
                  <div className="reports-chart-grid"><i /><i /><i /><i /></div>
                  <div className="reports-bars">
                    {series.map((item) => (
                      <div className="reports-bar-column" key={item.label}>
                        <div className="reports-bar-track">
                          <div
                            className="reports-bar"
                            style={{ height: `${Math.max(5, (item.revenue / maxRevenue) * 100)}%` }}
                            title={`${item.label}: ${formatNpr(item.revenue)} · ${item.orders} orders`}
                          />
                        </div>
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="reports-chart-foot">
                <span>{period === 'Today' ? 'Hourly performance' : 'Revenue by reporting interval'}</span>
                <strong>{formatNpr(totalRevenue)}</strong>
              </div>
            </section>

            <section className="reports-card reports-payment-card">
              <div className="reports-card-heading">
                <div><h2>Payment breakdown</h2><p>Collection by payment method</p></div>
                <button className="reports-icon-button" aria-label="Payment breakdown"><Wallet size={16} /></button>
              </div>
              <div className="reports-payment-total">
                <span>Total collected</span>
                <strong>{formatNpr(142500)}</strong>
              </div>
              <div className="reports-payment-lines">
                {paymentRows.map((item) => (
                  <div className="reports-payment-row" key={item.name}>
                    <div><span><i className={`reports-payment-dot ${item.color}`} />{item.name}</span><strong>{formatNpr(item.amount)}</strong></div>
                    <div className="reports-payment-track"><i className={item.color} style={{ width: `${item.share}%` }} /></div>
                    <small>{item.share}% of collected payments</small>
                  </div>
                ))}
              </div>
              <p className="reports-card-footnote">Illustrative collection mix for the selected reporting view.</p>
            </section>
          </div>

          {tab === 'Overview' && (
            <div className="reports-lower-grid">
              <section className="reports-card">
                <div className="reports-card-heading">
                  <div><h2>Top performing items</h2><p>Highest revenue contributors</p></div>
                  <button className="reports-text-button" onClick={() => setTab('Menu performance')}>View all</button>
                </div>
                <div className="reports-simple-list">
                  {menuRows.slice(0, 4).map((item, index) => (
                    <div className="reports-simple-row" key={item.name}>
                      <span className="reports-rank">{String(index + 1).padStart(2, '0')}</span>
                      <div><strong>{item.name}</strong><small>{item.sold} units sold</small></div>
                      <strong>{formatNpr(item.revenue)}</strong>
                    </div>
                  ))}
                </div>
              </section>
              <section className="reports-card">
                <div className="reports-card-heading">
                  <div><h2>Operational snapshot</h2><p>Key activity indicators</p></div>
                  <Activity size={17} />
                </div>
                <div className="reports-snapshot">
                  <div><span>Active staff</span><strong>7</strong><small>Across current shifts</small></div>
                  <div><span>Low stock items</span><strong>6</strong><small className="reports-warning">Needs attention</small></div>
                  <div><span>Pending day closings</span><strong>2</strong><small>Awaiting review</small></div>
                </div>
              </section>
            </div>
          )}
          {tab === 'Sales' && (
            <section className="reports-card reports-sales-detail">
              <div className="reports-card-heading">
                <div><h2>Sales by interval</h2><p>Detailed revenue and order volume</p></div>
              </div>
              <div className="reports-table-wrap">
                <table className="reports-table">
                  <thead><tr><th>Interval</th><th>Orders</th><th>Revenue</th><th>Average order</th></tr></thead>
                  <tbody>{series.map((item) => (
                    <tr key={item.label}><td><strong>{item.label}</strong></td><td>{item.orders}</td><td>{formatNpr(item.revenue)}</td><td>{formatNpr(Math.round(item.revenue / item.orders))}</td></tr>
                  ))}</tbody>
                  <tfoot><tr><td>Total</td><td>{totalOrders}</td><td>{formatNpr(totalRevenue)}</td><td>{formatNpr(averageOrder)}</td></tr></tfoot>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {tab === 'Menu performance' && (
        <section className="reports-card reports-data-card">
          <div className="reports-card-heading">
            <div><h2>Menu performance</h2><p>Understand which products drive sales and revenue.</p></div>
            <label className="reports-search"><Filter size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search menu items" /></label>
          </div>
          <div className="reports-table-wrap">
            <table className="reports-table">
              <thead><tr><th>Menu item</th><th>Category</th><th>Units sold</th><th>Revenue</th><th>Sales share</th></tr></thead>
              <tbody>{filteredMenu.map((row) => (
                <tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.category}</td><td>{row.sold}</td><td>{formatNpr(row.revenue)}</td><td><div className="reports-share"><i style={{ width: `${row.share}%` }} /><span>{row.share}%</span></div></td></tr>
              ))}</tbody>
            </table>
            {filteredMenu.length === 0 && <div className="reports-empty">No menu items match your search.</div>}
          </div>
          <div className="reports-table-summary"><span>{filteredMenu.length} menu items</span><strong>{formatNpr(filteredMenu.reduce((sum, row) => sum + row.revenue, 0))} total shown</strong></div>
        </section>
      )}

      {tab === 'Inventory' && (
        <>
          <section className="reports-kpis reports-kpis-compact">
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Tracked items</span><Package size={17} /></div><strong>48</strong><small className="reports-neutral">Across all categories</small></article>
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Low stock</span><ArrowDownRight size={17} /></div><strong>6</strong><small className="reports-warning">Reorder recommended</small></article>
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Stock adjustments</span><Activity size={17} /></div><strong>12</strong><small className="reports-neutral">In selected period</small></article>
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Recorded wastage</span><TrendingUp size={17} /></div><strong>2.8 kg</strong><small className="reports-neutral">Illustrative quantity</small></article>
          </section>
          <section className="reports-card reports-data-card">
            <div className="reports-card-heading">
              <div><h2>Stock movement summary</h2><p>Opening stock, consumption and remaining quantity.</p></div>
              <label className="reports-search"><Filter size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search stock items" /></label>
            </div>
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead><tr><th>Stock item</th><th>Category</th><th>Opening stock</th><th>Consumed</th><th>Closing stock</th><th>Status</th></tr></thead>
                <tbody>{filteredInventory.map((row) => (
                  <tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.category}</td><td>{row.opening}</td><td>{row.used}</td><td>{row.closing}</td><td><span className={`reports-status ${row.status === 'Low stock' ? 'is-warning' : 'is-good'}`}>{row.status}</span></td></tr>
                ))}</tbody>
              </table>
              {filteredInventory.length === 0 && <div className="reports-empty">No stock items match your search.</div>}
            </div>
          </section>
        </>
      )}

      {tab === 'Staff & shifts' && (
        <>
          <section className="reports-kpis reports-kpis-compact">
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Staff on report</span><Users size={17} /></div><strong>7</strong><small className="reports-neutral">Active team members</small></article>
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Orders handled</span><ShoppingBag size={17} /></div><strong>131</strong><small className="reports-neutral">Across all listed staff</small></article>
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Sales attributed</span><Wallet size={17} /></div><strong>{formatNpr(43520)}</strong><small className="reports-neutral">Illustrative staff total</small></article>
            <article className="reports-kpi"><div className="reports-kpi-top"><span>Closing variance</span><Activity size={17} /></div><strong>{formatNpr(50)}</strong><small className="reports-warning">One variance recorded</small></article>
          </section>
          <section className="reports-card reports-data-card">
            <div className="reports-card-heading">
              <div><h2>Staff performance</h2><p>Sales and shift activity by team member.</p></div>
              <label className="reports-search"><Filter size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search staff" /></label>
            </div>
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead><tr><th>Staff member</th><th>Role</th><th>Orders</th><th>Sales</th><th>Hours worked</th><th>Cash variance</th></tr></thead>
                <tbody>{filteredStaff.map((row) => (
                  <tr key={row.name}><td><strong>{row.name}</strong></td><td>{row.role}</td><td>{row.orders}</td><td>{formatNpr(row.sales)}</td><td>{row.hours}</td><td><span className={row.variance < 0 ? 'reports-negative' : 'reports-positive'}>{row.variance === 0 ? '—' : `−${formatNpr(Math.abs(row.variance))}`}</span></td></tr>
                ))}</tbody>
              </table>
              {filteredStaff.length === 0 && <div className="reports-empty">No staff members match your search.</div>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
