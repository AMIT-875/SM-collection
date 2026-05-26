import { createContext, useContext, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { parseStoredJSON } from "../utils/data";
import { getDefaultGstRate, getGstBreakdown, roundMoney } from "../utils/gst";
import { clampNonNegative } from "../utils/numberInput";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => parseStoredJSON("sm_cart", []));
  const [open, setOpen] = useState(false);

  const persist = (next) => {
    setItems(next);
    localStorage.setItem("sm_cart", JSON.stringify(next));
  };

  const addToCart = (product, options = {}) => {
    const defaultColor = product.colors?.[0]?.name || product.color?.[0] || "";
    const defaultImage = product.colors?.[0]?.images?.[0] || product.main_image;
    const selectedColor = options.color || defaultColor;
    const selectedSize = options.size || product.size?.[0] || product.shoe_size?.[0] || "";
    const selectedImage = options.image || defaultImage;
    const key = `${product._id}-${selectedSize}-${selectedColor}`;
    const existing = items.find((item) => item.key === key);
    const itemPrice = Number(product.discount_price || product.price || 0);
    const gstRate = product.gstRate ?? getDefaultGstRate(product.category, itemPrice);
    const gst = getGstBreakdown(itemPrice, gstRate);
    const cartItem = {
      key,
      _id: product._id,
      product: product._id,
      product_name: product.product_name,
      main_image: selectedImage,
      category: product.category,
      price: gst.price,
      discount_price: gst.price,
      basePrice: gst.basePrice,
      gstRate: gst.gstRate,
      gstAmount: gst.gstAmount,
      total: gst.price,
      size: selectedSize,
      color: selectedColor,
      quantity: 1
    };
    const next = existing
      ? items.map((item) => (item.key === key ? { ...item, quantity: item.quantity + 1 } : item))
      : [...items, cartItem];
    persist(next);
    setOpen(true);
    toast.success("Added to cart");
  };

  const updateQty = (key, quantity) => {
    const nextQuantity = clampNonNegative(quantity);
    if (nextQuantity < 1) return removeItem(key);
    persist(items.map((item) => (item.key === key ? { ...item, quantity: nextQuantity } : item)));
  };

  const removeItem = (key) => {
    persist(items.filter((item) => item.key !== key));
    toast.success("Removed from cart");
  };

  const clearCart = () => persist([]);
  const subtotal = roundMoney(items.reduce((sum, item) => sum + Number(item.price || item.discount_price || 0) * Number(item.quantity || 0), 0));
  const baseSubtotal = roundMoney(items.reduce((sum, item) => {
    const gst = getGstBreakdown(item.price || item.discount_price, item.gstRate ?? getDefaultGstRate(item.category, item.price || item.discount_price), item.quantity);
    return sum + gst.lineBasePrice;
  }, 0));
  const gst = roundMoney(items.reduce((sum, item) => {
    const gstBreakdown = getGstBreakdown(item.price || item.discount_price, item.gstRate ?? getDefaultGstRate(item.category, item.price || item.discount_price), item.quantity);
    return sum + gstBreakdown.lineGstAmount;
  }, 0));
  const total = subtotal;
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const value = useMemo(() => ({ items, count, subtotal, baseSubtotal, gst, total, open, setOpen, addToCart, updateQty, removeItem, clearCart }), [items, open]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
