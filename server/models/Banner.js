import mongoose from "mongoose";
import { isAllowedRedirectLink } from "../utils/linkValidation.js";

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: "", trim: true },
    image: { type: String, required: true },
    buttonText: { type: String, default: "Shop Now", trim: true },
    buttonLink: {
      type: String,
      default: "/products",
      trim: true,
      validate: {
        validator: isAllowedRedirectLink,
        message: "Button link must be an internal path starting with / or a valid http(s) URL"
      }
    },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export default mongoose.model("Banner", bannerSchema);
