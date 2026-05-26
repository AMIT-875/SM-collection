import PDFDocument from "pdfkit";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import SiteSettings from "../models/SiteSettings.js";
import User from "../models/User.js";
import { sendOrderDeliveredEmail, sendOrderPlacedEmail, sendOrderShippedEmail } from "../services/notificationService.js";
import { getDefaultGstRate, getGstBreakdown, roundMoney } from "../utils/gst.js";
import { isServiceablePincode } from "../utils/pincode.js";

const normalizePaymentMethod = (method) => {
  if (method === "Online Payment" || method === "Razorpay") return "Razorpay";
  return "COD";
};

const validateShippingAddress = async (shippingAddress = {}) => {
  const required = ["fullName", "phone", "address", "city", "state", "pincode"];
  for (const field of required) {
    if (!String(shippingAddress[field] || "").trim()) {
      throw new Error(`${field.replace(/([A-Z])/g, " $1")} is required`);
    }
  }
  if (!/^[6-9]\d{9}$/.test(String(shippingAddress.phone).trim())) {
    throw new Error("Please enter a valid 10-digit phone number");
  }
  if (!/^\d{6}$/.test(String(shippingAddress.pincode).trim())) {
    throw new Error("Please enter a valid 6-digit pincode");
  }
  if (!(await isServiceablePincode(shippingAddress.pincode))) {
    throw new Error("Delivery is not available for this pincode.");
  }
};

const companyDetails = {
  name: "SM Collections",
  address: ["513, Apexa Nagar, Pandesara,", "Surat, Gujarat, India"],
  helpCenter: "+91 98274 24549",
  contact: "+91 90160 83896",
  email: "silvermoonofficeal25@gmail.com",
  gstin: "24CXFPM2270Q1Z2",
  legalName: "KESHAB CHANDRA MAHARANA",
  tradeName: "SILVER MOON GARMENTS",
  signatureName: "Keshab Ch. Maharana"
};

const money = (value) => `INR ${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const safeText = (value, fallback = "-") => String(value ?? "").trim() || fallback;
const invoiceDate = (value) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-";
const addressLines = (address = {}) => [
  safeText(address.fullName, ""),
  [address.address, address.city].filter(Boolean).join(", "),
  [address.state, address.pincode].filter(Boolean).join(" - "),
  address.phone ? `Phone: ${address.phone}` : ""
].filter(Boolean);

const maybeImageBuffer = async (src, req) => {
  try {
    if (!src) return null;
    let url = String(src);
    if (!/^https?:\/\//i.test(url)) {
      const cleanPath = url.replace(/^\/+/, "");
      url = `${req.protocol}://${req.get("host")}/${cleanPath}`;
    }
    const response = await fetch(url);
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") || "";
    if (!/image\/(png|jpe?g)/i.test(contentType)) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
};

const drawLabelValue = (doc, label, value, x, y, width) => {
  doc.fillColor("#6b7280").fontSize(7).font("Helvetica-Bold").text(label.toUpperCase(), x, y, { width });
  doc.fillColor("#111111").fontSize(9).font("Helvetica").text(safeText(value), x, y + 12, { width });
};

const drawBox = (doc, x, y, width, height, title) => {
  doc.roundedRect(x, y, width, height, 8).fillAndStroke("#ffffff", "#e5e7eb");
  doc.fillColor("#c9a96e").fontSize(8).font("Helvetica-Bold").text(title.toUpperCase(), x + 14, y + 12, { width: width - 28 });
};

const drawInvoiceFooter = (doc) => {
  const y = doc.page.height - 84;
  doc.moveTo(42, y).lineTo(doc.page.width - 42, y).strokeColor("#e5e7eb").lineWidth(1).stroke();
  doc.fillColor("#111111").fontSize(10).font("Helvetica-Bold").text("Thank you for shopping", 42, y + 16);
  doc.fillColor("#6b7280").fontSize(8).font("Helvetica").text("This is a computer generated invoice for ecommerce purchase records.", 42, y + 32);
  doc.fillColor("#111111").fontSize(9).font("Helvetica-Bold").text("Authorized Signatory", doc.page.width - 190, y + 12, { width: 148, align: "right" });
  doc.fillColor("#c9a96e").fontSize(12).font("Helvetica-Bold").text(companyDetails.signatureName, doc.page.width - 190, y + 34, { width: 148, align: "right" });
};

