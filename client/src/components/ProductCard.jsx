import { motion } from "framer-motion";
import { Heart, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import { FALLBACK_IMAGE, imageUrl } from "../utils/axios";
import { getProductColor, getProductImage, getProductSize } from "../utils/data";
import { displayCategory } from "../utils/labels";

const rupee = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;

const ProductCard = ({ product }) => {
  const { addToCart, setOpen } = useCart();
  const { user, openAuth } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const navigate = useNavigate();
  if (!product) return null;
  const productId = product._id || product.slug;
  const productPath = `/products/${product.slug || productId}`;
  const liked = productId ? isWishlisted(productId) : false;
  const cardImage = getProductImage(product);
  const quickOptions = { size: getProductSize(product), color: getProductColor(product), image: cardImage };
  const isOutOfStock = Number(product.stock_quantity || 0) === 0;
  const showSale = Number(product.price || 0) > Number(product.discount_price || 0);
  const buyNow = () => {
    addToCart(product, quickOptions);
    setOpen(false);
    if (!user) {
      openAuth({ redirectTo: "/checkout" });
      return;
    }
    navigate("/checkout");
  };
  return (
    <motion.article initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "40px" }} className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-neutral-100 transition duration-200 active:scale-[0.99] md:hover:-translate-y-0.5 md:hover:shadow-[0_22px_55px_rgba(17,17,17,0.09)]">
      <Link to={productPath} className="relative block aspect-[3/4] overflow-hidden bg-softGray">
        <img
          src={imageUrl(cardImage)}
          alt={product.product_name}
          className="h-full w-full object-cover transition duration-500 md:group-hover:scale-105"
          loading="lazy"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <span className="absolute left-2 top-2 rounded-sm bg-white/95 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-black sm:left-3 sm:top-3 sm:text-[10px]">{displayCategory(product.category)}</span>
        {showSale && <span className="absolute bottom-2 left-2 rounded-sm bg-gold px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-black sm:bottom-3 sm:left-3 sm:text-[10px]">Sale</span>}
        {isOutOfStock && <div className="absolute inset-0 flex items-center justify-center bg-white/85 px-3 text-center text-xs font-bold uppercase tracking-[0.18em] text-black">Out of Stock</div>}
      </Link>
      <button type="button" aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} onClick={() => toggleWishlist(product)} className={`absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm transition active:scale-95 md:hover:text-red-500 ${liked ? "text-red-500" : "text-black"}`}><Heart size={17} className={liked ? "fill-current" : ""} /></button>
      <div className="flex flex-1 flex-col p-2.5 sm:p-3 md:p-4">
        <Link to={productPath} className="line-clamp-2 min-h-[2.35rem] text-[12px] font-semibold leading-5 text-darkText sm:text-sm">{product.product_name}</Link>
        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-mutedText sm:text-xs">
          <Star size={13} className="fill-gold text-gold sm:h-[15px] sm:w-[15px]" />
          <span className="font-semibold">{Number(product.rating || 0).toFixed(1)}</span>
          <span>({Number(product.num_reviews || 0)})</span>
        </div>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className="text-sm font-bold text-black sm:text-base">{rupee(product.discount_price || product.price)}</span>
          {showSale && <span className="text-[11px] text-mutedText line-through sm:text-xs">{rupee(product.price)}</span>}
        </div>
        <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-mutedText sm:text-[10px]">Inclusive of GST</p>
        {!!product.colors?.length && <div className="mt-2 flex gap-1">{product.colors.slice(0, 5).map((item) => <span key={item.name} title={item.name} style={{ backgroundColor: item.name }} className="h-3 w-3 rounded-full border border-softGray" />)}</div>}
        <button disabled={isOutOfStock} onClick={() => addToCart(product, quickOptions)} className="mt-auto flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-black px-2 py-2 text-[10px] font-bold uppercase tracking-[0.08em] text-black transition active:bg-black active:text-white disabled:cursor-not-allowed disabled:border-mutedText disabled:text-mutedText md:hover:bg-black md:hover:text-white sm:text-xs">
          <ShoppingCart size={14} /> Add
        </button>
        <button disabled={isOutOfStock} onClick={buyNow} className="mt-2 hidden min-h-10 w-full items-center justify-center gap-2 rounded-full bg-gold px-3 py-2 text-xs font-bold uppercase tracking-[0.1em] text-black transition disabled:cursor-not-allowed disabled:opacity-60 md:flex md:hover:bg-black md:hover:text-white">
          <ShoppingBag size={15} /> Buy Now
        </button>
      </div>
    </motion.article>
  );
};

export { rupee };
export default ProductCard;
