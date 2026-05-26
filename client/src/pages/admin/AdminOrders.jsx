import { Download, Eye, FileDown, Printer, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import AdminLayout from "../../components/admin/AdminLayout";
import { rupee } from "../../components/ProductCard";
import api from "../../utils/axios";
import { toArray } from "../../utils/data";

const shippingStatuses = ["Pending", "Packed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
const pageSize = 8;

const badgeTone = {
  Pending: "admin-badge-gold",
  Packed: "admin-badge-blue",
  Shipped: "admin-badge-blue",
  "Out for Delivery": "admin-badge-gold",
  Delivered: "admin-badge-green",
  Cancelled: "admin-badge-red",
  Confirmed: "admin-badge-blue"
};

const ShippingBadge = ({ status }) => {
  const label = status || "Pending";
  return <span className={`admin-badge ${badgeTone[label] || "admin-badge-gold"}`}>{label}</span>;
};

const getShippingStatus = (order) => order.shippingStatus || (["Shipped", "Delivered", "Cancelled"].includes(order.status) ? order.status : "Pending");

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [orderNotes, setOrderNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sm_admin_order_notes") || "{}");
    } catch {
      return {};
    }
  });
  const [trackingForm, setTrackingForm] = useState({ shippingStatus: "Pending", courierName: "", trackingNumber: "", trackingUrl: "" });

  const load = () => api.get("/orders").then(({ data }) => setOrders(toArray(data)));

  useEffect(() => {
    load().catch(() => toast.error("Failed to load orders", { id: "admin-orders-load-error" }));
  }, []);

  const update = async (id, status) => {
    try {
      await api.put(`/orders/${id}/status`, { status });
      toast.success("Status updated");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Update failed");
    }
  };

  const openDetails = (order) => {
    setSelected(order);
    setTrackingForm({
      shippingStatus: getShippingStatus(order),
      courierName: order.courierName || "",
      trackingNumber: order.trackingNumber || "",
      trackingUrl: order.trackingUrl || ""
    });
  };

  const updateTracking = async () => {
    try {
      const { data } = await api.put(`/orders/${selected._id}/shipping`, trackingForm);
      toast.success("Shipping updated");
      setSelected(data);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Shipping update failed");
    }
  };

  const updateReturnRefund = async (patch) => {
    try {
      const { data } = await api.put(`/orders/${selected._id}/return-refund`, patch);
      toast.success("Return/refund updated");
      setSelected(data);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Return/refund update failed");
    }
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
  const printInvoice = async (order) => {
    try {
      const { data } = await api.get(`/orders/${order._id}/invoice`, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const frame = document.createElement("iframe");
      frame.style.position = "fixed";
      frame.style.right = "0";
      frame.style.bottom = "0";
      frame.style.width = "0";
      frame.style.height = "0";
      frame.style.border = "0";
      frame.src = url;
      document.body.appendChild(frame);
      frame.onload = () => {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        window.setTimeout(() => {
          document.body.removeChild(frame);
          URL.revokeObjectURL(url);
        }, 1200);
      };
    } catch {
      toast.error("Invoice print failed");
    }
  };
  const exportOrders = () => {
    const rows = filtered.map((order) => ({
      id: order._id,
      customer: order.customer?.name || order.shippingAddress?.fullName || "",
      phone: order.customer?.phone || order.shippingAddress?.phone || "",
      total: order.total,
      payment: order.paymentMethod || "COD",
      paymentStatus: order.paymentStatus || "pending",
      status: order.status,
      shipping: getShippingStatus(order),
      date: new Date(order.createdAt).toLocaleDateString()
    }));
    const csv = [
      Object.keys(rows[0] || { id: "", customer: "", phone: "", total: "", payment: "", paymentStatus: "", status: "", shipping: "", date: "" }).join(","),
      ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll("\"", "\"\"")}"`).join(","))
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const saveNote = (orderId, note) => {
    const next = { ...orderNotes, [orderId]: note };
    setOrderNotes(next);
    localStorage.setItem("sm_admin_order_notes", JSON.stringify(next));
    toast.success("Order note saved locally");
  };

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return orders
      .filter((order) => {
        const haystack = [order._id, order.customer?.name, order.customer?.phone, order.shippingAddress?.phone, order.status, getShippingStatus(order)].join(" ").toLowerCase();
        const matchesSearch = !search || haystack.includes(search);
        const matchesStatus = statusFilter === "all" || String(order.status || "").toLowerCase() === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (sort === "total-high") return Number(b.total || 0) - Number(a.total || 0);
        if (sort === "total-low") return Number(a.total || 0) - Number(b.total || 0);
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [orders, query, statusFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleOrders = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, sort]);

  return (
    <AdminLayout title="Orders" eyebrow="Fulfillment command center">
      <section className="admin-table-card">
        <div className="admin-table-toolbar">
          <div className="admin-search min-w-[240px]">
            <Search size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search orders..." />
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="admin-btn-secondary" onClick={exportOrders}><FileDown size={16} /> Export CSV</button>
            <select className="admin-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select className="admin-select w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="total-high">Highest total</option>
              <option value="total-low">Lowest total</option>
            </select>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Customer</th><th>Phone</th><th>Total</th><th>Payment</th><th>Shipping</th><th>Date</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {visibleOrders.map((o) => (
                <tr key={o._id}>
                  <td>
                    <p className="font-extrabold">{o.customer?.name || o.shippingAddress?.fullName || "Customer"}</p>
                    <p className="admin-muted text-xs">#{o._id.slice(-8)}</p>
                  </td>
                  <td>{o.customer?.phone || o.shippingAddress?.phone}</td>
                  <td className="font-bold">{rupee(o.total)}</td>
                  <td>{o.paymentMethod || "COD"}<br /><span className="admin-muted text-xs">{o.paymentStatus || "pending"}</span></td>
                  <td><ShippingBadge status={getShippingStatus(o)} /></td>
                  <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td>
                    <select className="admin-select min-w-36" value={o.status} onChange={(e) => update(o._id, e.target.value)}>
                      {["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td><button onClick={() => openDetails(o)} className="admin-icon-btn" aria-label="View order details"><Eye size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-pagination">
          <p className="admin-muted text-sm">Showing {visibleOrders.length} of {filtered.length} orders</p>
          <div className="flex gap-2">
            <button className="admin-btn-secondary" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
            <span className="admin-btn-secondary">{page} / {totalPages}</span>
            <button className="admin-btn-secondary" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button>
          </div>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="admin-panel max-h-[88vh] w-full max-w-3xl overflow-y-auto p-6">
            <div className="flex justify-between gap-4">
              <div>
                <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Order Details</p>
                <h2 className="text-3xl font-extrabold">#{selected._id.slice(-10)}</h2>
              </div>
              <button onClick={() => setSelected(null)} className="admin-icon-btn"><X size={18} /></button>
            </div>
            <div className="mt-5 grid gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-4 text-sm md:grid-cols-2">
              <p><b>Payment:</b> {selected.paymentMethod || "COD"}</p>
              <p><b>Status:</b> {selected.paymentStatus || "pending"}</p>
              <p><b>Invoice:</b> {selected.invoiceNumber || "Pending"}</p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => downloadInvoice(selected)} className="inline-flex items-center gap-2 font-extrabold text-[var(--admin-gold)]"><Download size={16} /> Download Invoice</button>
                <button onClick={() => printInvoice(selected)} className="inline-flex items-center gap-2 font-extrabold text-[var(--admin-gold)]"><Printer size={16} /> Print Invoice</button>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {(selected.items || []).map((item) => (
                <div key={item.product || item.product_name} className="flex justify-between gap-4 border-b border-[var(--admin-border)] pb-3">
                  <span>{item.product_name} x {item.quantity}</span>
                  <b>{rupee(item.price * item.quantity)}</b>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-4 text-sm">
              <p className="font-bold">{selected.shippingAddress?.fullName}</p>
              <p>{selected.shippingAddress?.address}, {selected.shippingAddress?.city}, {selected.shippingAddress?.state} - {selected.shippingAddress?.pincode}</p>
              <p>{selected.shippingAddress?.phone}</p>
            </div>
            <div className="mt-5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-4">
              <h3 className="text-sm font-extrabold uppercase tracking-[0.14em]">Order Timeline</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-5">
                {["Pending", "Confirmed", "Packed", "Shipped", "Delivered"].map((stage) => {
                  const currentIndex = shippingStatuses.indexOf(trackingForm.shippingStatus);
                  const stageIndex = shippingStatuses.indexOf(stage);
                  const isDone = stage === selected.status || stageIndex <= currentIndex;
                  return (
                    <div key={stage} className={`rounded-lg border p-3 text-center text-xs font-extrabold ${isDone ? "border-[var(--admin-gold)] text-[var(--admin-gold)]" : "border-[var(--admin-border)] admin-muted"}`}>
                      {stage}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-extrabold uppercase tracking-[0.14em]">Shipping</h3>
                <ShippingBadge status={trackingForm.shippingStatus} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <select className="admin-select" value={trackingForm.shippingStatus} onChange={(e) => setTrackingForm({ ...trackingForm, shippingStatus: e.target.value })}>{shippingStatuses.map((s) => <option key={s}>{s}</option>)}</select>
                <input className="admin-input" value={trackingForm.courierName} onChange={(e) => setTrackingForm({ ...trackingForm, courierName: e.target.value })} placeholder="Courier name" />
                <input className="admin-input" value={trackingForm.trackingNumber} onChange={(e) => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })} placeholder="Tracking number" />
                <input className="admin-input" value={trackingForm.trackingUrl} onChange={(e) => setTrackingForm({ ...trackingForm, trackingUrl: e.target.value })} placeholder="Tracking URL" />
              </div>
            </div>
            <div className="mt-5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-4">
              <h3 className="text-sm font-extrabold uppercase tracking-[0.14em]">Internal Order Note</h3>
              <textarea className="admin-textarea mt-3 min-h-24" value={orderNotes[selected._id] || ""} onChange={(e) => setOrderNotes((notes) => ({ ...notes, [selected._id]: e.target.value }))} placeholder="Add fulfillment notes for the admin team..." />
              <button className="admin-btn-secondary mt-3" onClick={() => saveNote(selected._id, orderNotes[selected._id] || "")}>Save Note</button>
            </div>
            <div className="mt-5 grid gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-4 text-sm md:grid-cols-2">
              <p><b>Return:</b> {selected.returnStatus || "none"}</p>
              <p><b>Refund:</b> {selected.refundStatus || "none"}</p>
              <button onClick={() => updateReturnRefund({ returnStatus: "approved", refundStatus: "pending", paymentStatus: selected.paymentStatus })} className="admin-btn-secondary">Approve Return</button>
              <button onClick={() => updateReturnRefund({ returnStatus: "rejected", refundStatus: "rejected", paymentStatus: selected.paymentStatus })} className="admin-btn-danger">Reject Return</button>
              <button onClick={() => updateReturnRefund({ returnStatus: selected.returnStatus, refundStatus: "processed", paymentStatus: "refunded" })} className="admin-btn-primary md:col-span-2">Mark Refunded</button>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button onClick={updateTracking} className="admin-btn-primary">Update Shipping</button>
              <p className="text-2xl font-extrabold text-[var(--admin-gold)]">{rupee(selected.total)}</p>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminOrders;
