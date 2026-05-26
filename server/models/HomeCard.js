import mongoose from "mongoose";
import { isAllowedRedirectLink } from "../utils/linkValidation.js";

const CARD_TYPES = [
  "category",
  "promo",
  "collection",
  "trending",
  "featured_product",
  "offer",
  "video",
  "split_banner",
  "carousel",
  "brand_story"
];

const PLACEMENTS = ["hero", "middle", "featured", "footer"];
const STATUSES = ["draft", "published", "scheduled", "expired", "hidden"];
const LINK_TYPES = ["category", "product", "collection", "custom", "offer"];

const styleSchema = new mongoose.Schema(
  {
    textAlign: { type: String, enum: ["left", "center", "right"], default: "left" },
    overlayOpacity: { type: Number, default: 55, min: 0, max: 100 },
    cardHeight: { type: String, enum: ["sm", "md", "lg", "xl"], default: "md" },
    borderRadius: { type: String, enum: ["none", "sm", "md", "lg"], default: "md" },
    buttonStyle: { type: String, enum: ["solid", "outline", "ghost"], default: "solid" },
    gradientOverlay: { type: Boolean, default: true }
  },
  { _id: false }
);

const focalPointSchema = new mongoose.Schema(
  {
    x: { type: Number, default: 50, min: 0, max: 100 },
    y: { type: Number, default: 50, min: 0, max: 100 }
  },
  { _id: false }
);

const analyticsSchema = new mongoose.Schema(
  {
    impressions: { type: Number, default: 0, min: 0 },
    clicks: { type: Number, default: 0, min: 0 },
    conversions: { type: Number, default: 0, min: 0 }
  },
  { _id: false }
);

const slideSchema = new mongoose.Schema(
  {
    title: { type: String, default: "", trim: true },
    subtitle: { type: String, default: "", trim: true },
    buttonText: { type: String, default: "", trim: true },
    link: { type: String, default: "/products", trim: true },
    image: { type: String, default: "" },
    mobileImage: { type: String, default: "" }
  },
  { _id: true }
);

const homeCardSchema = new mongoose.Schema(
  {
    cardType: { type: String, enum: CARD_TYPES, default: "category" },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "", trim: true },
    badge: { type: String, default: "", trim: true },
    buttonText: { type: String, default: "Shop now", trim: true },
    description: { type: String, default: "", trim: true },
    image: { type: String, required: true },
    mobileImage: { type: String, default: "" },
    secondaryImage: { type: String, default: "" },
    slides: { type: [slideSchema], default: [] },
    videoUrl: { type: String, default: "", trim: true },
    linkType: { type: String, enum: LINK_TYPES, default: "custom" },
    link: {
      type: String,
      default: "/products",
      trim: true,
      validate: {
        validator: isAllowedRedirectLink,
        message: "Card link must be an internal path starting with / or a valid http(s) URL"
      }
    },
    productId: { type: String, default: "", trim: true },
    category: { type: String, default: "", trim: true },
    collectionSlug: { type: String, default: "", trim: true },
    openInNewTab: { type: Boolean, default: false },
    trackingId: { type: String, default: "", trim: true },
    placement: { type: String, enum: PLACEMENTS, default: "middle" },
    status: { type: String, enum: STATUSES, default: "draft" },
    scheduleStart: { type: Date, default: null },
    scheduleEnd: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    style: { type: styleSchema, default: () => ({}) },
    focalPoint: { type: focalPointSchema, default: () => ({ x: 50, y: 50 }) },
    analytics: { type: analyticsSchema, default: () => ({}) },
    duplicatedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "HomeCard", default: null }
  },
  { timestamps: true }
);

homeCardSchema.index({ status: 1, placement: 1, sortOrder: 1 });
homeCardSchema.index({ cardType: 1, scheduleStart: 1, scheduleEnd: 1 });

export { CARD_TYPES, LINK_TYPES, PLACEMENTS, STATUSES };
export default mongoose.model("HomeCard", homeCardSchema);
