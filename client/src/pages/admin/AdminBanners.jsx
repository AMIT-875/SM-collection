import { Edit2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminLayout from "../../components/admin/AdminLayout";
import api, { imageUrl } from "../../utils/axios";

const blank = { title: "", subtitle: "", buttonText: "Shop Now", buttonLink: "/products", sortOrder: 0, isActive: true };

const AdminBanners = () => {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(blank);
  const [image, setImage] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = () => api.get("/banners/admin/all").then(({ data }) => setBanners(data.banners || []));
  useEffect(() => {
    load().catch((error) => toast.error(error.response?.data?.message || "Failed to load banners"));
  }, []);

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const reset = () => {
    setForm(blank);
    setImage(null);
    setEditing(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => data.append(key, value));
    if (image) data.append("image", image);
    try {
      if (editing) await api.put(`/banners/${editing}`, data);
      else await api.post("/banners", data);
      toast.success(editing ? "Banner updated" : "Banner added");
      reset();
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Banner save failed");
    }
  };

  const edit = (banner) => {
    setEditing(banner._id);
    setImage(null);
    setForm({
      title: banner.title || "",
      subtitle: banner.subtitle || "",
      buttonText: banner.buttonText || "Shop Now",
      buttonLink: banner.buttonLink || "/products",
      sortOrder: banner.sortOrder || 0,
      isActive: !!banner.isActive
    });
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this banner?")) return;
    try {
      await api.delete(`/banners/${id}`);
      toast.success("Banner deleted");
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  return (
    <AdminLayout title="Homepage Banners" eyebrow="Storefront hero management">
        <form onSubmit={submit} className="admin-panel p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <input required name="title" value={form.title} onChange={update} className="admin-input" placeholder="Title" />
            <input name="buttonText" value={form.buttonText} onChange={update} className="admin-input" placeholder="Button text" />
            <input name="subtitle" value={form.subtitle} onChange={update} className="admin-input md:col-span-2" placeholder="Subtitle" />
            <input name="buttonLink" value={form.buttonLink} onChange={update} className="admin-input" placeholder="Redirect URL: /products or https://example.com" />
            <input type="number" name="sortOrder" value={form.sortOrder} onChange={update} className="admin-input" placeholder="Sort order" />
            <label className="text-sm font-semibold">Banner image<input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} className="admin-input mt-2 py-2" required={!editing} /></label>
            <label className="flex items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] p-3"><input type="checkbox" name="isActive" checked={!!form.isActive} onChange={update} /> Active</label>
          </div>
          <div className="mt-6 flex gap-3">
            <button className="admin-btn-primary">{editing ? "Update Banner" : "Add Banner"}</button>
            {editing && <button type="button" onClick={reset} className="admin-btn-secondary">Cancel</button>}
          </div>
        </form>
        <div className="mt-8 grid gap-5">
          {banners.map((banner) => (
            <div key={banner._id} className="admin-panel grid gap-4 p-5 md:grid-cols-[180px_1fr_auto]">
              <img src={imageUrl(banner.image)} alt={banner.title} className="h-32 w-full rounded-lg object-cover" />
              <div>
                <h2 className="text-2xl font-extrabold">{banner.title}</h2>
                <p className="admin-muted mt-1 text-sm">{banner.subtitle}</p>
                <p className="admin-muted mt-2 break-all text-sm">Button: {banner.buttonText || "Shop Now"} &rarr; {banner.buttonLink || "/products"}</p>
                <p className="admin-muted mt-2 text-xs uppercase tracking-[0.18em]">{banner.isActive ? "Active" : "Disabled"} | Sort {banner.sortOrder}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => edit(banner)} className="admin-icon-btn"><Edit2 size={18} /></button>
                <button onClick={() => remove(banner._id)} className="admin-icon-btn text-red-400"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
    </AdminLayout>
  );
};

export default AdminBanners;
