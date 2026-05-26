import Coupon from "../models/Coupon.js";

const normalizeCouponPayload = (body) => ({
  ...body,
  code: String(body.code || "").toUpperCase(),
  discountValue: Math.max(Number(body.discountValue || 0), 0),
  minimumOrderValue: Math.max(Number(body.minimumOrderValue || 0), 0),
  usageLimit: Math.max(Number(body.usageLimit || 0), 0)
});

export const getCoupons = async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json(coupons);
};

export const createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create(normalizeCouponPayload(req.body));
    res.status(201).json(coupon);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      normalizeCouponPayload(req.body),
      { new: true, runValidators: true }
    );
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    res.json(coupon);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteCoupon = async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) return res.status(404).json({ message: "Coupon not found" });
  await coupon.deleteOne();
  res.json({ message: "Coupon deleted" });
};

export const applyCoupon = async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const amount = Math.max(Number(subtotal || 0), 0);
    const coupon = await Coupon.findOne({ code: String(code || "").toUpperCase(), isActive: true });
    if (!coupon) return res.status(404).json({ message: "Invalid coupon" });
    if (coupon.expiryDate < new Date()) return res.status(400).json({ message: "Coupon expired" });
    if (amount < coupon.minimumOrderValue) {
      return res.status(400).json({ message: `Minimum order value is Rs. ${coupon.minimumOrderValue}` });
    }
    const discount = coupon.discountType === "percentage"
      ? Math.round((amount * coupon.discountValue) / 100)
      : coupon.discountValue;
    res.json({ code: coupon.code, discountAmount: Math.min(discount, amount) });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
