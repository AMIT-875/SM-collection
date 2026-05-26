import SiteSettings from "../models/SiteSettings.js";

const normalizePincode = (pincode) => String(pincode || "").trim();

export const isValidIndianPincode = (pincode) => /^\d{6}$/.test(normalizePincode(pincode));

export const normalizePincodeList = (value) => {
  const values = Array.isArray(value) ? value : String(value || "").split(/[\s,]+/);
  return [...new Set(values.map(normalizePincode).filter(isValidIndianPincode))];
};

export const getServiceablePincodes = async () => {
  const settings = await SiteSettings.findOne();
  return normalizePincodeList(settings?.serviceablePincodes || process.env.SERVICEABLE_PINCODES || "");
};

export const isServiceablePincode = async (pincode) => {
  if (!isValidIndianPincode(pincode)) return false;
  const serviceablePincodes = await getServiceablePincodes();
  if (!serviceablePincodes.length) return true;
  return serviceablePincodes.includes(normalizePincode(pincode));
};