const drawProductHeader = (doc, y) => {
  doc.roundedRect(42, y, 511, 24, 6).fill("#111111");
  doc.fillColor("#ffffff").fontSize(7).font("Helvetica-Bold");
  doc.text("PRODUCT", 52, y + 8, { width: 155 });
  doc.text("SKU", 215, y + 8, { width: 48 });
  doc.text("QTY", 270, y + 8, { width: 25, align: "right" });
  doc.text("PRICE", 304, y + 8, { width: 58, align: "right" });
  doc.text("TAX", 370, y + 8, { width: 52, align: "right" });
  doc.text("DISCOUNT", 430, y + 8, { width: 50, align: "right" });
  doc.text("TOTAL", 488, y + 8, { width: 55, align: "right" });
};

export const createOrderRecord = async ({
  userId,
  items,
  shippingAddress,
  paymentMethod,
  paymentStatus,
  subtotal,
  gst,
  total,
  razorpayOrderId = "",
  razorpayPaymentId = "",
  razorpaySignature = "",
  couponCode = "",
  discountAmount = 0
}) => {
  if (!items?.length) throw new Error("Cart is empty");
  await validateShippingAddress(shippingAddress);

  const orderItems = [];
  for (const item of items) {
    const quantity = Number(item.quantity);
    if (!quantity || quantity < 1) throw new Error("Invalid item quantity");
    const product = await Product.findById(item.product || item._id);
    if (!product) throw new Error("Product not found");
    if (product.stock_quantity < quantity) {
      throw new Error(`${product.product_name} has only ${product.stock_quantity} item(s) in stock`);
    }
    const rate = product.gstRate ?? item.gstRate ?? getDefaultGstRate(product.category, product.discount_price || product.price);
    const gstBreakdown = getGstBreakdown(product.discount_price || product.price, rate, quantity);
    orderItems.push({
      product: product._id,
      product_name: product.product_name,
      image: product.main_image,
      size: item.size || "",
      color: item.color || "",
      quantity,
      price: gstBreakdown.price,
      basePrice: gstBreakdown.basePrice,
      gstRate: gstBreakdown.gstRate,
      gstAmount: gstBreakdown.gstAmount,
      total: gstBreakdown.lineTotal
    });
  }
  const calculatedSubtotal = roundMoney(orderItems.reduce((sum, item) => sum + item.total, 0));
  const calculatedBase = roundMoney(orderItems.reduce((sum, item) => sum + item.basePrice * item.quantity, 0));
  const calculatedGst = roundMoney(orderItems.reduce((sum, item) => sum + item.gstAmount * item.quantity, 0));
  const safeDiscount = Math.max(Number(discountAmount || 0), 0);
  const calculatedTotal = roundMoney(Math.max(calculatedSubtotal - safeDiscount, 0));
  const gstBreakdown = orderItems.map((item) => ({
    productId: item.product,
    productName: item.product_name,
    quantity: item.quantity,
    finalPrice: item.price,
    gstRate: item.gstRate,
    basePrice: item.basePrice,
    gstAmount: item.gstAmount,
    lineTotal: item.total
  }));

  const decremented = [];
  for (const item of orderItems) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.product, stock_quantity: { $gte: item.quantity } },
      { $inc: { stock_quantity: -item.quantity } },
      { new: true }
    );
    if (!updated) {
      for (const previous of decremented) {
        await Product.findByIdAndUpdate(previous.product, { $inc: { stock_quantity: previous.quantity } });
      }
      throw new Error(`${item.product_name} stock changed while placing order`);
    }
    decremented.push(item);
  }

  const invoiceNumber = `SMC-${new Date().getFullYear()}-${Date.now()}`;
  try {
    const order = await Order.create({
      customer: userId,
      items: orderItems,
      shippingAddress,
      paymentMethod: normalizePaymentMethod(paymentMethod),
      paymentStatus: paymentStatus || (normalizePaymentMethod(paymentMethod) === "Razorpay" ? "paid" : "pending"),
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      subtotal: calculatedBase,
      gst: calculatedGst,
      subtotalBeforeGST: calculatedBase,
      gstAmount: calculatedGst,
      gstBreakdown,
      total: calculatedTotal,
      invoiceNumber,
      invoiceDate: new Date(),
      gstNumber: process.env.GST_NUMBER || "",
      businessName: process.env.BUSINESS_NAME || "SM Collections",
      businessAddress: process.env.BUSINESS_ADDRESS || "",
      couponCode,
      discountAmount: safeDiscount
    });
    await sendOrderPlacedEmail(order);
    await User.findByIdAndUpdate(userId, {
      address: {
        fullName: shippingAddress.fullName || "",
        phone: shippingAddress.phone || "",
        address: shippingAddress.address || "",
        city: shippingAddress.city || "",
        state: shippingAddress.state || "",
        pincode: shippingAddress.pincode || ""
      }
    });
    return order;
  } catch (error) {
    for (const item of decremented) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock_quantity: item.quantity } });
    }
    throw error;
  }
};

