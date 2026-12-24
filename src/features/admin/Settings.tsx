import { useMemo, useState } from 'react'; import { Building2, MapPin, ShoppingBag, Utensils, Package, Wallet, Users, Bell, Plug, ShieldCheck, SlidersHorizontal, Search, Plus, Check, ChevronRight, Save, Pencil, Monitor, Smartphone, Printer, X, LockKeyhole, History, CreditCard, ReceiptText, Mail, Phone, RefreshCw } from 'lucide-react';

type Section = {
  id: string;
  label: string;
  group: string;
  description: string;
  icon: typeof Building2;
};

const sections: Section[] = [
  { id: 'business', label: 'Business profile', group: 'BUSINESS', description: 'Business identity, legal information and regional defaults.', icon: Building2 },
  { id: 'outlets', label: 'Outlets & locations', group: 'BUSINESS', description: 'Manage branches, operating hours and outlet configuration.', icon: MapPin },
  { id: 'pos', label: 'POS & ordering', group: 'OPERATIONS', description: 'Configure order processing, registers and receipts.', icon: ShoppingBag },
  { id: 'menu', label: 'Menu & pricing', group: 'OPERATIONS', description: 'Set pricing, availability and menu behavior.', icon: Utensils },
  { id: 'inventory', label: 'Inventory & procurement', group: 'OPERATIONS', description: 'Control stock rules, purchasing and recipe consumption.', icon: Package },
  { id: 'finance', label: 'Finance & taxation', group: 'FINANCE', description: 'Configure tax, payment and financial controls.', icon: Wallet },
  { id: 'access', label: 'Employees & access', group: 'PEOPLE', description: 'Create custom roles and manage granular permissions.', icon: Users },
  { id: 'notifications', label: 'Notifications', group: 'SYSTEM', description: 'Manage operational alerts and delivery preferences.', icon: Bell },
  { id: 'integrations', label: 'Integrations', group: 'SYSTEM', description: 'Connect payment, printing and external services.', icon: Plug },
  { id: 'security', label: 'Security & audit', group: 'SYSTEM', description: 'Manage access security and review configuration activity.', icon: ShieldCheck },
  { id: 'system', label: 'System preferences', group: 'SYSTEM', description: 'Manage application defaults, exports and backups.', icon: SlidersHorizontal },
];

const initialOutlets = [
  { id: 'OUT-001', name: 'Main outlet', code: 'MAIN', address: 'Biratnagar, Nepal', manager: 'Administrator', hours: '07:00 AM – 09:00 PM', status: 'Active', phone: '', email: '', openDays: 'Sunday – Saturday', capacity: '48', terminals: '2', overrideHours: false, overrideReceipt: false, overrideMenu: false },
  { id: 'OUT-002', name: 'City outlet', code: 'CITY', address: 'Biratnagar, Nepal', manager: 'Store manager', hours: '08:00 AM – 10:00 PM', status: 'Active', phone: '', email: '', openDays: 'Sunday – Saturday', capacity: '32', terminals: '2', overrideHours: false, overrideReceipt: true, overrideMenu: false },
  { id: 'OUT-003', name: 'East outlet', code: 'EAST', address: 'Itahari, Nepal', manager: 'Unassigned', hours: '08:00 AM – 08:00 PM', status: 'Inactive', phone: '', email: '', openDays: 'Sunday – Friday', capacity: '24', terminals: '1', overrideHours: true, overrideReceipt: false, overrideMenu: false },
];

const permissionGroups = [
  { name: 'Workspace', permissions: ['View overview', 'View reports', 'Export reports'] },
  { name: 'Operations', permissions: ['Manage menu', 'Manage inventory', 'Create purchase orders', 'Approve purchases', 'Receive goods'] },
  { name: 'Finance', permissions: ['Record expenses', 'Approve expenses', 'Manage payments', 'Approve day closing'] },
  { name: 'People & system', permissions: ['Manage employees', 'Manage roles', 'Manage settings', 'View audit log'] },
];

const initialRoles = [
  { id: 1, name: 'Administrator', description: 'Full business administration', users: 1, permissions: permissionGroups.flatMap(g => g.permissions) },
  { id: 2, name: 'Store manager', description: 'Outlet operations and approvals', users: 2, permissions: ['View overview', 'View reports', 'Manage menu', 'Manage inventory', 'Create purchase orders', 'Approve purchases', 'Receive goods', 'Record expenses', 'Approve expenses', 'Approve day closing'] },
  { id: 3, name: 'Cashier', description: 'Point of sale and shift operations', users: 3, permissions: ['View overview', 'Record expenses'] },
];


function Field({ label, value, onChange, type = 'text', options }: {
  label: string; value?: string; onChange?: (value: string) => void;
  type?: string; options?: string[];
}) {
  return <label className="settings-field"><span>{label}</span>
    {options ? <select value={value} onChange={e => onChange?.(e.target.value)}>
      {options.map(option => <option key={option}>{option}</option>)}
    </select> : <input type={type} value={value ?? ''} onChange={e => onChange?.(e.target.value)} />}
  </label>;
}

