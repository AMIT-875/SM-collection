import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    product_name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    sku: { type: String, trim: true, index: true, default: "" },
    category: { type: String, enum: ["Clothes", "Shoes", "Jewelry"], required: true },
    sub_category: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    discount_price: { type: Number, required: true, min: 0 },
    gstRate: { type: Number, default: 18, min: 0 },
    stock_quantity: { type: Number, required: true, default: 0 },
    short_description: { type: String, default: "" },
    description: { type: String, required: true },
    bullet_points: [{ type: String, trim: true }],
    highlights: [{ type: String, trim: true }],
    specifications: [
      {
        name: { type: String, trim: true },
        value: { type: String, trim: true }
      }
    ],
    tags: [{ type: String, trim: true, index: true }],
    brand: { type: String, default: "SM Collections" },
    color: [{ type: String }],
    colors: [
      {
        name: { type: String, trim: true },
        images: [{ type: String }]
      }
    ],
    size: [{ type: String }],
    material: { type: String, default: "" },
    fabric: { type: String, default: "" },
    shoe_size: [{ type: String }],
    sole_type: { type: String, default: "" },
    jewelry_type: { type: String, default: "" },
    jewelryFor: { type: String, enum: ["", "Ears", "Nose", "Neck", "Fingers", "Waist", "Legs"], default: "" },
    weight: { type: String, default: "" },
    occasion: { type: String, default: "" },
    care_instructions: { type: String, default: "" },
    shippingDetails: { type: String, default: "" },
    returnPolicy: { type: String, default: "" },
    main_image: { type: String, required: true },
    gallery_images: [{ type: String }],
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    num_reviews: { type: Number, default: 0 },
    is_featured: { type: Boolean, default: false },
    is_bestseller: { type: Boolean, default: false },
    is_trending: { type: Boolean, default: false },
    variants: [
      {
        name: { type: String, trim: true, default: "" },
        sku: { type: String, trim: true, default: "" },
        color: { type: String, trim: true, default: "" },
        size: { type: String, trim: true, default: "" },
        stock: { type: Number, default: 0, min: 0 },
        priceAdjustment: { type: Number, default: 0 },
        isActive: { type: Boolean, default: true }
      }
    ],
    seoTitle: { type: String, trim: true, default: "" },
    seoDescription: { type: String, trim: true, default: "" },
    metaKeywords: [{ type: String, trim: true }],
    publicationStatus: { type: String, enum: ["Draft", "Published"], default: "Published" },
    visibility: { type: String, enum: ["Public", "Hidden"], default: "Public" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" }
  },
  { timestamps: true }
);

productSchema.index({ product_name: "text", description: "text", short_description: "text", category: "text", sub_category: "text", brand: "text", sku: "text", tags: "text" });
productSchema.index({ status: 1, category: 1, discount_price: 1 });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ stock_quantity: 1 });

export default mongoose.model("Product", productSchema);
