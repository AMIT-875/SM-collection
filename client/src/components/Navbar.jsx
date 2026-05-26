import { ChevronDown, Heart, Home, LogOut, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api, { imageUrl } from "../utils/axios";
import SmartSearch from "./SmartSearch";

const Navbar = () => {
  const [menu, setMenu] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [settings, setSettings] = useState({ siteName: "SM Collections", logo: "" });
  const [search, setSearch] = useState("");
  const { count, setOpen } = useCart();
  const { user, logout, isAdmin, openAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const siteName = settings.siteName === "SM Collection" ? "SM Collections" : settings.siteName || "SM Collections";

  const links = [
    { label: "Home", to: "/" },
    { label: "Products", to: "/products", category: "All" },
    { label: "Clothes", to: "/products?category=Clothes", category: "Clothes" },
    { label: "Shoes", to: "/products?category=Shoes", category: "Shoes" },
    { label: "Jewellery", to: "/products?category=Jewelry", category: "Jewelry" }
  ];

  const params = new URLSearchParams(location.search);
  const currentCategory = params.get("category") || "All";

  useEffect(() => {
    setSearch(params.get("search") || "");
  }, [location.search]);

  useEffect(() => {
    api.get("/settings").then(({ data }) => setSettings(data)).catch(() => {});
  }, []);

  const isActiveLink = (link) => {
    if (link.to === "/") return location.pathname === "/";
    if (link.category) return location.pathname === "/products" && currentCategory === link.category;
    return location.pathname === link.to;
  };

  const linkClass = (active) =>
    `flex-shrink-0 whitespace-nowrap px-0.5 py-2 text-[12px] font-semibold uppercase leading-none tracking-[0.06em] transition 2xl:px-1 2xl:text-sm ${active ? "text-gold" : "text-black hover:text-gold"}`;

  const mobileLinkClass = (active) =>
    `flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-semibold uppercase tracking-[0.1em] ${active ? "bg-softGray text-gold" : "text-black"}`;

  const submitSearch = (e) => {
    e.preventDefault();
    const query = search.trim();
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : "/products");
    setMenu(false);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    if (location.pathname === "/products") {
      const next = new URLSearchParams(location.search);
      if (value.trim()) next.set("search", value.trim());
      else next.delete("search");
      navigate(`/products${next.toString() ? `?${next.toString()}` : ""}`, { replace: true });
    }
  };

  const closeMenu = () => setMenu(false);
  const requireAuth = (redirectTo, mode = "phone") => {
    if (user) {
      navigate(redirectTo);
      return;
    }
    openAuth({ redirectTo, mode });
    setMenu(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white shadow-sm">
      <div className="mx-auto w-full max-w-[1536px] px-3 sm:px-4 lg:px-5 xl:px-6 2xl:px-8">
        <div className="flex min-h-[64px] items-center justify-between gap-x-3 lg:min-h-[76px] xl:gap-x-4 2xl:gap-x-6">
          <div className="flex min-w-0 flex-shrink-0 items-center gap-x-2 sm:gap-x-3 lg:w-[230px] xl:w-[230px] 2xl:w-[260px]">
            <button
              onClick={() => setMenu(!menu)}
              className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-black transition active:bg-softGray xl:hidden"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
            >
              {menu ? <X size={24} /> : <Menu size={25} />}
            </button>

            <Link
              to="/"
              onClick={closeMenu}
              className="flex min-w-0 flex-shrink-0 items-center gap-x-2 font-display text-xl font-semibold tracking-wide text-black sm:text-2xl"
            >
              {settings.logo && (
                <img
                  src={imageUrl(settings.logo)}
                  alt={siteName}
                  className="h-8 w-auto max-w-[80px] flex-shrink-0 object-contain sm:max-w-[110px] lg:h-10 lg:max-w-[112px] 2xl:max-w-[120px]"
                />
              )}
              <span className="max-w-[150px] flex-shrink truncate whitespace-nowrap sm:max-w-[190px] lg:max-w-[150px] xl:max-w-[155px] 2xl:max-w-[175px]">
                {siteName}
              </span>
            </Link>
          </div>

          <nav className="hidden min-w-0 flex-grow items-center justify-center gap-x-3 xl:flex 2xl:gap-x-5">
            {links.map((link) => (
              <Link key={`${link.label}-${link.to}`} to={link.to} className={linkClass(isActiveLink(link))}>
                {link.label}
              </Link>
            ))}
            <button type="button" onClick={() => requireAuth("/my-orders")} className={linkClass(location.pathname === "/my-orders")}>
              My Orders
            </button>
            {isAdmin && (
              <Link to="/admin/dashboard" className={linkClass(location.pathname.startsWith("/admin"))}>
                Admin
              </Link>
            )}
          </nav>

          <div className="flex flex-shrink-0 items-center justify-end gap-x-1 sm:gap-x-2 lg:w-auto xl:w-[300px] 2xl:w-[340px]">
            <SmartSearch
              value={search}
              onChange={handleSearchChange}
              compact
              placeholder="Search"
              className="hidden w-[170px] flex-shrink-0 md:block lg:w-[190px] xl:w-[180px] 2xl:w-[220px]"
              inputClassName="flex h-11 items-center rounded-md border border-neutral-300 bg-white pl-3 shadow-sm focus-within:border-gold"
            />

            <button
              aria-label="Search products"
              onClick={() => setMenu(true)}
              className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-black transition hover:text-gold active:bg-softGray md:hidden"
            >
              <Search size={22} />
            </button>

            <button
              aria-label="Wishlist"
              onClick={() => requireAuth("/wishlist")}
              className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-black transition hover:text-gold active:bg-softGray"
            >
              <Heart size={22} />
            </button>

            <button
              aria-label="Cart"
              onClick={() => setOpen(true)}
              className="relative inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-black transition hover:text-gold active:bg-softGray"
            >
              <ShoppingBag size={23} />
              {count > 0 && (
                <span className="absolute right-0 top-0 min-w-5 rounded-full bg-gold px-1.5 text-center text-[11px] font-bold leading-5 text-black">
                  {count}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative flex-shrink-0">
                <button
                  onClick={() => setAccountOpen((value) => !value)}
                  className="inline-flex h-11 items-center gap-1 rounded-full px-1.5 text-black transition hover:text-gold active:bg-softGray"
                  aria-label="Account menu"
                  aria-expanded={accountOpen}
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name || "Account"} className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-softGray text-sm font-bold uppercase">
                      {(user.name || "U").slice(0, 1)}
                    </span>
                  )}
                  <ChevronDown size={16} />
                </button>
                {accountOpen && (
                  <div className="absolute right-0 top-12 w-56 rounded-md border border-neutral-200 bg-white p-2 shadow-xl">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-bold text-black">{user.name || "SM Customer"}</p>
                      <p className="truncate text-xs text-mutedText">{user.phone || user.email || "Signed in"}</p>
                    </div>
                    <button onClick={() => { setAccountOpen(false); navigate("/my-orders"); }} className="block w-full rounded px-3 py-2 text-left text-sm font-semibold text-black hover:bg-softGray">My Orders</button>
                    <button onClick={() => { setAccountOpen(false); navigate("/wishlist"); }} className="block w-full rounded px-3 py-2 text-left text-sm font-semibold text-black hover:bg-softGray">Wishlist</button>
                    {isAdmin && <button onClick={() => { setAccountOpen(false); navigate("/admin/dashboard"); }} className="block w-full rounded px-3 py-2 text-left text-sm font-semibold text-black hover:bg-softGray">Admin Dashboard</button>}
                    <button onClick={() => { setAccountOpen(false); logout(); }} className="mt-1 flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm font-semibold text-black hover:bg-softGray"><LogOut size={16} /> Logout</button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => openAuth({ redirectTo: location.pathname, mode: "phone" })}
                className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-black transition hover:text-gold active:bg-softGray"
                aria-label="Login"
              >
                <User size={23} />
              </button>
            )}
          </div>
        </div>

        <SmartSearch
          value={search}
          onChange={handleSearchChange}
          placeholder="Search products"
          className="mb-3 md:hidden"
          inputClassName="flex h-11 min-w-0 items-center gap-x-2 rounded-md border border-neutral-300 bg-white px-3 shadow-sm focus-within:border-gold"
        />
      </div>

      {menu && (
        <div className="border-t border-neutral-200 bg-white px-4 py-4 shadow-xl xl:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link
                key={`${link.label}-${link.to}-mobile`}
                to={link.to}
                onClick={closeMenu}
                className={mobileLinkClass(isActiveLink(link))}
              >
                {link.to === "/" && <Home size={17} />}
                {link.label}
              </Link>
            ))}

            <button type="button" onClick={() => requireAuth("/my-orders")} className={mobileLinkClass(location.pathname === "/my-orders")}>
              My Orders
            </button>

            {user && (
              <Link to="/wishlist" onClick={closeMenu} className={mobileLinkClass(location.pathname === "/wishlist")}>
                Wishlist
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin/dashboard" onClick={closeMenu} className={mobileLinkClass(location.pathname.startsWith("/admin"))}>
                Admin
              </Link>
            )}
            {user ? (
              <button onClick={logout} className="flex min-h-11 items-center rounded-md px-3 text-left text-sm font-semibold uppercase tracking-[0.1em]">
                Logout
              </button>
            ) : (
              <button onClick={() => openAuth({ redirectTo: location.pathname, mode: "phone" })} className="flex min-h-11 items-center rounded-md px-3 text-sm font-semibold uppercase tracking-[0.1em]">
                Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
