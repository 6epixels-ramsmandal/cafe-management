import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Coffee,
  CreditCard,
  Package,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';

type Destination =
  | 'Point of Sale'
  | 'Reports'
  | 'User Management'
  | 'Menu & Categories'
  | 'Inventory'
  | 'Suppliers & Purchases'
  | 'Expenses'
  | 'Shifts & Day Closing';

type Props = {
  onNavigate: (page: Destination) => void;
};

const weeklySales = [
  { day: 'Mon', revenue: 18500, orders: 54 },
  { day: 'Tue', revenue: 22400, orders: 67 },
  { day: 'Wed', revenue: 19800, orders: 59 },
  { day: 'Thu', revenue: 28450, orders: 86 },
  { day: 'Fri', revenue: 31200, orders: 94 },
  { day: 'Sat', revenue: 26700, orders: 81 },
  { day: 'Sun', revenue: 29500, orders: 89 },
];

const monthlySales = [
  { day: 'Week 1', revenue: 142000, orders: 410 },
  { day: 'Week 2', revenue: 158000, orders: 465 },
  { day: 'Week 3', revenue: 149000, orders: 438 },
  { day: 'Week 4', revenue: 176000, orders: 512 },
];

const recentOrders = [
  { id: '#ORD-1086', customer: 'Walk-in customer', time: '10:42 AM', amount: 850, status: 'Completed' },
  { id: '#ORD-1085', customer: 'Walk-in customer', time: '10:36 AM', amount: 620, status: 'Preparing' },
  { id: '#ORD-1084', customer: 'Aarav Sharma', time: '10:21 AM', amount: 1250, status: 'Completed' },
  { id: '#ORD-1083', customer: 'Walk-in customer', time: '10:08 AM', amount: 430, status: 'Completed' },
];

const formatNpr = (value: number) =>
  `रु ${value.toLocaleString('en-IN')}`;

