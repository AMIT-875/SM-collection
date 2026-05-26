import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import path from "path";
import { Readable } from "stream";

const isConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET &&
    !process.env.CLOUDINARY_CLOUD_NAME.includes("your_") &&
    !process.env.CLOUDINARY_API_KEY.includes("your_") &&
    !process.env.CLOUDINARY_API_SECRET.includes("your_")
  );

const localUpload = async (file) => {
  const uploadsDir = path.join(process.cwd(), "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "-");
  const filename = `${Date.now()}-${safeName}`;
  await fs.writeFile(path.join(uploadsDir, filename), file.buffer);
  return `/uploads/${filename}`;
};

const configure = () => {
  if (!isConfigured()) throw new Error("Cloudinary credentials are not configured");
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
};

export const uploadImage = async (file, folder = "smcollection") => {
  if (!file) return "";
  if (!isConfigured()) return localUpload(file);
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "image" }, (error, result) => {
      if (error) return reject(new Error("Image upload failed. Please check Cloudinary credentials or try again."));
      resolve(result.secure_url);
    });
    Readable.from(file.buffer).on("error", () => reject(new Error("Image upload failed. Please try again."))).pipe(stream);
  });
};

export const deleteImage = async (imageUrl) => {
  if (!imageUrl || !isConfigured() || !imageUrl.includes("res.cloudinary.com")) return;
  configure();
  const marker = "/upload/";
  const index = imageUrl.indexOf(marker);
  if (index === -1) return;
  const path = imageUrl.slice(index + marker.length).replace(/^v\d+\//, "");
  const publicId = path.replace(/\.[a-zA-Z0-9]+$/, "");
  if (publicId) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error("Cloudinary delete failed:", error.message);
    }
  }
};
