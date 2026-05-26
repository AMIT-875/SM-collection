import { Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import { useWishlist } from "../context/WishlistContext";

const Wishlist = () => {
  const { items, loading } = useWishlist();

  if (loading) return <div className="container-pad py-12"><Loader /></div>;

  if (!items.length) {
    return (
      <div className="container-pad flex min-h-[55vh] flex-col items-center justify-center py-16 text-center">
        <Heart size={72} className="text-softGray" />
        <h1 className="mt-5 font-display text-4xl font-semibold">Your wishlist is empty</h1>
        <Link to="/products" className="btn-primary mt-7"><ShoppingBag size={18} /> Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="bg-softGray py-14">
      <div className="container-pad">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Saved products</p>
        <h1 className="mt-3 font-display text-5xl font-semibold text-darkText">Wishlist</h1>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </div>
    </div>
  );
};

export default Wishlist;
