import { ChevronDown, SlidersHorizontal, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import SEO from "../components/SEO";
import SmartSearch from "../components/SmartSearch";
import api, { getApiErrorMessage } from "../utils/axios";
import { cacheProducts, productKey, readCachedProducts, safeDebug, toProductArray } from "../utils/data";
import { displayCategory } from "../utils/labels";

const categories = [
  { label: "All Products", value: "" },
  { label: "Clothes", value: "Clothes" },
  { label: "Shoes", value: "Shoes" },
  { label: "Jewellery", value: "Jewelry" }
];

const sortOptions = [
  { label: "Latest", value: "latest" },
  { label: "Price: Low to High", value: "priceLow" },
  { label: "Price: High to Low", value: "priceHigh" },
  { label: "Popularity", value: "popularity" }
];

const discountOptions = [
  { label: "10%+", value: "10" },
  { label: "25%+", value: "25" },
  { label: "35%+", value: "35" },
  { label: "50%+", value: "50" },
  { label: "60%+", value: "60" },
  { label: "70%+", value: "70" }
];

const priceBuckets = {
  Clothes: [
    { label: "Up to Rs. 400", value: "0-400", min: 0, max: 400 },
    { label: "Over Rs. 400", value: "400-", min: 400, max: Infinity }
  ],
  Shoes: [
    { label: "Up to Rs. 900", value: "0-900", min: 0, max: 900 },
    { label: "Rs. 900 - Rs. 2,200", value: "900-2200", min: 900, max: 2200 },
    { label: "Rs. 2,200 - Rs. 6,300", value: "2200-6300", min: 2200, max: 6300 },
    { label: "Over Rs. 6,300", value: "6300-", min: 6300, max: Infinity }
  ],
  Jewelry: [
    { label: "Up to Rs. 900", value: "0-900", min: 0, max: 900 },
    { label: "Rs. 900 - Rs. 1,800", value: "900-1800", min: 900, max: 1800 },
    { label: "Rs. 1,800 - Rs. 3,300", value: "1800-3300", min: 1800, max: 3300 },
    { label: "Rs. 3,300 - Rs. 4,700", value: "3300-4700", min: 3300, max: 4700 },
    { label: "Over Rs. 4,700", value: "4700-", min: 4700, max: Infinity }
  ]
};

const defaultFilters = {
  category: "",
  search: "",
  sort: "latest",
  minPrice: 0,
  maxPrice: 10000,
  priceBuckets: [],
  discount: [],
  deals: [],
  arrivals: [],
  deliveryDay: [],
  freeShipping: false,
  rating4: false,
  payOnDelivery: false,
  includeOutOfStock: false,
  conditionNew: false,
  customizable: false
};

const arrayFromParam = (value) => String(value || "").split(",").map((item) => item.trim()).filter(Boolean);

const readFiltersFromParams = (params) => ({
  ...defaultFilters,
  category: params.get("category") || "",
  search: params.get("search") || "",
  sort: params.get("sort") || "latest",
  minPrice: Number(params.get("minPrice") || 0),
  maxPrice: Number(params.get("maxPrice") || 10000),
  priceBuckets: arrayFromParam(params.get("priceBuckets")),
  discount: arrayFromParam(params.get("discount")),
  deals: arrayFromParam(params.get("deals")),
  arrivals: arrayFromParam(params.get("arrivals")),
  deliveryDay: arrayFromParam(params.get("deliveryDay")),
  freeShipping: params.get("freeShipping") === "true",
  rating4: params.get("rating4") === "true",
  payOnDelivery: params.get("payOnDelivery") === "true",
  includeOutOfStock: params.get("includeOutOfStock") === "true",
  conditionNew: params.get("conditionNew") === "true",
  customizable: params.get("customizable") === "true"
});

const filtersToParams = (filters) => {
  const next = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    const defaultValue = defaultFilters[key];
    if (Array.isArray(value) && value.length) next.set(key, value.join(","));
    else if (typeof value === "boolean" && value !== defaultValue) next.set(key, String(value));
    else if (!Array.isArray(value) && typeof value !== "boolean" && String(value) !== String(defaultValue)) next.set(key, String(value));
  });
  return next;
};

