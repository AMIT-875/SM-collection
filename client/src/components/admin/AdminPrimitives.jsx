import { Inbox, Loader2 } from "lucide-react";

export const AdminSkeleton = ({ className = "" }) => (
  <div className={`admin-skeleton ${className}`} />
);

export const AdminCardSkeleton = () => (
  <div className="admin-stat-card">
    <AdminSkeleton className="h-11 w-11 rounded-lg" />
    <AdminSkeleton className="mt-5 h-3 w-28" />
    <AdminSkeleton className="mt-4 h-8 w-32" />
    <AdminSkeleton className="mt-4 h-6 w-24 rounded-full" />
  </div>
);

export const AdminEmptyState = ({ title = "No records found", description = "Try changing your filters or add a new record." }) => (
  <div className="admin-empty-state">
    <span><Inbox size={24} /></span>
    <h3>{title}</h3>
    <p>{description}</p>
  </div>
);

export const AdminLoadingButton = ({ loading, children, ...props }) => (
  <button {...props} disabled={loading || props.disabled}>
    {loading && <Loader2 size={16} className="animate-spin" />}
    {children}
  </button>
);
