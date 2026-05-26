import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

export const getStats = async (req, res) => {
  const [totalProducts, activeProducts, inactiveProducts, totalOrders, totalCustomers, blockedCustomers, revenueAgg, recentOrders, lowStock, outOfStock] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ status: "Active" }),
    Product.countDocuments({ status: "Inactive" }),
    Order.countDocuments(),
    User.countDocuments({ role: { $in: ["user", "customer"] } }),
    User.countDocuments({ role: { $in: ["user", "customer"] }, isBlocked: true }),
    Order.aggregate([{ $match: { status: { $ne: "Cancelled" } } }, { $group: { _id: null, total: { $sum: "$total" } } }]),
    Order.find().populate("customer", "name phone").sort({ createdAt: -1 }).limit(5),
    Product.find({ stock_quantity: { $gt: 0, $lt: 5 } }).sort({ stock_quantity: 1 }).limit(10).lean(),
    Product.find({ stock_quantity: { $lte: 0 } }).sort({ updatedAt: -1 }).limit(10).lean()
  ]);

  const start = new Date();
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  const sales = await Order.aggregate([
    { $match: { createdAt: { $gte: start }, status: { $ne: "Cancelled" } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, total: { $sum: "$total" } } },
    { $sort: { _id: 1 } }
  ]);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [monthlyRevenue, dailyOrders, ordersByStatus, paymentMix, topProducts, pendingReturns, categoryRevenue] = await Promise.all([
    Order.aggregate([{ $match: { createdAt: { $gte: monthStart }, status: { $ne: "Cancelled" } } }, { $group: { _id: null, total: { $sum: "$total" } } }]),
    Order.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, orders: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Order.aggregate([{ $group: { _id: "$paymentMethod", count: { $sum: 1 }, revenue: { $sum: "$total" } } }, { $sort: { count: -1 } }]),
    Order.aggregate([
      { $match: { status: { $ne: "Cancelled" } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", name: { $first: "$items.product_name" }, quantity: { $sum: "$items.quantity" }, revenue: { $sum: "$items.total" } } },
      { $sort: { quantity: -1 } },
      { $limit: 6 }
    ]),
    Order.countDocuments({ returnStatus: "requested" }),
    Order.aggregate([
      { $match: { status: { $ne: "Cancelled" } } },
      { $unwind: "$items" },
      { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "product" } },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      { $group: { _id: { $ifNull: ["$product.category", "Unknown"] }, revenue: { $sum: "$items.total" }, quantity: { $sum: "$items.quantity" } } },
      { $sort: { revenue: -1 } }
    ])
  ]);
  const totalRevenue = revenueAgg[0]?.total || 0;

  res.json({
    totalProducts,
    activeProducts,
    inactiveProducts,
    totalOrders,
    totalCustomers,
    blockedCustomers,
    totalRevenue,
    monthlyRevenue: monthlyRevenue[0]?.total || 0,
    averageOrderValue: totalOrders ? Math.round(totalRevenue / totalOrders) : 0,
    pendingReturns,
    recentOrders,
    lowStock,
    outOfStock,
    sales,
    dailyOrders,
    ordersByStatus,
    paymentMix,
    topProducts,
    categoryRevenue
  });
};

export const getCustomers = async (req, res) => {
  const customers = await User.find({ role: { $in: ["user", "customer"] } }).select("-password -sessions").sort({ createdAt: -1 });
  res.json(customers);
};

export const getCustomerProfile = async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: { $in: ["user", "customer"] } })
    .select("-password -sessions")
    .populate("wishlist", "product_name main_image discount_price price")
    .populate("recentlyViewed", "product_name main_image discount_price price");
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json(customer);
};

export const getAdminProducts = async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 }).lean();
  res.json(products);
};

export const bulkUpdateProductStatus = async (req, res) => {
  const { ids = [], status } = req.body;
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ message: "Select at least one product" });
  if (!["Active", "Inactive"].includes(status)) return res.status(400).json({ message: "Invalid product status" });
  await Product.updateMany({ _id: { $in: ids } }, { $set: { status } });
  res.json({ message: "Products updated", count: ids.length });
};

export const updateCustomerStatus = async (req, res) => {
  const { isBlocked, blockedReason = "", customerStatus } = req.body;
  const nextStatus = Boolean(isBlocked) ? "Blocked" : customerStatus || "Active";
  const customer = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $in: ["user", "customer"] } },
    {
      isBlocked: Boolean(isBlocked),
      blockedReason: Boolean(isBlocked) ? String(blockedReason || "Blocked by admin").trim() : "",
      customerStatus: nextStatus
    },
    { new: true, runValidators: true }
  ).select("-password -sessions");
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json(customer);
};

export const addCustomerNote = async (req, res) => {
  const note = String(req.body.note || "").trim();
  if (!note) return res.status(400).json({ message: "Note is required" });
  const customer = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $in: ["user", "customer"] } },
    { $push: { adminNotes: { $each: [{ note }], $position: 0 } } },
    { new: true, runValidators: true }
  ).select("-password -sessions");
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json(customer);
};

export const deleteCustomer = async (req, res) => {
  const hasOrders = await Order.exists({ customer: req.params.id });
  if (hasOrders) return res.status(400).json({ message: "Customers with orders cannot be deleted. Block or mark inactive instead." });
  const customer = await User.findOneAndDelete({ _id: req.params.id, role: { $in: ["user", "customer"] } });
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json({ message: "Customer deleted" });
};
