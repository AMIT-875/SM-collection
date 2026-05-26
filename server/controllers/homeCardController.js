import HomeCard from "../models/HomeCard.js";
import { deleteImage, uploadImage } from "../services/cloudinaryService.js";
import { isHomeCardPubliclyVisible, resolveEffectiveStatus } from "../utils/homeCardVisibility.js";
import { normalizeRedirectLink } from "../utils/linkValidation.js";

const toBoolean = (value) => value === true || value === "true" || value === "on";

const parseJSON = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const normalizeArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  return [String(value)].filter(Boolean);
};

const resolveLinkFromBody = (body, existing) => {
  const linkType = body.linkType || existing?.linkType || "custom";
  if (linkType === "category" && body.category) return `/products?category=${encodeURIComponent(body.category)}`;
  if (linkType === "product" && body.productId) return `/products/${body.productId}`;
  if (linkType === "collection" && body.collectionSlug) return `/products?collection=${encodeURIComponent(body.collectionSlug)}`;
  if (linkType === "offer" && body.link) return normalizeRedirectLink(body.link, "/products");
  return normalizeRedirectLink(body.link, existing?.link || "/products");
};

const inferStatus = (body, existing) => {
  if (body.status) return body.status;
  const now = new Date();
  const start = body.scheduleStart ? new Date(body.scheduleStart) : existing?.scheduleStart;
  const end = body.scheduleEnd ? new Date(body.scheduleEnd) : existing?.scheduleEnd;
  const publish = toBoolean(body.publish ?? body.isActive);
  if (start && start > now) return "scheduled";
  if (end && end < now) return "expired";
  if (publish) return "published";
  return existing?.status || "draft";
};

const payload = async (body, files = {}, existing = null) => {
  const imageFile = files.image?.[0];
  const mobileFile = files.mobileImage?.[0];
  const style = parseJSON(body.style, existing?.style || {});
  const focalPoint = parseJSON(body.focalPoint, existing?.focalPoint || { x: 50, y: 50 });
  const status = inferStatus(body, existing);
  const link = resolveLinkFromBody(body, existing);

  const next = {
    cardType: body.cardType || existing?.cardType || "category",
    title: body.title ?? existing?.title,
    subtitle: body.subtitle ?? existing?.subtitle ?? "",
    badge: body.badge ?? existing?.badge ?? "",
    buttonText: body.buttonText ?? existing?.buttonText ?? "Shop now",
    description: body.description ?? existing?.description ?? "",
    videoUrl: body.videoUrl ?? existing?.videoUrl ?? "",
    linkType: body.linkType || existing?.linkType || "custom",
    link,
    productId: body.productId ?? existing?.productId ?? "",
    category: body.category ?? existing?.category ?? "",
    collectionSlug: body.collectionSlug ?? existing?.collectionSlug ?? "",
    openInNewTab: body.openInNewTab !== undefined ? toBoolean(body.openInNewTab) : !!existing?.openInNewTab,
    trackingId: body.trackingId ?? existing?.trackingId ?? "",
    placement: body.placement || existing?.placement || "middle",
    status,
    scheduleStart: body.scheduleStart ? new Date(body.scheduleStart) : body.scheduleStart === "" ? null : existing?.scheduleStart ?? null,
    scheduleEnd: body.scheduleEnd ? new Date(body.scheduleEnd) : body.scheduleEnd === "" ? null : existing?.scheduleEnd ?? null,
    isActive: status === "published",
    sortOrder: Number(body.sortOrder ?? existing?.sortOrder ?? 0),
    style: {
      textAlign: style.textAlign || "left",
      overlayOpacity: Number(style.overlayOpacity ?? 55),
      cardHeight: style.cardHeight || "md",
      borderRadius: style.borderRadius || "md",
      buttonStyle: style.buttonStyle || "solid",
      gradientOverlay: style.gradientOverlay !== false
    },
    focalPoint: {
      x: Number(focalPoint.x ?? 50),
      y: Number(focalPoint.y ?? 50)
    }
  };

  if (imageFile) {
    next.image = await uploadImage(imageFile, "smcollection/home-cards");
    if (existing?.image) await deleteImage(existing.image);
  } else if (existing?.image) {
    next.image = existing.image;
  } else {
    next.image = "";
  }

  if (mobileFile) {
    next.mobileImage = await uploadImage(mobileFile, "smcollection/home-cards/mobile");
    if (existing?.mobileImage) await deleteImage(existing.mobileImage);
  } else {
    next.mobileImage = existing?.mobileImage || "";
  }

  const secondaryFile = files.secondaryImage?.[0];
  if (secondaryFile) {
    next.secondaryImage = await uploadImage(secondaryFile, "smcollection/home-cards");
    if (existing?.secondaryImage) await deleteImage(existing.secondaryImage);
  } else {
    next.secondaryImage = existing?.secondaryImage || "";
  }

  const slidesMeta = parseJSON(body.slidesMeta, null);
  const slideImages = files.slide_images || [];
  if (Array.isArray(slidesMeta)) {
    let fileIndex = 0;
    const structuredSlides = [];
    for (const item of slidesMeta) {
      const count = Number(item.fileCount || 0);
      const newFiles = slideImages.slice(fileIndex, fileIndex + count);
      fileIndex += count;
      const uploaded = await Promise.all(newFiles.map((file) => uploadImage(file, "smcollection/home-cards/slides")));
      const image = [...normalizeArray(item.existingImages), ...uploaded].filter(Boolean)[0] || "";
      if (!image && !item.title) continue;
      structuredSlides.push({
        title: String(item.title || "").trim(),
        subtitle: String(item.subtitle || "").trim(),
        buttonText: String(item.buttonText || "").trim(),
        link: normalizeRedirectLink(item.link || link, link),
        image: image || next.image,
        mobileImage: item.mobileImage || ""
      });
    }
    if (structuredSlides.length) {
      next.slides = structuredSlides;
      if (!next.image && structuredSlides[0]?.image) next.image = structuredSlides[0].image;
    } else if (existing?.slides?.length) {
      next.slides = existing.slides;
    } else {
      next.slides = [];
    }
  } else if (existing?.slides?.length) {
    next.slides = existing.slides;
  } else {
    next.slides = [];
  }

  if (!next.image) throw new Error("Desktop image is required");

  return next;
};

