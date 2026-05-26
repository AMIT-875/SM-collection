import Product from "../models/Product.js";

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildHighlights = (product, query) => {
  const fields = [product.product_name, product.category, product.sub_category, product.brand, product.sku, ...(product.tags || [])].filter(Boolean);
  const regex = new RegExp(escapeRegex(query), "i");
  return fields.find((field) => regex.test(field)) || product.category || product.brand || "";
};

export const globalSearch = async (req, res) => {
  try {
    const query = String(req.query.q || "").trim();
    if (!query) return res.json({ query, products: [], popular: ["Clothes", "Jewellery", "Shoes"], recent: [] });
    const regex = new RegExp(escapeRegex(query), "i");
    const filter = {
      status: "Active",
      publicationStatus: { $ne: "Draft" },
      visibility: { $ne: "Hidden" },
      $or: [
        { product_name: regex },
        { category: regex },
        { sub_category: regex },
        { brand: regex },
        { sku: regex },
        { tags: regex },
        { description: regex },
        { short_description: regex }
      ]
    };
    const products = await Product.find(filter)
      .select("product_name slug category sub_category brand sku tags main_image discount_price price rating stock_quantity")
      .sort({ is_bestseller: -1, is_featured: -1, createdAt: -1 })
      .limit(10)
      .lean();
    res.json({
      query,
      products: products.map((product) => ({
        ...product,
        match: buildHighlights(product, query)
      })),
      popular: ["Saree", "Jewellery", "Shoes", "Dress", "Earrings"]
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
