import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../utils/axios";
import { toProductArray } from "../utils/data";
import { useAuth } from "./AuthContext";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user, openAuth } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get("/wishlist");
      setItems(toProductArray(data));
    } catch (error) {
      toast.error(error.response?.data?.message || "Wishlist could not be loaded", { id: "wishlist-load-error" });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isWishlisted = useCallback((productId) => items.some((item) => item._id === productId), [items]);

  const toggleWishlist = async (product) => {
    if (!user) {
      toast.error("Please login to use wishlist", { id: "wishlist-login-required" });
      openAuth({ redirectTo: "/wishlist" });
      return;
    }
    const liked = isWishlisted(product._id);
    try {
      const { data } = liked
        ? await api.delete(`/wishlist/${product._id}`)
        : await api.post(`/wishlist/${product._id}`);
      setItems(toProductArray(data));
      toast.success(liked ? "Removed from wishlist" : "Added to wishlist", { id: `wishlist-${product._id}` });
    } catch (error) {
      toast.error(error.response?.data?.message || "Wishlist update failed", { id: `wishlist-${product._id}` });
    }
  };

  const value = useMemo(() => ({ items, loading, fetchWishlist, isWishlisted, toggleWishlist }), [items, loading, fetchWishlist, isWishlisted]);
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = () => useContext(WishlistContext);
