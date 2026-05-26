import {
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  CreditCard,
  Home,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  ShoppingBag,
  Sparkles,
  Sun,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../utils/axios";
import { toArray, toProductArray } from "../../utils/data";

const navSections = [
  {
    label: "Commerce",
    items: [
      { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },
      { label: "Products", to: "/admin/products", icon: Package },
      { label: "Orders", to: "/admin/orders", icon: ShoppingBag },
      { label: "Customers", to: "/admin/customers", icon: Users }
    ]
  },
  {
    label: "Storefront",
    items: [
      { label: "Banners", to: "/admin/banners", icon: Image },
      { label: "Home Cards", to: "/admin/home-cards", icon: Boxes },
      { label: "Coupons", to: "/admin/coupons", icon: CreditCard },
      { label: "Analytics", to: "/admin/dashboard#analytics", icon: BarChart3 }
    ]
  },
  {
    label: "System",
    items: [
      { label: "Settings", to: "/admin/settings", icon: Settings },
      { label: "Operations", to: "/admin/operations", icon: SlidersHorizontal },
      { label: "Security", to: "/admin/security", icon: ShieldCheck }
    ]
  }
];

const getInitialTheme = () => {
  if (typeof window === "undefined") return "dark";
  return localStorage.getItem("sm_admin_theme") || "dark";
};

const Sidebar = ({ collapsed, mobileOpen, setMobileOpen }) => {
  const location = useLocation();
  return (
  <>
    <div className={`admin-drawer-scrim ${mobileOpen ? "is-open" : ""}`} onClick={() => setMobileOpen(false)} />
    <aside className={`admin-sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-open" : ""}`}>
      <div className="admin-brand">
        <Link to="/admin/dashboard" className="admin-brand-mark">SM</Link>
        {!collapsed && (
          <div>
            <p>SM Collections</p>
            <span>Commerce Console</span>
          </div>
        )}
        <button className="admin-icon-btn ml-auto lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>
      <nav className="admin-nav">
        {navSections.map((section) => (
          <div key={section.label} className="admin-nav-section">
            {!collapsed && <p className="admin-nav-label">{section.label}</p>}
            {section.items.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={label}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `admin-nav-link ${isActive || (label === "Analytics" && location.hash === "#analytics") ? "is-active" : ""}`}
                title={collapsed ? label : undefined}
              >
                <Icon size={19} />
                {!collapsed && <span>{label}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  </>
  );
};

const AdminTopbar = ({ collapsed, setCollapsed, setMobileOpen, theme, toggleTheme }) => {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/admin/stats").then(({ data }) => {
      const items = [];
      if (data.pendingReturns) items.push({ tone: "admin-badge-gold", title: `${data.pendingReturns} return request${data.pendingReturns === 1 ? "" : "s"} pending`, meta: "Orders need review" });
      if (data.lowStock?.length) items.push({ tone: "admin-badge-red", title: `${data.lowStock.length} low-stock product${data.lowStock.length === 1 ? "" : "s"}`, meta: "Inventory action recommended" });
      if (data.outOfStock?.length) items.push({ tone: "admin-badge-red", title: `${data.outOfStock.length} product${data.outOfStock.length === 1 ? "" : "s"} out of stock`, meta: "Restock or pause listings" });
      if (data.recentOrders?.length) items.push({ tone: "admin-badge-blue", title: `${data.recentOrders.length} recent order${data.recentOrders.length === 1 ? "" : "s"}`, meta: "Latest sales activity" });
      setNotifications(items);
    }).catch(() => setNotifications([]));
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const search = query.trim();
    if (search.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    let active = true;
    setSearching(true);
    const handle = window.setTimeout(async () => {
      try {
        const [productsRes, ordersRes, customersRes, couponsRes] = await Promise.all([
          api.get("/products", { params: { search, limit: 5 } }),
          api.get("/orders"),
          api.get("/admin/customers"),
          api.get("/coupons")
        ]);
        if (!active) return;
        const products = toProductArray(productsRes.data).slice(0, 4).map((item) => ({ type: "Product", label: item.product_name, meta: item.category, to: `/admin/edit-product/${item._id}` }));
        const orders = toArray(ordersRes.data)
          .filter((item) => [item._id, item.customer?.name, item.shippingAddress?.phone].join(" ").toLowerCase().includes(search.toLowerCase()))
          .slice(0, 4)
          .map((item) => ({ type: "Order", label: `#${item._id.slice(-8)}`, meta: item.customer?.name || item.status, to: "/admin/orders" }));
        const customers = toArray(customersRes.data)
          .filter((item) => [item.name, item.email, item.phone].join(" ").toLowerCase().includes(search.toLowerCase()))
          .slice(0, 4)
          .map((item) => ({ type: "Customer", label: item.name || "Customer", meta: item.phone || item.email, to: "/admin/customers" }));
        const coupons = toArray(couponsRes.data)
          .filter((item) => [item.code, item.discountType].join(" ").toLowerCase().includes(search.toLowerCase()))
          .slice(0, 4)
          .map((item) => ({ type: "Coupon", label: item.code, meta: item.discountType, to: "/admin/coupons" }));
        setResults([...products, ...orders, ...customers, ...coupons].slice(0, 8));
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(handle);
    };
  }, [query]);

  const signOut = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="admin-topbar">
      <div className="flex items-center gap-2">
        <button className="admin-icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
          <Menu size={19} />
        </button>
        <button className="admin-icon-btn hidden lg:inline-flex" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse sidebar">
          <Menu size={19} />
        </button>
        <div className="admin-search relative">
          <Search size={17} />
          <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, orders, customers..." />
          {!!query.trim() && (
            <div className="admin-search-results left-0 right-auto">
              {searching && <div className="admin-muted p-3 text-sm">Searching...</div>}
              {!searching && results.map((item) => (
                <Link key={`${item.type}-${item.label}`} to={item.to} className="admin-search-result" onClick={() => setQuery("")}>
                  <div>
                    <p className="font-extrabold">{item.label}</p>
                    <small className="admin-muted">{item.meta || item.type}</small>
                  </div>
                  <span className="admin-badge admin-badge-blue">{item.type}</span>
                </Link>
              ))}
              {!searching && !results.length && <div className="admin-muted p-3 text-sm">No admin results found.</div>}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <Link to="/admin/add-product" className="admin-quick-action">
          <Sparkles size={16} />
          <span>Quick Add</span>
        </Link>
        <div className="relative">
        <button className="admin-icon-btn" aria-label="Notifications" onClick={() => setNotificationsOpen((open) => !open)}>
          <Bell size={18} />
          {!!notifications.length && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500 ring-2 ring-[var(--admin-bg)]" />}
        </button>
        {notificationsOpen && (
          <div className="admin-notification-panel">
            <div className="px-3 py-2">
              <p className="text-sm font-extrabold">Admin Alerts</p>
              <p className="admin-muted text-xs">Live inventory and order signals</p>
            </div>
            {notifications.length ? notifications.map((item) => (
              <div key={item.title} className="admin-notification-item">
                <span className={`admin-badge ${item.tone}`}>{item.title}</span>
                <small className="admin-muted">{item.meta}</small>
              </div>
            )) : <div className="admin-muted p-3 text-sm">No alerts right now.</div>}
          </div>
        )}
        </div>
        <button className="admin-icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="relative">
          <button className="admin-profile" onClick={() => setProfileOpen((open) => !open)}>
            <span>{(user?.name || "Admin").slice(0, 1).toUpperCase()}</span>
            <div className="hidden text-left sm:block">
              <p>{user?.name || "Admin"}</p>
              <small>{user?.email || user?.phone || "Store Manager"}</small>
            </div>
            <ChevronDown size={16} />
          </button>
          {profileOpen && (
            <div className="admin-profile-menu">
              <Link to="/" className="admin-menu-item"><Home size={16} /> Storefront</Link>
              <Link to="/admin/settings" className="admin-menu-item"><Settings size={16} /> Settings</Link>
              <button onClick={signOut} className="admin-menu-item text-red-500"><LogOut size={16} /> Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

const AdminLayout = ({ title, eyebrow = "Admin Console", actions, children }) => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    localStorage.setItem("sm_admin_theme", theme);
  }, [theme]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const shellClass = useMemo(() => `admin-theme admin-theme-${theme}`, [theme]);

  return (
    <div className={shellClass}>
      <div className="admin-bg" />
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <main className={`admin-main ${collapsed ? "is-collapsed" : ""}`}>
        <AdminTopbar
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          setMobileOpen={setMobileOpen}
          theme={theme}
          toggleTheme={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
        />
        <section className="admin-content">
          <div className="admin-page-heading">
            <div>
              <p>{eyebrow}</p>
              <h1>{title}</h1>
            </div>
            {actions && <div className="admin-page-actions">{actions}</div>}
          </div>
          {children}
        </section>
      </main>
    </div>
  );
};

export const AdminNav = () => null;
export default AdminLayout;
