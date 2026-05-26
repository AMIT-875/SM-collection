import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

const OrderSuccess = () => {
  const { state } = useLocation();
  return (
    <div className="container-pad flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex h-24 w-24 items-center justify-center rounded-full bg-black text-gold"><Check size={54} /></motion.div>
      <h1 className="mt-7 font-display text-5xl font-semibold">Thank you for your order</h1>
      <p className="mt-4 text-mutedText">Order ID: <b className="text-black">{state?.orderId || "Processing"}</b></p>
      <Link to="/products" className="btn-primary mt-7">Continue Shopping</Link>
    </div>
  );
};

export default OrderSuccess;
