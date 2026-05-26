import nodemailer from "nodemailer";

const emailConfigured = () => Boolean(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);

const transporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT || 587),
  secure: Number(process.env.EMAIL_PORT) === 465,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

export const sendEmail = async ({ to, subject, text, html }) => {
  if (!to) return false;
  if (!emailConfigured()) {
    if (process.env.NODE_ENV !== "production") console.log("[email:dev]", { to, subject, text });
    return false;
  }
  try {
    await transporter().sendMail({
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
      html
    });
    return true;
  } catch (error) {
    console.error("Email notification failed:", error.message);
    return false;
  }
};

export const sendOrderPlacedEmail = (order) => sendEmail({
  to: order.shippingAddress?.email,
  subject: `SM Collections order placed - ${order.invoiceNumber}`,
  text: `Your order ${order.invoiceNumber} has been placed. Total: Rs. ${order.total}`
});

export const sendOrderShippedEmail = (order) => sendEmail({
  to: order.shippingAddress?.email,
  subject: `SM Collections order shipped - ${order.invoiceNumber}`,
  text: `Your order has shipped via ${order.courierName || "courier"}. Tracking: ${order.trackingNumber || "not assigned"}`
});

export const sendOrderDeliveredEmail = (order) => sendEmail({
  to: order.shippingAddress?.email,
  subject: `SM Collections order delivered - ${order.invoiceNumber}`,
  text: `Your order ${order.invoiceNumber} has been delivered.`
});
