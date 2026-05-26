import { CreditCard, Facebook, Instagram, MapPin, ShieldCheck, Truck, Twitter } from "lucide-react";
import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="mt-20 bg-black text-white">
    <div className="container-pad grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-5">
      <div>
        <h3 className="font-display text-3xl font-semibold">SM Collections</h3>
        <p className="mt-3 text-sm text-white/60">Style That Speaks</p>
        <p className="mt-5 flex gap-2 text-sm leading-6 text-white/55"><MapPin size={18} className="shrink-0 text-gold" /> Premium clothes, shoes, and jewellery curated for India.</p>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">About</h4>
        <div className="mt-4 flex flex-col gap-3 text-sm text-white/65">
          <Link className="transition hover:text-gold" to="/about-us">About Us</Link>
          <Link className="transition hover:text-gold" to="/products?category=Clothes">Clothes</Link>
          <Link className="transition hover:text-gold" to="/products?category=Shoes">Shoes</Link>
          <Link className="transition hover:text-gold" to="/products?category=Jewelry">Jewellery</Link>
        </div>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Help</h4>
        <div className="mt-4 flex flex-col gap-3 text-sm text-white/65">
          <Link className="transition hover:text-gold" to="/contact-us">Contact Us</Link>
          <Link className="transition hover:text-gold" to="/faq">FAQ</Link>
          <Link className="transition hover:text-gold" to="/my-orders">My Orders</Link>
          <Link className="transition hover:text-gold" to="/cart">Cart</Link>
        </div>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Consumer Policy</h4>
        <div className="mt-4 flex flex-col gap-3 text-sm text-white/65">
          <Link className="transition hover:text-gold" to="/privacy-policy">Privacy Policy</Link>
          <Link className="transition hover:text-gold" to="/terms">Terms</Link>
          <Link className="transition hover:text-gold" to="/return-policy">Returns</Link>
          <Link className="transition hover:text-gold" to="/shipping-policy">Shipping</Link>
        </div>
      </div>
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Social</h4>
        <div className="mt-4 flex gap-3">
          <a href="https://www.instagram.com/sm_25_collections?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="border border-white/15 p-2 text-white/70 transition hover:border-gold hover:text-gold"><Instagram size={18} /></a>
          <a href="https://www.facebook.com/share/14gE5NP9GXb/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="border border-white/15 p-2 text-white/70 transition hover:border-gold hover:text-gold"><Facebook size={18} /></a>
          <a href="https://x.com/SM_Collectionx" target="_blank" rel="noopener noreferrer" aria-label="X Twitter" className="border border-white/15 p-2 text-white/70 transition hover:border-gold hover:text-gold"><Twitter size={18} /></a>
        </div>
        <div className="mt-6 grid gap-2 text-xs text-white/55">
          <span className="flex items-center gap-2"><CreditCard size={16} className="text-gold" /> UPI, Cards, COD</span>
          <span className="flex items-center gap-2"><Truck size={16} className="text-gold" /> Tracked shipping</span>
          <span className="flex items-center gap-2"><ShieldCheck size={16} className="text-gold" /> Secure checkout</span>
        </div>
      </div>
    </div>
    <div className="border-t border-white/10 py-5 text-center text-xs text-white/45">Copyright 2026 SM Collections. All rights reserved.</div>
  </footer>
);

export default Footer;