function Toggle({ label, detail, initial = true }: { label: string; detail?: string; initial?: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  return <div className="settings-toggle-row"><div><strong>{label}</strong>{detail && <small>{detail}</small>}</div>
    <button type="button" role="switch" aria-checked={enabled} className={`settings-switch ${enabled ? 'on' : ''}`} onClick={() => setEnabled(!enabled)}><i /></button>
  </div>;
}

export function SettingsWorkspace() {
  const [active, setActive] = useState('business');
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [scope, setScope] = useState('Business');
  const [outletId, setOutletId] = useState('OUT-001');
  const [outlets, setOutlets] = useState(initialOutlets);
  const [roles, setRoles] = useState(initialRoles);
  const [roleId, setRoleId] = useState(1);
  const [roleSearch, setRoleSearch] = useState('');
  const [settingsSearch, setSettingsSearch] = useState('');
  const [editingOutlet, setEditingOutlet] = useState<typeof initialOutlets[number] | null>(null);
  const [showOutletForm, setShowOutletForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [business, setBusiness] = useState({
    name: 'Subha Shree', legalName: 'Subha Shree',
    type: 'Café / Restaurant', pan: '', vat: '',
    phone: '', email: '', website: '',
    address: 'Biratnagar, Nepal', country: 'Nepal',
    currency: 'NPR', timezone: 'Asia/Kathmandu',
    dateFormat: 'DD/MM/YYYY', timeFormat: '12-hour',
    language: 'English'
  });
  const [newRole, setNewRole] = useState('');
  const [formOutlet, setFormOutlet] = useState({
    name: '', code: '', address: '', manager: 'Unassigned',
    hours: '07:00 AM – 09:00 PM', status: 'Active',
    phone: '', email: '', openDays: 'Sunday – Saturday',
    capacity: '30', terminals: '1',
    overrideHours: false, overrideReceipt: false, overrideMenu: false
  });

  const section = sections.find(item => item.id === active) ?? sections[0];

  const openSettingsSection = (sectionId: string) => {
    setActive(sectionId);
    setShowWorkspace(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const returnToSettingsOverview = () => {
    setShowWorkspace(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const activeOutlet = outlets.find(item => item.id === outletId) ?? outlets[0];
  const currentRole = roles.find(role => role.id === roleId) ?? roles[0];

  const filteredRoles = useMemo(() => roles.filter(role =>
    role.name.toLowerCase().includes(roleSearch.toLowerCase())
  ), [roles, roleSearch]);

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2800);
  };

  const save = () => notify('Changes saved in this demonstration workspace.');

  const updateBusiness = (key: keyof typeof business, value: string) => {
    setBusiness(current => ({ ...current, [key]: value }));
  };

  const openNewOutlet = () => {
    setEditingOutlet(null);
    setFormOutlet({
      name: '', code: '', address: '', manager: 'Unassigned',
      hours: '07:00 AM – 09:00 PM', status: 'Active',
      phone: '', email: '', openDays: 'Sunday – Saturday',
      capacity: '30', terminals: '1',
      overrideHours: false, overrideReceipt: false, overrideMenu: false
    });
    setShowOutletForm(true);
  };

  const editOutlet = (outlet: typeof initialOutlets[number]) => {
    setEditingOutlet(outlet);
    setFormOutlet({
      name: outlet.name, code: outlet.code, address: outlet.address,
      manager: outlet.manager, hours: outlet.hours, status: outlet.status,
      phone: outlet.phone, email: outlet.email, openDays: outlet.openDays,
      capacity: outlet.capacity, terminals: outlet.terminals,
      overrideHours: outlet.overrideHours,
      overrideReceipt: outlet.overrideReceipt,
      overrideMenu: outlet.overrideMenu
    });
    setShowOutletForm(true);
  };

  const saveOutlet = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formOutlet.name.trim() || !formOutlet.code.trim()) return;
    if (editingOutlet) {
      setOutlets(items => items.map(item => item.id === editingOutlet.id ? { ...item, ...formOutlet } : item));
    } else {
      const id = `OUT-${String(outlets.length + 1).padStart(3, '0')}`;
      setOutlets(items => [...items, { id, ...formOutlet }]);
    }
    setShowOutletForm(false);
    notify('Outlet configuration updated.');
  };

  const addRole = () => {
    if (!newRole.trim()) return;
    const id = Math.max(...roles.map(role => role.id)) + 1;
    setRoles(items => [...items, { id, name: newRole.trim(), description: 'Custom permission profile', users: 0, permissions: [] }]);
    setRoleId(id);
    setNewRole('');
    notify('Custom role created.');
  };

  const togglePermission = (permission: string) => {
    setRoles(items => items.map(role => role.id !== roleId ? role : {
      ...role,
      permissions: role.permissions.includes(permission)
        ? role.permissions.filter(item => item !== permission)
        : [...role.permissions, permission]
    }));
  };


  if (!showWorkspace) {
    return (
      <div className="settings-workspace settings-dashboard">
        <div className="admin-page-heading settings-page-heading">
          <div>
            <span className="admin-eyebrow">CONFIGURATION / OVERVIEW</span>
            <h1>Settings</h1>
            <p>Manage your café business, outlets, people and system configuration.</p>
          </div>
          <div className="settings-heading-status">
            <span className="settings-status-dot" />
            Configuration workspace
          </div>
        </div>

        <div className="settings-dashboard-banner">
          <div>
            <span>ACTIVE CONFIGURATION</span>
            <strong>Business-wide settings</strong>
            <small>Changes can be managed centrally or overridden at outlet level.</small>
          </div>
          <button className="settings-secondary-button" onClick={() => {
            openSettingsSection('business');
          }}>
            Business profile <ChevronRight size={14}/>
          </button>
        </div>

        <section className="settings-dashboard-metrics">
          <button className="settings-dashboard-metric" onClick={() => {
            openSettingsSection('business');
          }}>
            <span><Building2 size={18}/><small>BUSINESS PROFILE</small></span>
            <strong>Subha Shree</strong>
            <small>Identity and regional defaults</small>
          </button>
          <button className="settings-dashboard-metric" onClick={() => {
            openSettingsSection('outlets');
          }}>
            <span><MapPin size={18}/><small>OUTLET LOCATIONS</small></span>
            <strong>{outlets.length.toString().padStart(2, '0')}</strong>
            <small>{outlets.filter(o => o.status === 'Active').length} active locations</small>
          </button>
          <button className="settings-dashboard-metric" onClick={() => {
            openSettingsSection('access');
          }}>
            <span><ShieldCheck size={18}/><small>ACCESS ROLES</small></span>
            <strong>{roles.length.toString().padStart(2, '0')}</strong>
            <small>Custom role profiles</small>
          </button>
          <button className="settings-dashboard-metric" onClick={() => {
            openSettingsSection('system');
          }}>
            <span><SlidersHorizontal size={18}/><small>CONFIGURATION AREAS</small></span>
            <strong>{sections.length.toString().padStart(2, '0')}</strong>
            <small>Business and system controls</small>
          </button>
        </section>

        <div className="settings-dashboard-main">
          <section className="settings-dashboard-panel">
            <div className="settings-dashboard-panel-heading">
              <div>
                <h2>Configuration categories</h2>
                <p>Choose an area to view and manage its settings.</p>
              </div>
              <span>{sections.length} areas</span>
            </div>
            <div className="settings-dashboard-categories">
              {sections.map(item => {
                const Icon = item.icon;
                return (
                  <button key={item.id} className="settings-dashboard-category"
                    onClick={() => openSettingsSection(item.id)}>
                    <span className="settings-dashboard-category-icon"><Icon size={18}/></span>
                    <span className="settings-dashboard-category-copy">
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </span>
                    <ChevronRight size={15}/>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="settings-dashboard-side">
            <section className="settings-dashboard-panel">
              <div className="settings-dashboard-panel-heading">
                <div><h2>Outlet overview</h2><p>Business locations</p></div>
                <button className="settings-text-link" onClick={() => {
                  openSettingsSection('outlets');
                }}>Manage</button>
              </div>
              {outlets.map(outlet => (
                <div className="settings-dashboard-outlet" key={outlet.id}>
                  <span className="settings-dashboard-outlet-icon"><Building2 size={16}/></span>
                  <span><strong>{outlet.name}</strong><small>{outlet.address}</small></span>
                  <i className={outlet.status === 'Active' ? 'active' : ''}/>
                </div>
              ))}
            </section>

            <section className="settings-dashboard-panel settings-dashboard-access">
              <span className="settings-dashboard-access-icon"><ShieldCheck size={19}/></span>
              <h2>People & access</h2>
              <p>Manage custom roles and decide what each team member can view, create, approve and administer.</p>
              <button className="admin-primary-button" onClick={() => {
                openSettingsSection('access');
              }}>Manage permissions <ChevronRight size={14}/></button>
            </section>

            <section className="settings-dashboard-panel">
              <div className="settings-dashboard-panel-heading">
                <div><h2>Configuration model</h2><p>Current architecture</p></div>
              </div>
              <div className="settings-dashboard-model-row"><span>Outlet architecture</span><strong>Multi-outlet</strong></div>
              <div className="settings-dashboard-model-row"><span>Permission model</span><strong>Custom roles</strong></div>
              <div className="settings-dashboard-model-row"><span>Ownership</span><strong>Full configuration</strong></div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return <div className="settings-workspace" key={active}>
    <div className="admin-page-heading settings-page-heading">
      <div><span className="admin-eyebrow">CONFIGURATION / ADMINISTRATION</span><h1>Settings</h1>
        <p>Manage business configuration, outlets, access and system preferences.</p></div>
      <div className="settings-heading-status">
        <span className="settings-status-dot" /> Configuration workspace
        <button
          type="button"
          className="settings-secondary-button settings-back-to-overview"
          onClick={returnToSettingsOverview}
        >
          <ChevronRight size={13} style={{ transform: 'rotate(180deg)' }} />
          Settings overview
        </button>
      </div>
    </div>

    <div className="settings-scope-bar">
      <div><span>Configuration scope</span><strong>{scope === 'Outlet' ? activeOutlet.name : scope}</strong></div>
      <div className="settings-top-search">
        <Search size={16}/>
        <input
          aria-label="Find a setting"
          placeholder="Find a setting"
          value={settingsSearch}
          onChange={e => setSettingsSearch(e.target.value)}
        />
        {settingsSearch && <button type="button" aria-label="Clear settings search" onClick={() => setSettingsSearch('')}><X size={14}/></button>}
      </div>
      <div className="settings-scope-controls">
        <select value={scope} onChange={e => setScope(e.target.value)}>
          <option>Business</option><option>Outlet</option><option>User</option><option>Device</option>
        </select>
        {scope === 'Outlet' && <select value={outletId} onChange={e => setOutletId(e.target.value)}>
          {outlets.map(outlet => <option key={outlet.id} value={outlet.id}>{outlet.name}</option>)}
        </select>}
        {scope === 'User' && <select><option>Administrator</option><option>Store manager</option><option>Cashier</option></select>}
        {scope === 'Device' && <select><option>Main counter terminal</option><option>Kitchen printer</option><option>Receipt printer</option></select>}
      </div>
    </div>

    <div className="settings-layout">
      <nav className="settings-horizontal-navigation" aria-label="Settings sections">

        <div className="settings-horizontal-nav-scroll">
          <div className="settings-horizontal-nav-list">
            {sections.filter(item =>
              item.label.toLowerCase().includes(settingsSearch.toLowerCase()) ||
              item.group.toLowerCase().includes(settingsSearch.toLowerCase())
            ).map(item => {
              const Icon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`settings-horizontal-nav-item ${active === item.id ? 'active' : ''}`}
                  aria-current={active === item.id ? 'page' : undefined}
                  onClick={() => setActive(item.id)}
                >
                  <Icon size={17}/>
                  <span>{item.label}</span>
                </button>
              );
            })}
            {sections.filter(item =>
              item.label.toLowerCase().includes(settingsSearch.toLowerCase()) ||
              item.group.toLowerCase().includes(settingsSearch.toLowerCase())
            ).length === 0 && <span className="settings-nav-empty">No matching settings</span>}
          </div>
        </div>
      </nav>

      <section className="settings-content">
        <div className="settings-section-heading">
          <div><div className="settings-section-title"><section.icon size={19}/><h2>{section.label}</h2></div>
            <p>{section.description}</p></div>
          <span className="settings-inheritance"><RefreshCw size={12}/> {scope === 'Business' ? 'Business default' : 'Scope override'}</span>
        </div>

        {active === 'business' && <>
          <div className="settings-card">
            <div className="settings-card-heading"><div><h3>Business identity</h3><p>Information used across your café management workspace.</p></div></div>
            <div className="settings-form-grid">
              <Field label="Business display name" value={business.name} onChange={v => updateBusiness('name', v)}/>
              <Field label="Registered business name" value={business.legalName} onChange={v => updateBusiness('legalName', v)}/>
              <Field label="Business type" value={business.type} onChange={v => updateBusiness('type', v)} options={['Café / Restaurant', 'Restaurant', 'Coffee shop', 'Bakery', 'Other']}/>
              <Field label="PAN number" value={business.pan} onChange={v => updateBusiness('pan', v)}/>
              <Field label="VAT registration number" value={business.vat} onChange={v => updateBusiness('vat', v)}/>
              <Field label="Business phone" value={business.phone} onChange={v => updateBusiness('phone', v)}/>
              <Field label="Business email" value={business.email} onChange={v => updateBusiness('email', v)}/>
              <Field label="Website" value={business.website} onChange={v => updateBusiness('website', v)}/>
              <Field label="Registered address" value={business.address} onChange={v => updateBusiness('address', v)}/>
              <Field label="Country" value={business.country} onChange={v => updateBusiness('country', v)}/>
            </div>
          </div>
          <div className="settings-card">
            <div className="settings-card-heading"><div><h3>Regional preferences</h3><p>Default currency, timezone and display formats.</p></div></div>
            <div className="settings-form-grid">
              <Field label="Base currency" value={business.currency} onChange={v => updateBusiness('currency', v)} options={['NPR', 'INR', 'USD']}/>
              <Field label="Timezone" value={business.timezone} onChange={v => updateBusiness('timezone', v)} options={['Asia/Kathmandu', 'Asia/Kolkata', 'UTC']}/>
              <Field label="Date format" value={business.dateFormat} onChange={v => updateBusiness('dateFormat', v)} options={['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']}/>
              <Field label="Time format" value={business.timeFormat} onChange={v => updateBusiness('timeFormat', v)} options={['12-hour', '24-hour']}/>
              <Field label="Language" value={business.language} onChange={v => updateBusiness('language', v)} options={['English', 'नेपाली']}/>
            </div>
          </div>
        </>}

        {active === 'outlets' && <>
          <div className="settings-summary-row"><div><strong>{outlets.length} outlets</strong><span>{outlets.filter(o => o.status === 'Active').length} active locations</span></div>
            <button className="admin-primary-button" onClick={openNewOutlet}><Plus size={15}/> Add outlet</button></div>
          <div className="settings-card settings-outlet-list">
            {outlets.map(outlet => <div className="settings-outlet-row" key={outlet.id}>
              <div className="settings-outlet-icon"><Building2 size={18}/></div>
              <div className="settings-outlet-main">
                <strong>{outlet.name}</strong>
                <small>{outlet.code} · {outlet.address}</small>
                <small>Manager: {outlet.manager} · {outlet.hours}</small>
                <small>{outlet.openDays} · Capacity {outlet.capacity} · {outlet.terminals} terminals</small>
              </div>
              <span className={`settings-pill ${outlet.status === 'Active' ? 'good' : 'muted'}`}>{outlet.status}</span>
              <button className="settings-icon-action" aria-label={`Edit ${outlet.name}`} onClick={() => editOutlet(outlet)}><Pencil size={15}/></button>
            </div>)}
          </div>
          <section className="settings-card settings-outlet-operations">
            <div className="settings-card-heading">
              <div><h3>Outlet configuration & inheritance</h3><p>Choose a location to review its inherited defaults and local overrides.</p></div>
              <span className="settings-pill good">Multi-outlet</span>
            </div>
            <div className="settings-outlet-selector">
              <label className="settings-field">
                <span>Selected outlet</span>
                <select value={outletId} onChange={e => setOutletId(e.target.value)}>
                  {outlets.map(outlet => <option key={outlet.id} value={outlet.id}>{outlet.name}</option>)}
                </select>
              </label>
              <div className="settings-inherited-summary">
                <span>BUSINESS DEFAULTS</span>
                <strong>{business.currency} · {business.timezone}</strong>
                <small>Inherited unless an outlet-specific setting is enabled.</small>
              </div>
            </div>
            {activeOutlet && <div className="settings-outlet-override-list">
              <div className="settings-outlet-override">
                <div><strong>Operating hours</strong><small>{activeOutlet.overrideHours ? 'Using this outlet’s own schedule' : 'Inherited from business defaults'}</small></div>
                <label className="settings-inline-switch">
                  <input type="checkbox" checked={activeOutlet.overrideHours} onChange={e => setOutlets(items => items.map(item => item.id === activeOutlet.id ? {...item, overrideHours: e.target.checked} : item))}/>
                  <span>{activeOutlet.overrideHours ? 'Override' : 'Inherited'}</span>
                </label>
              </div>
              <div className="settings-outlet-override">
                <div><strong>Receipt identity</strong><small>{activeOutlet.overrideReceipt ? 'Outlet-specific receipt details enabled' : 'Uses business identity and contact details'}</small></div>
                <label className="settings-inline-switch">
                  <input type="checkbox" checked={activeOutlet.overrideReceipt} onChange={e => setOutlets(items => items.map(item => item.id === activeOutlet.id ? {...item, overrideReceipt: e.target.checked} : item))}/>
                  <span>{activeOutlet.overrideReceipt ? 'Override' : 'Inherited'}</span>
                </label>
              </div>
              <div className="settings-outlet-override">
                <div><strong>Menu availability</strong><small>{activeOutlet.overrideMenu ? 'Availability can differ by outlet' : 'Uses business-wide menu availability'}</small></div>
                <label className="settings-inline-switch">
                  <input type="checkbox" checked={activeOutlet.overrideMenu} onChange={e => setOutlets(items => items.map(item => item.id === activeOutlet.id ? {...item, overrideMenu: e.target.checked} : item))}/>
                  <span>{activeOutlet.overrideMenu ? 'Override' : 'Inherited'}</span>
                </label>
              </div>
            </div>}
            <p className="settings-muted">Legal identity, tax registration and core security policies remain centrally controlled. These controls demonstrate the inheritance model in frontend state only.</p>
          </section>
        </>}

        {active === 'pos' && <SettingsCards save={save} groups={[
          ['Order workflow', [['Order types', 'Dine-in, Takeaway, Delivery'], ['Order number prefix', 'ORD'], ['Reset order sequence', 'Daily'], ['Kitchen routing', 'By category']]],
          ['Discounts & refunds', [['Discount authorization', 'Manager approval'], ['Maximum cashier discount', '5%'], ['Refund approval', 'Manager approval'], ['Cancellation reason', 'Required']]],
          ['Register & receipts', [['Default opening cash float', '3000'], ['Receipt paper size', '80mm'], ['Receipt footer', 'Thank you for visiting'], ['Receipt numbering', 'Outlet sequence']]]
        ]}/>}

        {active === 'menu' && <SettingsCards save={save} groups={[
          ['Pricing rules', [['Default tax behavior', 'Tax exclusive'], ['Price rounding', 'Nearest rupee'], ['Menu price updates', 'Manager permission'], ['Default availability', 'Available']]],
          ['Variants & modifiers', [['Modifier selection', 'Optional'], ['Minimum selections', '0'], ['Maximum selections', '10'], ['Variant pricing', 'Additive']]],
          ['Scheduling', [['Scheduled availability', 'Enabled'], ['Happy hour pricing', 'Disabled'], ['Unavailable item behavior', 'Hide from POS']]]
        ]}/>}

        {active === 'inventory' && <SettingsCards save={save} groups={[
          ['Stock control', [['Stock deduction mode', 'Hybrid'], ['Negative stock policy', 'Prevent sale'], ['Default stock unit', 'Piece'], ['Stock count frequency', 'Weekly']]],
          ['Reordering & wastage', [['Low-stock alerts', 'Enabled'], ['Reorder threshold', 'Item specific'], ['Wastage reasons', 'Required'], ['Adjustment approval', 'Manager approval']]],
          ['Procurement', [['Purchase order numbering', 'PO-'], ['Purchase approval', 'Permission based'], ['Goods receiving', 'Quantity verification'], ['Supplier payment terms', 'Per supplier']]]
        ]}/>}

        {active === 'finance' && <SettingsCards save={save} groups={[
          ['Tax configuration', [['Country', 'Nepal'], ['Tax registration', 'PAN / VAT'], ['Tax calculation', 'Configurable by item'], ['Tax display', 'Itemized']]],
          ['Payment methods', [['Cash', 'Enabled'], ['Card', 'Enabled'], ['Digital wallet', 'Enabled'], ['Bank transfer', 'Enabled']]],
          ['Financial controls', [['Financial year', 'Mid-July to mid-July'], ['Expense approval', 'Permission based'], ['Cash variance tolerance', '0'], ['Day closing approval', 'Required']]]
        ]}/>}

        {active === 'access' && <>
          <div className="settings-access-layout">
            <div className="settings-card">
              <div className="settings-card-heading"><div><h3>Custom roles</h3><p>Build access profiles using granular permissions.</p></div></div>
              <div className="settings-role-search"><Search size={14}/><input placeholder="Search roles" value={roleSearch} onChange={e => setRoleSearch(e.target.value)}/></div>
              {filteredRoles.map(role => <button key={role.id} className={`settings-role-item ${role.id === roleId ? 'active' : ''}`} onClick={() => setRoleId(role.id)}>
                <span><strong>{role.name}</strong><small>{role.description}</small></span><small>{role.users} users</small>
              </button>)}
              <div className="settings-create-role"><input value={newRole} onChange={e => setNewRole(e.target.value)} placeholder="New role name"/><button onClick={addRole} disabled={!newRole.trim()}><Plus size={14}/></button></div>
            </div>
            <div className="settings-card">
              <div className="settings-card-heading"><div><h3>{currentRole.name} permissions</h3><p>{currentRole.permissions.length} permissions enabled.</p></div></div>
              {permissionGroups.map(group => <div className="settings-permission-group" key={group.name}><strong>{group.name}</strong>
                {group.permissions.map(permission => <label key={permission} className="settings-permission">
                  <input type="checkbox" checked={currentRole.permissions.includes(permission)} onChange={() => togglePermission(permission)} disabled={currentRole.name === 'Administrator'}/>
                  <span>{permission}</span>
                </label>)}
              </div>)}
              {currentRole.name === 'Administrator' && <p className="settings-muted">The built-in Administrator role has full access and cannot be restricted here.</p>}
              <button className="admin-primary-button settings-save-button" onClick={save}><Save size={14}/> Save role permissions</button>
            </div>
          </div>
          <div className="settings-card"><h3>Approval authority</h3><p className="settings-muted">Approvals are assigned through permissions, not hard-coded job titles.</p>
            <Toggle label="Allow outlet managers to approve purchases" detail="Only when the user has the relevant approval permission."/>
            <Toggle label="Require a separate approver for expenses" detail="Prevents users from approving their own submitted expenses."/>
            <Toggle label="Require day-closing approval" detail="Closing remains pending until an authorized approver reviews it."/>
          </div>
        </>}

        {active === 'notifications' && <div className="settings-card">
          <div className="settings-card-heading"><div><h3>Operational notifications</h3><p>Choose which events should trigger alerts.</p></div></div>
          {[
            ['Low stock alerts', 'Notify inventory managers when stock reaches reorder levels.'],
            ['Out of stock alerts', 'Notify outlet managers when an item becomes unavailable.'],
            ['Purchase approvals', 'Notify authorized approvers when a purchase request is submitted.'],
            ['Expense approvals', 'Notify approvers when expenses need review.'],
            ['Shift closing reminders', 'Remind staff about open shifts and pending closings.'],
            ['Cash variance alerts', 'Notify administrators when cash variance exceeds tolerance.'],
            ['Daily sales summary', 'Send outlet sales summaries to selected managers.'],
            ['Supplier payment reminders', 'Notify finance staff about upcoming supplier payments.']
          ].map(([label, detail]) => <Toggle key={label} label={label} detail={detail}/>)}
          <div className="settings-form-grid settings-notification-channels">
            <Field label="Default notification channel" value="In-app" options={['In-app', 'Email', 'SMS']}/>
            <Field label="Daily summary delivery" value="09:00 PM" options={['08:00 PM', '09:00 PM', '10:00 PM']}/>
          </div>
        </div>}

        {active === 'integrations' && <div className="settings-card">
          <div className="settings-card-heading"><div><h3>Connected services</h3><p>Configure external systems used by your café.</p></div></div>
          {[
            { name: 'Payment providers', detail: 'Digital wallet and card payment services', icon: CreditCard, status: 'Not connected' },
            { name: 'Receipt printer', detail: 'Thermal receipt printing', icon: Printer, status: 'Device setup required' },
            { name: 'Kitchen display', detail: 'Kitchen order routing and preparation status', icon: Monitor, status: 'Planned' },
            { name: 'Email & SMS', detail: 'Transactional notifications', icon: Mail, status: 'Not connected' },
            { name: 'WhatsApp Business', detail: 'Customer and operational messaging', icon: Phone, status: 'Planned' },
            { name: 'Accounting software', detail: 'Financial data synchronization', icon: ReceiptText, status: 'Planned' }
          ].map(item => { const Icon = item.icon; return <div className="settings-integration-row" key={item.name}>
            <div className="settings-integration-icon"><Icon size={18}/></div><div><strong>{item.name}</strong><small>{item.detail}</small></div>
            <span className="settings-muted">{item.status}</span><button className="settings-secondary-button" onClick={() => notify(`${item.name}: configuration is not connected in this frontend demo.`)}>Configure</button>
          </div>; })}
          <p className="settings-muted">Integration credentials must be stored server-side. This interface does not collect or expose API secrets.</p>
        </div>}

        {active === 'security' && <>
          <div className="settings-card"><div className="settings-card-heading"><div><h3>Authentication & sessions</h3><p>Protect staff accounts and sensitive operations.</p></div></div>
            <Toggle label="Require OTP verification" detail="Require a second verification step where supported."/>
            <Toggle label="Automatic session timeout" detail="Sign out inactive sessions after the configured period."/>
            <Toggle label="Confirm sensitive actions" detail="Require confirmation for refunds, voids and permission changes."/>
            <Toggle label="Restrict concurrent sessions" detail="Limit simultaneous sessions per staff account."/>
            <div className="settings-form-grid"><Field label="Session timeout" value="30 minutes" options={['15 minutes', '30 minutes', '60 minutes', '4 hours']}/><Field label="Failed login limit" value="5 attempts" options={['3 attempts', '5 attempts', '10 attempts']}/></div>
          </div>
          <div className="settings-card"><div className="settings-card-heading"><div><h3>Recent activity</h3><p>Illustrative audit events for the frontend demonstration.</p></div><History size={17}/></div>
            {[
              ['Administrator', 'Updated outlet operating hours', 'Today · 10:42 AM'],
              ['Store manager', 'Approved purchase request PO-1048', 'Today · 09:18 AM'],
              ['Administrator', 'Changed cashier role permissions', 'Yesterday · 04:30 PM']
            ].map(([name, action, time]) => <div className="settings-audit-row" key={action}><div className="settings-audit-avatar">{name.slice(0, 1)}</div><div><strong>{action}</strong><small>{name} · {time}</small></div><ShieldCheck size={15}/></div>)}
          </div>
        </>}

        {active === 'system' && <>
          <div className="settings-card"><div className="settings-card-heading"><div><h3>Application preferences</h3><p>Default display and workspace behavior.</p></div></div>
            <div className="settings-form-grid">
              <Field label="Default landing page" value="Overview" options={['Overview', 'Point of Sale', 'Reports']}/>
              <Field label="Default reporting period" value="This month" options={['Today', 'This week', 'This month', 'This year']}/>
              <Field label="Number formatting" value="1,234.56" options={['1,234.56', '1.234,56']}/>
              <Field label="Theme" value="Light" options={['Light', 'Dark', 'System']}/>
            </div>
          </div>
          <div className="settings-card"><div className="settings-card-heading"><div><h3>Data management</h3><p>Review backup and data export options.</p></div></div>
            <div className="settings-system-row"><div><strong>Latest backup</strong><small>Backup scheduling requires server configuration.</small></div><span className="settings-pill muted">Not configured</span></div>
            <div className="settings-system-row"><div><strong>Data export</strong><small>Export policies and downloadable data packages.</small></div><button className="settings-secondary-button" onClick={() => notify('Data export will be enabled after backend integration.')}>Export data</button></div>
            <div className="settings-system-row"><div><strong>Data retention</strong><small>Retention periods for operational and audit records.</small></div><span className="settings-pill muted">Not configured</span></div>
          </div>
          <div className="settings-card"><div className="settings-card-heading"><div><h3>Device configuration</h3><p>Assign devices and peripherals to outlets.</p></div></div>
            {[
              ['Main counter terminal', 'OUT-001 · POS register 01', Monitor],
              ['Receipt printer', 'OUT-001 · Not connected', Printer],
              ['Kitchen terminal', 'OUT-001 · Not connected', Smartphone]
            ].map(([name, detail, Icon]) => { const DeviceIcon = Icon as typeof Monitor; return <div className="settings-integration-row" key={name as string}><div className="settings-integration-icon"><DeviceIcon size={18}/></div><div><strong>{name as string}</strong><small>{detail as string}</small></div><button className="settings-secondary-button" onClick={() => notify('Device assignment is a frontend demonstration.')}>Manage</button></div>; })}
          </div>
        </>}
        <div className="settings-footer"><span><LockKeyhole size={13}/> Changes are local demonstration state only.</span><button className="admin-primary-button" onClick={save}><Save size={14}/> Save changes</button></div>
      </section>
    </div>

    {showOutletForm && <div className="settings-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowOutletForm(false); }}>
      <form className="settings-modal" onSubmit={saveOutlet}>
        <div className="settings-modal-heading"><div><h2>{editingOutlet ? 'Edit outlet' : 'Add outlet'}</h2><p>Configure location details and outlet ownership.</p></div><button type="button" onClick={() => setShowOutletForm(false)}><X size={18}/></button></div>
        <div className="settings-outlet-form-section">
          <span className="settings-outlet-form-label">LOCATION DETAILS</span>
          <div className="settings-form-grid">
            <Field label="Outlet name" value={formOutlet.name} onChange={v => setFormOutlet(s => ({...s, name:v}))}/>
            <Field label="Outlet code" value={formOutlet.code} onChange={v => setFormOutlet(s => ({...s, code:v.toUpperCase()}))}/>
            <Field label="Address" value={formOutlet.address} onChange={v => setFormOutlet(s => ({...s, address:v}))}/>
            <Field label="Outlet manager" value={formOutlet.manager} onChange={v => setFormOutlet(s => ({...s, manager:v}))}/>
            <Field label="Contact phone" value={formOutlet.phone} onChange={v => setFormOutlet(s => ({...s, phone:v}))}/>
            <Field label="Contact email" value={formOutlet.email} onChange={v => setFormOutlet(s => ({...s, email:v}))}/>
          </div>
        </div>
        <div className="settings-outlet-form-section">
          <span className="settings-outlet-form-label">OPERATING SCHEDULE & CAPACITY</span>
          <div className="settings-form-grid">
            <Field label="Operating days" value={formOutlet.openDays} onChange={v => setFormOutlet(s => ({...s, openDays:v}))}/>
            <Field label="Opening hours" value={formOutlet.hours} onChange={v => setFormOutlet(s => ({...s, hours:v}))}/>
            <Field label="Seating capacity" value={formOutlet.capacity} onChange={v => setFormOutlet(s => ({...s, capacity:v}))} type="number"/>
            <Field label="POS terminals" value={formOutlet.terminals} onChange={v => setFormOutlet(s => ({...s, terminals:v}))} type="number"/>
            <Field label="Outlet status" value={formOutlet.status} onChange={v => setFormOutlet(s => ({...s, status:v}))} options={['Active', 'Inactive']}/>
          </div>
        </div>
        <div className="settings-outlet-form-section">
          <span className="settings-outlet-form-label">LOCAL OVERRIDES</span>
          <div className="settings-outlet-form-overrides">
            <label><input type="checkbox" checked={formOutlet.overrideHours} onChange={e => setFormOutlet(s => ({...s, overrideHours:e.target.checked}))}/> Custom operating hours</label>
            <label><input type="checkbox" checked={formOutlet.overrideReceipt} onChange={e => setFormOutlet(s => ({...s, overrideReceipt:e.target.checked}))}/> Custom receipt identity</label>
            <label><input type="checkbox" checked={formOutlet.overrideMenu} onChange={e => setFormOutlet(s => ({...s, overrideMenu:e.target.checked}))}/> Outlet-specific menu availability</label>
          </div>
        </div>
        <div className="settings-modal-actions"><button type="button" className="settings-secondary-button" onClick={() => setShowOutletForm(false)}>Cancel</button><button className="admin-primary-button" type="submit"><Check size={14}/> Save outlet</button></div>
      </form>
    </div>}
    {notice && <div className="settings-toast"><Check size={15}/>{notice}</div>}
  </div>;
}

function SettingsCards({ groups, save }: { groups: [string, [string, string][]][]; save: () => void }) {
  return <>
    {groups.map(([title, rows]) => <div className="settings-card" key={title}><div className="settings-card-heading"><div><h3>{title}</h3><p>Default configuration and operational behavior.</p></div></div>
      <div className="settings-form-grid">{rows.map(([label, value]) => <Field key={label} label={label} value={value} />)}</div>
    </div>)}
    <div className="settings-card"><h3>Additional controls</h3>
      <Toggle label="Apply these defaults to new outlets" detail="Existing outlet overrides remain unchanged."/>
      <Toggle label="Require authorized changes" detail="Restrict configuration changes to permitted users."/>
      <div className="settings-footer"><span>Outlet overrides can be managed from the scope selector.</span><button className="admin-primary-button" onClick={save}><Save size={14}/> Save changes</button></div>
    </div>
  </>;
}
