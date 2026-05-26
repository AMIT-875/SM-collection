import { Monitor, Smartphone } from "lucide-react";
import { useState } from "react";
import { rupee } from "../../ProductCard";
import { imageUrl } from "../../../utils/axios";
import { calcDiscountPercent } from "./productListingUtils";

const ProductPreviewPanel = ({ product }) => {
  const [mode, setMode] = useState("desktop");
  const discount = calcDiscountPercent(product.price, product.discount_price);
  const showSale = discount > 0;

  return (
    <aside className="admin-product-preview-panel">
      <div className="admin-product-preview-panel__head">
        <div>
          <p className="admin-muted text-xs font-extrabold uppercase tracking-[0.14em]">Live preview</p>
          <h3 className="text-lg font-extrabold">Storefront card</h3>
        </div>
        <div className="admin-product-preview-toggle">
          <button type="button" className={mode === "desktop" ? "is-active" : ""} onClick={() => setMode("desktop")} aria-label="Desktop preview">
            <Monitor size={16} />
          </button>
          <button type="button" className={mode === "mobile" ? "is-active" : ""} onClick={() => setMode("mobile")} aria-label="Mobile preview">
            <Smartphone size={16} />
          </button>
        </div>
      </div>
      <div className="admin-product-preview-panel__stage">
        <article className={`admin-product-preview-card ${mode === "mobile" ? "is-mobile" : ""}`}>
          <div className="admin-product-preview-card__media">
            {product.main_image ? (
              <img src={product.main_image.startsWith("blob:") ? product.main_image : imageUrl(product.main_image)} alt="" loading="lazy" />
            ) : (
              <div className="grid h-full place-items-center text-xs text-neutral-400">Upload image</div>
            )}
            {product.is_trending && <span className="admin-product-preview-card__badge is-gold">New</span>}
            {showSale && <span className="admin-product-preview-card__badge">-{discount}%</span>}
          </div>
          <div className="admin-product-preview-card__body">
            <p className="admin-product-preview-card__category">{product.category || "Category"}</p>
            <h4>{product.product_name}</h4>
            {product.short_description && <p className="admin-product-preview-card__desc">{product.short_description}</p>}
            <div className="admin-product-preview-card__price">
              <strong>{rupee(product.discount_price)}</strong>
              {showSale && <span>{rupee(product.price)}</span>}
            </div>
          </div>
        </article>
      </div>
      <dl className="admin-product-preview-meta">
        <div><dt>Stock</dt><dd>{product.stock_quantity ?? 0}</dd></div>
        <div><dt>Colors</dt><dd>{product.colors?.length || 0}</dd></div>
        <div><dt>Featured</dt><dd>{product.is_featured ? "Yes" : "No"}</dd></div>
        <div><dt>Bestseller</dt><dd>{product.is_bestseller ? "Yes" : "No"}</dd></div>
      </dl>
    </aside>
  );
};

export default ProductPreviewPanel;
