import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "../../components/admin/AdminLayout";
import api, { imageUrl } from "../../utils/axios";

const normalizeSiteName = (value) => value === "SM Collection" ? "SM Collections" : value || "SM Collections";

const AdminSettings = () => {
  const [form, setForm] = useState({ siteName: "SM Collections", tagline: "", logo: "", serviceablePincodes: "" });
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState("");

  useEffect(() => {
    api.get("/settings").then(({ data }) => {
      setForm({ siteName: normalizeSiteName(data.siteName), tagline: data.tagline || "", logo: data.logo || "", serviceablePincodes: (data.serviceablePincodes || []).join(", ") });
      setPreview(data.logo ? imageUrl(data.logo) : "");
    }).catch(() => toast.error("Failed to load settings"));
  }, []);

  const pickLogo = (file) => {
    setLogo(file);
    setPreview(file ? URL.createObjectURL(file) : form.logo ? imageUrl(form.logo) : "");
  };

  const submit = async (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append("siteName", form.siteName);
    data.append("tagline", form.tagline);
    data.append("serviceablePincodes", form.serviceablePincodes);
    if (logo) data.append("logo", logo);
    try {
      const { data: saved } = await api.put("/settings", data);
      setForm({ siteName: normalizeSiteName(saved.siteName), tagline: saved.tagline || "", logo: saved.logo || "", serviceablePincodes: (saved.serviceablePincodes || []).join(", ") });
      setLogo(null);
      setPreview(saved.logo ? imageUrl(saved.logo) : "");
      toast.success("Settings saved");
    } catch (error) {
      toast.error(error.response?.data?.message || "Settings save failed");
    }
  };

  return (
    <AdminLayout title="Brand Settings" eyebrow="Store identity and service zones">
        <form onSubmit={submit} className="admin-panel grid gap-6 p-6 lg:grid-cols-[260px_1fr]">
          <div>
            <div className="flex h-40 items-center justify-center rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)]">
              {preview ? <img src={preview} alt="Logo preview" className="max-h-28 max-w-48 object-contain" /> : <span className="admin-muted text-sm font-semibold">No logo</span>}
            </div>
            <label className="mt-4 block text-sm font-semibold">Logo image<input type="file" accept="image/*" onChange={(e) => pickLogo(e.target.files[0])} className="admin-input mt-2 py-2" /></label>
          </div>
          <div>
            <input required value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} className="admin-input" placeholder="Site name" />
            <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="admin-input mt-4" placeholder="Tagline" />
            <label className="mt-4 block">
              <span className="mb-2 flex items-center gap-2 text-sm font-semibold"><MapPin size={17} /> Serviceable pincodes</span>
              <textarea value={form.serviceablePincodes} onChange={(e) => setForm({ ...form, serviceablePincodes: e.target.value })} className="admin-textarea min-h-28 resize-y" placeholder="Enter 6 digit pincodes separated by comma, space, or new line" />
              <span className="admin-muted mt-2 block text-xs leading-5">Leave empty to allow all pincodes until your delivery list is configured.</span>
            </label>
            <button className="admin-btn-primary mt-6">Save Settings</button>
          </div>
        </form>
    </AdminLayout>
  );
};

export default AdminSettings;
