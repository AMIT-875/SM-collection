import { MapPin, Phone, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import api from "../utils/axios";
import { sanitizeDigits } from "../utils/numberInput";

export const emptyDetails = { fullName: "", email: "", phone: "", address: "", city: "", state: "", pincode: "" };

export const hasCompleteAddress = (user) => Boolean(user?.address?.address && user?.address?.city && user?.address?.state && user?.address?.pincode && user?.address?.phone);

export const validateDetails = async (form) => {
  const labels = {
    fullName: "Full name",
    phone: "Phone number",
    address: "Address",
    city: "City",
    state: "State",
    pincode: "Pincode"
  };
  for (const [key, label] of Object.entries(labels)) {
    if (!String(form[key] || "").trim()) {
      toast.error(`${label} is required`, { id: `details-${key}` });
      return false;
    }
  }
  if (!/^[6-9]\d{9}$/.test(String(form.phone || "").trim())) {
    toast.error("Enter a valid 10-digit Indian phone number", { id: "details-phone" });
    return false;
  }
  if (!/^\d{6}$/.test(String(form.pincode || "").trim())) {
    toast.error("Enter a valid 6-digit Indian pincode", { id: "details-pincode" });
    return false;
  }
  try {
    const { data } = await api.get(`/settings/pincodes/check/${form.pincode.trim()}`);
    if (!data.serviceable) {
      toast.error("Delivery is not available for this pincode.", { id: "details-pincode-serviceable" });
      return false;
    }
  } catch (error) {
    toast.error(error.response?.data?.message || "Could not verify pincode", { id: "details-pincode-check" });
    return false;
  }
  return true;
};

const UserDetailsForm = ({ form, setForm, onSubmit, loading, buttonLabel = "Save Details", dark = false, showEmail = true, asForm = true, showButton = true }) => {
  const inputClass = dark
    ? "w-full border border-white/15 bg-white/10 px-4 py-3 text-base text-white outline-none transition placeholder:text-white/45 focus:border-gold"
    : "input";
  const update = (event) => {
    const { name, value } = event.target;
    const nextValue = name === "phone" ? sanitizeDigits(value, 10) : name === "pincode" ? sanitizeDigits(value, 6) : value;
    setForm({ ...form, [name]: nextValue });
  };
  const Wrapper = asForm ? "form" : "div";
  return (
    <Wrapper onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
      <label className="md:col-span-2">
        <span className={dark ? "mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-white/60" : "sr-only"}><UserRound size={17} /> Full name</span>
        <input name="fullName" value={form.fullName} onChange={update} className={inputClass} placeholder="Full name" required />
      </label>
      <label>
        <span className={dark ? "mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-white/60" : "sr-only"}><Phone size={17} /> Phone</span>
        <input name="phone" value={form.phone} onChange={update} className={inputClass} placeholder="Phone number" inputMode="numeric" maxLength={10} min="0" required />
      </label>
      {showEmail && <input name="email" value={form.email} onChange={update} className={inputClass} placeholder="Email optional" type="email" />}
      <label className="md:col-span-2">
        <span className={dark ? "mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.16em] text-white/60" : "sr-only"}><MapPin size={17} /> Address</span>
        <textarea name="address" value={form.address} onChange={update} className={`${inputClass} min-h-24 resize-none`} placeholder="Full address" required />
      </label>
      <input name="city" value={form.city} onChange={update} className={inputClass} placeholder="City" required />
      <input name="state" value={form.state} onChange={update} className={inputClass} placeholder="State" required />
      <input name="pincode" value={form.pincode} onChange={update} className={inputClass} placeholder="Pincode" inputMode="numeric" maxLength={6} min="0" required />
      {showButton && <button disabled={loading} className="btn-primary md:col-span-2">{loading ? "Saving..." : buttonLabel}</button>}
    </Wrapper>
  );
};

export default UserDetailsForm;
