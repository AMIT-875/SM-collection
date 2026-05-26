import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import CartSidebar from "./components/CartSidebar";
import Analytics from "./components/Analytics";
import AuthModal from "./components/AuthModal";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import Toast from "./components/Toast";
import { useAuth } from "./context/AuthContext";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Home from "./pages/Home";
import MyOrders from "./pages/MyOrders";
import OrderSuccess from "./pages/OrderSuccess";
import ProductDetail from "./pages/ProductDetail";
import Products from "./pages/Products";
import StaticPage from "./pages/StaticPage";
import Wishlist from "./pages/Wishlist";
import Account from "./pages/Account";
import ResetPassword from "./pages/ResetPassword";
import Staff from "./pages/Staff";

const AdminAddProduct = lazy(() => import("./pages/admin/AdminAddProduct"));
const AdminCoupons = lazy(() => import("./pages/admin/AdminCoupons"));
const AdminCustomers = lazy(() => import("./pages/admin/AdminCustomers"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminEditProduct = lazy(() => import("./pages/admin/AdminEditProduct"));
const AdminBanners = lazy(() => import("./pages/admin/AdminBanners"));
const AdminHomeCards = lazy(() => import("./pages/admin/AdminHomeCards"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminOperations = lazy(() => import("./pages/admin/AdminOperations"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminSecurity = lazy(() => import("./pages/admin/AdminSecurity"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

const Page = ({ children }) => (
  <motion.main initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
    {children}
  </motion.main>
);

const Protected = ({ children, admin = false }) => {
  const { user, isAdmin, isStaff, loading, openAuth } = useAuth();
  const location = useLocation();
  useEffect(() => {
    if (!loading && !user) openAuth({ redirectTo: location.pathname, mode: admin ? "admin" : "phone" });
  }, [admin, loading, location.pathname, openAuth, user]);
  if (loading) return <div className="container-pad py-20 text-center text-mutedText">Checking your secure session...</div>;
  if (!user) {
    return <Navigate to="/" replace />;
  }
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return children;
};

const StaffRoute = ({ children }) => {
  const { user, isAdmin, isStaff, loading, openAuth } = useAuth();
  const location = useLocation();
  useEffect(() => {
    if (!loading && !user) openAuth({ redirectTo: location.pathname, mode: "admin" });
  }, [loading, location.pathname, openAuth, user]);
  if (loading) return <div className="container-pad py-20 text-center text-mutedText">Checking your secure session...</div>;
  if (!user) return <Navigate to="/" replace />;
  if (!isAdmin && !isStaff) return <Navigate to="/" replace />;
  return children;
};

const AuthRedirect = ({ mode = "phone" }) => {
  const { openAuth } = useAuth();
  const location = useLocation();
  useEffect(() => {
    openAuth({ redirectTo: location.state?.from || "/", mode });
  }, [location.state, mode, openAuth]);
  return <Navigate to="/" replace />;
};

const AdminRoute = ({ children }) => (
  <Protected admin>
    <Suspense fallback={<div className="container-pad py-20 text-center text-mutedText">Loading admin workspace...</div>}>
      <Page>{children}</Page>
    </Suspense>
  </Protected>
);

const App = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");
  return (
    <>
      {!isAdminRoute && <Navbar />}
      <Analytics />
      <CartSidebar />
      <AuthModal />
      <Toast />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Page><Home /></Page>} />
          <Route path="/products" element={<Page><Products /></Page>} />
          <Route path="/products/:id" element={<Page><ProductDetail /></Page>} />
          <Route path="/cart" element={<Page><Cart /></Page>} />
          <Route path="/checkout" element={<Protected><Page><Checkout /></Page></Protected>} />
          <Route path="/wishlist" element={<Protected><Page><Wishlist /></Page></Protected>} />
          <Route path="/account" element={<Protected><Page><Account /></Page></Protected>} />
          <Route path="/staff" element={<StaffRoute><Page><Staff /></Page></StaffRoute>} />
          <Route path="/reset-password" element={<Page><ResetPassword /></Page>} />
          <Route path="/order-success" element={<Protected><Page><OrderSuccess /></Page></Protected>} />
          <Route path="/login" element={<AuthRedirect mode="phone" />} />
          <Route path="/register" element={<AuthRedirect mode="phone" />} />
          {["/privacy-policy", "/terms", "/return-policy", "/shipping-policy", "/contact-us", "/about-us", "/faq", "/blog"].map((path) => (
            <Route key={path} path={path} element={<Page><StaticPage path={path} /></Page>} />
          ))}
          <Route path="/my-orders" element={<Protected><Page><MyOrders /></Page></Protected>} />
          <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
          <Route path="/admin/add-product" element={<AdminRoute><AdminAddProduct /></AdminRoute>} />
          <Route path="/admin/edit-product/:id" element={<AdminRoute><AdminEditProduct /></AdminRoute>} />
          <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
          <Route path="/admin/operations" element={<AdminRoute><AdminOperations /></AdminRoute>} />
          <Route path="/admin/banners" element={<AdminRoute><AdminBanners /></AdminRoute>} />
          <Route path="/admin/home-cards" element={<AdminRoute><AdminHomeCards /></AdminRoute>} />
          <Route path="/admin/coupons" element={<AdminRoute><AdminCoupons /></AdminRoute>} />
          <Route path="/admin/customers" element={<AdminRoute><AdminCustomers /></AdminRoute>} />
          <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
          <Route path="/admin/security" element={<AdminRoute><AdminSecurity /></AdminRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
      {!isAdminRoute && <Footer />}
    </>
  );
};

export default App;
