import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../../components/admin/AdminLayout";
import ProductListingForm from "../../components/admin/product/ProductListingForm";
import { emptyForm as empty } from "../../components/admin/product/productListingUtils";
import api from "../../utils/axios";

const AdminAddProduct = () => {
  const navigate = useNavigate();
  const submit = async (data) => {
    try {
      await api.post("/products", data);
      toast.success("Product added");
      navigate("/admin/products");
    } catch (error) {
      toast.error(error.response?.data?.message || "Add failed");
    }
  };
  return (
    <AdminLayout title="Add Product" eyebrow="Step-by-step listing wizard">
      <ProductListingForm onSubmit={submit} button="Publish Product" />
    </AdminLayout>
  );
};

export { ProductListingForm as ProductForm, empty };
export default AdminAddProduct;
