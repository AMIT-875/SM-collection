import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { imageUrl } from "../utils/axios";
import { rupee } from "./ProductCard";

const CartSidebar = () => {
  const { items, open, setOpen, subtotal, baseSubtotal, gst, total, updateQty, removeItem } = useCart();
  return (
    <div className={`fixed inset-0 z-50 ${open ? "visible" : "invisible pointer-events-none"}`}>
      <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/45 transition ${open ? "opacity-100" : "opacity-0"}`} />
      <aside className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-[0_30px_80px_rgba(0,0,0,0.18)] transition duration-300 ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-softGray p-6">
          <h2 className="font-display flex items-center gap-3 text-2xl font-semibold text-black"><ShoppingBag /> Cart</h2>
          <button onClick={() => setOpen(false)}><X /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-mutedText">
              <ShoppingBag size={56} className="text-softGray" />
              <p className="mt-4 font-semibold">Your cart is empty</p>
            </div>
          ) : items.map((item) => (
            <div key={item.key} className="mb-5 flex gap-4 border-b border-softGray pb-5">
              <img src={imageUrl(item.main_image)} alt={item.product_name} className="h-24 w-20 object-cover" />
              <div className="flex-1">
                <p className="text-sm font-semibold uppercase tracking-[0.08em] text-black">{item.product_name}</p>
                <p className="mt-1 text-xs text-mutedText">{item.size} {item.color && ` / ${item.color}`}</p>
                <p className="mt-1 font-bold">{rupee(item.price || item.discount_price)}</p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-mutedText">Inclusive of GST</p>
                <div className="mt-2 flex items-center gap-2">
                  <button onClick={() => updateQty(item.key, item.quantity - 1)} className="border border-softGray p-1 transition hover:border-black"><Minus size={14} /></button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button onClick={() => updateQty(item.key, item.quantity + 1)} className="border border-softGray p-1 transition hover:border-black"><Plus size={14} /></button>
                  <button onClick={() => removeItem(item.key)} className="ml-auto text-red-500"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-softGray p-6">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Product Price</span><b>{rupee(subtotal)}</b></div>
            <div className="flex justify-between"><span>Base Price</span><b>{rupee(baseSubtotal)}</b></div>
            <div className="flex justify-between"><span>GST Amount</span><b>{rupee(gst)}</b></div>
            <div className="flex justify-between pt-2 text-lg"><span>Total</span><b className="text-gold">{rupee(total)}</b></div>
          </div>
          <Link onClick={() => setOpen(false)} to="/checkout" className="btn-primary mt-4 w-full">Proceed to Checkout</Link>
          <Link onClick={() => setOpen(false)} to="/cart" className="mt-4 block text-center text-xs font-semibold uppercase tracking-[0.2em] text-black hover:text-gold">View cart page</Link>
        </div>
      </aside>
    </div>
  );
};

export default CartSidebar;
