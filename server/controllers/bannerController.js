import Banner from "../models/Banner.js";
import { deleteImage, uploadImage } from "../services/cloudinaryService.js";
import { normalizeRedirectLink } from "../utils/linkValidation.js";

const toBoolean = (value) => value === true || value === "true" || value === "on";

const payload = async (body, file, existing = null) => ({
  title: body.title,
  subtitle: body.subtitle || "",
  image: file ? await uploadImage(file, "smcollection/banners") : existing?.image,
  buttonText: body.buttonText || "Shop Now",
  buttonLink: normalizeRedirectLink(body.buttonLink, existing?.buttonLink || "/products"),
  isActive: toBoolean(body.isActive),
  sortOrder: Number(body.sortOrder || 0)
});

export const getBanners = async (req, res) => {
  try {
    const banners = await Banner.find({ isActive: true }).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ banners });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllBanners = async (req, res) => {
  try {
    const banners = await Banner.find({}).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ banners });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createBanner = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Banner image is required" });
    const banner = await Banner.create(await payload(req.body, req.file));
    res.status(201).json(banner);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateBanner = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ message: "Banner not found" });
    const next = await payload(req.body, req.file, banner);
    if (req.file && banner.image) await deleteImage(banner.image);
    Object.assign(banner, next);
    await banner.save();
    res.json(banner);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ message: "Banner not found" });
    await deleteImage(banner.image);
    await banner.deleteOne();
    res.json({ message: "Banner deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
