import Product from "../models/Product.js";
import User from "../models/User.js";

const populateWishlist = async (userId) => {
  const user = await User.findById(userId).populate({
    path: "wishlist",
    match: { $or: [{ status: "Active" }, { status: { $exists: false } }, { status: "" }] }
  });
  return user?.wishlist || [];
};

export const getWishlist = async (req, res) => {
  try {
    const products = await populateWishlist(req.user._id);
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addWishlistItem = async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { wishlist: product._id } });
    const products = await populateWishlist(req.user._id);
    res.status(201).json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const removeWishlistItem = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { $pull: { wishlist: req.params.productId } });
    const products = await populateWishlist(req.user._id);
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
