import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        product_name: String,
        image: String,
        size: String,
        color: String,
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true },
        basePrice: { type: Number, default: 0 },
        gstRate: { type: Number, default: 0 },
        gstAmount: { type: Number, default: 0 },
        total: { type: Number, default: 0 }
      }
    ],
    shippingAddress: {
      fullName: String,
      email: String,
      phone: String,
      address: String,
      city: String,
      state: String,
      pincode: String
    },
    paymentMethod: { type: String, enum: ["COD", "Razorpay"], default: "COD" },
    paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refunded"], default: "pending" },
    razorpayOrderId: { type: String, default: "" },
    razorpayPaymentId: { type: String, default: "" },
    razorpaySignature: { type: String, default: "" },
    subtotal: { type: Number, required: true },
    gst: { type: Number, required: true },
    subtotalBeforeGST: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    gstBreakdown: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        productName: String,
        quantity: Number,
        finalPrice: Number,
        gstRate: Number,
        basePrice: Number,
        gstAmount: Number,
        lineTotal: Number
      }
    ],
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
      default: "Pending"
    },
    shippingStatus: {
      type: String,
      enum: ["Pending", "Packed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"],
      default: "Pending"
    },
    courierName: { type: String, default: "" },
    trackingNumber: { type: String, default: "" },
    trackingUrl: { type: String, default: "" },
    estimatedDeliveryDate: Date,
    invoiceNumber: { type: String, unique: true, sparse: true },
    invoiceDate: Date,
    gstNumber: { type: String, default: "" },
    businessName: { type: String, default: "SM Collections" },
    businessAddress: { type: String, default: "" },
    couponCode: { type: String, default: "" },
    discountAmount: { type: Number, default: 0 },
    returnStatus: { type: String, enum: ["none", "requested", "approved", "rejected"], default: "none" },
    returnReason: { type: String, default: "" },
    refundStatus: { type: String, enum: ["none", "pending", "processed", "rejected"], default: "none" }
  },
  { timestamps: true }
);

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });
orderSchema.index({ returnStatus: 1, createdAt: -1 });

export default mongoose.model("Order", orderSchema);