export function Overview({ onNavigate }: Props) {
  const [period, setPeriod] = useState<'7 days' | '30 days'>('7 days');
  const sales = period === '7 days' ? weeklySales : monthlySales;
  const maxRevenue = Math.max(...sales.map((item) => item.revenue));

  return (
    <div className="overview-page">
      <div className="admin-page-heading overview-heading">
        <div>
          <span className="admin-eyebrow">WORKSPACE / OVERVIEW</span>
          <h1>Good morning, Administrator</h1>
          <p>Here's what's happening at your café today.</p>
        </div>
        <button
          className="admin-primary-button"
          onClick={() => onNavigate('Point of Sale')}
        >
          <ShoppingBag size={15} /> New sale
        </button>
      </div>

      <div className="overview-demo-notice">
        <Activity size={14} />
        <span>Preview mode · Illustrative data for frontend development</span>
      </div>

      <section className="admin-metrics overview-metrics">
        <div className="admin-metric">
          <div className="admin-metric-top">
            <span>Today's revenue</span><Wallet size={18} />
          </div>
          <strong>रु 28,450</strong>
          <small className="overview-positive"><ArrowUpRight size={12} /> 12.4% vs previous day</small>
        </div>

        <div className="admin-metric">
          <div className="admin-metric-top">
            <span>Orders today</span><ShoppingBag size={18} />
          </div>
          <strong>86</strong>
          <small className="overview-positive"><ArrowUpRight size={12} /> 8.2% vs previous day</small>
        </div>

        <div className="admin-metric">
          <div className="admin-metric-top">
            <span>Average order value</span><CreditCard size={18} />
          </div>
          <strong>रु 331</strong>
          <small>Across completed orders</small>
        </div>

        <div className="admin-metric">
          <div className="admin-metric-top">
            <span>Low-stock items</span><Package size={18} />
          </div>
          <strong>06</strong>
          <small className="overview-warning-text">Requires attention</small>
        </div>
      </section>

      <div className="overview-main-grid">
        <section className="admin-panel overview-sales-panel">
          <div className="admin-panel-heading overview-section-heading">
            <div>
              <h2>Sales performance</h2>
              <p>Revenue generated across the outlet</p>
            </div>
            <select
              className="overview-period-select"
              value={period}
              onChange={(event) => setPeriod(event.target.value as '7 days' | '30 days')}
              aria-label="Sales reporting period"
            >
              <option value="7 days">Last 7 days</option>
              <option value="30 days">Last 30 days</option>
            </select>
          </div>

          <div className="overview-chart-summary">
            <div>
              <span>Total revenue</span>
              <strong>{formatNpr(sales.reduce((sum, item) => sum + item.revenue, 0))}</strong>
            </div>
            <div>
              <span>Total orders</span>
              <strong>{sales.reduce((sum, item) => sum + item.orders, 0)}</strong>
            </div>
          </div>

          <div className="overview-chart" role="img" aria-label="Illustrative revenue chart">
            {sales.map((item) => (
              <div className="overview-chart-column" key={item.day}>
                <div className="overview-chart-track">
                  <div
                    className="overview-chart-bar"
                    style={{ height: `${Math.max(5, (item.revenue / maxRevenue) * 100)}%` }}
                    title={`${item.day}: ${formatNpr(item.revenue)}`}
                  />
                </div>
                <span>{item.day}</span>
              </div>
            ))}
          </div>
          <div className="overview-chart-footnote">Revenue values shown in NPR · Demo data</div>
        </section>

        <section className="admin-panel overview-attention-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Needs attention</h2>
              <p>Items requiring operational follow-up</p>
            </div>
            <span className="overview-alert-count">3</span>
          </div>

          <button className="overview-alert-row" onClick={() => onNavigate('Inventory')}>
            <span className="overview-alert-icon warning"><AlertTriangle size={17} /></span>
            <span className="overview-alert-copy">
              <strong>Low stock detected</strong>
              <small>6 ingredients below reorder level</small>
            </span>
            <ArrowRight size={15} />
          </button>

          <button className="overview-alert-row" onClick={() => onNavigate('Suppliers & Purchases')}>
            <span className="overview-alert-icon neutral"><Truck size={17} /></span>
            <span className="overview-alert-copy">
              <strong>Purchase follow-up</strong>
              <small>2 purchase orders awaiting receipt</small>
            </span>
            <ArrowRight size={15} />
          </button>

          <button className="overview-alert-row" onClick={() => onNavigate('Shifts & Day Closing')}>
            <span className="overview-alert-icon neutral"><Clock3 size={17} /></span>
            <span className="overview-alert-copy">
              <strong>Shift reconciliation</strong>
              <small>1 shift pending closing review</small>
            </span>
            <ArrowRight size={15} />
          </button>

          <button className="overview-view-all" onClick={() => onNavigate('Inventory')}>
            Review operations <ArrowRight size={14} />
          </button>
        </section>
      </div>

      <div className="overview-bottom-grid">
        <section className="admin-panel overview-orders-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Recent orders</h2>
              <p>Latest activity from the point of sale</p>
            </div>
            <button className="admin-subtle-button" onClick={() => onNavigate('Point of Sale')}>
              Open POS <ArrowRight size={14} />
            </button>
          </div>

          <div className="overview-orders-table-wrap">
            <table className="overview-orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Time</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="overview-order-id">{order.id}</td>
                    <td>{order.customer}</td>
                    <td>{order.time}</td>
                    <td className="overview-order-amount">{formatNpr(order.amount)}</td>
                    <td><span className={`overview-order-status ${order.status.toLowerCase()}`}>{order.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-panel overview-quick-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Common administrative tasks</p>
            </div>
          </div>

          <button className="overview-quick-action" onClick={() => onNavigate('Menu & Categories')}>
            <span><Coffee size={16} /></span>
            <div><strong>Update menu</strong><small>Items, categories and pricing</small></div>
            <ArrowRight size={15} />
          </button>

          <button className="overview-quick-action" onClick={() => onNavigate('User Management')}>
            <span><Users size={16} /></span>
            <div><strong>Manage users</strong><small>Staff accounts and access</small></div>
            <ArrowRight size={15} />
          </button>

          <button className="overview-quick-action" onClick={() => onNavigate('Expenses')}>
            <span><Wallet size={16} /></span>
            <div><strong>Record expense</strong><small>Track café operating costs</small></div>
            <ArrowRight size={15} />
          </button>

          <button className="overview-quick-action" onClick={() => onNavigate('Reports')}>
            <span><ArrowDownRight size={16} /></span>
            <div><strong>View reports</strong><small>Explore business performance</small></div>
            <ArrowRight size={15} />
          </button>
        </section>
      </div>

      <div className="overview-footer-note">
        <Users size={14} />
        <span>Staff accounts are currently loaded from the existing system.</span>
        <button onClick={() => onNavigate('User Management')}>View staff</button>
      </div>
    </div>
  );
}
