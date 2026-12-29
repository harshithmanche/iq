import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity, AlertTriangle, ArrowUpRight, Boxes, BriefcaseBusiness,
  CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardCheck, Factory, FileText, Gauge, LayoutDashboard, Menu, MessageSquare,
  PackageCheck, Search, Settings2, Ship, ShieldCheck, Truck, Users, Wrench, X, Bell, LogOut, RefreshCw,
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { getDashboard, getHealth, getModuleDashboard, getProjects, login, restoreSession, setAccessToken, setSessionUser } from "./services/api";
import type { DashboardSummary, ModuleDashboardData, Project } from "./types";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, group: "WORKSPACE" },
  { label: "Programs & Projects", icon: BriefcaseBusiness, group: "WORKSPACE" },
  { label: "Production", icon: Factory, group: "OPERATIONS" },
  { label: "Quality Management", icon: ClipboardCheck, group: "OPERATIONS" },
  { label: "Compliance", icon: ShieldCheck, group: "OPERATIONS" },
  { label: "Supply Chain", icon: PackageCheck, group: "OPERATIONS" },
  { label: "Inventory", icon: Boxes, group: "OPERATIONS" },
  { label: "Logistics", icon: Truck, group: "OPERATIONS" },
  { label: "After-Sales Service", icon: Wrench, group: "OPERATIONS" },
  { label: "Collaboration", icon: Users, group: "INSIGHTS" },
  { label: "Documents", icon: FileText, group: "INSIGHTS" },
  { label: "Analytics & Reports", icon: Activity, group: "INSIGHTS" },
];

const dashboardModules: Record<string, string> = {
  Production: "production",
  "Quality Management": "quality",
  Compliance: "compliance",
  "Supply Chain": "supply-chain",
  Inventory: "inventory",
  Logistics: "logistics",
  "After-Sales Service": "after-sales",
  Collaboration: "collaboration",
  Documents: "documents",
  "Analytics & Reports": "analytics",
};

