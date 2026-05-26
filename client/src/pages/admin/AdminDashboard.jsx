import { AlertTriangle, ArrowUpRight, BadgePercent, IndianRupee, Package, Repeat2, ShoppingBag, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import AdminLayout from "../../components/admin/AdminLayout";
import { AdminCardSkeleton, AdminEmptyState } from "../../components/admin/AdminPrimitives";
import { rupee } from "../../components/ProductCard";
import api from "../../utils/axios";

const chartColors = ["#C9A96E", "#58D5FF", "#51D88A", "#FF9F68", "#FF6B77"];

const Stat = ({ icon: Icon, label, value, trend, accent }) => (
  <div className="admin-stat-card" style={{ "--accent": accent }}>
    <div className="relative z-10">
      <div className="flex items-start justify-between gap-4">
        <span className="admin-stat-icon"><Icon size={21} /></span>
        <span className="admin-trend"><ArrowUpRight size={14} /> {trend}</span>
      </div>
      <p className="admin-card-label mt-5 text-xs font-extrabold uppercase tracking-[0.18em]">{label}</p>
      <h3 className="admin-stat-value">{value}</h3>
    </div>
  </div>
);

const tooltipStyle = {
  background: "rgba(15, 23, 42, 0.94)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 8,
  color: "#fff"
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState("weekly");

  useEffect(() => {
    api.get("/admin/stats")
      .then(({ data }) => setStats(data))
      .catch((error) => toast.error(error.response?.data?.message || "Failed to load stats"));
  }, []);

  const salesChart = useMemo(() => stats?.sales?.map((item, index) => ({
    date: item._id?.slice(5) || `Day ${index + 1}`,
    revenue: item.total || 0,
    orders: stats?.dailyOrders?.find((order) => order._id === item._id)?.orders || Math.max(1, Math.round((item.total || 0) / 1200))
  })) || [], [stats]);

  const recentOrders = stats?.recentOrders || [];
  const orderMix = useMemo(() => stats?.ordersByStatus?.map((item) => ({ name: item._id || "Pending", value: item.count })) || [], [stats]);
  const topProducts = useMemo(() => stats?.topProducts?.map((item) => ({ name: item.name || "Product", sold: item.quantity || 0, revenue: item.revenue || 0 })) || [], [stats]);
  const categoryRevenue = useMemo(() => stats?.categoryRevenue?.map((item) => ({ category: item._id || "Unknown", revenue: item.revenue || 0, quantity: item.quantity || 0 })) || [], [stats]);
  const paymentMix = useMemo(() => stats?.paymentMix?.map((item) => ({ name: item._id || "COD", value: item.count, revenue: item.revenue || 0 })) || [], [stats]);
  const conversionRate = stats?.totalCustomers ? Math.min(100, Math.round((stats.totalOrders / stats.totalCustomers) * 100)) : 0;
  const periodLabel = period === "weekly" ? "Last 7 days" : period === "monthly" ? "This month" : "This year";

  if (!stats) {
    return (
      <AdminLayout title="Analytics Dashboard" eyebrow="Live ecommerce overview">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }).map((_, index) => <AdminCardSkeleton key={index} />)}</div>
        <div className="mt-6 grid gap-5 xl:grid-cols-[1.45fr_0.9fr]">
          <div className="admin-panel p-5"><AdminEmptyState title="Loading analytics" description="Preparing revenue, order, inventory, and customer insights." /></div>
          <div className="admin-panel p-5"><AdminEmptyState title="Loading alerts" description="Checking stock and order health." /></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Analytics Dashboard" eyebrow="Live ecommerce overview">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat icon={Package} label="Total Products" value={stats?.totalProducts || 0} trend="+12%" accent="rgba(201,169,110,0.25)" />
        <Stat icon={ShoppingBag} label="Total Orders" value={stats?.totalOrders || 0} trend="+8%" accent="rgba(88,213,255,0.22)" />
        <Stat icon={Users} label="Customers" value={stats?.totalCustomers || 0} trend="+18%" accent="rgba(81,216,138,0.22)" />
        <Stat icon={IndianRupee} label="Revenue" value={rupee(stats?.totalRevenue || 0)} trend="+15%" accent="rgba(255,159,104,0.22)" />
        <Stat icon={IndianRupee} label="Monthly Revenue" value={rupee(stats?.monthlyRevenue || 0)} trend="+9%" accent="rgba(255,107,119,0.2)" />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-4">
        <Stat icon={BadgePercent} label="Avg Order Value" value={rupee(stats.averageOrderValue || 0)} trend="AOV" accent="rgba(201,169,110,0.18)" />
        <Stat icon={Repeat2} label="Pending Returns" value={stats.pendingReturns || 0} trend="Review" accent="rgba(255,159,104,0.18)" />
        <Stat icon={AlertTriangle} label="Out of Stock" value={stats.outOfStock?.length || 0} trend="Stock" accent="rgba(255,107,119,0.18)" />
        <Stat icon={Users} label="Conversion Signal" value={`${conversionRate}%`} trend="Orders / customers" accent="rgba(88,213,255,0.16)" />
      </div>

      <div id="analytics" className="mt-6 grid gap-5 xl:grid-cols-[1.45fr_0.9fr]">
        <section className="admin-panel p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Sales Overview</p>
              <h2 className="text-2xl font-extrabold">Revenue Performance</h2>
            </div>
            <div className="flex gap-2">
              {["weekly", "monthly", "yearly"].map((item) => <button key={item} onClick={() => setPeriod(item)} className={`admin-btn-secondary ${period === item ? "border-[var(--admin-gold)]" : ""}`}>{item}</button>)}
            </div>
          </div>
          <div className="admin-chart h-80">
            <ResponsiveContainer>
              <AreaChart data={salesChart}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C9A96E" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#C9A96E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => rupee(value)} labelFormatter={() => periodLabel} />
                <Area type="monotone" dataKey="revenue" stroke="#C9A96E" strokeWidth={3} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="admin-panel p-5">
          <div className="mb-5">
            <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Orders</p>
            <h2 className="text-2xl font-extrabold">Status Mix</h2>
          </div>
          <div className="admin-chart h-80">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={orderMix.length ? orderMix : [{ name: "Pending", value: 1 }]} innerRadius={72} outerRadius={112} paddingAngle={4} dataKey="value">
                  {(orderMix.length ? orderMix : [{ name: "Pending" }]).map((entry, index) => (
                    <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_1fr]">
        <section className="admin-panel p-5">
          <div className="mb-5">
            <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Category Performance</p>
            <h2 className="text-2xl font-extrabold">Revenue by Category</h2>
          </div>
          <div className="admin-chart h-72">
            <ResponsiveContainer>
              <BarChart data={categoryRevenue}>
                <CartesianGrid stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
                <XAxis dataKey="category" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => name === "revenue" ? rupee(value) : value} />
                <Bar dataKey="revenue" fill="#C9A96E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="admin-panel p-5">
          <div className="mb-5">
            <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Payment Tracking</p>
            <h2 className="text-2xl font-extrabold">Payment Mix</h2>
          </div>
          <div className="grid gap-3">
            {paymentMix.map((item, index) => (
              <div key={item.name} className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-extrabold">{item.name}</span>
                  <span className="admin-badge admin-badge-blue">{item.value} orders</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-[var(--admin-panel-soft)]">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (item.value / Math.max(1, stats.totalOrders)) * 100)}%`, background: chartColors[index % chartColors.length] }} />
                </div>
                <p className="admin-muted mt-2 text-sm">{rupee(item.revenue)} revenue</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <section className="admin-panel p-5 xl:col-span-2">
          <div className="mb-5">
            <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Order Graph</p>
            <h2 className="text-2xl font-extrabold">Order Velocity</h2>
          </div>
          <div className="admin-chart h-72">
            <ResponsiveContainer>
              <LineChart data={salesChart}>
                <CartesianGrid stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="orders" stroke="#58D5FF" strokeWidth={3} dot={{ r: 4, fill: "#58D5FF" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="admin-panel p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Inventory</p>
              <h2 className="text-2xl font-extrabold">Low Stock</h2>
            </div>
            <AlertTriangle className="text-[var(--admin-gold)]" />
          </div>
          <div className="space-y-3">
            {stats?.lowStock?.length ? stats.lowStock.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-4 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-3">
                <span className="line-clamp-1 text-sm font-bold">{p.product_name}</span>
                <span className="admin-badge admin-badge-red">{p.stock_quantity} left</span>
              </div>
            )) : <p className="admin-muted text-sm">Inventory health looks good.</p>}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[0.9fr_1.25fr]">
        <section className="admin-panel p-5">
          <div className="mb-5">
            <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Top Products</p>
            <h2 className="text-2xl font-extrabold">Best Sellers</h2>
          </div>
          <div className="admin-chart h-72">
            <ResponsiveContainer>
              <BarChart data={topProducts} layout="vertical">
                <CartesianGrid stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" width={100} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="sold" fill="#51D88A" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="admin-table-card">
          <div className="admin-table-toolbar">
            <div>
              <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Recent Orders</p>
              <h2 className="text-2xl font-extrabold">Latest Activity</h2>
            </div>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Order ID</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td className="font-extrabold">#{o._id.slice(-8)}</td>
                    <td>{o.customer?.name || "Customer"}</td>
                    <td>{rupee(o.total)}</td>
                    <td><span className="admin-badge admin-badge-blue">{o.status || "Pending"}</span></td>
                    <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
