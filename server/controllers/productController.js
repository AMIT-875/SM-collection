import Product from "../models/Product.js";
import { deleteImage, uploadImage } from "../services/cloudinaryService.js";
import { getDefaultGstRate } from "../utils/gst.js";

const slugify = (text) =>
  text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return String(value).split(/[\n,]+/).map((item) => item.trim()).filter(Boolean);
};

const normalizeSpecs = (value) => normalizeArray(value).map((line) => {
  const [name, ...rest] = line.split(":");
  return { name: String(name || "").trim(), value: rest.join(":").trim() };
}).filter((item) => item.name && item.value);

const parseJSON = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const jewelryFallbackTerms = {
  ears: ["Ears", "Earrings", "Earring", "Ear"],
  nose: ["Nose", "Nose Pin", "Nose Ring"],
  neck: ["Neck", "Necklace", "Choker", "Pendant"],
  fingers: ["Fingers", "Ring", "Rings"],
  waist: ["Waist", "Waist Chain", "Belt", "Bracelet"],
  legs: ["Legs", "Anklet", "Payal"]
};

const stripManagedFields = (body) => {
  const {
    _id,
    __v,
    slug,
    main_image,
    gallery_images,
    colors,
    colorsMeta,
    variants,
    createdAt,
    updatedAt,
    ...safeBody
  } = body;
  return safeBody;
};

const validateProductPayload = (payload, { isCreate = false } = {}) => {
  if (!String(payload.product_name || "").trim()) throw new Error("Product name is required");
  if (!["Clothes", "Shoes", "Jewelry"].includes(payload.category)) throw new Error("Please select a valid category");
  if (!String(payload.description || "").trim()) throw new Error("Product description is required");
  if (!Number.isFinite(payload.price) || payload.price <= 0) throw new Error("Product price must be greater than 0");
  if (!Number.isFinite(payload.discount_price) || payload.discount_price <= 0) throw new Error("Selling price must be greater than 0");
  if (payload.discount_price > payload.price) throw new Error("Selling price cannot be greater than product price");
  if (!Number.isFinite(payload.stock_quantity) || payload.stock_quantity < 0) throw new Error("Stock quantity cannot be negative");
  if (!Number.isFinite(payload.gstRate) || payload.gstRate < 0) throw new Error("GST rate cannot be negative");
  if (isCreate && !payload.main_image) throw new Error("Main product image or first color image is required");
};

const productPayload = async (body, files = {}, existing = null) => {
  const main = files.main_image?.[0];
  const gallery = files.gallery_images || [];
  const colorImages = files.color_images || [];
  const safeBody = stripManagedFields(body);
  const colorsMeta = parseJSON(body.colorsMeta, []);
  const payload = {
    ...safeBody,
    color: normalizeArray(safeBody.color),
    size: normalizeArray(safeBody.size),
    shoe_size: normalizeArray(safeBody.shoe_size),
    price: Number(safeBody.price),
    discount_price: Number(safeBody.discount_price || safeBody.price),
    gstRate: safeBody.gstRate === "" || safeBody.gstRate === undefined ? getDefaultGstRate(safeBody.category, safeBody.price) : Number(safeBody.gstRate),
    stock_quantity: Number(safeBody.stock_quantity),
    rating: Number(safeBody.rating || 4.5),
    num_reviews: Number(safeBody.num_reviews || 0),
    is_featured: safeBody.is_featured === "true" || safeBody.is_featured === true,
    is_bestseller: safeBody.is_bestseller === "true" || safeBody.is_bestseller === true,
    is_trending: safeBody.is_trending === "true" || safeBody.is_trending === true,
    bullet_points: normalizeArray(safeBody.bullet_points),
    highlights: normalizeArray(safeBody.highlights),
    specifications: normalizeSpecs(safeBody.specifications),
    tags: normalizeArray(safeBody.tags),
    metaKeywords: normalizeArray(safeBody.metaKeywords)
  };
  const variants = parseJSON(body.variants, []);
  if (Array.isArray(variants)) {
    payload.variants = variants
      .map((item) => ({
        name: String(item.name || "").trim(),
        sku: String(item.sku || "").trim(),
        color: String(item.color || "").trim(),
        size: String(item.size || "").trim(),
        stock: Math.max(Number(item.stock || 0), 0),
        priceAdjustment: Number(item.priceAdjustment || 0),
        isActive: item.isActive !== false
      }))
      .filter((item) => item.name || item.sku || item.color || item.size);
  }
  if (safeBody.product_name) payload.slug = `${slugify(safeBody.product_name)}-${Date.now()}`;
  if (main) {
    payload.main_image = await uploadImage(main, "smcollection/products");
    if (existing?.main_image) await deleteImage(existing.main_image);
  }
  if (gallery.length) {
    payload.gallery_images = await Promise.all(gallery.map((file) => uploadImage(file, "smcollection/products")));
    if (existing?.gallery_images?.length) await Promise.all(existing.gallery_images.map((image) => deleteImage(image)));
  }
  if (Array.isArray(colorsMeta) && colorsMeta.length) {
    let fileIndex = 0;
    const structuredColors = [];
    for (const item of colorsMeta) {
      const name = String(item.name || "").trim();
      if (!name) continue;
      const count = Number(item.fileCount || 0);
      const newFiles = colorImages.slice(fileIndex, fileIndex + count);
      fileIndex += count;
      const uploadedImages = await Promise.all(newFiles.map((file) => uploadImage(file, "smcollection/products/colors")));
      const existingImages = normalizeArray(item.existingImages);
      const images = [...existingImages, ...uploadedImages].filter(Boolean);
      structuredColors.push({ name, images });
    }
    payload.colors = structuredColors;
    payload.color = structuredColors.map((item) => item.name);
    if (!payload.main_image && structuredColors[0]?.images?.[0]) payload.main_image = structuredColors[0].images[0];
  } else if (existing?.colors?.length) {
    payload.colors = existing.colors;
  }
  validateProductPayload(payload, { isCreate: !existing });
  return payload;
};

