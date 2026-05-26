import { useState } from "react";
import toast from "react-hot-toast";
import AdminLayout from "../../components/admin/AdminLayout";
import PasswordInput from "../../components/PasswordInput";
import api from "../../utils/axios";

const AdminSecurity = () => {
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/change-password", form);
      toast.success("Password changed");
      setForm({ currentPassword: "", newPassword: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Password change failed");
    }
  };
  return (
    <AdminLayout title="Admin Security" eyebrow="Credential controls">
      <form onSubmit={submit} className="admin-panel max-w-xl p-6">
        <PasswordInput required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} placeholder="Current password" />
        <PasswordInput className="mt-4" required value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} placeholder="New password" />
        <button className="admin-btn-primary mt-5">Change Password</button>
      </form>
    </AdminLayout>
  );
};

export default AdminSecurity;
