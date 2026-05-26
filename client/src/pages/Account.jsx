import { Heart, LogOut, Package, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "../components/SEO";
import { useAuth } from "../context/AuthContext";

const Account = () => {
  const { user, logout, logoutAll } = useAuth();
  return (
    <main className="container-pad py-12">
      <SEO title="My Account | SM Collections" description="Manage your SM Collections account, orders, wishlist, and secure sessions." />
      <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="bg-black p-7 text-white">
          <div className="flex items-center gap-4">
            {user?.avatar ? <img src={user.avatar} alt="" className="h-16 w-16 rounded-full object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-gold text-2xl font-bold text-black">{(user?.name || "S").slice(0, 1)}</span>}
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">SM Collections</p>
              <h1 className="mt-1 font-display text-3xl font-semibold">{user?.name || "My Account"}</h1>
              <p className="text-sm text-white/55">{user?.email || user?.phone}</p>
            </div>
          </div>
          <div className="mt-6 rounded-lg border border-white/10 bg-white/5 p-4 text-sm text-white/65">
            Role: <b className="text-gold">{user?.role || "user"}</b>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link to="/my-orders" className="border border-softGray bg-white p-5 transition hover:border-gold"><Package className="text-gold" /><h2 className="mt-4 font-bold">Orders</h2><p className="mt-1 text-sm text-mutedText">Track purchases and returns.</p></Link>
          <Link to="/wishlist" className="border border-softGray bg-white p-5 transition hover:border-gold"><Heart className="text-gold" /><h2 className="mt-4 font-bold">Wishlist</h2><p className="mt-1 text-sm text-mutedText">Saved products and favorites.</p></Link>
          <button onClick={logoutAll} className="border border-softGray bg-white p-5 text-left transition hover:border-gold"><ShieldCheck className="text-gold" /><h2 className="mt-4 font-bold">Logout all devices</h2><p className="mt-1 text-sm text-mutedText">End all active sessions securely.</p></button>
          <button onClick={() => logout()} className="border border-softGray bg-white p-5 text-left transition hover:border-red-400"><LogOut className="text-red-500" /><h2 className="mt-4 font-bold">Logout</h2><p className="mt-1 text-sm text-mutedText">Sign out on this device.</p></button>
        </div>
      </section>
    </main>
  );
};

export default Account;
