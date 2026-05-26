import { getDefaultGstRate } from "../../../utils/gst";

export const DRAFT_KEY = "sm_admin_product_draft";
export const LISTING_STEPS = [
  { id: "basic", title: "Basic details", hint: "Name, category, descriptions" },
  { id: "images", title: "Images", hint: "Main & gallery photos" },
  { id: "variants", title: "Variants", hint: "Size, fabric, fit & more" },
  { id: "colors", title: "Colors", hint: "Swatches & color stock" },
  { id: "pricing", title: "Pricing", hint: "MRP, sale & tax" },
  { id: "inventory", title: "Inventory", hint: "SKU, stock & status" },
  { id: "seo", title: "SEO & tags", hint: "Search & merchandising" },
  { id: "shipping", title: "Shipping", hint: "Delivery & returns" },
  { id: "review", title: "Preview", hint: "Review & publish" }
];

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export const emptyForm = {
  product_name: "",
  category: "Clothes",
  sub_category: "",
  brand: "SM Collections",
  short_description: "",
  description: "",
  material: "",
  fabric: "",
  care_instructions: "",
  occasion: "",
  gender: "",
  jewelry_type: "",
  jewelryFor: "",
  sole_type: "",
  weight: "",
  color: "",
  size: "",
  shoe_size: "",
  price: "",
  discount_price: "",
  gstRate: "",
  stock_quantity: "0",
  sku: "",
  barcode: "",
  lowStockWarning: "5",
  shippingCharges: "",
  shippingDetails: "",
  returnPolicy: "",
  bullet_points: "",
  highlights: "",
  specifications: "",
  tags: "",
  metaKeywords: "",
  seoTitle: "",
  seoDescription: "",
  collection: "",
  is_featured: false,
  is_bestseller: false,
  is_trending: false,
  status: "Active",
  publicationStatus: "Published",
  visibility: "Public",
  images: [],
  variantGroups: [{ id: uid(), name: "Size", values: [{ id: uid(), label: "", sku: "", stock: "0", priceAdjustment: "0" }] }],
  colors: [{ id: uid(), name: "", hex: "#111111", stock: "0", price: "", images: [], existingImages: [] }]
};

export const calcDiscountPercent = (mrp, sale) => {
  const price = Number(mrp);
  const discount = Number(sale);
  if (!price || !discount || discount >= price) return 0;
  return Math.round(((price - discount) / price) * 100);
};

export const splitList = (value) => String(value || "")
  .split(/[\n,]+/)
  .map((item) => item.trim())
  .filter(Boolean);

export const compressImage = (file, maxWidth = 1600, quality = 0.82) => new Promise((resolve) => {
  if (!file?.type?.startsWith("image/")) {
    resolve(file);
    return;
  }
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    URL.revokeObjectURL(url);
    const scale = Math.min(1, maxWidth / (img.width || maxWidth));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      resolve(file);
      return;
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => resolve(blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file),
      "image/jpeg",
      quality
    );
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    resolve(file);
  };
  img.src = url;
});

export const formFromProduct = (product = {}) => ({
  ...emptyForm,
  ...product,
  color: Array.isArray(product.color) ? product.color.join(", ") : product.color || "",
  size: Array.isArray(product.size) ? product.size.join(", ") : product.size || "",
  shoe_size: Array.isArray(product.shoe_size) ? product.shoe_size.join(", ") : product.shoe_size || "",
  metaKeywords: Array.isArray(product.metaKeywords) ? product.metaKeywords.join(", ") : product.metaKeywords || "",
  tags: Array.isArray(product.tags) ? product.tags.join(", ") : product.tags || "",
  bullet_points: Array.isArray(product.bullet_points) ? product.bullet_points.join("\n") : product.bullet_points || "",
  highlights: Array.isArray(product.highlights) ? product.highlights.join("\n") : product.highlights || "",
  specifications: Array.isArray(product.specifications)
    ? product.specifications.map((item) => `${item.name}: ${item.value}`).join("\n")
    : product.specifications || "",
  images: [
    ...(product.main_image ? [{ id: uid(), preview: product.main_image, isMain: true, existing: true }] : []),
    ...(product.gallery_images || []).map((src) => ({ id: uid(), preview: src, isMain: false, existing: true }))
  ],
  variantGroups: product.variants?.length
    ? [{ id: uid(), name: "Variants", values: product.variants.map((v) => ({
      id: uid(),
      label: v.size || v.name || "",
      sku: v.sku || "",
      stock: String(v.stock ?? 0),
      priceAdjustment: String(v.priceAdjustment ?? 0),
      color: v.color || ""
    })) }]
    : emptyForm.variantGroups,
  colors: product.colors?.length
    ? product.colors.map((c) => ({
      id: uid(),
      name: c.name || "",
      hex: "#111111",
      stock: "0",
      price: "",
      images: [],
      existingImages: c.images || []
    }))
    : emptyForm.colors
});

