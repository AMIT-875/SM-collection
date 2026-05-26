import {
  Activity,
  Bot,
  Boxes,
  Building2,
  ClipboardList,
  FileArchive,
  FileSpreadsheet,
  HeartHandshake,
  LayoutTemplate,
  Megaphone,
  PackageCheck,
  RefreshCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  TicketCheck,
  Truck,
  UploadCloud
} from "lucide-react";
import AdminLayout from "../../components/admin/AdminLayout";

const roadmap = [
  { title: "Live order notifications", status: "Active", icon: Activity, note: "Topbar alerts use current order, return, and inventory signals." },
  { title: "Sales heatmap", status: "Placeholder", icon: ClipboardList, note: "Reserved for hourly/day-of-week order analytics." },
  { title: "Advanced inventory", status: "Active", icon: Boxes, note: "Low stock, out of stock, status, variants, and bulk actions are wired." },
  { title: "Support tickets", status: "Placeholder", icon: TicketCheck, note: "Ready for ticket model, inbox, assignment, and SLA tracking." },
  { title: "Returns and refunds", status: "Active", icon: RefreshCcw, note: "Order detail panel can approve, reject, and mark refunds." },
  { title: "Shipping status", status: "Active", icon: Truck, note: "Admin orders support shipping stage, courier, tracking number, and URL." },
  { title: "Courier integration", status: "Placeholder", icon: Building2, note: "Clean slot for Shiprocket, Delhivery, or custom courier APIs." },
  { title: "Product variants", status: "Active", icon: PackageCheck, note: "Color, size, SKU, stock, price adjustment, and color media are supported." },
  { title: "AI descriptions", status: "Placeholder", icon: Bot, note: "UI architecture placeholder for a future AI copy generator." },
  { title: "Smart analytics", status: "Active", icon: ClipboardList, note: "AOV, conversion signal, top products, category revenue, and payment mix are shown." },
  { title: "Bulk management", status: "Partial", icon: FileSpreadsheet, note: "Bulk status/delete exists; CSV and Excel import/export can extend here." },
  { title: "CMS homepage builder", status: "Active", icon: LayoutTemplate, note: "Banners, home cards, and featured product controls already exist." },
  { title: "Role management", status: "Placeholder", icon: ShieldCheck, note: "Security page is ready to expand beyond current admin checks." },
  { title: "Marketing tools", status: "Partial", icon: Megaphone, note: "Coupons exist; flash sales and campaign automation can be layered safely." },
  { title: "Review management", status: "Placeholder", icon: Star, note: "Reserved for approve/delete reviews when review data is modeled." },
  { title: "Mobile admin", status: "Active", icon: Smartphone, note: "Sidebar, topbar, product cards, and tables now adapt for mobile." },
  { title: "Activity logs", status: "Placeholder", icon: Activity, note: "Reserved for who-changed-what auditing without touching existing data." },
  { title: "File manager", status: "Placeholder", icon: FileArchive, note: "Reserved for uploaded images, banners, and media library browsing." },
  { title: "Global admin search", status: "Active", icon: Search, note: "Topbar search covers products, orders, customers, and coupons." },
  { title: "System health", status: "Placeholder", icon: HeartHandshake, note: "Reserved for API, DB, and storage health probes." }
];

const tone = {
  Active: "admin-badge-green",
  Partial: "admin-badge-gold",
  Placeholder: "admin-badge-blue"
};

const AdminOperations = () => (
  <AdminLayout
    title="Operations Roadmap"
    eyebrow="Professional admin architecture"
    actions={<button className="admin-btn-secondary" type="button"><UploadCloud size={16} /> Import placeholder</button>}
  >
    <section className="admin-panel p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Safe rollout</p>
          <h2 className="text-2xl font-extrabold">1-20 feature control center</h2>
        </div>
        <p className="admin-muted max-w-2xl text-sm">
          Features marked placeholder are intentionally non-destructive UI architecture slots for future services or schemas.
        </p>
      </div>
    </section>
    <section className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {roadmap.map(({ title, status, icon: Icon, note }) => (
        <article key={title} className="admin-panel p-4">
          <div className="flex items-start justify-between gap-3">
            <span className="admin-stat-icon"><Icon size={20} /></span>
            <span className={`admin-badge ${tone[status]}`}>{status}</span>
          </div>
          <h3 className="mt-4 text-base font-extrabold">{title}</h3>
          <p className="admin-muted mt-2 text-sm leading-6">{note}</p>
        </article>
      ))}
    </section>
  </AdminLayout>
);

export default AdminOperations;
