import { Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import AdminLayout from "../../components/admin/AdminLayout";
import api from "../../utils/axios";

const blank = { code: "", discountType: "percentage", discountValue: "", minimumOrderValue: 0, expiryDate: "", isActive: true };

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(blank);
  const [query, setQuery] = useState("");

  const load = () => api.get("/coupons").then(({ data }) => setCoupons(data));

  useEffect(() => {
    load().catch(() => toast.error("Failed to load coupons"));
  }, []);

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/coupons", form);
      toast.success("Coupon added");
      setForm(blank);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Coupon save failed");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete coupon?")) return;
    await api.delete(`/coupons/${id}`);
    toast.success("Coupon deleted");
    load();
  };

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return coupons.filter((coupon) => !search || [coupon.code, coupon.discountType].some((value) => String(value || "").toLowerCase().includes(search)));
  }, [coupons, query]);

  return (
    <AdminLayout title="Coupons" eyebrow="Promotion engine">
      <form onSubmit={submit} className="admin-panel grid gap-4 p-6 md:grid-cols-3">
        <input required name="code" value={form.code} onChange={update} className="admin-input" placeholder="Code" />
        <select name="discountType" value={form.discountType} onChange={update} className="admin-select"><option value="percentage">Percentage</option><option value="fixed">Fixed</option></select>
        <input required type="number" name="discountValue" value={form.discountValue} onChange={update} className="admin-input" placeholder="Discount value" />
        <input type="number" name="minimumOrderValue" value={form.minimumOrderValue} onChange={update} className="admin-input" placeholder="Minimum order" />
        <input required type="date" name="expiryDate" value={form.expiryDate} onChange={update} className="admin-input" />
        <label className="flex items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-3"><input type="checkbox" name="isActive" checked={form.isActive} onChange={update} /> Active</label>
        <button className="admin-btn-primary md:col-span-3">Add Coupon</button>
      </form>

      <section className="admin-table-card mt-6">
        <div className="admin-table-toolbar">
          <div className="admin-search min-w-[240px]">
            <Search size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search coupons..." />
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Code</th><th>Type</th><th>Value</th><th>Minimum</th><th>Expiry</th><th>Active</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c._id}>
                  <td className="font-extrabold">{c.code}</td>
                  <td>{c.discountType}</td>
                  <td>{c.discountValue}</td>
                  <td>{c.minimumOrderValue}</td>
                  <td>{new Date(c.expiryDate).toLocaleDateString()}</td>
                  <td><span className={`admin-badge ${c.isActive ? "admin-badge-green" : "admin-badge-red"}`}>{c.isActive ? "Yes" : "No"}</span></td>
                  <td><button onClick={() => remove(c._id)} className="admin-icon-btn text-red-400"><Trash2 size={18} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
};

export default AdminCoupons;
