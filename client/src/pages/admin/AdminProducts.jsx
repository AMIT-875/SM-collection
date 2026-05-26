import { Download, Edit, PackageSearch, Plus, Search, Star, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout";
import { AdminEmptyState, AdminSkeleton } from "../../components/admin/AdminPrimitives";
import { rupee } from "../../components/ProductCard";
import api, { imageUrl } from "../../utils/axios";
import { toProductArray } from "../../utils/data";
import { displayCategory } from "../../utils/labels";

const pageSize = 8;
const categoryOptions = ["all", "Clothes", "Shoes", "Jewelry"];

const stockTone = (stock) => {
  const count = Number(stock || 0);
  if (count <= 0) return { label: "Out of stock", className: "admin-badge-red" };
  if (count <= 5) return { label: "Low stock", className: "admin-badge-gold" };
  return { label: "In stock", className: "admin-badge-green" };
};

const statusTone = (status) => String(status || "Active").toLowerCase() === "active" ? "admin-badge-green" : "admin-badge-red";

const ProductThumb = ({ product }) => (
  <img
    src={imageUrl(product.main_image)}
    alt={product.product_name}
    className="h-16 w-12 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-panel-soft)] object-cover"
    onError={(event) => { event.currentTarget.style.display = "none"; }}
  />
);

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [stock, setStock] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);

  const load = () => {
    setLoading(true);
    return api.get("/admin/products")
      .then(({ data }) => setProducts(toProductArray(data)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load().catch(() => toast.error("Failed to load products", { id: "admin-products-load-error" }));
  }, []);

  const remove = async (id) => {
    if (!confirm("Delete this product?")) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success("Product deleted");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };
  const bulkDelete = async () => {
    if (!selectedIds.length) return toast.error("Select products first");
    if (!confirm(`Delete ${selectedIds.length} selected product${selectedIds.length === 1 ? "" : "s"}? This cannot be undone.`)) return;
    try {
      await Promise.all(selectedIds.map((id) => api.delete(`/products/${id}`)));
      toast.success("Selected products deleted");
      setSelectedIds([]);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Bulk delete failed");
    }
  };
  const bulkStatus = async (nextStatus) => {
    if (!selectedIds.length) return toast.error("Select products first");
    try {
      await api.patch("/admin/products/bulk-status", { ids: selectedIds, status: nextStatus });
      toast.success(`Products marked ${nextStatus}`);
      setSelectedIds([]);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Bulk update failed");
    }
  };
  const exportCsv = () => {
    const rows = filtered.map((p) => ({
      id: p._id,
      sku: p.sku || "",
      title: p.product_name || "",
      category: p.category || "",
      price: p.price || 0,
      sellingPrice: p.discount_price || 0,
      stock: p.stock_quantity || 0,
      status: p.status || "Active",
      rating: p.rating || 0,
      createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : ""
    }));
    const headers = Object.keys(rows[0] || { id: "", sku: "", title: "", category: "", price: "", sellingPrice: "", stock: "", status: "", rating: "", createdAt: "" });
    const csv = [headers.join(","), ...rows.map((row) => headers.map((key) => `"${String(row[key] ?? "").replaceAll("\"", "\"\"")}"`).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `sm-collections-products-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const toggleSelected = (id) => setSelectedIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchesSearch = !search || [p.product_name, p.category, p.status].some((value) => String(value || "").toLowerCase().includes(search));
        const matchesStatus = status === "all" || String(p.status || "").toLowerCase() === status;
        const matchesCategory = category === "all" || String(p.category || "").toLowerCase() === category.toLowerCase();
        const stockCount = Number(p.stock_quantity || 0);
        const matchesStock = stock === "all" || (stock === "low" && stockCount > 0 && stockCount <= 5) || (stock === "out" && stockCount <= 0) || (stock === "available" && stockCount > 5);
        return matchesSearch && matchesStatus && matchesCategory && matchesStock;
      })
      .sort((a, b) => {
        if (sort === "price-high") return Number(b.discount_price || 0) - Number(a.discount_price || 0);
        if (sort === "price-low") return Number(a.discount_price || 0) - Number(b.discount_price || 0);
        if (sort === "stock-low") return Number(a.stock_quantity || 0) - Number(b.stock_quantity || 0);
        if (sort === "rating-high") return Number(b.rating || 0) - Number(a.rating || 0);
        if (sort === "name") return String(a.product_name || "").localeCompare(String(b.product_name || ""));
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [products, query, status, category, stock, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleProducts = filtered.slice((page - 1) * pageSize, page * pageSize);
  const allVisibleSelected = visibleProducts.length > 0 && visibleProducts.every((product) => selectedIds.includes(product._id));

  useEffect(() => {
    setPage(1);
  }, [query, status, category, stock, sort]);

  const renderInventoryBadges = (p) => {
    const tone = stockTone(p.stock_quantity);
    return (
      <div className="flex flex-wrap gap-1.5">
        <span className={`admin-badge ${tone.className}`}>{tone.label}</span>
        {p.is_featured && <span className="admin-badge admin-badge-blue">Featured</span>}
        {p.is_bestseller && <span className="admin-badge admin-badge-gold">Bestseller</span>}
        {p.is_trending && <span className="admin-badge admin-badge-green">Trending</span>}
        {!!p.variants?.length && <span className="admin-badge admin-badge-blue">{p.variants.length} variants</span>}
      </div>
    );
  };

  return (
    <AdminLayout
      title="Products"
      eyebrow="Inventory management"
      actions={<Link className="admin-btn-primary" to="/admin/add-product"><Plus size={18} /> Add Product</Link>}
    >
      <section className="admin-table-card">
        <div className="admin-table-toolbar">
          <div className="admin-search min-w-[240px]">
            <Search size={17} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products..." />
          </div>
          <div className="flex flex-wrap gap-2">
            {!!selectedIds.length && (
              <>
                <button className="admin-btn-secondary" onClick={() => bulkStatus("Active")}>Activate {selectedIds.length}</button>
                <button className="admin-btn-danger" onClick={() => bulkStatus("Inactive")}>Deactivate {selectedIds.length}</button>
                <button className="admin-btn-danger" onClick={bulkDelete}><Trash2 size={16} /> Delete {selectedIds.length}</button>
              </>
            )}
            <button className="admin-btn-secondary" onClick={exportCsv}><Download size={16} /> CSV</button>
            <select className="admin-select w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select className="admin-select w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categoryOptions.map((item) => <option key={item} value={item}>{item === "all" ? "All categories" : displayCategory(item)}</option>)}
            </select>
            <select className="admin-select w-auto" value={stock} onChange={(e) => setStock(e.target.value)}>
              <option value="all">All stock</option>
              <option value="available">Available</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
            <select className="admin-select w-auto" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="name">Name A-Z</option>
              <option value="price-high">Price high</option>
              <option value="price-low">Price low</option>
              <option value="stock-low">Low stock</option>
              <option value="rating-high">Top rated</option>
            </select>
          </div>
        </div>
        {loading ? (
          <div className="grid gap-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => <AdminSkeleton key={index} className="h-20" />)}
          </div>
        ) : !visibleProducts.length ? (
          <AdminEmptyState title="No products match these filters" description="Try a different search, status, category, or stock filter." />
        ) : (
        <>
        <div className="admin-table-wrap is-product-table">
          <table className="admin-table">
            <thead>
              <tr><th><input type="checkbox" checked={allVisibleSelected} onChange={() => setSelectedIds(allVisibleSelected ? selectedIds.filter((id) => !visibleProducts.some((product) => product._id === id)) : [...new Set([...selectedIds, ...visibleProducts.map((product) => product._id)])])} /></th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Signals</th><th>Status</th><th>Created</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {visibleProducts.map((p) => (
                <tr key={p._id}>
                  <td><input type="checkbox" checked={selectedIds.includes(p._id)} onChange={() => toggleSelected(p._id)} /></td>
                  <td>
                    <div className="flex items-center gap-3">
                      <ProductThumb product={p} />
                      <div>
                        <p className="max-w-xs font-extrabold">{p.product_name}</p>
                        <p className="admin-muted text-xs">SKU #{p._id.slice(-8)}</p>
                      </div>
                    </div>
                  </td>
                  <td>{displayCategory(p.category)}</td>
                  <td className="font-bold">{rupee(p.discount_price)}</td>
                  <td><span className={`admin-badge ${stockTone(p.stock_quantity).className}`}>{p.stock_quantity || 0}</span></td>
                  <td><span className="inline-flex items-center gap-1 font-bold"><Star size={14} className="text-[var(--admin-gold)]" /> {Number(p.rating || 0).toFixed(1)}</span></td>
                  <td>{renderInventoryBadges(p)}</td>
                  <td><span className={`admin-badge ${statusTone(p.status)}`}>{p.status || "Active"}</span></td>
                  <td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "-"}</td>
                  <td>
                    <div className="flex gap-2">
                      <Link to={`/admin/edit-product/${p._id}`} className="admin-icon-btn" aria-label="Edit product"><Edit size={16} /></Link>
                      <button onClick={() => remove(p._id)} className="admin-icon-btn text-red-400" aria-label="Delete product"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-product-card-list">
          {visibleProducts.map((p) => (
            <article key={p._id} className="admin-product-card">
              <div className="flex items-start gap-3">
                <input type="checkbox" className="mt-2" checked={selectedIds.includes(p._id)} onChange={() => toggleSelected(p._id)} />
                <ProductThumb product={p} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="line-clamp-2 font-extrabold">{p.product_name}</h3>
                      <p className="admin-muted text-xs">{displayCategory(p.category)} | {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "-"}</p>
                    </div>
                    <span className={`admin-badge ${statusTone(p.status)}`}>{p.status || "Active"}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div><p className="admin-muted text-xs">Price</p><b>{rupee(p.discount_price)}</b></div>
                    <div><p className="admin-muted text-xs">Stock</p><b>{p.stock_quantity || 0}</b></div>
                    <div><p className="admin-muted text-xs">Rating</p><b>{Number(p.rating || 0).toFixed(1)}</b></div>
                  </div>
                  <div className="mt-3">{renderInventoryBadges(p)}</div>
                  <div className="mt-3 flex gap-2">
                    <Link to={`/admin/edit-product/${p._id}`} className="admin-btn-secondary flex-1"><Edit size={16} /> Edit</Link>
                    <button onClick={() => remove(p._id)} className="admin-btn-danger"><Trash2 size={16} /></button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
        </>
        )}
        <div className="admin-pagination">
          <p className="admin-muted text-sm"><PackageSearch size={15} className="mr-1 inline" /> Showing {visibleProducts.length} of {filtered.length} products</p>
          <div className="flex gap-2">
            <button className="admin-btn-secondary" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
            <span className="admin-btn-secondary">{page} / {totalPages}</span>
            <button className="admin-btn-secondary" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button>
          </div>
        </div>
      </section>
    </AdminLayout>
  );
};

export default AdminProducts;
