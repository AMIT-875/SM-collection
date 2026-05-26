import crypto from "crypto";
import Razorpay from "razorpay";
import Product from "../models/Product.js";
import { createOrderRecord } from "./orderController.js";

const hasRazorpayCredentials = () =>
  Boolean(
    process.env.RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET &&
    !process.env.RAZORPAY_KEY_ID.includes("your_key_id") &&
    !process.env.RAZORPAY_KEY_SECRET.includes("your_razorpay_key_secret")
  );

const getRazorpay = () => {
  if (
    !hasRazorpayCredentials()
  ) {
    throw new Error("Razorpay credentials are not configured");
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
};

export const createRazorpayOrder = async (req, res) => {
  try {
    const { total, items } = req.body;
    const amount = Math.max(Number(total || 0), 0);
    if (!amount) return res.status(400).json({ message: "Invalid payment amount" });
    if (!items?.length) return res.status(400).json({ message: "Cart is empty" });
    for (const item of items) {
      const product = await Product.findById(item.product || item._id);
      const quantity = Number(item.quantity);
      if (!product) return res.status(404).json({ message: "Product not found" });
      if (!quantity || quantity < 1) return res.status(400).json({ message: "Invalid item quantity" });
      if (product.stock_quantity < quantity) {
        return res.status(400).json({ message: `${product.product_name} has only ${product.stock_quantity} item(s) in stock` });
      }
    }
    const razorpay = getRazorpay();
    const paymentOrder = await razorpay.orders.create({
    amount: Math.round(amount * 100),
      currency: "INR",
      receipt: `sm_${Date.now()}`
    });
    res.json({ keyId: process.env.RAZORPAY_KEY_ID, order: paymentOrder });
  } catch (error) {
    const status = error.message === "Razorpay credentials are not configured" ? 503 : 400;
    const message = status === 503 ? "Online payment is not configured. Please use COD or contact store support." : error.message;
    res.status(status).json({ message });
  }
};

export const verifyRazorpayPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderData } = req.body;
    if (!hasRazorpayCredentials()) {
      return res.status(503).json({ message: "Online payment is not configured. Please use COD or contact store support." });
    }
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing Razorpay payment verification details" });
    }
    if (!orderData?.items?.length) {
      return res.status(400).json({ message: "Order details are required for payment verification" });
    }

    const sign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Payment verification failed" });
    }

    const order = await createOrderRecord({
      userId: req.user._id,
      ...orderData,
      paymentMethod: "Razorpay",
      paymentStatus: "paid",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature
    });

    res.status(201).json({ message: "Payment verified", order });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