const serializeCard = (card) => {
  const doc = card.toObject ? card.toObject() : card;
  return {
    ...doc,
    effectiveStatus: resolveEffectiveStatus(doc),
    ctr: doc.analytics?.impressions ? ((doc.analytics.clicks / doc.analytics.impressions) * 100).toFixed(2) : "0.00"
  };
};

export const getHomeCards = async (req, res) => {
  try {
    const cards = await HomeCard.find({}).sort({ sortOrder: 1, createdAt: -1 });
    const visible = cards.filter((card) => isHomeCardPubliclyVisible(card)).map(serializeCard);
    res.json({ cards: visible });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllHomeCards = async (req, res) => {
  try {
    const cards = await HomeCard.find({}).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ cards: cards.map(serializeCard) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createHomeCard = async (req, res) => {
  try {
    if (!req.files?.image?.[0] && !req.file) {
      return res.status(400).json({ message: "Desktop image is required" });
    }
    const files = req.files || (req.file ? { image: [req.file] } : {});
    const card = await HomeCard.create(await payload(req.body, files));
    res.status(201).json(serializeCard(card));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateHomeCard = async (req, res) => {
  try {
    const card = await HomeCard.findById(req.params.id);
    if (!card) return res.status(404).json({ message: "Card not found" });
    const files = req.files || (req.file ? { image: [req.file] } : {});
    const next = await payload(req.body, files, card);
    Object.assign(card, next);
    await card.save();
    res.json(serializeCard(card));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteHomeCard = async (req, res) => {
  try {
    const card = await HomeCard.findById(req.params.id);
    if (!card) return res.status(404).json({ message: "Card not found" });
    if (card.image) await deleteImage(card.image);
    if (card.mobileImage) await deleteImage(card.mobileImage);
    await card.deleteOne();
    res.json({ message: "Card deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const reorderHomeCards = async (req, res) => {
  try {
    const order = Array.isArray(req.body.order) ? req.body.order : [];
    await Promise.all(
      order.map((item, index) =>
        HomeCard.findByIdAndUpdate(item.id || item._id, { sortOrder: item.sortOrder ?? index })
      )
    );
    const cards = await HomeCard.find({}).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ cards: cards.map(serializeCard) });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const bulkHomeCards = async (req, res) => {
  try {
    const { action, ids = [] } = req.body;
    if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ message: "Select at least one card" });

    if (action === "delete") {
      const cards = await HomeCard.find({ _id: { $in: ids } });
      await Promise.all(cards.map(async (card) => {
        if (card.image) await deleteImage(card.image);
        if (card.mobileImage) await deleteImage(card.mobileImage);
      }));
      await HomeCard.deleteMany({ _id: { $in: ids } });
    } else if (action === "activate") {
      await HomeCard.updateMany({ _id: { $in: ids } }, { status: "published", isActive: true });
    } else if (action === "hide") {
      await HomeCard.updateMany({ _id: { $in: ids } }, { status: "hidden", isActive: false });
    } else if (action === "duplicate") {
      const cards = await HomeCard.find({ _id: { $in: ids } });
      const maxOrder = await HomeCard.findOne({}).sort({ sortOrder: -1 }).select("sortOrder");
      let nextOrder = (maxOrder?.sortOrder || 0) + 1;
      for (const card of cards) {
        const copy = card.toObject();
        delete copy._id;
        delete copy.createdAt;
        delete copy.updatedAt;
        copy.title = `${copy.title} (Copy)`;
        copy.status = "draft";
        copy.isActive = false;
        copy.sortOrder = nextOrder++;
        copy.duplicatedFrom = card._id;
        copy.analytics = { impressions: 0, clicks: 0, conversions: 0 };
        await HomeCard.create(copy);
      }
    } else {
      return res.status(400).json({ message: "Unknown bulk action" });
    }

    const cards = await HomeCard.find({}).sort({ sortOrder: 1, createdAt: -1 });
    res.json({ cards: cards.map(serializeCard) });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const duplicateHomeCard = async (req, res) => {
  try {
    const card = await HomeCard.findById(req.params.id);
    if (!card) return res.status(404).json({ message: "Card not found" });
    const maxOrder = await HomeCard.findOne({}).sort({ sortOrder: -1 }).select("sortOrder");
    const copy = card.toObject();
    delete copy._id;
    delete copy.createdAt;
    delete copy.updatedAt;
    copy.title = `${copy.title} (Copy)`;
    copy.status = "draft";
    copy.isActive = false;
    copy.sortOrder = (maxOrder?.sortOrder || 0) + 1;
    copy.duplicatedFrom = card._id;
    copy.analytics = { impressions: 0, clicks: 0, conversions: 0 };
    const created = await HomeCard.create(copy);
    res.status(201).json(serializeCard(created));
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const trackHomeCardClick = async (req, res) => {
  try {
    await HomeCard.findByIdAndUpdate(req.params.id, { $inc: { "analytics.clicks": 1 } });
    res.json({ ok: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const trackHomeCardImpressions = async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    if (!ids.length) return res.json({ ok: true });
    await HomeCard.updateMany({ _id: { $in: ids } }, { $inc: { "analytics.impressions": 1 } });
    res.json({ ok: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
