import { Heart, MessageCircle, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import Loader from "../components/Loader";
import ProductCard, { rupee } from "../components/ProductCard";
import SEO from "../components/SEO";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useWishlist } from "../context/WishlistContext";
import api, { FALLBACK_IMAGE, getApiErrorMessage, imageUrl } from "../utils/axios";
import { normalizeProduct, parseStoredJSON, productKey, safeDebug, sameProduct, toProductArray } from "../utils/data";

const normalizeGalleryImages = (images) => {
  if (!images) return [];
  const values = Array.isArray(images) ? images : [images];
  return values
    .flatMap((value) => String(value).split(","))
    .map((value) => value.trim())
    .filter(Boolean);
};

const getColorOptions = (product) => {
  if (product?.colors?.length) {
    return product.colors
      .map((item) => ({ name: item.name, images: normalizeGalleryImages(item.images) }))
      .filter((item) => item.name);
  }
  return normalizeGalleryImages(product?.color).map((name) => ({
    name,
    images: [product.main_image, ...normalizeGalleryImages(product.gallery_images)].filter(Boolean)
  }));
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, setOpen } = useCart();
  const { user, openAuth } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [selectedImage, setSelectedImage] = useState("");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const loadProduct = async () => {
      setProduct(null);
      setRelated([]);
      try {
        const path = /^[a-f\d]{24}$/i.test(id) ? `/products/${id}` : `/products/slug/${id}`;
        const { data } = await api.get(path, { signal: controller.signal });
        const nextProduct = normalizeProduct(data);
        if (!nextProduct) throw new Error("Product response was empty or invalid");
        const colorOptions = getColorOptions(nextProduct);
        const firstColor = colorOptions[0];
        if (!active) return;
        setProduct(nextProduct);
        setSelectedImage(firstColor?.images?.[0] || nextProduct.main_image);
        setSize(nextProduct.size?.[0] || nextProduct.shoe_size?.[0] || "");
        setColor(firstColor?.name || nextProduct.color?.[0] || "");
        safeDebug("[product:detail]", nextProduct);
        const relatedResponse = await api.get("/products", { params: { category: nextProduct.category }, signal: controller.signal });
        if (!active) return;
        const relatedProducts = toProductArray(relatedResponse.data);
        setRelated(relatedProducts.filter((item) => !sameProduct(item, id) && item._id !== nextProduct._id).slice(0, 4));
      } catch (error) {
        if (!active || error.name === "CanceledError") return;
        toast.error(getApiErrorMessage(error, "Product could not be loaded"), { id: "product-detail-load-error" });
        setProduct(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id]);

  useEffect(() => {
    if (!product || product === false) return;
    const viewed = parseStoredJSON("sm_recently_viewed", []).filter((item) => item._id !== product._id);
    localStorage.setItem("sm_recently_viewed", JSON.stringify([product, ...viewed].slice(0, 8)));
  }, [product]);

  if (product === null) return <div className="container-pad py-10"><Loader cards={4} /></div>;
  if (product === false) return <div className="container-pad py-20 text-center"><h1 className="font-display text-4xl font-semibold">Product not found</h1></div>;
  const sizes = product.category === "Shoes" ? product.shoe_size || [] : product.size || [];
  const discount = product.price > 0 ? Math.round(((product.price - product.discount_price) / product.price) * 100) : 0;
  const details = product.category === "Clothes"
    ? [["Fabric", product.fabric], ["Material", product.material], ["Care", product.care_instructions]]
    : product.category === "Shoes"
      ? [["Sole Type", product.sole_type], ["Material", product.material]]
      : [["Jewellery Type", product.jewelry_type], ["Jewellery For", product.jewelryFor], ["Weight", product.weight], ["Occasion", product.occasion]];
  const whatsApp = `https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER || "91XXXXXXXXXX"}?text=${encodeURIComponent(`I want to order ${product.product_name} from SM Collections`)}`;
  const colorOptions = getColorOptions(product);
  const selectedColor = colorOptions.find((item) => item.name === color) || colorOptions[0];
  const galleryImages = selectedColor?.images?.length ? selectedColor.images : [product.main_image, ...normalizeGalleryImages(product.gallery_images)].filter(Boolean);
  const liked = isWishlisted(product._id);
  const validateSelections = () => {
    if (sizes?.length && !size) {
      toast.error("Please select a size", { id: "product-size-required" });
      return false;
    }
    if (colorOptions.length && !color) {
      toast.error("Please select a color", { id: "product-color-required" });
      return false;
    }
    return true;
  };
  const cartOptions = () => ({
    size: size || sizes?.[0] || "",
    color: color || selectedColor?.name || "",
    image: selectedImage || galleryImages[0] || product.main_image
  });
  const addSelectedToCart = () => {
    if (!validateSelections()) return;
    addToCart(product, cartOptions());
  };
  const buyNow = () => {
    addToCart(product, cartOptions());
    setOpen(false);
    if (!user) {
      openAuth({ redirectTo: "/checkout" });
      return;
    }
    navigate("/checkout");
  };
  const chooseColor = (item) => {
    setColor(item.name);
    if (item.images?.[0]) setSelectedImage(item.images[0]);
  };

  return (
    <div className="container-pad py-14">
      <SEO title={`${product.product_name} | SM Collections`} description={product.description} image={imageUrl(product.main_image)} />
      <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="aspect-[4/5] overflow-hidden bg-softGray">
            <img
              src={imageUrl(selectedImage)}
              alt={product.product_name}
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = FALLBACK_IMAGE;
              }}
            />
          </div>
          <div className="mt-4 grid grid-cols-5 gap-4">
            {galleryImages.slice(0, 5).map((img) => (
              <button key={img} onClick={() => setSelectedImage(img)} className={`aspect-square overflow-hidden border ${selectedImage === img ? "border-gold" : "border-softGray"}`}>
                <img
                  src={imageUrl(img)}
                  className="h-full w-full object-cover"
                  alt=""
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = FALLBACK_IMAGE;
                  }}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="lg:pt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Brand: SM Collections</p>
          <h1 className="mt-4 font-display text-5xl font-semibold leading-tight text-darkText">{product.product_name}</h1>
          <div className="mt-5 flex items-center gap-2 text-sm"><Star className="fill-gold text-gold" size={18} /><b>{product.rating}</b><span className="text-mutedText">({product.num_reviews} reviews)</span></div>
          <div className="mt-5 flex items-center gap-3">
            <span className="text-3xl font-semibold text-black">{rupee(product.discount_price)}</span>
            {product.price > product.discount_price && <span className="text-lg text-mutedText line-through">{rupee(product.price)}</span>}
            {product.price > product.discount_price && <span className="bg-gold px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-black">{discount}% off</span>}
          </div>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-mutedText">Inclusive of GST</p>
          <p className={`mt-4 font-semibold ${product.stock_quantity > 0 ? "text-emerald-600" : "text-red-500"}`}>{product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : "Out of stock"}</p>
          <p className="mt-6 leading-8 text-mutedText">{product.description}</p>
          {!!sizes?.length && <div className="mt-8"><p className="text-xs font-semibold uppercase tracking-[0.22em]">Size</p><div className="mt-3 flex flex-wrap gap-2">{sizes.map((item) => <button key={item} onClick={() => setSize(item)} className={`border px-5 py-3 text-sm font-semibold transition ${size === item ? "border-black bg-black text-white" : "border-softGray bg-white hover:border-black"}`}>{item}</button>)}</div></div>}
          {!!sizes?.length && <div className="mt-4 bg-softGray p-4 text-sm text-mutedText"><b className="text-black">Size chart:</b> Clothes use standard S-XL sizing. Shoes use Indian/UK numeric sizing. Jewellery is free size or adjustable where mentioned.</div>}
          {!!colorOptions.length && <div className="mt-8"><p className="text-xs font-semibold uppercase tracking-[0.22em]">Color</p><div className="mt-3 flex flex-wrap gap-2">{colorOptions.map((item) => <button key={item.name} onClick={() => chooseColor(item)} className={`rounded-full border px-5 py-3 text-sm font-semibold transition ${color === item.name ? "border-gold bg-gold/10 text-black" : "border-softGray hover:border-gold"}`}>{item.name}</button>)}</div></div>}
          <div className="mt-8 grid gap-4 bg-softGray p-5 sm:grid-cols-2">
            {details.map(([label, value]) => <div key={label}><p className="text-xs uppercase tracking-[0.18em] text-mutedText">{label}</p><p className="mt-1 font-semibold">{value || "SM Collections standard"}</p></div>)}
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button disabled={product.stock_quantity === 0} onClick={addSelectedToCart} className="btn-black flex-1"><ShoppingCart size={18} /> Add to Cart</button>
            <button disabled={product.stock_quantity === 0} onClick={buyNow} className="btn-primary flex-1"><ShoppingBag size={18} /> Buy Now</button>
          </div>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => toggleWishlist(product)} className={`btn-outline flex-1 ${liked ? "border-red-500 text-red-500 hover:bg-red-500 hover:text-white" : ""}`}><Heart size={18} className={liked ? "fill-current" : ""} /> {liked ? "Wishlisted" : "Add to Wishlist"}</button>
            <a href={whatsApp} target="_blank" rel="noreferrer" className="btn-outline flex-1"><MessageCircle size={18} /> WhatsApp Order</a>
          </div>
        </div>
      </div>
      <section className="mt-24">
        <h2 className="mb-10 font-display text-4xl font-semibold">Related products</h2>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{related.map((item, index) => <ProductCard key={productKey(item, index)} product={item} />)}</div>
      </section>
    </div>
  );
};

export default ProductDetail;
