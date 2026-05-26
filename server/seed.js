import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Order from "./models/Order.js";
import Product from "./models/Product.js";
import User from "./models/User.js";
import { getDefaultGstRate } from "./utils/gst.js";

dotenv.config({ path: "../.env" });

const fallbackImages = {
  Clothes: [
    "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85"
  ],
  Shoes: [
    "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=900&q=85"
  ],
  Jewelry: [
    "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1506630448388-4e683c67ddb0?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=900&q=85",
    "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85"
  ]
};
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const base = [
  ["Banarasi Silk Kurta", "Clothes", "Kurta", 1999, 1499, "Rich festive kurta with woven motifs and an elegant straight fit.", ["S", "M", "L", "XL"], ["Navy", "Gold"], "Silk Blend", "Silk", "", "", "", "", "Festive", "Dry clean only", true, true, 4.8, 42],
  ["Kanjivaram Saree", "Clothes", "Saree", 2999, 2499, "Traditional saree with zari border for weddings and celebrations.", ["Free Size"], ["Maroon", "Gold"], "Silk", "Kanjivaram Silk", "", "", "", "", "Wedding", "Dry clean and store folded", true, false, 4.7, 36],
  ["Floral Summer Dress", "Clothes", "Dress", 1299, 899, "Lightweight floral dress made for brunch days and vacation evenings.", ["S", "M", "L"], ["Pink", "White"], "Cotton", "Cotton", "", "", "", "", "Casual", "Machine wash cold", false, true, 4.5, 28],
  ["Classic Cotton T-Shirt", "Clothes", "T-Shirt", 699, 499, "Soft everyday tee with a clean crew neck and breathable cotton feel.", ["S", "M", "L", "XL"], ["Black", "White"], "Cotton", "Combed Cotton", "", "", "", "", "Daily Wear", "Machine wash inside out", false, false, 4.3, 19],
  ["Embroidered Lehenga Set", "Clothes", "Lehenga", 2999, 2799, "Statement lehenga set with delicate embroidery and comfortable lining.", ["S", "M", "L"], ["Emerald", "Gold"], "Georgette", "Georgette", "", "", "", "", "Party", "Dry clean recommended", true, true, 4.9, 51],
  ["Urban White Sneakers", "Shoes", "Sneakers", 2499, 1899, "Minimal white sneakers with cushioned comfort for all-day wear.", [], ["White"], "PU Leather", "", ["6", "7", "8", "9", "10"], "Rubber", "", "", "Casual", "Wipe with damp cloth", true, true, 4.6, 45],
  ["Golden Block Heels", "Shoes", "Heels", 1999, 1499, "Comfortable party heels with a stable block heel and metallic finish.", [], ["Gold"], "Synthetic", "", ["5", "6", "7", "8"], "TPR", "", "", "Party", "Keep away from water", false, true, 4.4, 31],
  ["Kolhapuri Sandals", "Shoes", "Sandals", 999, 799, "Ethnic open sandals with handcrafted appeal and flexible sole.", [], ["Tan"], "Leatherette", "", ["5", "6", "7", "8", "9"], "Anti-skid", "", "", "Ethnic", "Brush gently after use", false, false, 4.2, 17],
  ["Smart Brown Loafers", "Shoes", "Loafers", 2299, 1699, "Polished loafers for office outfits and smart casual looks.", [], ["Brown"], "Suede", "", ["7", "8", "9", "10"], "Rubber", "", "", "Formal", "Use suede brush", true, false, 4.5, 24],
  ["Chelsea Ankle Boots", "Shoes", "Boots", 3999, 3299, "Sleek ankle boots with elastic side panels and durable outsole.", [], ["Black"], "Vegan Leather", "", ["6", "7", "8", "9"], "Chunky Rubber", "", "", "Winter", "Clean with soft cloth", false, true, 4.7, 39],
  ["Kundan Choker Necklace", "Jewelry", "Necklace", 1999, 1599, "Regal kundan choker that finishes festive and bridal looks beautifully.", ["Free Size"], ["Gold"], "Alloy", "", "", "", "Necklace", "Neck", "85 g", "Wedding", "Store in jewelry pouch", true, true, 4.8, 58],
  ["Pearl Drop Earrings", "Jewelry", "Earrings", 899, 599, "Elegant pearl drops with a refined glow for day or evening styling.", ["Free Size"], ["Pearl"], "Alloy Pearl", "", "", "", "Earrings", "Ears", "18 g", "Party", "Avoid perfume contact", false, true, 4.5, 33],
  ["Gold Plated Bracelet", "Jewelry", "Bracelet", 1299, 899, "Slim bracelet with gold plating and a clean clasp finish.", ["Free Size"], ["Gold"], "Stainless Steel", "", "", "", "Bracelet", "Waist", "22 g", "Everyday", "Keep dry", false, false, 4.4, 21],
  ["Adjustable Cocktail Ring", "Jewelry", "Ring", 799, 499, "Sparkling adjustable ring designed to lift simple outfits instantly.", ["Adjustable"], ["Rose Gold"], "Alloy Stone", "", "", "", "Ring", "Fingers", "12 g", "Party", "Wipe after use", true, false, 4.3, 18],
  ["Silver Charm Anklet", "Jewelry", "Anklet", 599, 299, "Delicate silver-toned anklet with tiny charms and adjustable chain.", ["Free Size"], ["Silver"], "Oxidized Alloy", "", "", "", "Anklet", "Legs", "16 g", "Casual", "Store separately", false, true, 4.2, 27]
];

const products = base.map((p, index) => {
  const images = fallbackImages[p[1]];
  const offset = index % images.length;
  return ({
  product_name: p[0],
  slug: slug(p[0]),
  category: p[1],
  sub_category: p[2],
  price: p[3],
  discount_price: p[4],
  gstRate: getDefaultGstRate(p[1], p[4]),
  stock_quantity: p[0].includes("Anklet") ? 3 : 8 + Math.floor(Math.random() * 24),
  description: p[5],
  size: p[6],
  color: p[7],
  material: p[8],
  fabric: p[9],
  shoe_size: p[10],
  sole_type: p[11],
  jewelry_type: p[12],
  jewelryFor: p[1] === "Jewelry" ? p[13] || "" : "",
  weight: p[1] === "Jewelry" ? p[14] : p[13],
  occasion: p[1] === "Jewelry" ? p[15] : p[14],
  care_instructions: p[1] === "Jewelry" ? p[16] : p[15],
  is_featured: p[1] === "Jewelry" ? p[17] : p[16],
  is_bestseller: p[1] === "Jewelry" ? p[18] : p[17],
  rating: p[1] === "Jewelry" ? p[19] : p[18],
  num_reviews: p[1] === "Jewelry" ? p[20] : p[19],
  main_image: images[offset],
  gallery_images: [images[(offset + 1) % images.length], images[(offset + 2) % images.length], images[(offset + 3) % images.length], images[offset]]
  });
});

const seed = async () => {
  await connectDB();
  await Promise.all([Order.deleteMany(), Product.deleteMany(), User.deleteMany()]);
  await User.create({
    name: "SM Collections Admin",
    email: "admin@smcollection.com",
    phone: "910000000000",
    password: "admin123",
    role: "admin"
  });
  await Product.insertMany(products);
  console.log("Seed completed: admin user and 15 products inserted");
  await mongoose.connection.close();
};

seed().catch(async (error) => {
  console.error(error);
  await mongoose.connection.close();
  process.exit(1);
});
