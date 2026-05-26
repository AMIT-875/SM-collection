import { Crown, Eye, Search, ShieldAlert, TrendingUp, UserCheck, Users } from "lucide-react";
import CustomerProfileDrawer from "../../components/admin/CustomerProfileDrawer";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import AdminLayout from "../../components/admin/AdminLayout";
import { rupee } from "../../components/ProductCard";
import api, { imageUrl } from "../../utils/axios";
import { toArray } from "../../utils/data";

const pageSize = 10;
const statusOptions = ["all", "Active", "VIP", "Blocked", "Inactive"];
const spendingOptions = [{ label: "Any spend", value: "all" }, { label: "Rs. 5,000+", value: "5000" }, { label: "Rs. 10,000+", value: "10000" }];
const orderOptions = [{ label: "Any orders", value: "all" }, { label: "Repeat buyers", value: "2" }, { label: "5+ orders", value: "5" }];
const colors = ["#c9a96e", "#58d5ff", "#51d88a", "#ff6b77"];

const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "-";
const customerStatus = (customer, stats) => customer.isBlocked ? "Blocked" : customer.customerStatus || (stats.orders >= 5 ? "VIP" : stats.orders ? "Active" : "Inactive");
const statusClass = (status) => status === "Blocked" ? "admin-badge-red" : status === "VIP" ? "admin-badge-gold" : status === "Inactive" ? "admin-badge-blue" : "admin-badge-green";
const initials = (name = "Customer") => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

const StatCard = ({ icon: Icon, label, value, tone = "rgba(201,169,110,0.22)" }) => (
  <article className="admin-stat-card" style={{ "--accent": tone }}>
    <span className="admin-stat-icon"><Icon size={20} /></span>
    <p className="admin-card-label mt-5 text-xs font-extrabold uppercase tracking-[0.18em]">{label}</p>
    <h3 className="admin-stat-value">{value}</h3>
  </article>
);

const AdminCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ordersFilter, setOrdersFilter] = useState("all");
  const [spendingFilter, setSpendingFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("");
  const [joinedFilter, setJoinedFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [customersRes, ordersRes] = await Promise.all([api.get("/admin/customers"), api.get("/orders")]);
      setCustomers(toArray(customersRes.data));
      setOrders(toArray(ordersRes.data));
    } catch {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const ordersByCustomer = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      const id = String(order.customer?._id || order.customer || "");
      if (!id) return;
      map.set(id, [...(map.get(id) || []), order]);
    });
    return map;
  }, [orders]);

  const statsFor = (customer) => {
    const customerOrders = ordersByCustomer.get(String(customer._id)) || [];
    const completedOrders = customerOrders.filter((order) => order.status !== "Cancelled");
    const totalSpent = completedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const lastOrder = [...customerOrders].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0];
    return { orders: customerOrders.length, completedOrders: completedOrders.length, totalSpent, lastOrder, lastOrderDate: lastOrder?.createdAt };
  };

  const dashboard = useMemo(() => {
    const now = Date.now();
    const enriched = customers.map((customer) => ({ customer, stats: statsFor(customer) }));
    const repeat = enriched.filter(({ stats }) => stats.orders >= 2).length;
    const new30 = customers.filter((customer) => now - new Date(customer.createdAt).getTime() <= 30 * 24 * 60 * 60 * 1000).length;
    const blocked = customers.filter((customer) => customer.isBlocked || customer.customerStatus === "Blocked").length;
    const vip = enriched.filter(({ customer, stats }) => customerStatus(customer, stats) === "VIP").length;
    return { total: customers.length, active: customers.length - blocked, repeat, new30, blocked, vip };
  }, [customers, ordersByCustomer]);

  const analytics = useMemo(() => {
    const growthMap = new Map();
    customers.forEach((customer) => {
      const label = new Date(customer.createdAt).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      growthMap.set(label, (growthMap.get(label) || 0) + 1);
    });
    const growth = Array.from(growthMap, ([month, customers]) => ({ month, customers })).slice(-6);
    const top = customers.map((customer) => ({ name: customer.name || "Customer", spent: statsFor(customer).totalSpent, orders: statsFor(customer).orders })).sort((a, b) => b.spent - a.spent).slice(0, 6);
    const statusMix = ["Active", "VIP", "Blocked", "Inactive"].map((status) => ({ name: status, value: customers.filter((customer) => customerStatus(customer, statsFor(customer)) === status).length }));
    return { growth, top, statusMix };
  }, [customers, ordersByCustomer]);

  const filtered = useMemo(() => {
    const joinedCutoff = joinedFilter === "30" ? 30 : joinedFilter === "90" ? 90 : null;
    return customers
      .filter((customer) => {
        const stats = statsFor(customer);
        const status = customerStatus(customer, stats);
        const customerOrders = ordersByCustomer.get(String(customer._id)) || [];
        const haystack = [customer.name, customer.email, customer.phone, customer.address?.city, customer.address?.state, ...customerOrders.map((order) => order._id)].join(" ").toLowerCase();
        if (debouncedQuery && !haystack.includes(debouncedQuery)) return false;
        if (statusFilter !== "all" && status !== statusFilter) return false;
        if (ordersFilter !== "all" && stats.orders < Number(ordersFilter)) return false;
        if (spendingFilter !== "all" && stats.totalSpent < Number(spendingFilter)) return false;
        if (locationFilter.trim() && ![customer.address?.city, customer.address?.state, customer.address?.pincode].join(" ").toLowerCase().includes(locationFilter.trim().toLowerCase())) return false;
        if (joinedCutoff && Date.now() - new Date(customer.createdAt).getTime() > joinedCutoff * 24 * 60 * 60 * 1000) return false;
        return true;
      })
      .sort((a, b) => {
        const statsA = statsFor(a);
        const statsB = statsFor(b);
        if (sort === "spent") return statsB.totalSpent - statsA.totalSpent;
        if (sort === "orders") return statsB.orders - statsA.orders;
        if (sort === "last-order") return new Date(statsB.lastOrderDate || 0) - new Date(statsA.lastOrderDate || 0);
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [customers, debouncedQuery, statusFilter, ordersFilter, spendingFilter, locationFilter, joinedFilter, sort, ordersByCustomer]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleCustomers = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, statusFilter, ordersFilter, spendingFilter, locationFilter, joinedFilter, sort]);

  useEffect(() => {
    if (!selected) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selected]);

  const openProfile = async (customer) => {
    try {
      const { data } = await api.get(`/admin/customers/${customer._id}`);
      setSelected(data);
      setNote("");
    } catch {
      setSelected(customer);
    }
  };

  const updateCustomerStatus = async (customer, patch, message) => {
    try {
      const { data } = await api.patch(`/admin/customers/${customer._id}/status`, patch);
      setCustomers((items) => items.map((item) => item._id === data._id ? data : item));
      setSelected((current) => current?._id === data._id ? { ...current, ...data } : current);
      toast.success(message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Customer update failed");
    }
  };

  const deleteCustomer = async (customer) => {
    try {
      await api.delete(`/admin/customers/${customer._id}`);
      setCustomers((items) => items.filter((item) => item._id !== customer._id));
      setSelected(null);
      toast.success("Customer deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  const addNote = async () => {
    if (!note.trim() || !selected) return;
    try {
      const { data } = await api.post(`/admin/customers/${selected._id}/notes`, { note });
      setCustomers((items) => items.map((item) => item._id === data._id ? data : item));
      setSelected((current) => ({ ...current, adminNotes: data.adminNotes }));
      setNote("");
      toast.success("Customer note added");
    } catch (error) {
      toast.error(error.response?.data?.message || "Note save failed");
    }
  };

  const copy = async (value, label) => {
    if (!value) return toast.error(`${label} unavailable`);
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied`);
  };

  const downloadInvoice = async (order) => {
    try {
      const { data } = await api.get(`/orders/${order._id}/invoice`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${order.invoiceNumber || order._id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Invoice download failed");
    }
  };

  const selectedOrders = selected ? ordersByCustomer.get(String(selected._id)) || [] : [];
  const selectedStats = selected ? statsFor(selected) : null;

  return (
    <AdminLayout title="Customers" eyebrow="Customer intelligence and retention">
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Users} label="Total Customers" value={dashboard.total} />
        <StatCard icon={UserCheck} label="Active Customers" value={dashboard.active} tone="rgba(81,216,138,0.22)" />
        <StatCard icon={TrendingUp} label="Repeat Customers" value={dashboard.repeat} tone="rgba(88,213,255,0.2)" />
        <StatCard icon={Crown} label="New Customers 30d" value={dashboard.new30} />
        <StatCard icon={ShieldAlert} label="Blocked Customers" value={dashboard.blocked} tone="rgba(255,107,119,0.2)" />
      </div>

      <div className="mb-5 grid gap-4 xl:grid-cols-[1fr_1fr_0.8fr]">
        <section className="admin-panel p-5">
          <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Monthly customer growth</p>
          <div className="admin-chart mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%"><LineChart data={analytics.growth}><CartesianGrid stroke="rgba(255,255,255,0.08)" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Line type="monotone" dataKey="customers" stroke="#c9a96e" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer>
          </div>
        </section>
        <section className="admin-panel p-5">
          <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Highest spenders</p>
          <div className="admin-chart mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%"><BarChart data={analytics.top}><CartesianGrid stroke="rgba(255,255,255,0.08)" /><XAxis dataKey="name" hide /><YAxis /><Tooltip formatter={(value) => rupee(value)} /><Bar dataKey="spent" fill="#c9a96e" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
          </div>
        </section>
        <section className="admin-panel p-5">
          <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Customer segments</p>
          <div className="admin-chart mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={analytics.statusMix} dataKey="value" nameKey="name" innerRadius={42} outerRadius={74}>{analytics.statusMix.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="admin-table-card">
        <div className="admin-table-toolbar">
          <div className="admin-search min-w-[260px]">
            <Search size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone, order ID..." />
          </div>
          <div className="flex flex-wrap gap-2">
            <select className="admin-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>{statusOptions.map((item) => <option key={item} value={item}>{item === "all" ? "All status" : item}</option>)}</select>
            <select className="admin-select w-auto" value={ordersFilter} onChange={(e) => setOrdersFilter(e.target.value)}>{orderOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
            <select className="admin-select w-auto" value={spendingFilter} onChange={(e) => setSpendingFilter(e.target.value)}>{spendingOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
            <select className="admin-select w-auto" value={joinedFilter} onChange={(e) => setJoinedFilter(e.target.value)}><option value="all">Any joined date</option><option value="30">Joined 30 days</option><option value="90">Joined 90 days</option></select>
            <input className="admin-input w-40" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="Location" />
            <select className="admin-select w-auto" value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest</option><option value="spent">Highest spent</option><option value="orders">Most orders</option><option value="last-order">Last order</option></select>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Profile</th><th>Customer</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Last Order</th><th>Status</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading ? Array.from({ length: 6 }).map((_, index) => <tr key={index}><td colSpan={10}><div className="admin-skeleton h-12" /></td></tr>) : visibleCustomers.map((customer) => {
                const stats = statsFor(customer);
                const status = customerStatus(customer, stats);
                return (
                  <tr key={customer._id}>
                    <td>{customer.avatar ? <img src={customer.avatar} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--admin-panel-soft)] font-extrabold text-[var(--admin-gold)]">{initials(customer.name)}</span>}</td>
                    <td><p className="font-extrabold">{customer.name || "Customer"}</p><p className="admin-muted text-xs">{customer.address?.city || "No city"}</p></td>
                    <td>{customer.email || "-"}</td>
                    <td>{customer.phone || "-"}</td>
                    <td>{stats.orders}</td>
                    <td className="font-bold">{rupee(stats.totalSpent)}</td>
                    <td>{dateLabel(stats.lastOrderDate)}</td>
                    <td><span className={`admin-badge ${statusClass(status)}`}>{status}</span></td>
                    <td>{dateLabel(customer.createdAt)}</td>
                    <td><button className="admin-icon-btn" onClick={() => openProfile(customer)} aria-label="View customer"><Eye size={16} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="admin-pagination">
          <p className="admin-muted text-sm">Showing {visibleCustomers.length} of {filtered.length} customers</p>
          <div className="flex gap-2">
            <button className="admin-btn-secondary" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
            <span className="admin-btn-secondary">{page} / {totalPages}</span>
            <button className="admin-btn-secondary" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button>
          </div>
        </div>
      </section>

      {selected && selectedStats && (
        <CustomerProfileDrawer
          customer={selected}
          stats={selectedStats}
          orders={selectedOrders}
          note={note}
          onNoteChange={setNote}
          onAddNote={addNote}
          onClose={() => setSelected(null)}
          onCopy={copy}
          onDownloadInvoice={downloadInvoice}
          onUpdateStatus={(patch, message) => updateCustomerStatus(selected, patch, message)}
          onDelete={deleteCustomer}
          onConfirm={setConfirmAction}
          imageUrl={imageUrl}
          initials={initials}
          customerStatus={customerStatus}
          statusClass={statusClass}
        />
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="admin-panel w-full max-w-md p-6">
            <h3 className="text-2xl font-extrabold">{confirmAction.title}</h3>
            <p className="admin-muted mt-2 text-sm">{confirmAction.body}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="admin-btn-secondary" onClick={() => setConfirmAction(null)}>Cancel</button>
              <button className="admin-btn-danger" onClick={() => { confirmAction.confirm(); setConfirmAction(null); }}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCustomers;
