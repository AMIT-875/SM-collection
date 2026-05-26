import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import SEO from "../components/SEO";
import { useAuth } from "../context/AuthContext";

const ResetPassword = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { resetPassword, loading } = useAuth();
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const submit = async (event) => {
    event.preventDefault();
    await resetPassword({
      email: params.get("email") || "",
      token: params.get("token") || "",
      password: form.password,
      confirmPassword: form.confirmPassword
    });
    navigate("/", { replace: true });
  };
  return (
    <main className="grid min-h-screen place-items-center bg-black p-4 text-white">
      <SEO title="Reset Password | SM Collections" description="Reset your SM Collections password securely." />
      <form onSubmit={submit} className="w-full max-w-md rounded-xl border border-white/10 bg-white/10 p-6 shadow-2xl backdrop-blur">
        <div className="grid h-12 w-12 place-items-center rounded-lg bg-gold text-black"><LockKeyhole /></div>
        <h1 className="mt-5 font-display text-4xl font-semibold">Reset password</h1>
        <p className="mt-2 text-sm text-white/55">Create a new password for your SM Collections account.</p>
        <div className="mt-6 grid gap-4">
          <input type="password" className="w-full rounded-lg border border-white/15 bg-white/10 px-4 py-3 outline-none focus:border-gold" placeholder="New password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
          <input type="password" className="w-full rounded-lg border border-white/15 bg-white/10 px-4 py-3 outline-none focus:border-gold" placeholder="Confirm password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required />
          <button disabled={loading} className="btn-primary w-full">{loading ? "Saving..." : "Reset Password"}</button>
        </div>
      </form>
    </main>
  );
};

export default ResetPassword;
