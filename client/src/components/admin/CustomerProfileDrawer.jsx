import {
  Ban,
  Copy,
  Crown,
  Download,
  Mail,
  MessageCircle,
  Package,
  Phone,
  ShoppingBag,
  StickyNote,
  Trash2,
  UserCheck,
  X
} from "lucide-react";
import { rupee } from "../ProductCard";

const dateLabel = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "-");

const formatAddress = (address) => {
  if (!address) return "No address on file";
  const parts = [address.address, address.city, address.state, address.pincode].filter(Boolean);
  return parts.length ? parts.join(", ") : "No address on file";
};

const orderBadge = (status) => {
  const map = {
    Pending: "admin-badge-gold",
    Packed: "admin-badge-blue",
    Shipped: "admin-badge-blue",
    Delivered: "admin-badge-green",
    Cancelled: "admin-badge-red",
    Confirmed: "admin-badge-blue"
  };
  return map[status] || "admin-badge-gold";
};

const StatTile = ({ icon: Icon, label, value, tone }) => (
  <article className="admin-customer-stat" style={{ "--accent": tone }}>
    <span className="admin-customer-stat__icon"><Icon size={18} /></span>
    <p className="admin-customer-stat__label">{label}</p>
    <p className="admin-customer-stat__value">{value}</p>
  </article>
);