const sameCategory = (left, right) => String(left || "").toLowerCase() === String(right || "").toLowerCase();
const productPrice = (product) => Number(product.discount_price || product.price || 0);
const discountPercent = (product) => {
  const mrp = Number(product.price || 0);
  const sale = Number(product.discount_price || mrp);
  return mrp > sale ? Math.round(((mrp - sale) / mrp) * 100) : 0;
};
const daysSince = (date) => {
  if (!date) return Infinity;
  return (Date.now() - new Date(date).getTime()) / (1000 * 60 * 60 * 24);
};

const getFilterConfig = (category) => {
  const activeCategory = category || "Clothes";
  const configs = [
    { type: "category", title: "Category" },
    ...(activeCategory === "Jewelry" ? [{ type: "checkboxes", key: "deliveryDay", title: "Delivery Day", options: [{ label: "Get It in 2 Days", value: "2days" }] }] : []),
    { type: "toggle", key: "freeShipping", title: "Eligible for Free Shipping", label: "Free Shipping" },
    { type: "range", title: "Price Range" },
    { type: "checkboxes", key: "priceBuckets", title: "Price Buckets", options: priceBuckets[activeCategory] || priceBuckets.Clothes },
    ...(activeCategory !== "Clothes" ? [{ type: "checkboxes", key: "deals", title: "Deals & Discounts", options: [{ label: "All Discounts", value: "all" }, { label: "Buy More, Save More", value: "buy-more" }, { label: "Coupons", value: "coupons" }, { label: "Today's Deals", value: "today" }] }] : []),
    { type: "toggle", key: "rating4", title: "Customer Review", label: "4 Stars & Up", icon: Star },
    { type: "checkboxes", key: "discount", title: "Discount", options: discountOptions },
    { type: "toggle", key: "payOnDelivery", title: "Pay On Delivery", label: "Eligible for Pay On Delivery" },
    { type: "checkboxes", key: "arrivals", title: "New Arrivals", options: [{ label: "Last 30 days", value: "30" }, { label: "Last 90 days", value: "90" }] },
    { type: "toggle", key: "includeOutOfStock", title: "Availability", label: "Include Out of Stock" },
    { type: "toggle", key: "conditionNew", title: "Item Condition", label: "New" },
    ...(activeCategory === "Jewelry" ? [{ type: "toggle", key: "customizable", title: "Customizable Products", label: "Customizable" }] : [])
  ];
  return configs;
};

const AccordionSection = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-neutral-200 py-4 last:border-b-0">
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold text-black">
        <span>{title}</span>
        <ChevronDown size={17} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
};

const Checkbox = ({ checked, onChange, label, icon: Icon }) => (
  <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 text-sm text-darkText transition hover:bg-softGray">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-neutral-300 accent-gold" />
    {Icon && <Icon size={14} className="fill-gold text-gold" />}
    <span>{label}</span>
  </label>
);