const emptyDashboard: DashboardSummary = {
  totalProjects: 0, activeProjects: 0, productionOutput: 0,
  projectHealth: {}, qualityRate: 0, pendingApprovals: 0, activeShipments: 0,
  production: [], activities: [],
};

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [projects, setProjects] = useState<Project[]>([]);
  const [apiError, setApiError] = useState("");
  const [connected, setConnected] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [userName, setUserName] = useState("");
  const [userRole, setUserRole] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    getHealth()
      .then(() => {
        setConnected(true);
        setApiError("");
      })
      .catch((error: unknown) => {
        setApiError(error instanceof Error ? error.message : "Unable to connect to the API");
      });
    const restored = restoreSession();
    if (!restored) {
      setAuthReady(true);
      return;
    }
    setAccessToken(restored.token);
    setUserName(restored.user.name);
    setUserRole(restored.user.role);
    Promise.all([getDashboard(), getProjects()])
      .then(([summary, projectRows]) => {
        setDashboard(summary);
        setProjects(projectRows);
        setAuthenticated(true);
        setApiError("");
      })
      .catch((error: unknown) => {
        setAccessToken(undefined);
        setLoginError(error instanceof Error ? `${error.message}. Please sign in again.` : "Your session expired. Please sign in again.");
      })
      .finally(() => setAuthReady(true));
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoginError("");
    setSigningIn(true);
    try {
      const session = await login(email, password);
      setAccessToken(session.token);
      setSessionUser(session.user);
      const [summary, projectRows] = await Promise.all([getDashboard(), getProjects()]);
      setDashboard(summary);
      setProjects(projectRows);
      setUserName(session.user.name);
      setUserRole(session.user.role);
      setAuthenticated(true);
      setApiError("");
    } catch (error) {
      setAccessToken(undefined);
      setLoginError(error instanceof Error ? error.message : "Sign in failed");
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = () => {
    setAccessToken(undefined);
    setDashboard(emptyDashboard);
    setProjects([]);
    setUserName("");
    setUserRole("");
    setAuthenticated(false);
  };

  const selectPage = (page: string) => {
    setActivePage(page);
    setMobileOpen(false);
  };

  if (!authReady) {
    return <main className="session-check"><div className="brand-mark"><Factory size={21} /></div><span>Restoring your FactoryIQ session…</span></main>;
  }

  return (
    authenticated ? (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""} ${mobileOpen ? "sidebar-mobile-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Factory size={21} strokeWidth={2.2} /></div>
          {!collapsed && <div className="brand-copy"><strong>nexgile</strong><span>FACTORY<span className="brand-iq">IQ</span></span></div>}
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <div className="site-switch">
          <div className="site-avatar"><Factory size={15} /></div>
          {!collapsed && <><div className="site-copy"><strong>North America</strong><span>Detroit · Plant 01</span></div><ChevronDown size={15} /></>}
        </div>
        <nav className="navigation" aria-label="Main navigation">
          {["WORKSPACE", "OPERATIONS", "INSIGHTS"].map((group) => (
            <section className="nav-group" key={group}>
              {!collapsed && <div className="nav-group-label">{group}</div>}
              {navigation.filter((item) => item.group === group).map(({ label, icon: Icon }) => (
                <button key={label} title={collapsed ? label : undefined} onClick={() => selectPage(label)}
                  className={`nav-item ${activePage === label ? "nav-active" : ""}`}>
                  <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                </button>
              ))}
            </section>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button className={`nav-item ${activePage === "Settings" ? "nav-active" : ""}`} onClick={() => selectPage("Settings")} title={collapsed ? "Settings" : undefined}>
            <Settings2 size={18} /><span>Settings</span>
          </button>
          {!collapsed && <div className="sidebar-support"><div className="support-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>Visit our help center</span></div><ChevronRight size={15} /></div>}
          <button className="collapse-control" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Collapse sidebar</span></>}
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>FactoryIQ</span><ChevronRight size={14} /><strong>{activePage}</strong></div>
          <div className="topbar-actions">
            <label className="search-box" title="Global search is not implemented yet"><Search size={17} /><input aria-label="Search" placeholder="Search anything..." disabled /><kbd>⌘ K</kbd></label>
            <span className={`connection-indicator ${connected ? "connected" : ""}`} title={connected ? "API connected" : apiError || "Connecting to API"} />
            <button className="icon-button top-icon" aria-label="Help" disabled><CircleHelp size={19} /></button>
            <button className="icon-button top-icon notification-button" aria-label="Notifications" disabled><Bell size={19} /></button>
            <div className="top-divider" />
            <div className="profile-actions"><div className="profile-button"><div className="profile-avatar">{userName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</div><span><strong>{userName}</strong><small>{userRole}</small></span></div><button className="icon-button signout-button" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={17} /></button></div>
          </div>
        </header>
        {apiError && <div className="api-warning"><AlertTriangle size={16} /> API unavailable: {apiError}. Start the backend to load live data.</div>}
        <div className="content-wrap">
          {activePage === "Overview"
            ? <Dashboard data={dashboard} projects={projects} userName={userName} />
            : activePage === "Programs & Projects"
              ? <ProjectsPage projects={projects} />
              : <ModulePage title={activePage} userName={userName} userRole={userRole} />}
          <footer className="app-footer"><span>© 2026 Nexgile Technologies</span><span>FactoryIQ <b>·</b> Operational intelligence</span></footer>
        </div>
      </main>
    </div>
    ) : <LoginPage onLogin={signIn} error={loginError} apiError={apiError} signingIn={signingIn} />
  );
}

function LoginPage({ onLogin, error, apiError, signingIn }: { onLogin: (email: string, password: string) => Promise<void>; error: string; apiError: string; signingIn: boolean }) {
  const [email, setEmail] = useState("jordan.davis@nexgile.local");
  const [password, setPassword] = useState("");
  const useDemoAccount = () => {
    setEmail("jordan.davis@nexgile.local");
    setPassword("FactoryIQ-demo-2026!");
  };
  return <main className="login-shell">
    <section className="login-card">
      <div className="login-brand"><div className="brand-mark"><Factory size={21} /></div><div className="brand-copy"><strong>nexgile</strong><span>FACTORY<span className="brand-iq">IQ</span></span></div></div>
      <div className="login-heading"><div className="eyebrow"><span className="eyebrow-line" /> MANUFACTURING EXCELLENCE</div><h1>Welcome back</h1><p>Sign in to your FactoryIQ workspace.</p></div>
      {apiError && <div className="login-error"><AlertTriangle size={15} /> Could not check the API health. You can still try signing in.</div>}
      {error && <div className="login-error">{error}</div>}
      <form onSubmit={(event) => { event.preventDefault(); void onLogin(email, password); }}>
        <label>Email address<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button className="primary-button login-submit" type="submit" disabled={signingIn}>{signingIn ? "Signing in…" : "Sign in"} {!signingIn && <ArrowUpRight size={14} />}</button>
      </form>
      {import.meta.env.DEV && <div className="demo-login"><span>Local development account</span><button type="button" onClick={useDemoAccount} disabled={signingIn}>Fill demo credentials</button></div>}
      <div className="login-footnote"><ShieldCheck size={14} /> Secure access to your operations workspace</div>
    </section>
    <div className="login-background"><div className="login-grid" /><div className="login-orb orb-a" /><div className="login-orb orb-b" /><div className="login-visual"><Factory size={120} strokeWidth={0.8} /><span>SMART FACTORY OPERATIONS</span></div></div>
  </main>;
}

function Dashboard({ data, projects, userName }: { data: DashboardSummary; projects: Project[]; userName: string }) {
  const kpis = [
    { title: "Total Projects", value: data.totalProjects.toString(), note: `${data.activeProjects} active`, icon: BriefcaseBusiness, color: "cyan", trend: "Portfolio" },
    { title: "Production Output", value: data.productionOutput.toLocaleString(), note: "units this week", icon: Gauge, color: "blue", trend: "Live data" },
    { title: "Quality Rate", value: `${data.qualityRate.toFixed(1)}%`, note: "first-pass yield", icon: CheckCircle2, color: "green", trend: "Live data" },
    { title: "Pending Approvals", value: data.pendingApprovals.toString(), note: "across all workflows", icon: ClipboardCheck, color: "amber", trend: "Needs review" },
    { title: "Active Shipments", value: data.activeShipments.toString(), note: "in transit", icon: Ship, color: "purple", trend: "Live data" },
  ];
  const healthCounts = [
    { title: "On track", count: data.projectHealth.GREEN ?? 0, tone: "green" },
    { title: "At risk", count: data.projectHealth.YELLOW ?? 0, tone: "amber" },
    { title: "Off track", count: data.projectHealth.RED ?? 0, tone: "red" },
  ];
  const healthyPercent = data.totalProjects ? ((data.projectHealth.GREEN ?? 0) / data.totalProjects) * 100 : 0;
  return (
    <motion.div className="page-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div className="page-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase()}</div><h1>Good morning, {userName.split(" ")[0]} <span className="wave">✳</span></h1><p>Here&apos;s what&apos;s happening across your manufacturing operations.</p></div>
        <button className="date-button" disabled title="Date range filtering is not implemented yet"><CalendarDays size={16} /> Last 7 days <ChevronDown size={15} /></button>
      </div>
      <section className="kpi-grid" aria-label="Key performance indicators">
        {kpis.map(({ title, value, note, icon: Icon, color, trend }, index) => (
          <motion.article className="kpi-card" key={title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
            <div className="kpi-top"><span>{title}</span><div className={`kpi-icon ${color}`}><Icon size={17} /></div></div>
            <div className="kpi-value">{value}</div>
            <div className="kpi-foot"><span>{note}</span><span className={`kpi-trend ${color}`}><ArrowUpRight size={13} />{trend}</span></div>
          </motion.article>
        ))}
      </section>
      <section className="dashboard-grid">
        <article className="panel production-panel">
          <div className="panel-heading"><div><h2>Production performance</h2><p>Output versus daily target</p></div><button className="subtle-button" disabled>This week <ChevronDown size={14} /></button></div>
          {data.production.length ? <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.production} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs><linearGradient id="unitsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00b9c8" stopOpacity={0.2} /><stop offset="95%" stopColor="#00b9c8" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#edf1f5" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#8894a5", fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8894a5", fontSize: 11 }} />
                <Tooltip contentStyle={{ border: "1px solid #e8edf2", borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="target" stroke="#aeb9c6" strokeDasharray="4 5" strokeWidth={1.5} fill="none" />
                <Area type="monotone" dataKey="units" stroke="#08aebc" strokeWidth={2.5} fill="url(#unitsFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div> : <EmptyState icon={<Gauge size={21} />} title="No production records yet" text="Production data will appear here once recorded." />}
          <div className="chart-legend"><span><i className="legend-dot legend-cyan" /> Actual output</span><span><i className="legend-dot legend-gray" /> Daily target</span></div>
        </article>
        <article className="panel health-panel">
          <div className="panel-heading"><div><h2>Project health</h2><p>Portfolio status overview</p></div></div>
          <div className="health-total"><strong>{data.totalProjects}</strong><span>Total projects</span></div>
          <div className="health-stack"><i style={{ width: `${healthyPercent}%` }} /></div>
          <div className="health-legend">{healthCounts.map((item) => <div className="health-row" key={item.title}><span><i className={`legend-dot ${item.tone}`} />{item.title}</span><strong>{item.count}</strong></div>)}</div>
          <div className="health-divider" />
          <div className="health-insight"><div className="insight-icon"><Activity size={16} /></div><span>Project performance updates as milestones are tracked.</span></div>
        </article>
        <article className="panel activity-panel">
          <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest updates from your workspace</p></div></div>
          {data.activities.length ? <div className="activity-list">{data.activities.map((item) => <div className="activity-row" key={item.id}><div className="activity-icon"><MessageSquare size={15} /></div><div><strong>{item.message}</strong><span>{new Date(item.createdAt).toLocaleString()}</span></div></div>)}</div> :
            <EmptyState compact icon={<Activity size={20} />} title="Nothing to show yet" text="Workspace activity will appear here." />}
        </article>
        <article className="panel alerts-panel">
          <div className="panel-heading"><div><h2>Operations pulse</h2><p>Production zones overview</p></div><span className="live-pill preview-pill">MODEL</span></div>
          <div className="pulse-visual">
            <div className="pulse-ring ring-one" /><div className="pulse-ring ring-two" /><div className="pulse-center"><Factory size={25} /></div>
            <div className="pulse-node node-one"><span /><small>Assembly</small></div><div className="pulse-node node-two"><span /><small>Machining</small></div><div className="pulse-node node-three"><span /><small>Packaging</small></div>
          </div>
          <div className="pulse-footer"><span><i className="status-dot" /> Illustrative zone layout</span></div>
        </article>
      </section>
      <section className="panel projects-panel">
        <div className="panel-heading"><div><h2>Project portfolio</h2><p>Keep track of your most recent programs</p></div></div>
        <ProjectTable projects={projects} compact />
      </section>
    </motion.div>
  );
}

function ProjectsPage({ projects }: { projects: Project[] }) {
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState(projects);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    setRows(projects);
  }, [projects]);

  useEffect(() => {
    let current = true;
    const timeout = window.setTimeout(() => {
      getProjects(search)
        .then((result) => {
          if (current) {
            setRows(result);
            setLoadError("");
          }
        })
        .catch((error: unknown) => {
          if (current) setLoadError(error instanceof Error ? error.message : "Could not search projects");
        });
    }, 200);
    return () => {
      current = false;
      window.clearTimeout(timeout);
    };
  }, [search]);

  return <motion.div className="page-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> PORTFOLIO</div><h1>Programs &amp; Projects</h1><p>Monitor program health, milestones, and delivery progress.</p></div><button className="primary-button" disabled title="Project creation API is not implemented yet"><span>＋</span> New project</button></div>
    <div className="module-stats"><div><small>All projects</small><strong>{rows.length}</strong></div><div><small>In progress</small><strong>{rows.filter((p) => p.status === "ACTIVE").length}</strong></div><div><small>At risk</small><strong>{rows.filter((p) => p.health !== "GREEN").length}</strong></div><div><small>Completed</small><strong>{rows.filter((p) => p.status === "COMPLETED").length}</strong></div></div>
    <article className="panel table-panel"><div className="panel-heading"><div><h2>Project directory</h2><p>All programs and active projects</p></div><label className="table-search"><Search size={15} /><input placeholder="Filter projects" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>{loadError && <p className="inline-error">{loadError}</p>}<ProjectTable projects={rows} /></article>
  </motion.div>;
}

function ProjectTable({ projects, compact = false }: { projects: Project[]; compact?: boolean }) {
  const rows = compact ? projects.slice(0, 5) : projects;
  return rows.length ? <div className="table-scroll"><table><thead><tr><th>PROJECT</th><th>SITE</th><th>STATUS</th><th>HEALTH</th><th>UPDATED</th></tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.code}</small></td><td>{p.site.name}</td><td><span className="status-tag">{p.status.toLowerCase().replace("_", " ")}</span></td><td><span className={`health-tag health-${p.health.toLowerCase()}`}><i />{p.health.toLowerCase()}</span></td><td>{new Date(p.updatedAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>
    : <EmptyState icon={<BriefcaseBusiness size={20} />} title="No projects found" text="Projects created in FactoryIQ will be listed here." />;
}

function ModulePage({ title, userName, userRole }: { title: string; userName: string; userRole: string }) {
  const Icon = navigation.find((item) => item.label === title)?.icon ?? FileText;
  const module = dashboardModules[title];
  const [data, setData] = useState<ModuleDashboardData>();
  const [loading, setLoading] = useState(Boolean(module));
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!module) {
      setLoading(false);
      return;
    }
    let current = true;
    setLoading(true);
    setData(undefined);
    setError("");
    getModuleDashboard(module)
      .then((result) => {
        if (current) setData(result);
      })
      .catch((loadError: unknown) => {
        if (current) setError(loadError instanceof Error ? loadError.message : "Could not load this dashboard");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [module, retry]);

  if (title === "Settings") {
    return <SettingsPage userName={userName} userRole={userRole} />;
  }

  return <AnimatePresence mode="wait"><motion.div key={title} className="page-content module-page" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> FACTORYIQ DASHBOARD</div><h1>{title}</h1><p>{data?.description ?? `Operational dashboard for ${title.toLowerCase()}.`}</p></div><button className="primary-button" disabled title="Record creation is not available yet"><span>＋</span> Create record</button></div>
    {error && <div className="module-callout module-error"><AlertTriangle size={16} /><span>{error}</span><button className="text-link" onClick={() => setRetry((value) => value + 1)}><RefreshCw size={14} /> Retry</button></div>}
    {loading ? <div className="panel module-loading"><RefreshCw size={19} /><span>Loading {title.toLowerCase()} data…</span></div> : data && <>
      <section className="module-metric-grid" aria-label={`${title} metrics`}>
        {data.metrics.map((metric) => <article className="kpi-card module-metric" key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong><small>{metric.note}</small></article>)}
      </section>
      {data.production && <article className="panel module-chart-panel">
        <div className="panel-heading"><div><h2>Production trend</h2><p>Recorded output compared with target</p></div></div>
        <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data.production} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
            <defs><linearGradient id="moduleUnitsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00b9c8" stopOpacity={0.2} /><stop offset="95%" stopColor="#00b9c8" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#edf1f5" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#8894a5", fontSize: 11 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8894a5", fontSize: 11 }} />
            <Tooltip contentStyle={{ border: "1px solid #e8edf2", borderRadius: 10, fontSize: 12 }} />
            <Area type="monotone" dataKey="target" stroke="#aeb9c6" strokeDasharray="4 5" strokeWidth={1.5} fill="none" />
            <Area type="monotone" dataKey="units" stroke="#08aebc" strokeWidth={2.5} fill="url(#moduleUnitsFill)" />
          </AreaChart>
        </ResponsiveContainer></div>
        <div className="chart-legend"><span><i className="legend-dot legend-cyan" /> Actual output</span><span><i className="legend-dot legend-gray" /> Target</span></div>
      </article>}
      <article className="panel table-panel module-table-panel">
        <div className="panel-heading"><div><h2>{title} register</h2><p>{data.rows.length} records</p></div></div>
        {data.rows.length ? <div className="table-scroll"><table><thead><tr>{data.columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>
          {data.rows.map((row) => <tr key={row.id}>{data.columns.map((column) => <td key={column.key}>{row[column.key] ?? "—"}</td>)}</tr>)}
        </tbody></table></div> : <EmptyState icon={<Icon size={20} />} title={`No ${title.toLowerCase()} records`} text="Records will appear here when they are added to FactoryIQ." />}
      </article>
    </>}
  </motion.div></AnimatePresence>;
}

function SettingsPage({ userName, userRole }: { userName: string; userRole: string }) {
  return <motion.div className="page-content module-page" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> WORKSPACE</div><h1>Settings</h1><p>Account and workspace information for your FactoryIQ session.</p></div></div>
    <section className="settings-grid">
      <article className="panel settings-card"><div className="module-empty-icon"><Users size={22} /></div><div><small>Signed-in user</small><strong>{userName}</strong><span>{userRole}</span></div></article>
      <article className="panel settings-card"><div className="module-empty-icon"><Factory size={22} /></div><div><small>Workspace</small><strong>North America</strong><span>Detroit · Plant 01</span></div></article>
      <article className="panel settings-card"><div className="module-empty-icon"><ShieldCheck size={22} /></div><div><small>Authentication</small><strong>JWT session</strong><span>Session scoped to this browser tab</span></div></article>
    </section>
  </motion.div>;
}

function EmptyState({ icon, title, text, compact = false }: { icon: React.ReactNode; title: string; text: string; compact?: boolean }) {
  return <div className={`empty-state ${compact ? "empty-compact" : ""}`}><div className="empty-icon">{icon}</div><strong>{title}</strong><span>{text}</span></div>;
}

export default App;