const CustomerProfileDrawer = ({
  customer,
  stats,
  orders,
  note,
  onNoteChange,
  onAddNote,
  onClose,
  onCopy,
  onDownloadInvoice,
  onUpdateStatus,
  onDelete,
  onConfirm,
  imageUrl,
  initials,
  customerStatus: getStatus,
  statusClass
}) => {
  const status = getStatus(customer, stats);
  const email = customer.email || "";
  const phone = customer.phone || customer.address?.phone || "";
  const whatsApp = phone ? `https://wa.me/${String(phone).replace(/\D/g, "")}` : null;
  const mailTo = email ? `mailto:${email}` : null;

  return (
    <div className="admin-customer-drawer" role="dialog" aria-modal="true" aria-label="Customer profile">
      <button type="button" className="admin-customer-drawer__backdrop" onClick={onClose} aria-label="Close profile" />
      <aside className="admin-customer-drawer__panel">
        <header className="admin-customer-drawer__header">
          <div className="admin-customer-drawer__identity">
            {customer.avatar ? (
              <img src={customer.avatar} alt="" className="admin-customer-drawer__avatar" />
            ) : (
              <span className="admin-customer-drawer__avatar admin-customer-drawer__avatar--fallback">{initials(customer.name)}</span>
            )}
            <div className="min-w-0">
              <span className={`admin-badge ${statusClass(status)}`}>{status}</span>
              <h2 className="admin-customer-drawer__title">{customer.name || "Customer"}</h2>
              <p className="admin-muted text-sm">Joined {dateLabel(customer.createdAt)}</p>
            </div>
          </div>
          <button type="button" className="admin-icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <div className="admin-customer-drawer__body">
          <div className="admin-customer-stat-grid">
            <StatTile icon={ShoppingBag} label="Total orders" value={stats.orders} />
            <StatTile icon={Package} label="Completed" value={stats.completedOrders} tone="rgba(81,216,138,0.22)" />
            <StatTile icon={Crown} label="Lifetime spend" value={rupee(stats.totalSpent)} />
            <StatTile icon={UserCheck} label="Last order" value={dateLabel(stats.lastOrderDate)} tone="rgba(88,213,255,0.2)" />
          </div>

          <div className="admin-customer-grid">
            <section className="admin-customer-section">
              <h3>Customer details</h3>
              <dl className="admin-customer-details">
                <div className="admin-customer-detail-row">
                  <dt>Email</dt>
                  <dd>{email || "-"}</dd>
                </div>
                <div className="admin-customer-detail-row">
                  <dt>Phone</dt>
                  <dd>{phone || "-"}</dd>
                </div>
                <div className="admin-customer-detail-row">
                  <dt>Address</dt>
                  <dd>{formatAddress(customer.address)}</dd>
                </div>
                <div className="admin-customer-detail-row">
                  <dt>City</dt>
                  <dd>{customer.address?.city || "-"}</dd>
                </div>
                <div className="admin-customer-detail-row">
                  <dt>Status</dt>
                  <dd><span className={`admin-badge ${statusClass(status)}`}>{status}</span></dd>
                </div>
              </dl>
              <div className="admin-customer-actions">
                <button type="button" className="admin-customer-action-btn" onClick={() => onCopy(email, "Email")} disabled={!email}>
                  <Copy size={15} /> Copy Email
                </button>
                <button type="button" className="admin-customer-action-btn" onClick={() => onCopy(phone, "Phone")} disabled={!phone}>
                  <Copy size={15} /> Copy Phone
                </button>
                {mailTo && (
                  <a href={mailTo} className="admin-customer-action-btn">
                    <Mail size={15} /> Email
                  </a>
                )}
                {whatsApp && (
                  <a href={whatsApp} target="_blank" rel="noreferrer" className="admin-customer-action-btn">
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                )}
              </div>
            </section>

            <section className="admin-customer-section">
              <h3>Private notes</h3>
              <p className="admin-muted mt-1 text-sm">Internal notes visible only to admins.</p>
              <textarea
                className="admin-textarea admin-customer-notes-input"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                placeholder="Add a note about this customer..."
                rows={4}
              />
              <button type="button" className="admin-btn-primary mt-3" onClick={onAddNote} disabled={!note.trim()}>
                <StickyNote size={16} /> Save note
              </button>
              <div className="admin-customer-notes-list">
                {(customer.adminNotes || []).map((entry, index) => (
                  <article key={`${entry.createdAt}-${index}`} className="admin-customer-note">
                    <p>{entry.note}</p>
                    <span>{dateLabel(entry.createdAt)}</span>
                  </article>
                ))}
                {!customer.adminNotes?.length && <p className="admin-muted text-sm">No notes yet.</p>}
              </div>
            </section>
          </div>

          <section className="admin-customer-section mt-4">
            <h3>Order history</h3>
            <div className="admin-customer-orders">
              {orders.length ? orders.map((order) => (
                <article key={order._id} className="admin-customer-order">
                  <div className="admin-customer-order__head">
                    <div>
                      <p className="font-extrabold">#{String(order._id).slice(-8).toUpperCase()}</p>
                      <p className="admin-muted text-xs">{dateLabel(order.createdAt)}</p>
                    </div>
                    <div className="admin-customer-order__meta">
                      <span className={`admin-badge ${orderBadge(order.status)}`}>{order.status}</span>
                      <span className="font-bold">{rupee(order.total)}</span>
                      <button type="button" className="admin-customer-action-btn" onClick={() => onDownloadInvoice(order)}>
                        <Download size={14} /> Invoice
                      </button>
                    </div>
                  </div>
                  <div className="admin-customer-order__items">
                    {(order.items || []).map((item, idx) => (
                      <div key={`${item.product?._id || idx}-${idx}`} className="admin-customer-order__item">
                        {item.image && <img src={imageUrl(item.image)} alt="" loading="lazy" />}
                        <span>{item.name || item.product?.product_name || "Item"} × {item.quantity || 1}</span>
                      </div>
                    ))}
                  </div>
                </article>
              )) : <p className="admin-muted text-sm">No orders placed yet.</p>}
            </div>
          </section>

          {(customer.wishlist?.length > 0 || customer.recentlyViewed?.length > 0) && (
            <div className="admin-customer-wishlist-grid mt-4">
              {customer.wishlist?.length > 0 && (
                <section className="admin-customer-section">
                  <p className="admin-customer-subheading">Wishlist</p>
                  <div className="admin-customer-chip-list">
                    {customer.wishlist.map((item) => (
                      <p key={item._id}>{item.product_name} — {rupee(item.discount_price || item.price)}</p>
                    ))}
                  </div>
                </section>
              )}
              {customer.recentlyViewed?.length > 0 && (
                <section className="admin-customer-section">
                  <p className="admin-customer-subheading">Recently viewed</p>
                  <div className="admin-customer-chip-list">
                    {customer.recentlyViewed.map((item) => (
                      <p key={item._id}>{item.product_name}</p>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          <footer className="admin-customer-footer">
            {!customer.isBlocked ? (
              <button
                type="button"
                className="admin-btn-secondary"
                onClick={() => onConfirm({
                  title: "Block customer?",
                  body: "They will not be able to sign in or place orders until unblocked.",
                  confirm: () => onUpdateStatus({ isBlocked: true, customerStatus: "Blocked" }, "Customer blocked")
                })}
              >
                <Ban size={16} /> Block
              </button>
            ) : (
              <button
                type="button"
                className="admin-btn-secondary"
                onClick={() => onUpdateStatus({ isBlocked: false, customerStatus: "Active" }, "Customer unblocked")}
              >
                <UserCheck size={16} /> Unblock
              </button>
            )}
            {status !== "VIP" && (
              <button
                type="button"
                className="admin-btn-secondary"
                onClick={() => onUpdateStatus({ customerStatus: "VIP" }, "Marked as VIP")}
              >
                <Crown size={16} /> Mark VIP
              </button>
            )}
            <button
              type="button"
              className="admin-btn-danger"
              onClick={() => onConfirm({
                title: "Delete customer?",
                body: "This permanently removes the profile. Customers with orders cannot be deleted.",
                confirm: () => onDelete(customer)
              })}
            >
              <Trash2 size={16} /> Delete
            </button>
          </footer>
        </div>
      </aside>
    </div>
  );
};

export default CustomerProfileDrawer;