const FilterPanel = ({ filters, update, reset, mobile = false }) => {
  const config = getFilterConfig(filters.category);
  const setArrayValue = (key, value, checked) => {
    update(key, checked ? [...filters[key], value] : filters[key].filter((item) => item !== value));
  };

  return (
    <div className={`${mobile ? "h-full overflow-y-auto" : "sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto"} rounded-md border border-neutral-200 bg-white shadow-[0_18px_50px_rgba(17,17,17,0.06)]`}>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">Marketplace Filters</p>
          <h2 className="mt-1 text-lg font-extrabold text-black">Refine Results</h2>
        </div>
        <button type="button" onClick={reset} className="text-xs font-bold uppercase tracking-[0.12em] text-mutedText transition hover:text-black">Reset</button>
      </div>
      <div className="px-5">
        {config.map((section) => (
          <AccordionSection key={`${section.type}-${section.key || section.title}`} title={section.title}>
            {section.type === "category" && (
              <div className="grid gap-1">
                {categories.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => update("category", item.value)}
                    className={`rounded-md px-3 py-2 text-left text-sm font-semibold transition ${sameCategory(filters.category, item.value) ? "bg-black text-white" : "text-black hover:bg-softGray"}`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            {section.type === "range" && (
              <div>
                <div className="mb-3 flex items-center justify-between text-xs font-bold text-mutedText">
                  <span>Rs. {Number(filters.minPrice).toLocaleString("en-IN")}</span>
                  <span>Rs. {Number(filters.maxPrice).toLocaleString("en-IN")}</span>
                </div>
                <div className="grid gap-3">
                  <input type="range" min="0" max="10000" step="100" value={filters.minPrice} onChange={(event) => update("minPrice", Math.min(Number(event.target.value), Number(filters.maxPrice) - 100))} className="w-full accent-gold" aria-label="Minimum price" />
                  <input type="range" min="0" max="10000" step="100" value={filters.maxPrice} onChange={(event) => update("maxPrice", Math.max(Number(event.target.value), Number(filters.minPrice) + 100))} className="w-full accent-gold" aria-label="Maximum price" />
                </div>
              </div>
            )}
            {section.type === "toggle" && (
              <Checkbox checked={!!filters[section.key]} onChange={(checked) => update(section.key, checked)} label={section.label} icon={section.icon} />
            )}
            {section.type === "checkboxes" && (
              <div className="grid gap-1">
                {section.options.map((item) => (
                  <Checkbox key={item.value} checked={filters[section.key].includes(item.value)} onChange={(checked) => setArrayValue(section.key, item.value, checked)} label={item.label} />
                ))}
              </div>
            )}
          </AccordionSection>
        ))}
      </div>
    </div>
  );
};

const Products = () => {
  const [params, setParams] = useSearchParams();
  const paramKey = params.toString();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filters, setFilters] = useState(() => readFiltersFromParams(params));
  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  useEffect(() => {
    setFilters((prev) => {
      const next = readFiltersFromParams(params);
      return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
    });
  }, [paramKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = filtersToParams(filters);
      if (next.toString() !== params.toString()) setParams(next, { replace: true });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [filters, params, setParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedFilters(filters), 180);
    return () => window.clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const requestParams = { sort: debouncedFilters.sort || "latest" };
    if (debouncedFilters.category) requestParams.category = debouncedFilters.category;
    if (debouncedFilters.search.trim()) requestParams.search = debouncedFilters.search.trim();
    if (Number(debouncedFilters.minPrice) > 0) requestParams.minPrice = debouncedFilters.minPrice;
    if (Number(debouncedFilters.maxPrice) < 10000) requestParams.maxPrice = debouncedFilters.maxPrice;
    if (debouncedFilters.rating4) requestParams.rating = 4;

    setLoading(true);
    setError("");
    api.get("/products", { params: requestParams, signal: controller.signal })
      .then(({ data }) => {
        if (!active) return;
        const nextProducts = toProductArray(data);
        safeDebug("[products:list]", { params: requestParams, received: nextProducts.length, raw: data });
        setProducts(nextProducts);
        cacheProducts(nextProducts);
      })
      .catch((error) => {
        if (!active || error.name === "CanceledError") return;
        const cachedProducts = readCachedProducts();
        const message = getApiErrorMessage(error, "Failed to load products");
        setError(message);
        toast.error(message, { id: "products-load-error" });
        setProducts(cachedProducts);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedFilters.category, debouncedFilters.search, debouncedFilters.sort, debouncedFilters.minPrice, debouncedFilters.maxPrice, debouncedFilters.rating4]);

  const update = (key, value) => setFilters((prev) => {
    const next = { ...prev, [key]: value };
    if (key === "category") next.priceBuckets = [];
    return next;
  });
  const reset = () => setFilters(defaultFilters);

  const visibleProducts = useMemo(() => {
    const buckets = priceBuckets[debouncedFilters.category || "Clothes"] || [];
    return products.filter((product) => {
      const price = productPrice(product);
      const stock = Number(product.stock_quantity || 0);
      const productDiscount = discountPercent(product);
      const productDays = daysSince(product.createdAt);
      const shippingText = String(product.shippingDetails || "").toLowerCase();

      if (!debouncedFilters.includeOutOfStock && stock <= 0) return false;
      if (debouncedFilters.priceBuckets.length && !debouncedFilters.priceBuckets.some((bucketValue) => {
        const bucket = buckets.find((item) => item.value === bucketValue);
        return bucket && price >= bucket.min && price <= bucket.max;
      })) return false;
      if (debouncedFilters.discount.length && !debouncedFilters.discount.some((value) => productDiscount >= Number(value))) return false;
      if (debouncedFilters.rating4 && Number(product.rating || 0) < 4) return false;
      if (debouncedFilters.freeShipping && !(product.freeShipping === true || shippingText.includes("free") || price >= 499)) return false;
      if (debouncedFilters.payOnDelivery && product.codAvailable === false) return false;
      if (debouncedFilters.conditionNew && String(product.condition || "New").toLowerCase() !== "new") return false;
      if (debouncedFilters.customizable && product.customizable !== true) return false;
      if (debouncedFilters.deliveryDay.includes("2days") && !(product.fastDelivery === true || shippingText.includes("2 day") || shippingText.includes("fast"))) return false;
      if (debouncedFilters.arrivals.length && !debouncedFilters.arrivals.some((value) => productDays <= Number(value))) return false;
      if (debouncedFilters.deals.length && !debouncedFilters.deals.some((value) => {
        if (value === "all") return productDiscount > 0;
        if (value === "today") return product.is_trending || productDiscount >= 25;
        if (value === "coupons") return product.couponEligible === true || productDiscount >= 10;
        if (value === "buy-more") return product.buyMoreSaveMore === true;
        return true;
      })) return false;
      return true;
    });
  }, [debouncedFilters, products]);

  const activeFilterCount = Object.entries(filters).reduce((count, [key, value]) => {
    const defaultValue = defaultFilters[key];
    if (Array.isArray(value)) return count + value.length;
    if (typeof value === "boolean") return count + (value !== defaultValue ? 1 : 0);
    return count + (String(value) !== String(defaultValue) ? 1 : 0);
  }, 0);

  return (
    <div className="min-h-screen bg-[#f6f6f4]">
      <SEO title="Shop Products | SM Collections" description="Browse SM Collections clothes, shoes, jewellery, featured products, best sellers, and new arrivals." />
      <div className="mx-auto w-full max-w-[1680px] px-3 py-4 sm:px-5 lg:px-6 xl:px-8">
        <div className="rounded-md border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold sm:text-xs">Products</p>
              <h1 className="mt-1 font-display text-3xl font-semibold text-darkText sm:text-4xl lg:text-5xl">Shop SM Collections</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-mutedText">Premium marketplace browsing for clothes, shoes, and jewellery.</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto lg:min-w-[560px]">
              <SmartSearch
                value={filters.search}
                onChange={(value) => update("search", value)}
                className="w-full flex-1"
                inputClassName="flex h-12 w-full items-center rounded-md border border-neutral-300 bg-white pl-4 shadow-sm focus-within:border-gold"
                placeholder="Search by title, SKU, tags"
              />
              <select value={filters.sort} onChange={(event) => update("sort", event.target.value)} className="h-12 rounded-md border border-neutral-300 bg-white px-4 text-sm font-semibold outline-none focus:border-gold">
                {sortOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="sticky top-[72px] z-30 -mx-3 mt-3 border-y border-neutral-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur sm:-mx-5 sm:px-5 lg:hidden">
          <button type="button" onClick={() => setDrawerOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-black px-4 text-sm font-bold text-white">
            <SlidersHorizontal size={17} /> Filters {activeFilterCount > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-xs text-black">{activeFilterCount}</span>}
          </button>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="hidden min-w-0 lg:block">
            <FilterPanel filters={filters} update={update} reset={reset} />
          </aside>

          <section className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-200 bg-white px-4 py-3 shadow-sm">
              <div>
                <p className="text-sm font-extrabold text-black">{loading ? "Loading products..." : `${visibleProducts.length} products`}</p>
                <p className="text-xs text-mutedText">{filters.category ? displayCategory(filters.category) : "All categories"} {activeFilterCount ? `| ${activeFilterCount} filters active` : "| curated by SM Collections"}</p>
              </div>
              <button type="button" onClick={reset} className="text-xs font-bold uppercase tracking-[0.14em] text-mutedText transition hover:text-black">Clear Filters</button>
            </div>

            {loading ? <Loader cards={12} columns="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5" /> : visibleProducts.length ? (
              <>
                {error && <div className="mb-4 rounded-md bg-white p-5 text-sm font-semibold text-mutedText shadow-sm">{error} Showing saved products while the backend recovers.</div>}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {visibleProducts.map((product, index) => <ProductCard key={productKey(product, index)} product={product} />)}
                </div>
              </>
            ) : <div className="rounded-md bg-white p-12 text-center font-semibold text-mutedText shadow-sm">{error || "No products match these filters"}</div>}
          </section>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <button type="button" aria-label="Close filters" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/45" />
          <div className="absolute inset-y-0 left-0 w-[88vw] max-w-sm bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-neutral-200 px-4">
              <p className="font-extrabold">Filters</p>
              <button type="button" onClick={() => setDrawerOpen(false)} className="grid h-10 w-10 place-items-center rounded-full hover:bg-softGray" aria-label="Close filters"><X size={20} /></button>
            </div>
            <FilterPanel filters={filters} update={update} reset={reset} mobile />
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
