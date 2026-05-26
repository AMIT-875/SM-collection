export const parseStoredJSON = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
};

export const safeDebug = (...args) => {
  if (import.meta.env.DEV || import.meta.env.VITE_DEBUG_API === "true") {
    console.debug(...args);
  }
};

const asArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value).split(",").map((item) => item.trim()).filter(Boolean);
};

export const normalizeProduct = (product) => {
  if (!product || typeof product !== "object") return null;
  const id = product._id || product.id || product.slug || product.product_name;
  if (!id) return null;
  const price = Number(product.price || 0);
  const discountPrice = Number(product.discount_price || product.discountPrice || product.price || 0);
  return {
    ...product,
    _id: String(id),
    product_name: product.product_name || product.name || "SM Collections Product",
    slug: product.slug || String(id),
    category: product.category || "",
    price,
    discount_price: discountPrice,
    stock_quantity: Number(product.stock_quantity ?? product.stock ?? 0),
    rating: Number(product.rating || 0),
    num_reviews: Number(product.num_reviews || product.numReviews || 0),
    color: asArray(product.color),
    colors: Array.isArray(product.colors) ? product.colors : [],
    size: asArray(product.size),
    shoe_size: asArray(product.shoe_size),
    gallery_images: asArray(product.gallery_images)
  };
};

export const toProductArray = (data) => {
  const rawProducts = Array.isArray(data)
    ? data
    : Array.isArray(data?.products)
      ? data.products
      : Array.isArray(data?.value)
        ? data.value
        : [];
  const products = rawProducts.map(normalizeProduct).filter(Boolean);
  if (!products.length && rawProducts.length) {
    safeDebug("[products:normalize] Response had items but no valid product records", rawProducts);
  }
  return products;
};

export const readCachedProducts = () => toProductArray(parseStoredJSON("sm_cached_products", []));

export const cacheProducts = (products) => {
  if (!Array.isArray(products) || !products.length) return;
  try {
    localStorage.setItem("sm_cached_products", JSON.stringify(products.slice(0, 48)));
  } catch {
    safeDebug("[products:cache] Unable to write product cache");
  }
};

export const productKey = (product, index = 0) => {
  if (product?._id) return product._id;
  if (product?.slug) return product.slug;
  if (product?.product_name) return `${product.product_name}-${index}`;
  return `product-${index}`;
};

export const getProductImage = (product) => {
  const colorImage = product?.colors?.find((item) => item?.images?.length)?.images?.[0];
  return colorImage || product?.main_image || product?.gallery_images?.[0] || "";
};

export const getProductColor = (product) => product?.colors?.[0]?.name || product?.color?.[0] || "";

export const getProductSize = (product) => {
  if (product?.category === "Shoes") return product?.shoe_size?.[0] || "";
  return product?.size?.[0] || "";
};

export const sameProduct = (left, right) => {
  if (!left || !right) return false;
  return left._id === right || left.slug === right;
};

export const hasProducts = (products) => Array.isArray(products) && products.length > 0;

export const toArray = (data) => {
  if (Array.isArray(data)) return data;
  return [];
};
