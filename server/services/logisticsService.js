const shiprocketConfigured = () => Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);

export const createShipment = async (order) => {
  if (!shiprocketConfigured()) {
    return { provider: "manual", orderId: order?._id, status: "manual_mode", message: "Shiprocket is not configured. Use admin manual tracking fields." };
  }
  return { provider: "shiprocket", orderId: order?._id, status: "ready", message: "Shiprocket credentials detected. Connect API request mapping here." };
};

export const cancelShipment = async (order) => {
  if (!shiprocketConfigured()) {
    return { provider: "manual", orderId: order?._id, status: "manual_mode", message: "Shiprocket is not configured. Cancel shipment manually if needed." };
  }
  return { provider: "shiprocket", orderId: order?._id, status: "ready", message: "Shiprocket cancellation mapping is ready for API wiring." };
};

export const getTrackingStatus = async (trackingNumber) => {
  if (!shiprocketConfigured()) {
    return { provider: "manual", trackingNumber, status: "manual_mode", message: "Tracking status is managed manually." };
  }
  return { provider: "shiprocket", trackingNumber, status: "ready", message: "Shiprocket tracking mapping is ready for API wiring." };
};

export const checkPincodeServiceability = async (pincode) => {
  if (!/^\d{6}$/.test(String(pincode || ""))) return { serviceable: false, message: "Invalid pincode" };
  if (!shiprocketConfigured()) return { serviceable: true, mode: "manual", message: "Manual shipping mode" };
  return { serviceable: true, mode: "shiprocket", message: "Shiprocket credentials detected" };
};
