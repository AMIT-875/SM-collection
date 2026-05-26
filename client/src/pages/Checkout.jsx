import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import api from "../utils/axios";
import { rupee } from "../components/ProductCard";
import { validateDetails } from "../components/UserDetailsForm";
import { getDefaultGstRate, getGstBreakdown, roundMoney } from "../utils/gst";
import { sanitizeDigits } from "../utils/numberInput";

const Checkout = () => {
  const { items, clearCart } = useCart();
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", address: "", city: "", state: "", pincode: "" });
  const [usingSavedAddress, setUsingSavedAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState({ code: "", discountAmount: 0 });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const update = (e) => {
    const { name, value } = e.target;
    const nextValue = name === "phone" ? sanitizeDigits(value, 10) : name === "pincode" ? sanitizeDigits(value, 6) : value;
    setForm({ ...form, [name]: nextValue });
  };
  const hasSavedAddress = Boolean(user?.address?.address && user?.address?.city && user?.address?.state && user?.address?.pincode && user?.address?.phone);
  const subtotal = roundMoney(items.reduce((sum, item) => {
    const gstBreakdown = getGstBreakdown(item.price || item.discount_price, item.gstRate ?? getDefaultGstRate(item.category, item.price || item.discount_price), item.quantity);
    return sum + gstBreakdown.lineTotal;
  }, 0));
  const baseSubtotal = roundMoney(items.reduce((sum, item) => {
    const gstBreakdown = getGstBreakdown(item.price || item.discount_price, item.gstRate ?? getDefaultGstRate(item.category, item.price || item.discount_price), item.quantity);
    return sum + gstBreakdown.lineBasePrice;
  }, 0));
  const gst = roundMoney(items.reduce((sum, item) => {
    const gstBreakdown = getGstBreakdown(item.price || item.discount_price, item.gstRate ?? getDefaultGstRate(item.category, item.price || item.discount_price), item.quantity);
    return sum + gstBreakdown.lineGstAmount;
  }, 0));
  const couponDiscount = Math.min(Number(discount.discountAmount || 0), subtotal);
  const total = roundMoney(Math.max(subtotal - couponDiscount, 0));

  const applyCoupon = async () => {
    if (!couponCode.trim()) return toast.error("Enter a coupon code", { id: "coupon-required" });
    try {
      const { data } = await api.post("/coupons/apply", { code: couponCode, subtotal });
      setDiscount(data);
      toast.success("Coupon applied");
    } catch (error) {
      setDiscount({ code: "", discountAmount: 0 });
      toast.error(error.response?.data?.message || "Coupon could not be applied");
    }
  };

  const validateCheckout = async () => {
    if (!(await validateDetails(form))) return false;
    if (!paymentMethod) {
      toast.error("Select a payment method", { id: "checkout-payment-method" });
      return false;
    }
    return true;
  };

  useEffect(() => {
    if (!items.length) navigate("/cart", { replace: true });
  }, [items.length, navigate]);

  useEffect(() => {
    if (!user) return;
    if (hasSavedAddress) {
      setForm({
        fullName: user.address.fullName || user.name || "",
        email: user.email || "",
        phone: user.address.phone || user.phone || "",
        address: user.address.address || "",
        city: user.address.city || "",
        state: user.address.state || "",
        pincode: user.address.pincode || ""
      });
      setUsingSavedAddress(true);
      return;
    }
    setForm((current) => ({ ...current, fullName: current.fullName || user.name || "", email: current.email || user.email || "", phone: current.phone || user.phone || "" }));
    setUsingSavedAddress(false);
  }, [user, hasSavedAddress]);

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const submit = async (e) => {
    e.preventDefault();
    if (!items.length) return toast.error("Your cart is empty");
    if (!(await validateCheckout())) return;
    setLoading(true);
    try {
      const normalizedPaymentMethod = paymentMethod === "Online Payment" ? "Razorpay" : "COD";
      const orderData = { items, shippingAddress: form, paymentMethod: normalizedPaymentMethod, subtotal: baseSubtotal, subtotalBeforeGST: baseSubtotal, gst, gstAmount: gst, total, couponCode: discount.code, discountAmount: couponDiscount };
      if (paymentMethod === "Online Payment") {
        const loaded = await loadRazorpay();
        if (!loaded) throw new Error("Razorpay checkout could not be loaded");
        const { data: paymentData } = await api.post("/payments/create-order", { total, items });
        const options = {
          key: paymentData.keyId,
          amount: paymentData.order.amount,
          currency: paymentData.order.currency,
          name: "SM Collections",
          description: "Online payment",
          order_id: paymentData.order.id,
          prefill: { name: form.fullName, email: form.email, contact: form.phone },
          theme: { color: "#C9A96E" },
          handler: async (response) => {
            try {
              const { data } = await api.post("/payments/verify", { ...response, orderData });
              updateUser({ address: form });
              clearCart();
              toast.success("Payment successful");
              navigate("/order-success", { state: { orderId: data.order._id } });
            } catch (error) {
              toast.error(error.response?.data?.message || "Payment verification failed");
            } finally {
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              toast.error("Payment cancelled. No order was created.");
              setLoading(false);
            }
          }
        };
        new window.Razorpay(options).open();
        return;
      }
      const { data } = await api.post("/orders", { ...orderData, paymentStatus: "pending" });
      updateUser({ address: form });
      clearCart();
      toast.success("Order placed");
      navigate("/order-success", { state: { orderId: data._id } });
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Order failed");
      setLoading(false);
    } finally {
      if (paymentMethod !== "Online Payment") setLoading(false);
    }
  };
  return (
    <form onSubmit={submit} className="container-pad grid gap-8 py-14 lg:grid-cols-[1fr_420px]">
      <div className="bg-white p-7 shadow-[0_24px_60px_rgba(17,17,17,0.06)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-4xl font-semibold">Checkout</h1>
            {usingSavedAddress && <p className="mt-2 text-sm font-semibold text-emerald-600">Using saved address</p>}
          </div>
          {hasSavedAddress && <button type="button" onClick={() => setUsingSavedAddress((value) => !value)} className="btn-outline py-2">{usingSavedAddress ? "Change Address" : "Use Saved Address"}</button>}
        </div>
        {usingSavedAddress ? (
          <div className="mt-8 bg-softGray p-5 text-sm leading-7">
            <p className="font-bold text-black">{form.fullName}</p>
            <p>{form.address}</p>
            <p>{form.city}, {form.state} - {form.pincode}</p>
            <p>{form.phone}</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {["fullName", "email", "phone", "address", "city", "state", "pincode"].map((name) => <input key={name} required={name !== "email"} name={name} value={form[name]} onChange={update} inputMode={["phone", "pincode"].includes(name) ? "numeric" : undefined} min={["phone", "pincode"].includes(name) ? "0" : undefined} maxLength={name === "phone" ? 10 : name === "pincode" ? 6 : undefined} className={`input ${name === "address" ? "md:col-span-2" : ""}`} placeholder={name.replace(/([A-Z])/g, " $1")} />)}
          </div>
        )}
      </div>
      <div className="h-fit bg-softGray p-7">
        <h2 className="font-display text-2xl font-semibold">Order Summary</h2>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">Prices are inclusive of GST</p>
        <div className="mt-4 space-y-3">{items.map((item) => {
          const gstBreakdown = getGstBreakdown(item.price || item.discount_price, item.gstRate ?? getDefaultGstRate(item.category, item.price || item.discount_price), item.quantity);
          return <div key={item.key} className="text-sm"><div className="flex justify-between"><span>{item.product_name} x {item.quantity}</span><b>{rupee(gstBreakdown.lineTotal)}</b></div><div className="mt-1 grid gap-1 text-xs text-mutedText"><span>Base: {rupee(gstBreakdown.lineBasePrice)}</span><span>GST {gstBreakdown.gstRate}%: {rupee(gstBreakdown.lineGstAmount)}</span></div></div>;
        })}</div>
        <div className="mt-5 space-y-2 border-t border-white pt-4"><div className="flex justify-between"><span>Product Price (MRP)</span><b>{rupee(subtotal)}</b></div><div className="flex justify-between"><span>Base Price</span><b>{rupee(baseSubtotal)}</b></div><div className="flex justify-between"><span>GST Amount</span><b>{rupee(gst)}</b></div></div>
        <div className="mt-5 flex gap-2">
          <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} className="input" placeholder="Coupon code" />
          <button type="button" onClick={applyCoupon} className="btn-outline px-4">Apply</button>
        </div>
        {couponDiscount > 0 && <div className="mt-3 flex justify-between text-sm font-semibold text-emerald-600"><span>Discount {discount.code}</span><span>-{rupee(couponDiscount)}</span></div>}
        <div className="mt-3 flex justify-between text-xl"><span>Total</span><b className="text-gold">{rupee(total)}</b></div>
        <div className="mt-5 space-y-3">
          {["Cash on Delivery", "Online Payment"].map((method) => (
            <label key={method} className={`flex cursor-pointer items-center gap-3 border p-3 text-sm font-semibold transition ${paymentMethod === method ? "border-gold bg-white text-black" : "border-white bg-white/60 text-mutedText"}`}>
              <input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={(e) => setPaymentMethod(e.target.value)} className="accent-gold" />
              {method}
            </label>
          ))}
        </div>
        <button disabled={loading} className="btn-primary mt-5 w-full">{loading ? "Placing..." : "Place Order"}</button>
      </div>
    </form>
  );
};

export default Checkout;