export const createOrder = async (req, res) => {
  try {
    const order = await createOrderRecord({ userId: req.user._id, ...req.body });
    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getMyOrders = async (req, res) => {
  const orders = await Order.find({ customer: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
};

export const getOrders = async (req, res) => {
  const orders = await Order.find().populate("customer", "name email phone").sort({ createdAt: -1 });
  res.json(orders);
};

export const updateOrderStatus = async (req, res) => {
  try {
    const requestedStatus = String(req.body.status || "").trim();
    const allowedStatuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

    if (!requestedStatus) {
      return res.status(400).json({ message: "Status is required" });
    }
    if (!allowedStatuses.includes(requestedStatus)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const order = await Order.findByIdAndUpdate(req.params.id, { status: requestedStatus }, { new: true, runValidators: true }).populate("customer", "name email phone");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateShippingDetails = async (req, res) => {
  try {
    const allowedStatuses = ["Pending", "Packed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
    const shippingStatus = String(req.body.shippingStatus || "").trim();
    const courierName = String(req.body.courierName || "").trim();
    const trackingNumber = String(req.body.trackingNumber || "").trim();
    const trackingUrl = String(req.body.trackingUrl || "").trim();

    if (!allowedStatuses.includes(shippingStatus)) {
      return res.status(400).json({ message: "Invalid shipping status" });
    }

    if (trackingUrl) {
      try {
        const parsedUrl = new URL(trackingUrl);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          return res.status(400).json({ message: "Tracking URL must start with http:// or https://" });
        }
      } catch {
        return res.status(400).json({ message: "Please enter a valid tracking URL" });
      }
    }

    const payload = {
      shippingStatus,
      courierName,
      trackingNumber,
      trackingUrl,
      estimatedDeliveryDate: req.body.estimatedDeliveryDate || undefined
    };

    const order = await Order.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (payload.shippingStatus === "Shipped") await sendOrderShippedEmail(order);
    if (payload.shippingStatus === "Delivered") await sendOrderDeliveredEmail(order);
    await order.populate("customer", "name email phone");
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const requestReturn = async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, customer: req.user._id },
      { returnStatus: "requested", returnReason: req.body.reason || "" },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateReturnRefund = async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        returnStatus: req.body.returnStatus,
        refundStatus: req.body.refundStatus,
        paymentStatus: req.body.refundStatus === "processed" ? "refunded" : req.body.paymentStatus
      },
      { new: true, runValidators: true }
    );
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const downloadInvoice = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, customer: req.user._id };
    const order = await Order.findOne(filter)
      .populate("customer", "name email phone")
      .populate("items.product", "sku main_image product_name price discount_price");
    if (!order) return res.status(404).json({ message: "Order not found" });
    const settings = await SiteSettings.findOne();
    const logoBuffer = await maybeImageBuffer(settings?.logo, req);
    const itemImageBuffers = await Promise.all((order.items || []).map((item) => maybeImageBuffer(item.image || item.product?.main_image, req)));

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${order.invoiceNumber || order._id}.pdf"`);

    const doc = new PDFDocument({ size: "A4", margin: 36, autoFirstPage: true });
    doc.pipe(res);

    const contentBottom = doc.page.height - 116;
    const rowHeight = 42;

    doc.rect(0, 0, doc.page.width, 82).fill("#111111");
    doc.rect(0, 82, doc.page.width, 3).fill("#c9a96e");
    if (logoBuffer) {
      doc.roundedRect(36, 21, 40, 40, 7).fill("#ffffff");
      doc.image(logoBuffer, 43, 28, { fit: [26, 26], align: "center", valign: "center" });
    } else {
      doc.roundedRect(36, 21, 40, 40, 7).fill("#c9a96e");
      doc.fillColor("#111111").fontSize(13).font("Helvetica-Bold").text("SM", 48, 36);
    }
    doc.fillColor("#ffffff").fontSize(20).font("Helvetica-Bold").text(companyDetails.name, 90, 24);
    doc.fillColor("#d1d5db").fontSize(7.5).font("Helvetica").text(companyDetails.tradeName, 92, 50, { characterSpacing: 1.2 });
    doc.fillColor("#c9a96e").fontSize(18).font("Helvetica-Bold").text("TAX INVOICE", 394, 25, { width: 160, align: "right" });
    doc.fillColor("#d1d5db").fontSize(7.5).font("Helvetica").text("Currency: INR", 394, 51, { width: 160, align: "right" });

    drawBox(doc, 36, 102, 250, 96, "Company Details");
    doc.fillColor("#111111").fontSize(11).font("Helvetica-Bold").text(companyDetails.name, 50, 126, { width: 218 });
    doc.fillColor("#4b5563").fontSize(7.5).font("Helvetica")
      .text(companyDetails.address.join("\n"), 50, 142, { width: 218, lineGap: 1 })
      .text(`GSTIN: ${companyDetails.gstin}`, 50, 172)
      .text(`Email: ${companyDetails.email}`, 50, 184, { width: 218 });

    drawBox(doc, 304, 102, 255, 96, "Invoice & Customer");
    drawLabelValue(doc, "Invoice Number", order.invoiceNumber || order._id, 318, 126, 106);
    drawLabelValue(doc, "Invoice Date", invoiceDate(order.invoiceDate || order.createdAt), 438, 126, 96);
    drawLabelValue(doc, "Order ID", order._id, 318, 160, 216);
    drawLabelValue(doc, "Payment", `${order.paymentMethod || "COD"} / ${order.paymentStatus || "pending"}`, 318, 184, 216);

    const shipLines = addressLines(order.shippingAddress);
    const billLines = addressLines(order.billingAddress || order.shippingAddress);
    drawBox(doc, 36, 212, 250, 84, "Shipping Address");
    doc.fillColor("#111111").fontSize(9).font("Helvetica-Bold").text(safeText(shipLines[0], order.customer?.name || "Customer"), 50, 235, { width: 218 });
    doc.fillColor("#4b5563").fontSize(7.5).font("Helvetica").text(shipLines.slice(1).join("\n"), 50, 250, { width: 218, lineGap: 1 });
    drawBox(doc, 304, 212, 255, 84, "Billing Address");
    doc.fillColor("#111111").fontSize(9).font("Helvetica-Bold").text(safeText(billLines[0], order.customer?.name || "Customer"), 318, 235, { width: 218 });
    doc.fillColor("#4b5563").fontSize(7.5).font("Helvetica").text(billLines.slice(1).join("\n"), 318, 250, { width: 218, lineGap: 1 });

    let y = 316;
    drawProductHeader(doc, y);
    y += 26;
    let productDiscountTotal = 0;
    for (const [index, item] of (order.items || []).entries()) {
      if (y + rowHeight > contentBottom) {
        drawInvoiceFooter(doc);
        doc.addPage();
        y = 56;
        drawProductHeader(doc, y);
        y += 26;
      }
      const quantity = Number(item.quantity || 1);
      const fallback = getGstBreakdown(item.price || 0, item.gstRate || 0, quantity);
      const lineTotal = roundMoney(item.total || fallback.lineTotal);
      const lineGst = item.gstAmount ? roundMoney(item.gstAmount * quantity) : fallback.lineGstAmount;
      const listedPrice = Number(item.product?.price || item.price || 0);
      const perItemDiscount = Math.max(listedPrice - Number(item.price || 0), 0);
      const lineDiscount = roundMoney(perItemDiscount * quantity);
      productDiscountTotal += lineDiscount;

      doc.roundedRect(42, y, 511, 38, 5).fill(index % 2 === 0 ? "#fbfbfa" : "#ffffff").strokeColor("#eeeeee").stroke();
      const image = itemImageBuffers[index];
      if (image) {
        doc.image(image, 52, y + 6, { fit: [24, 28] });
      } else {
        doc.roundedRect(52, y + 6, 24, 28, 4).fill("#f3f4f6");
        doc.fillColor("#9ca3af").fontSize(5.5).font("Helvetica-Bold").text("SM", 58, y + 18);
      }
      doc.fillColor("#111111").fontSize(7.5).font("Helvetica-Bold").text(safeText(item.product_name || item.product?.product_name), 84, y + 8, { width: 124, height: 18 });
      doc.fillColor("#6b7280").fontSize(6.5).font("Helvetica").text([item.size && `Size: ${item.size}`, item.color && `Color: ${item.color}`].filter(Boolean).join(" | "), 84, y + 26, { width: 124 });
      doc.fillColor("#111111").fontSize(6.6).font("Helvetica").text(safeText(item.product?.sku), 215, y + 14, { width: 48 });
      doc.text(String(quantity), 270, y + 14, { width: 25, align: "right" });
      doc.text(money(item.basePrice || item.price), 304, y + 14, { width: 58, align: "right" });
      doc.text(money(lineGst), 370, y + 14, { width: 52, align: "right" });
      doc.text(money(lineDiscount), 430, y + 14, { width: 50, align: "right" });
      doc.font("Helvetica-Bold").text(money(lineTotal), 488, y + 14, { width: 55, align: "right" });
      y += rowHeight;
    }

    if (y + 166 > contentBottom) {
      drawInvoiceFooter(doc);
      doc.addPage();
      y = 56;
    }

    const summaryX = 342;
    const summaryY = y + 8;
    const couponDiscount = Number(order.discountAmount || 0);
    const shippingCharges = Number(order.shippingCharges || order.shippingCharge || 0);
    const summaryRows = [
      ["Subtotal", money(order.subtotalBeforeGST || order.subtotal)],
      ["Product Discount", `-${money(productDiscountTotal)}`],
      [order.couponCode ? `Coupon Discount (${order.couponCode})` : "Coupon Discount", `-${money(couponDiscount)}`],
      ["Shipping Charges", money(shippingCharges)],
      ["GST / Tax", money(order.gstAmount || order.gst)],
      ["Grand Total", money(order.total)]
    ];
    doc.roundedRect(summaryX, summaryY, 211, 148, 8).fillAndStroke("#ffffff", "#e5e7eb");
    doc.fillColor("#c9a96e").fontSize(8).font("Helvetica-Bold").text("PAYMENT SUMMARY", summaryX + 14, summaryY + 12);
    let rowY = summaryY + 34;
    summaryRows.forEach(([label, value], index) => {
      const isTotal = index === summaryRows.length - 1;
      if (isTotal) doc.moveTo(summaryX + 14, rowY - 7).lineTo(summaryX + 197, rowY - 7).strokeColor("#e5e7eb").stroke();
      doc.fillColor(isTotal ? "#111111" : "#4b5563").fontSize(isTotal ? 11 : 8.5).font(isTotal ? "Helvetica-Bold" : "Helvetica").text(label, summaryX + 14, rowY, { width: 100 });
      doc.fillColor(isTotal ? "#c9a96e" : "#111111").font(isTotal ? "Helvetica-Bold" : "Helvetica").text(value, summaryX + 112, rowY, { width: 85, align: "right" });
      rowY += isTotal ? 20 : 18;
    });

    doc.fillColor("#4b5563").fontSize(8.5).font("Helvetica").text(`Help Center: ${companyDetails.helpCenter}\nContact: ${companyDetails.contact}`, 42, summaryY + 8, { width: 250, lineGap: 3 });
    doc.text("Prices are inclusive of GST where applicable. Product images are indicative and shown for order reference.", 42, summaryY + 62, { width: 250, lineGap: 3 });

    drawInvoiceFooter(doc);
    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
