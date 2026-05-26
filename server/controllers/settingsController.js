import SiteSettings from "../models/SiteSettings.js";
import { deleteImage, uploadImage } from "../services/cloudinaryService.js";
import { isServiceablePincode, normalizePincodeList } from "../utils/pincode.js";

const getOrCreateSettings = async () => {
  let settings = await SiteSettings.findOne();
  if (!settings) settings = await SiteSettings.create({});
  if (settings.siteName === "SM Collection") {
    settings.siteName = "SM Collections";
    await settings.save();
  }
  return settings;
};

export const getSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const checkPincode = async (req, res) => {
  try {
    const pincode = String(req.params.pincode || "").trim();
    res.json({ pincode, serviceable: await isServiceablePincode(pincode) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    if (req.file) {
      const logo = await uploadImage(req.file, "smcollection/settings");
      if (settings.logo) await deleteImage(settings.logo);
      settings.logo = logo;
    }
    settings.siteName = req.body.siteName === "SM Collection" ? "SM Collections" : req.body.siteName || settings.siteName;
    settings.tagline = req.body.tagline || "";
    if (Object.prototype.hasOwnProperty.call(req.body, "serviceablePincodes")) {
      settings.serviceablePincodes = normalizePincodeList(req.body.serviceablePincodes);
    }
    await settings.save();
    res.json(settings);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