const stepValidators = {
  basic: (form) => {
    const errors = {};
    if (!form.product_name?.trim()) errors.product_name = "Product name is required";
    if (!form.category) errors.category = "Select a category";
    if (!form.description?.trim()) errors.description = "Full description is required";
    return errors;
  },
  images: (form, { isEdit }) => {
    const errors = {};
    const hasImage = form.images?.some((img) => img.file || img.preview);
    const hasColorImage = form.colors?.some((c) => c.images?.length || c.existingImages?.length);
    if (!isEdit && !hasImage && !hasColorImage) errors.images = "Upload at least one product image";
    return errors;
  },
  variants: () => ({}),
  colors: () => ({}),
  pricing: (form) => {
    const errors = {};
    if (!Number(form.price) || Number(form.price) <= 0) errors.price = "MRP must be greater than 0";
    if (!Number(form.discount_price) || Number(form.discount_price) <= 0) errors.discount_price = "Sale price is required";
    if (Number(form.discount_price) > Number(form.price)) errors.discount_price = "Sale price cannot exceed MRP";
    return errors;
  },
  inventory: (form) => {
    const errors = {};
    if (form.stock_quantity === "" || Number(form.stock_quantity) < 0) errors.stock_quantity = "Stock cannot be negative";
    return errors;
  },
  seo: () => ({}),
  shipping: () => ({}),
  review: (form, ctx) => ({ ...stepValidators.basic(form, ctx), ...stepValidators.pricing(form, ctx) })
};

export const validateStep = (stepId, form, ctx = {}) => {
  const fn = stepValidators[stepId];
  return fn ? fn(form, ctx) : {};
};

export const flattenVariants = (form) => {
  const rows = [];
  (form.variantGroups || []).forEach((group) => {
    const groupName = String(group.name || "").trim();
    (group.values || []).forEach((value) => {
      const label = String(value.label || "").trim();
      if (!label && !value.sku) return;
      rows.push({
        name: groupName ? `${groupName}: ${label}` : label,
        sku: value.sku || "",
        color: value.color || "",
        size: groupName.toLowerCase().includes("size") ? label : "",
        stock: Math.max(Number(value.stock || 0), 0),
        priceAdjustment: Number(value.priceAdjustment || 0),
        isActive: true
      });
    });
  });
  return rows;
};

export const buildFormData = (form, { productId } = {}) => {
  const data = new FormData();
  const append = (key, value) => {
    if (value === undefined || value === null) return;
    data.append(key, typeof value === "boolean" ? String(value) : value);
  };

  const mainImage = form.images?.find((img) => img.isMain);
  const gallery = (form.images || []).filter((img) => !img.isMain);

  if (mainImage?.file) data.append("main_image", mainImage.file);
  gallery.filter((img) => img.file).forEach((img) => data.append("gallery_images", img.file));

  const colorsMeta = [];
  (form.colors || []).forEach((color) => {
    const name = String(color.name || "").trim();
    if (!name) return;
    const newFiles = (color.images || []).filter((img) => img.file);
    newFiles.forEach((img) => data.append("color_images", img.file));
    colorsMeta.push({
      name,
      fileCount: newFiles.length,
      existingImages: color.existingImages || []
    });
  });

  append("colorsMeta", JSON.stringify(colorsMeta));
  append("variants", JSON.stringify(flattenVariants(form)));

  const fields = [
    "product_name", "category", "sub_category", "brand", "short_description", "description",
    "material", "fabric", "care_instructions", "occasion", "jewelry_type", "jewelryFor",
    "sole_type", "weight", "price", "discount_price", "stock_quantity", "sku",
    "shippingDetails", "returnPolicy", "seoTitle", "seoDescription", "status",
    "publicationStatus", "visibility", "is_featured", "is_bestseller", "is_trending"
  ];

  fields.forEach((key) => append(key, form[key]));

  const gst = form.gstRate === "" || form.gstRate === undefined
    ? getDefaultGstRate(form.category, form.discount_price || form.price)
    : form.gstRate;
  append("gstRate", gst);

  const colorNames = (form.colors || []).map((c) => c.name).filter(Boolean);
  const legacyColors = splitList(form.color);
  append("color", [...new Set([...colorNames, ...legacyColors])].join(", "));
  append("size", splitList(form.size).join(", "));
  append("shoe_size", splitList(form.shoe_size).join(", "));
  append("tags", [...splitList(form.tags), form.gender, form.collection].filter(Boolean).join(", "));
  append("metaKeywords", splitList(form.metaKeywords).join(", "));
  append("bullet_points", splitList(form.bullet_points).join("\n"));
  append("highlights", splitList(form.highlights).join("\n"));
  append("specifications", splitList(form.specifications).join("\n"));

  if (productId) data.append("_id", productId);
  return data;
};

export const previewProduct = (form) => {
  const main = form.images?.find((i) => i.isMain) || form.images?.[0];
  const preview = main?.preview || form.colors?.[0]?.existingImages?.[0] || form.colors?.[0]?.images?.[0]?.preview;
  return {
    product_name: form.product_name || "Product name",
    category: form.category,
    short_description: form.short_description,
    description: form.description,
    price: Number(form.price || 0),
    discount_price: Number(form.discount_price || form.price || 0),
    stock_quantity: Number(form.stock_quantity || 0),
    main_image: preview,
    is_featured: form.is_featured,
    is_bestseller: form.is_bestseller,
    is_trending: form.is_trending,
    colors: (form.colors || []).filter((c) => c.name).map((c) => ({ name: c.name }))
  };
};

export const createImageEntry = async (file, { isMain = false } = {}) => {
  const compressed = await compressImage(file);
  return {
    id: uid(),
    file: compressed,
    preview: URL.createObjectURL(compressed),
    isMain,
    existing: false
  };
};

export const revokeImagePreviews = (images = []) => {
  images.forEach((img) => {
    if (img.preview?.startsWith("blob:")) URL.revokeObjectURL(img.preview);
    (img.images || []).forEach((nested) => {
      if (nested.preview?.startsWith("blob:")) URL.revokeObjectURL(nested.preview);
    });
  });
};
