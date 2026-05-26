import mongoose from "mongoose";

const siteSettingsSchema = new mongoose.Schema(
  {
    logo: { type: String, default: "" },
    siteName: { type: String, default: "SM Collections", trim: true },
    tagline: { type: String, default: "Style That Speaks", trim: true },
    serviceablePincodes: [{ type: String, trim: true }]
  },
  { timestamps: true }
);

export default mongoose.model("SiteSettings", siteSettingsSchema);
