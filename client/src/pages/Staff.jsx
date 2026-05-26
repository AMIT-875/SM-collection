import { ClipboardList, ShieldCheck } from "lucide-react";
import SEO from "../components/SEO";

const Staff = () => (
  <main className="admin-theme admin-theme-dark min-h-screen p-6">
    <SEO title="Staff Console | SM Collections" description="SM Collections staff workspace." />
    <section className="admin-panel mx-auto max-w-4xl p-6">
      <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.18em]">Staff access</p>
      <h1 className="mt-2 text-3xl font-extrabold">Staff Console</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-5">
          <ClipboardList className="text-[var(--admin-gold)]" />
          <h2 className="mt-4 font-extrabold">Fulfillment tasks</h2>
          <p className="admin-muted mt-2 text-sm">Placeholder workspace for staff order handling.</p>
        </article>
        <article className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-5">
          <ShieldCheck className="text-[var(--admin-gold)]" />
          <h2 className="mt-4 font-extrabold">Role protected</h2>
          <p className="admin-muted mt-2 text-sm">Only staff and admins can access this area.</p>
        </article>
      </div>
    </section>
  </main>
);

export default Staff;