export const getProducts = async (req, res) => {
  try {
    const { category, search, sort, minPrice, maxPrice, rating, color, jewelryFor } = req.query;
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 60);
    const skip = (page - 1) * limit;
    const filter = {
      $or: [{ status: "Active" }, { status: { $exists: false } }, { status: "" }],
      publicationStatus: { $ne: "Draft" },
      visibility: { $ne: "Hidden" }
    };
    if (category && category.toLowerCase() !== "all") {
      filter.category = { $regex: `^${escapeRegex(category)}$`, $options: "i" };
    }
    if (search?.trim()) {
      const cleanSearch = search.trim();
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { product_name: { $regex: escapeRegex(cleanSearch), $options: "i" } },
            { description: { $regex: escapeRegex(cleanSearch), $options: "i" } },
            { sub_category: { $regex: escapeRegex(cleanSearch), $options: "i" } },
            { brand: { $regex: escapeRegex(cleanSearch), $options: "i" } }
          ]
        }
      ];
    }
    if (color?.trim()) {
      const colorRegex = { $regex: `^${escapeRegex(color.trim())}$`, $options: "i" };
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ color: colorRegex }, { "colors.name": colorRegex }] }
      ];
    }
    if (jewelryFor?.trim()) {
      const terms = jewelryFallbackTerms[jewelryFor.trim().toLowerCase()] || [jewelryFor.trim()];
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: terms.flatMap((term) => [
            { jewelryFor: { $regex: `^${escapeRegex(term)}$`, $options: "i" } },
            { jewelry_type: { $regex: escapeRegex(term), $options: "i" } },
            { sub_category: { $regex: escapeRegex(term), $options: "i" } }
          ])
        }
      ];
    }
    if (minPrice || maxPrice) {
      filter.discount_price = {};
      if (minPrice) filter.discount_price.$gte = Number(minPrice);
      if (maxPrice) filter.discount_price.$lte = Number(maxPrice);
    }
    if (rating && Number(rating) > 0) filter.rating = { $gte: Number(rating) };

    const sortMap = {
      latest: { createdAt: -1 },
      priceLow: { discount_price: 1 },
      priceHigh: { discount_price: -1 },
      popularity: { num_reviews: -1, rating: -1 }
    };
    const [products, total, facets] = await Promise.all([
      Product.find(filter).sort(sortMap[sort] || sortMap.latest).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
      Product.aggregate([
        { $match: filter },
        {
          $facet: {
            categories: [{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { _id: 1 } }],
            colors: [{ $unwind: { path: "$color", preserveNullAndEmptyArrays: false } }, { $group: { _id: "$color", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 12 }],
            price: [{ $group: { _id: null, min: { $min: "$discount_price" }, max: { $max: "$discount_price" } } }]
          }
        }
      ])
    ]);
    res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
        hasMore: page * limit < total
      },
      facets: facets[0] || { categories: [], colors: [], price: [] }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createProduct = async (req, res) => {
  try {
    const product = await Product.create(await productPayload(req.body, req.files));
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    const payload = await productPayload(req.body, req.files, product);
    if (!payload.main_image) delete payload.main_image;
    if (!payload.gallery_images) delete payload.gallery_images;
    if (req.body.product_name && req.body.product_name === product.product_name) delete payload.slug;
    const updated = await Product.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await deleteImage(product.main_image);
    await Promise.all((product.gallery_images || []).map((image) => deleteImage(image)));
    await Promise.all((product.colors || []).flatMap((item) => (item.images || []).map((image) => deleteImage(image))));
    await product.deleteOne();
    res.json({ message: "Product deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
