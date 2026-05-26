import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import ListingField from "./ListingField";
import ProductPreviewPanel from "./ProductPreviewPanel";
import { imageUrl } from "../../../utils/axios";
import {
  buildFormData,
  calcDiscountPercent,
  createImageEntry,
  DRAFT_KEY,
  emptyForm,
  formFromProduct,
  LISTING_STEPS,
  previewProduct,
  revokeImagePreviews,
  splitList,
  validateStep
} from "./productListingUtils";

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const CATEGORIES = ["Clothes", "Shoes", "Jewelry"];
const COLLECTIONS = ["Everyday", "Festive", "Wedding", "Casual", "Premium", "New Arrivals"];
const GENDERS = ["Women", "Men", "Unisex", "Kids"];

const ProductListingForm = ({ onSubmit, button = "Publish Product", initial, productId }) => {
  const [form, setForm] = useState(() => (initial ? formFromProduct(initial) : { ...emptyForm }));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [draftSaved, setDraftSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const dragItem = useRef(null);
  const isEdit = Boolean(productId);

  const currentStep = LISTING_STEPS[step];
  const preview = useMemo(() => previewProduct(form), [form]);

  const patch = useCallback((updates) => {
    setForm((prev) => ({ ...prev, ...updates }));
    setDraftSaved(false);
  }, []);

  const patchField = (name, value) => patch({ [name]: value });

  useEffect(() => {
    if (isEdit || !form.product_name) return undefined;
    const timer = window.setTimeout(() => {
      try {
        const payload = { ...form, images: [], colors: form.colors?.map((c) => ({ ...c, images: [] })) };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
        setDraftSaved(true);
      } catch {
        /* ignore quota */
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [form, isEdit]);

  useEffect(() => {
    if (isEdit) return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved && !initial) {
        const parsed = JSON.parse(saved);
        if (parsed?.product_name) setForm((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      /* ignore */
    }
  }, [initial, isEdit]);

  useEffect(() => {
    if (initial) setForm(formFromProduct(initial));
  }, [initial]);

  useEffect(() => () => {
    revokeImagePreviews(form.images);
    form.colors?.forEach((c) => revokeImagePreviews(c.images));
  }, []);

  const runValidation = (stepId = currentStep.id) => {
    const nextErrors = validateStep(stepId, form, { isEdit });
    setErrors(nextErrors);
    return !Object.keys(nextErrors).length;
  };

  const goNext = () => {
    if (!runValidation()) return;
    setStep((value) => Math.min(value + 1, LISTING_STEPS.length - 1));
  };

  const goBack = () => setStep((value) => Math.max(value - 1, 0));

  const handleFiles = async (files, { colorId } = {}) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setUploading(true);
    try {
      if (colorId) {
        const entries = await Promise.all(list.map((file) => createImageEntry(file)));
        setForm((prev) => ({
          ...prev,
          colors: prev.colors.map((color) => color.id === colorId
            ? { ...color, images: [...(color.images || []), ...entries] }
            : color)
        }));
      } else {
        const entries = await Promise.all(list.map((file, index) => createImageEntry(file, { isMain: !form.images?.length && index === 0 })));
        setForm((prev) => ({
          ...prev,
          images: [...(prev.images || []), ...entries].map((img, index) => ({ ...img, isMain: index === 0 ? true : img.isMain && entries.every((e) => e.id !== img.id) ? false : img.isMain }))
        }));
      }
    } finally {
      setUploading(false);
    }
  };

  const setMainImage = (id) => {
    setForm((prev) => ({
      ...prev,
      images: (prev.images || []).map((img) => ({ ...img, isMain: img.id === id }))
    }));
  };

  const removeImage = (id) => {
    setForm((prev) => {
      const next = (prev.images || []).filter((img) => {
        if (img.id === id && img.preview?.startsWith("blob:")) URL.revokeObjectURL(img.preview);
        return img.id !== id;
      });
      if (!next.some((img) => img.isMain) && next[0]) next[0].isMain = true;
      return { ...prev, images: next };
    });
  };

  const reorderImages = (from, to) => {
    if (from === to) return;
    setForm((prev) => {
      const items = [...(prev.images || [])];
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      return { ...prev, images: items };
    });
  };

  const addVariantGroup = () => {
    setForm((prev) => ({
      ...prev,
      variantGroups: [...(prev.variantGroups || []), { id: uid(), name: "", values: [{ id: uid(), label: "", sku: "", stock: "0", priceAdjustment: "0" }] }]
    }));
  };

  const addColor = () => {
    setForm((prev) => ({
      ...prev,
      colors: [...(prev.colors || []), { id: uid(), name: "", hex: "#111111", stock: "0", price: "", images: [], existingImages: [] }]
    }));
  };

  const discountPct = calcDiscountPercent(form.price, form.discount_price);

  const handleSubmit = async () => {
    if (!runValidation("review")) return;
    setSubmitting(true);
    try {
      const data = buildFormData(form, { productId });
      await onSubmit(data);
      if (!isEdit) localStorage.removeItem(DRAFT_KEY);
    } finally {
      setSubmitting(false);
    }
  };

  const renderBasic = () => (
    <div className="admin-listing-grid">
      <ListingField label="Product name" required error={errors.product_name} className="md:col-span-2">
        <input className={`admin-input ${errors.product_name ? "is-error" : ""}`} value={form.product_name} onChange={(e) => patchField("product_name", e.target.value)} placeholder="e.g. Silk Embroidered Kurta" />
      </ListingField>
      <ListingField label="Category" required error={errors.category}>
        <select className="admin-select" value={form.category} onChange={(e) => patch({ category: e.target.value, gstRate: "" })}>
          {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </ListingField>
      <ListingField label="Subcategory" tip="Helps filters and collections">
        <input className="admin-input" value={form.sub_category} onChange={(e) => patchField("sub_category", e.target.value)} placeholder="Kurta, Sneakers, Earrings..." />
      </ListingField>
      <ListingField label="Brand">
        <input className="admin-input" value={form.brand} onChange={(e) => patchField("brand", e.target.value)} />
      </ListingField>
      <ListingField label="Collection">
        <select className="admin-select" value={form.collection} onChange={(e) => patchField("collection", e.target.value)}>
          <option value="">Select collection</option>
          {COLLECTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </ListingField>
      <ListingField label="Gender">
        <select className="admin-select" value={form.gender} onChange={(e) => patchField("gender", e.target.value)}>
          <option value="">Not specified</option>
          {GENDERS.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </ListingField>
      <ListingField label="Short description" className="md:col-span-2" tip="Shown on product cards">
        <textarea className="admin-textarea" rows={2} value={form.short_description} onChange={(e) => patchField("short_description", e.target.value)} placeholder="One-line highlight for listings" />
      </ListingField>
      <ListingField label="Full description" required error={errors.description} className="md:col-span-2">
        <textarea className={`admin-textarea ${errors.description ? "is-error" : ""}`} rows={5} value={form.description} onChange={(e) => patchField("description", e.target.value)} placeholder="Detailed product story, fit, and features" />
      </ListingField>
      <ListingField label="Material"><input className="admin-input" value={form.material} onChange={(e) => patchField("material", e.target.value)} /></ListingField>
      <ListingField label="Fabric"><input className="admin-input" value={form.fabric} onChange={(e) => patchField("fabric", e.target.value)} /></ListingField>
      <ListingField label="Care instructions" className="md:col-span-2"><textarea className="admin-textarea" rows={2} value={form.care_instructions} onChange={(e) => patchField("care_instructions", e.target.value)} /></ListingField>
      <ListingField label="Occasion"><input className="admin-input" value={form.occasion} onChange={(e) => patchField("occasion", e.target.value)} placeholder="Wedding, Casual, Office..." /></ListingField>
      {form.category === "Shoes" && <ListingField label="Sole type"><input className="admin-input" value={form.sole_type} onChange={(e) => patchField("sole_type", e.target.value)} /></ListingField>}
      {form.category === "Jewelry" && (
        <>
          <ListingField label="Jewelry type"><input className="admin-input" value={form.jewelry_type} onChange={(e) => patchField("jewelry_type", e.target.value)} /></ListingField>
          <ListingField label="Jewelry for">
            <select className="admin-select" value={form.jewelryFor} onChange={(e) => patchField("jewelryFor", e.target.value)}>
              <option value="">Select</option>
              {["Ears", "Nose", "Neck", "Fingers", "Waist", "Legs"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </ListingField>
          <ListingField label="Weight"><input className="admin-input" value={form.weight} onChange={(e) => patchField("weight", e.target.value)} /></ListingField>
        </>
      )}
      <div className="admin-listing-toggles md:col-span-2">
        <label><input type="checkbox" checked={form.is_featured} onChange={(e) => patchField("is_featured", e.target.checked)} /> Featured</label>
        <label><input type="checkbox" checked={form.is_bestseller} onChange={(e) => patchField("is_bestseller", e.target.checked)} /> Bestseller</label>
        <label><input type="checkbox" checked={form.is_trending} onChange={(e) => patchField("is_trending", e.target.checked)} /> New arrival</label>
      </div>
    </div>
  );

  const renderImages = () => (
    <>
      <div
        className={`admin-listing-dropzone ${errors.images ? "is-error" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
      >
        {uploading ? <Loader2 className="animate-spin text-[var(--admin-gold)]" size={28} /> : <Upload size={28} className="text-[var(--admin-gold)]" />}
        <p className="mt-3 font-bold">Drag & drop images here</p>
        <p className="admin-muted text-sm">JPG, PNG, WEBP — auto-compressed on upload</p>
        <label className="admin-btn-secondary mt-4 cursor-pointer">
          <ImagePlus size={16} /> Browse files
          <input type="file" accept="image/*" multiple hidden onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
        </label>
      </div>
      {errors.images && <p className="admin-listing-error mt-2">{errors.images}</p>}
      <div className="admin-listing-gallery">
        {(form.images || []).map((img, index) => (
          <div
            key={img.id}
            className={`admin-listing-gallery__item ${img.isMain ? "is-main" : ""}`}
            draggable
            onDragStart={() => { dragItem.current = index; }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { reorderImages(dragItem.current, index); dragItem.current = null; }}
          >
            <img src={img.preview} alt="" loading="lazy" />
            <div className="admin-listing-gallery__actions">
              <button type="button" onClick={() => setMainImage(img.id)}>{img.isMain ? "Main" : "Set main"}</button>
              <button type="button" className="is-danger" onClick={() => removeImage(img.id)}><Trash2 size={12} /></button>
            </div>
            <span className="absolute left-2 top-2 rounded bg-black/50 p-1 text-white"><GripVertical size={12} /></span>
          </div>
        ))}
      </div>
    </>
  );

  const renderVariants = () => (
    <>
      <p className="admin-muted mb-4 text-sm">Add variant groups like Size, Fabric, Fit, Sleeve type. Each value can have its own SKU, stock, and price adjustment.</p>
      {(form.variantGroups || []).map((group, groupIndex) => (
        <div key={group.id} className="admin-listing-variant-group">
          <div className="admin-listing-variant-group__head">
            <input
              className="admin-input"
              value={group.name}
              onChange={(e) => {
                const variantGroups = [...form.variantGroups];
                variantGroups[groupIndex] = { ...group, name: e.target.value };
                patch({ variantGroups });
              }}
              placeholder="Variant name (Size, Fabric...)"
            />
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => patch({ variantGroups: form.variantGroups.filter((g) => g.id !== group.id) })}
              aria-label="Remove group"
            >
              <Trash2 size={16} />
            </button>
          </div>
          {(group.values || []).map((value, valueIndex) => (
            <div key={value.id} className="admin-listing-variant-value">
              <input
                className="admin-input"
                value={value.label}
                placeholder="Value (S, M, Cotton...)"
                onChange={(e) => {
                  const variantGroups = [...form.variantGroups];
                  const values = [...group.values];
                  values[valueIndex] = { ...value, label: e.target.value };
                  variantGroups[groupIndex] = { ...group, values };
                  patch({ variantGroups });
                }}
              />
              <input
                className="admin-input"
                value={value.sku}
                placeholder="SKU"
                onChange={(e) => {
                  const variantGroups = [...form.variantGroups];
                  const values = [...group.values];
                  values[valueIndex] = { ...value, sku: e.target.value };
                  variantGroups[groupIndex] = { ...group, values };
                  patch({ variantGroups });
                }}
              />
              <input
                className="admin-input"
                type="number"
                min="0"
                value={value.stock}
                placeholder="Stock"
                onChange={(e) => {
                  const variantGroups = [...form.variantGroups];
                  const values = [...group.values];
                  values[valueIndex] = { ...value, stock: e.target.value };
                  variantGroups[groupIndex] = { ...group, values };
                  patch({ variantGroups });
                }}
              />
              <input
                className="admin-input"
                type="number"
                value={value.priceAdjustment}
                placeholder="Price +/-"
                onChange={(e) => {
                  const variantGroups = [...form.variantGroups];
                  const values = [...group.values];
                  values[valueIndex] = { ...value, priceAdjustment: e.target.value };
                  variantGroups[groupIndex] = { ...group, values };
                  patch({ variantGroups });
                }}
              />
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => {
                  const variantGroups = [...form.variantGroups];
                  variantGroups[groupIndex] = { ...group, values: group.values.filter((v) => v.id !== value.id) };
                  patch({ variantGroups });
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="admin-btn-secondary mt-2"
            onClick={() => {
              const variantGroups = [...form.variantGroups];
              variantGroups[groupIndex] = { ...group, values: [...group.values, { id: uid(), label: "", sku: "", stock: "0", priceAdjustment: "0" }] };
              patch({ variantGroups });
            }}
          >
            <Plus size={14} /> Add value
          </button>
        </div>
      ))}
      <button type="button" className="admin-btn-secondary" onClick={addVariantGroup}><Plus size={16} /> Add variant group</button>
      <ListingField label="Legacy sizes (comma separated)" className="mt-4" tip="Also synced from variant groups">
        <input className="admin-input" value={form.size} onChange={(e) => patchField("size", e.target.value)} placeholder="S, M, L, XL" />
      </ListingField>
      {form.category === "Shoes" && (
        <ListingField label="Shoe sizes" className="mt-3">
          <input className="admin-input" value={form.shoe_size} onChange={(e) => patchField("shoe_size", e.target.value)} placeholder="6, 7, 8, 9" />
        </ListingField>
      )}
    </>
  );

  const renderColors = () => (
    <>
      <p className="admin-muted mb-4 text-sm">Each color can have dedicated images and stock. Optional per-color sale price.</p>
      {(form.colors || []).map((color, index) => (
        <div key={color.id} className="admin-listing-color-row">
          <input
            type="color"
            className="admin-listing-color-swatch"
            value={color.hex}
            onChange={(e) => {
              const colors = [...form.colors];
              colors[index] = { ...color, hex: e.target.value };
              patch({ colors });
            }}
            title="Pick swatch"
          />
          <input
            className="admin-input"
            value={color.name}
            placeholder="Color name"
            onChange={(e) => {
              const colors = [...form.colors];
              colors[index] = { ...color, name: e.target.value };
              patch({ colors });
            }}
          />
          <input
            className="admin-input"
            type="number"
            min="0"
            value={color.stock}
            placeholder="Stock"
            onChange={(e) => {
              const colors = [...form.colors];
              colors[index] = { ...color, stock: e.target.value };
              patch({ colors });
            }}
          />
          <input
            className="admin-input"
            type="number"
            min="0"
            value={color.price}
            placeholder="Sale price (opt.)"
            onChange={(e) => {
              const colors = [...form.colors];
              colors[index] = { ...color, price: e.target.value };
              patch({ colors });
            }}
          />
          <label className="admin-btn-secondary cursor-pointer whitespace-nowrap">
            <ImagePlus size={14} /> Images
            <input type="file" accept="image/*" multiple hidden onChange={(e) => { handleFiles(e.target.files, { colorId: color.id }); e.target.value = ""; }} />
          </label>
          <button type="button" className="admin-icon-btn" onClick={() => patch({ colors: form.colors.filter((c) => c.id !== color.id) })}><Trash2 size={16} /></button>
          {(color.existingImages?.length > 0 || color.images?.length > 0) && (
            <div className="col-span-full admin-listing-gallery mt-2">
              {color.existingImages?.map((src, i) => (
                <div key={`ex-${i}`} className="admin-listing-gallery__item"><img src={imageUrl(src)} alt="" loading="lazy" /></div>
              ))}
              {color.images?.map((img) => (
                <div key={img.id} className="admin-listing-gallery__item"><img src={img.preview} alt="" loading="lazy" /></div>
              ))}
            </div>
          )}
        </div>
      ))}
      <button type="button" className="admin-btn-secondary" onClick={addColor}><Plus size={16} /> Add color</button>
    </>
  );

  const renderPricing = () => (
    <div className="admin-listing-grid">
      <ListingField label="MRP (Rs.)" required error={errors.price}>
        <input type="number" min="0" className={`admin-input ${errors.price ? "is-error" : ""}`} value={form.price} onChange={(e) => patchField("price", e.target.value)} />
      </ListingField>
      <ListingField label="Sale price (Rs.)" required error={errors.discount_price}>
        <input
          type="number"
          min="0"
          className={`admin-input ${errors.discount_price ? "is-error" : ""}`}
          value={form.discount_price}
          onChange={(e) => patchField("discount_price", e.target.value)}
        />
      </ListingField>
      <ListingField label="Discount %" tip="Auto-calculated from MRP and sale price">
        <input className="admin-input" value={discountPct} readOnly />
      </ListingField>
      <ListingField label="GST %" tip="Leave blank for category default">
        <input type="number" min="0" className="admin-input" value={form.gstRate} onChange={(e) => patchField("gstRate", e.target.value)} placeholder="Auto" />
      </ListingField>
      <ListingField label="Shipping charges note">
        <input className="admin-input" value={form.shippingCharges} onChange={(e) => patchField("shippingCharges", e.target.value)} placeholder="Free above Rs. 999" />
      </ListingField>
    </div>
  );

  const renderInventory = () => (
    <div className="admin-listing-grid">
      <ListingField label="SKU"><input className="admin-input" value={form.sku} onChange={(e) => patchField("sku", e.target.value)} /></ListingField>
      <ListingField label="Barcode"><input className="admin-input" value={form.barcode} onChange={(e) => patchField("barcode", e.target.value)} /></ListingField>
      <ListingField label="Stock quantity" required error={errors.stock_quantity}>
        <input type="number" min="0" className={`admin-input ${errors.stock_quantity ? "is-error" : ""}`} value={form.stock_quantity} onChange={(e) => patchField("stock_quantity", e.target.value)} />
      </ListingField>
      <ListingField label="Low stock warning" tip="Alert threshold for ops">
        <input type="number" min="0" className="admin-input" value={form.lowStockWarning} onChange={(e) => patchField("lowStockWarning", e.target.value)} />
      </ListingField>
      <ListingField label="Availability">
        <select className="admin-select" value={form.status} onChange={(e) => patchField("status", e.target.value)}>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </ListingField>
      <ListingField label="Publication">
        <select className="admin-select" value={form.publicationStatus} onChange={(e) => patchField("publicationStatus", e.target.value)}>
          <option value="Published">Published</option>
          <option value="Draft">Draft</option>
        </select>
      </ListingField>
      <ListingField label="Visibility">
        <select className="admin-select" value={form.visibility} onChange={(e) => patchField("visibility", e.target.value)}>
          <option value="Public">Public</option>
          <option value="Hidden">Hidden</option>
        </select>
      </ListingField>
    </div>
  );

  const renderSeo = () => (
    <div className="admin-listing-grid">
      <ListingField label="SEO title" className="md:col-span-2"><input className="admin-input" value={form.seoTitle} onChange={(e) => patchField("seoTitle", e.target.value)} /></ListingField>
      <ListingField label="SEO description" className="md:col-span-2"><textarea className="admin-textarea" rows={3} value={form.seoDescription} onChange={(e) => patchField("seoDescription", e.target.value)} /></ListingField>
      <ListingField label="Tags" tip="Comma separated"><input className="admin-input" value={form.tags} onChange={(e) => patchField("tags", e.target.value)} /></ListingField>
      <ListingField label="Meta keywords"><input className="admin-input" value={form.metaKeywords} onChange={(e) => patchField("metaKeywords", e.target.value)} /></ListingField>
      <ListingField label="Bullet points" className="md:col-span-2"><textarea className="admin-textarea" rows={3} value={form.bullet_points} onChange={(e) => patchField("bullet_points", e.target.value)} placeholder="One point per line" /></ListingField>
      <ListingField label="Highlights" className="md:col-span-2"><textarea className="admin-textarea" rows={3} value={form.highlights} onChange={(e) => patchField("highlights", e.target.value)} /></ListingField>
      <ListingField label="Specifications" className="md:col-span-2" tip="Format: Name: Value"><textarea className="admin-textarea" rows={3} value={form.specifications} onChange={(e) => patchField("specifications", e.target.value)} /></ListingField>
    </div>
  );

  const renderShipping = () => (
    <div className="admin-listing-grid">
      <ListingField label="Shipping details" className="md:col-span-2"><textarea className="admin-textarea" rows={4} value={form.shippingDetails} onChange={(e) => patchField("shippingDetails", e.target.value)} placeholder="Delivery timeline, courier partners..." /></ListingField>
      <ListingField label="Return policy" className="md:col-span-2"><textarea className="admin-textarea" rows={4} value={form.returnPolicy} onChange={(e) => patchField("returnPolicy", e.target.value)} /></ListingField>
    </div>
  );

  const renderReview = () => (
    <div className="admin-listing-review__card">
      <h3 className="text-xl font-extrabold">{form.product_name || "Untitled product"}</h3>
      <p className="admin-muted mt-1">{form.category} · {form.sub_category || "No subcategory"}</p>
      <dl className="admin-listing-review__meta">
        <div><dt>MRP</dt><dd>Rs. {Number(form.price || 0).toLocaleString("en-IN")}</dd></div>
        <div><dt>Sale</dt><dd>Rs. {Number(form.discount_price || 0).toLocaleString("en-IN")}</dd></div>
        <div><dt>Discount</dt><dd>{discountPct}%</dd></div>
        <div><dt>Stock</dt><dd>{form.stock_quantity}</dd></div>
        <div><dt>Images</dt><dd>{form.images?.length || 0}</dd></div>
        <div><dt>Colors</dt><dd>{form.colors?.filter((c) => c.name).length || 0}</dd></div>
        <div><dt>Variants</dt><dd>{flattenVariantCount(form)}</dd></div>
        <div><dt>Status</dt><dd>{form.publicationStatus} / {form.status}</dd></div>
      </dl>
      <p className="admin-muted mt-4 text-sm">{form.description?.slice(0, 240)}{(form.description?.length || 0) > 240 ? "…" : ""}</p>
    </div>
  );

  const stepContent = {
    basic: renderBasic,
    images: renderImages,
    variants: renderVariants,
    colors: renderColors,
    pricing: renderPricing,
    inventory: renderInventory,
    seo: renderSeo,
    shipping: renderShipping,
    review: renderReview
  };

  return (
    <div className="admin-listing">
      <div className="admin-listing__layout">
        <div className="admin-listing__main">
          <nav className="admin-listing-steps" aria-label="Listing steps">
            {LISTING_STEPS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={`admin-listing-step ${index === step ? "is-active" : ""} ${index < step ? "is-done" : ""}`}
                onClick={() => {
                  if (index <= step || runValidation()) setStep(index);
                }}
              >
                <span className="admin-listing-step__index">{index < step ? "✓" : index + 1}</span>
                <span className="admin-listing-step__text">
                  <strong>{item.title}</strong>
                  <small>{item.hint}</small>
                </span>
              </button>
            ))}
          </nav>

          <section className="admin-listing-panel">
            <div className="admin-listing-panel__head">
              <div>
                <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.14em]">Step {step + 1} of {LISTING_STEPS.length}</p>
                <h2 className="text-2xl font-extrabold">{currentStep.title}</h2>
                <p className="admin-muted mt-1 text-sm">{currentStep.hint}</p>
              </div>
              {!isEdit && draftSaved && (
                <span className="admin-listing-draft-badge"><Save size={14} /> Draft saved</span>
              )}
            </div>

            {(stepContent[currentStep.id] || renderBasic)()}

            <footer className="admin-listing-panel__footer">
              <button type="button" className="admin-btn-secondary" disabled={step === 0} onClick={goBack}>
                <ChevronLeft size={16} /> Back
              </button>
              {step < LISTING_STEPS.length - 1 ? (
                <button type="button" className="admin-btn-primary" onClick={goNext}>
                  Continue <ChevronRight size={16} />
                </button>
              ) : (
                <button type="button" className="admin-btn-primary" disabled={submitting} onClick={handleSubmit}>
                  {submitting ? <Loader2 className="animate-spin" size={16} /> : null}
                  {button}
                </button>
              )}
            </footer>
          </section>
        </div>

        <ProductPreviewPanel product={preview} />
      </div>
    </div>
  );
};

const flattenVariantCount = (form) => (form.variantGroups || []).reduce((sum, group) => sum + (group.values?.filter((v) => v.label)?.length || 0), 0);

export default ProductListingForm;
