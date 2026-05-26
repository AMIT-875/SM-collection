import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout";
import api from "../../utils/axios";
import { empty, ProductForm } from "./AdminAddProduct";

const AdminEditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  useEffect(() => {
    api.get(`/products/${id}`).then(({ data }) => setProduct({
      ...empty,
      ...data,
      color: data.color?.join(", ") || "",
      size: data.size?.join(", ") || "",
      shoe_size: data.shoe_size?.join(", ") || "",
      metaKeywords: data.metaKeywords?.join(", ") || ""
    })).catch(() => toast.error("Product not found"));
  }, [id]);
  const submit = async (data) => {
    try { await api.put(`/products/${id}`, data); toast.success("Product updated"); navigate("/admin/products"); } catch (error) { toast.error(error.response?.data?.message || "Update failed"); }
  };
  return (
    <AdminLayout title="Edit Product" eyebrow="Update inventory">
      {product && <ProductForm initial={product} productId={id} onSubmit={submit} button="Update Product" />}
    </AdminLayout>
  );
};

export default AdminEditProduct;
