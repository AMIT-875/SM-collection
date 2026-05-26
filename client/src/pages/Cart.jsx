import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { imageUrl } from "../utils/axios";
import { rupee } from "../components/ProductCard";

const Cart = () => {
  const { items, subtotal, baseSubtotal, gst, total, updateQty, removeItem } = useCart();
  if (!items.length) return <div className="container-pad flex min-h-[55vh] flex-col items-center justify-center py-16 text-center"><ShoppingBag size={72} className="text-softGray" /><h1 className="mt-5 font-display text-4xl font-semibold">Your cart is empty</h1><Link to="/products" className="btn-primary mt-7">Continue Shopping</Link></div>;
  return (
    <div className="bg-softGray py-14">
    <div className="container-pad">
      <h1 className="font-display text-5xl font-semibold">Shopping Cart</h1>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {items.map((item) => <div key={item.key} className="grid gap-5 bg-white p-5 shadow-[0_24px_60px_rgba(17,17,17,0.05)] md:grid-cols-[112px_1fr_auto]">
            <img src={imageUrl(item.main_image)} alt={item.product_name} className="h-32 w-28 object-cover" />
            <div><h2 className="text-sm font-semibold uppercase tracking-[0.08em]">{item.product_name}</h2><p className="mt-2 text-sm text-mutedText">Size: {item.size || "NA"} | Color: {item.color || "NA"}</p><p className="mt-3 font-semibold">{rupee(item.price || item.discount_price)}</p><p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-mutedText">Inclusive of GST</p></div>
            <div className="flex items-center gap-3 md:justify-end">
              <button onClick={() => updateQty(item.key, item.quantity - 1)} className="border border-softGray p-2 transition hover:border-black"><Minus size={16} /></button>
              <b>{item.quantity}</b>
              <button onClick={() => updateQty(item.key, item.quantity + 1)} className="border border-softGray p-2 transition hover:border-black"><Plus size={16} /></button>
              <button onClick={() => removeItem(item.key)} className="text-red-500"><Trash2 /></button>
            </div>
          </div>)}
        </div>
        <div className="h-fit bg-white p-7 shadow-[0_24px_60px_rgba(17,17,17,0.05)]">
          <h2 className="font-display text-2xl font-semibold">Order Summary</h2>
          <div className="mt-5 space-y-3">
            <div className="flex justify-between"><span>Product Price (MRP)</span><b>{rupee(subtotal)}</b></div>
            <div className="flex justify-between"><span>Base Price</span><b>{rupee(baseSubtotal)}</b></div>
            <div className="flex justify-between"><span>GST Amount</span><b>{rupee(gst)}</b></div>
            <div className="flex justify-between border-t border-softGray pt-4 text-xl"><span>Total</span><b className="text-gold">{rupee(total)}</b></div>
          </div>
          <Link to="/checkout" className="btn-primary mt-6 w-full">Proceed to Checkout</Link>
        </div>
      </div>
    </div>
    </div>
  );
};

export default Cart;
