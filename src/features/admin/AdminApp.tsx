import { useEffect, useState } from 'react';
import {
  Bell, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, Coffee, LayoutDashboard, Menu,
  MoreHorizontal, Package, Settings,
  ShoppingBag, Users, Wallet, X, Utensils,
  Truck, ChartNoAxesCombined
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PosPage } from '../pos/PosPage';
import { StaffManagement } from './StaffManagement';
import { MenuManagement } from './MenuManagement';
import { Overview } from './Overview';
import { Inventory } from './Inventory';
import { SuppliersPurchases } from './SuppliersPurchases';
import { Expenses } from './Expenses';
import { ShiftsDayClosing } from './ShiftsDayClosing';
import { SettingsWorkspace } from './Settings';
import { Reports } from './Reports';
import './admin.css';

type Role = 'Admin' | 'Cashier' | 'Waiter';

type Staff = {
  id: number;
  name: string;
  username: string;
  phone: string;
  role: Role;
};

type Page =
  | 'Overview'
  | 'Point of Sale'
  | 'User Management'
  | 'Menu & Categories'
  | 'Inventory'
  | 'Suppliers & Purchases'
  | 'Expenses'
  | 'Shifts & Day Closing'
  | 'Reports'
  | 'Settings';

const navigation: { group: string; items: { label: Page; icon: LucideIcon }[] }[] = [
  { group: 'WORKSPACE', items: [{ label: 'Overview', icon: LayoutDashboard }, { label: 'Point of Sale', icon: ShoppingBag }] },
  { group: 'OPERATIONS', items: [
    { label: 'User Management', icon: Users },
    { label: 'Menu & Categories', icon: Utensils },
    { label: 'Inventory', icon: Package },
    { label: 'Suppliers & Purchases', icon: Truck },
  ] },
  { group: 'FINANCE', items: [
    { label: 'Expenses', icon: Wallet },
    { label: 'Shifts & Day Closing', icon: Clock3 },
    { label: 'Reports', icon: ChartNoAxesCombined },
  ] },
  { group: 'CONFIGURATION', items: [{ label: 'Settings', icon: Settings }] },
];

export function AdminApp() {
  const [page, setPage] = useState<Page>(() => {
    const savedPage = localStorage.getItem('subhashree-admin-page');
    const validPages: Page[] = [
      'Overview',
      'Point of Sale',
      'User Management',
      'Menu & Categories',
      'Inventory',
      'Suppliers & Purchases',
      'Expenses',
      'Shifts & Day Closing',
      'Reports',
      'Settings',
    ];
    return validPages.includes(savedPage as Page)
      ? (savedPage as Page)
      : 'Overview';
  });
  const [staff, setStaff] = useState<Staff[]>([]);
  const [, setStaffLoading] = useState(true);
  const [, setStaffError] = useState('');
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadStaff() {
      setStaffLoading(true);
      setStaffError('');

      try {
        const base = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:4000/api/v1';
        const response = await fetch(`${base}/users`, { credentials: 'include' });

        if (!response.ok) {
          throw new Error(`Staff request failed (${response.status}).`);
        }

        const result = await response.json() as {
          data: {
            id: number;
            username: string;
            name: string;
            phone: string | null;
            legacyRole: string;
          }[];
        };

        if (!Array.isArray(result.data)) {
          throw new Error('The staff API returned an unexpected response.');
        }

        const mapped: Staff[] = result.data.map(person => {
          const role = person.legacyRole.toLowerCase();
          return {
            id: person.id,
            name: person.name,
            username: person.username,
            phone: person.phone ?? '',
            role: role === 'admin' ? 'Admin' : role === 'waiter' ? 'Waiter' : 'Cashier',
          };
        });

        if (!cancelled) setStaff(mapped);
      } catch (error) {
        if (!cancelled) {
          setStaffError(error instanceof Error ? error.message : 'Unable to load staff accounts.');
        }
      } finally {
        if (!cancelled) setStaffLoading(false);
      }
    }

    void loadStaff();
    return () => { cancelled = true; };
  }, []);
if (page === 'Point of Sale') {
    return (
      <div>
        <button className="admin-return" onClick={() => {
          setPage('Overview');
          localStorage.setItem('subhashree-admin-page', 'Overview');
        }}>
          <ChevronLeft size={16} /> Admin workspace
        </button>
        <PosPage />
      </div>
    );
  }

  const selectPage = (next: Page) => {
    setPage(next);
    localStorage.setItem('subhashree-admin-page', next);
    setMobileNav(false);
  };

  return (
    <div className="admin-app">
      {mobileNav && <button className="admin-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <aside className={`admin-sidebar ${mobileNav ? 'mobile-open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-mark"><Coffee size={21} /></div>
          <div><strong>Subhashree</strong><span>CAFÉ MANAGEMENT</span></div>
          <button className="admin-mobile-close" onClick={() => setMobileNav(false)}><X size={19}/></button>
        </div>

        <div className="admin-location">
          <div className="admin-location-icon"><Utensils size={16}/></div>
          <div><strong>Main outlet</strong><span>Biratnagar, Nepal</span></div>
          <ChevronDown size={15}/>
        </div>

        <nav className="admin-nav">
          {navigation.map(group => (
            <div className="admin-nav-group" key={group.group}>
              <span className="admin-nav-label">{group.group}</span>
              {group.items.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    className={`admin-nav-item ${page === item.label ? 'active' : ''}`}
                    onClick={() => selectPage(item.label)}
                  >
                    <Icon size={17}/><span>{item.label}</span>
                    {item.label === 'User Management' && <span className="admin-nav-count">{staff.length}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-help">
            <CircleHelp size={18}/>
            <div><strong>Need help?</strong><span>View support resources</span></div>
            <ChevronRight size={15}/>
          </div>
          <div className="admin-account">
            <div className="admin-avatar">AD</div>
            <div><strong>Administrator</strong><span>Admin account</span></div>
            <MoreHorizontal size={18}/>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-menu-button" onClick={() => setMobileNav(true)}><Menu size={20}/></button>
          <div className="admin-breadcrumb">Workspace <ChevronRight size={14}/> <strong>{page}</strong></div>
          <div className="admin-top-actions">
            <span className="admin-date"><Clock3 size={15}/> Café operations</span>
            <button className="admin-icon-button" aria-label="Notifications"><Bell size={18}/><i/></button>
            <div className="admin-top-profile"><div className="admin-avatar">AD</div><div><strong>Administrator</strong><span>Admin</span></div><ChevronDown size={14}/></div>
          </div>
        </header>

        <main className="admin-content">
          {page === 'Overview' ? (
            <Overview onNavigate={selectPage} />
                    ) : page === 'Inventory' ? (
            <Inventory />
          ) : page === 'Menu & Categories' ? (
            <MenuManagement />
          ) : page === 'User Management' ? (
            <StaffManagement />
          ) : page === 'Suppliers & Purchases' ? (
            <SuppliersPurchases />
          ) : page === 'Shifts & Day Closing' ? (
            <ShiftsDayClosing />
          ) : page === 'Expenses' ? (
            <Expenses />
          ) : page === 'Reports' ? (
            <Reports />
          ) : page === 'Settings' ? (
            <SettingsWorkspace />
          ) : (
            <div className="admin-page-heading">
              <div><span className="admin-eyebrow">WORKSPACE / MANAGEMENT</span><h1>{page}</h1><p>This module is planned for the next implementation phase.</p></div>
            </div>
          )}
        </main>
      </div>


    </div>
  );
}
