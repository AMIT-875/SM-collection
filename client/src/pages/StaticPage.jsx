import { Facebook, Mail, MapPin, MessageCircle, Phone, Twitter } from "lucide-react";
import SEO from "../components/SEO";

const content = {
  "/privacy-policy": ["Privacy Policy", "We collect only the information needed to process orders, support customers, and improve SM Collections services."],
  "/terms": ["Terms & Conditions", "Orders, payments, returns, and website use are governed by SM Collections store policies and applicable Indian law."],
  "/return-policy": ["Return Policy", "Return requests can be raised from My Orders. Approved returns and refunds are processed after product inspection."],
  "/shipping-policy": ["Shipping Policy", "Orders are packed and shipped through available courier partners. Tracking details appear in My Orders when assigned."],
  "/contact-us": ["Contact Us", "For support, contact SM Collections through WhatsApp, email, or the contact details listed by the store owner."],
  "/about-us": ["About Us", "SM Collections is an ecommerce boutique for clothes, shoes, and jewellery curated for everyday and occasion styling."],
  "/faq": ["FAQ", "Find answers about orders, payments, shipping, returns, coupons, and product availability."],
  "/blog": ["Style Guide", "Explore styling ideas, collection notes, and shopping guides from SM Collections."]
};

const StaticPage = ({ path }) => {
  const [title, text] = content[path] || content["/about-us"];
  if (path === "/contact-us") {
    return (
      <main className="bg-softGray">
        <SEO title="Contact SM Collections" description="Contact SM Collections for orders, returns, shipping, and product support." />
        <section className="container-pad py-14 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold">Support</p>
              <h1 className="mt-3 font-display text-4xl font-semibold text-darkText sm:text-6xl">Contact SM Collections</h1>
              <p className="mt-5 max-w-2xl leading-8 text-mutedText">Reach us for order help, shipping updates, returns, product sizing, or boutique support.</p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[
                  [Phone, "Call", "+91 91000 00000"],
                  [Mail, "Email", "support@smcollections.in"],
                  [MessageCircle, "Support", "10 AM - 7 PM"]
                ].map(([Icon, label, value]) => (
                  <div key={label} className="bg-white p-5 shadow-[0_18px_45px_rgba(17,17,17,0.05)]">
                    <Icon className="text-gold" />
                    <h2 className="mt-4 font-bold">{label}</h2>
                    <p className="mt-1 text-sm text-mutedText">{value}</p>
                  </div>
                ))}
              </div>
            </div>
            <form className="bg-white p-6 shadow-[0_24px_60px_rgba(17,17,17,0.06)]" onSubmit={(event) => event.preventDefault()}>
              <h2 className="font-display text-3xl font-semibold">Send a message</h2>
              <div className="mt-5 grid gap-4">
                <input className="input" placeholder="Full name" required aria-label="Full name" />
                <input className="input" placeholder="Email address" type="email" aria-label="Email address" />
                <input className="input" placeholder="Phone number" inputMode="numeric" min="0" aria-label="Phone number" />
                <textarea className="input min-h-32 resize-y" placeholder="How can we help?" required aria-label="Message" />
                <button className="btn-primary">Submit Enquiry</button>
              </div>
            </form>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="bg-black p-6 text-white">
              <h2 className="font-display text-3xl font-semibold">Business info</h2>
              <p className="mt-4 flex gap-3 text-white/70"><MapPin className="shrink-0 text-gold" /> SM Collections, India. Full address can be configured from admin settings.</p>
              <div className="mt-6 flex gap-3">
                <a href="https://www.facebook.com/share/14gE5NP9GXb/" target="_blank" rel="noopener noreferrer" aria-label="SM Collections Facebook" className="border border-white/20 p-3 text-white/80 transition hover:border-gold hover:text-gold"><Facebook size={18} /></a>
                <a href="https://x.com/SM_Collectionx" target="_blank" rel="noopener noreferrer" aria-label="SM Collections X" className="border border-white/20 p-3 text-white/80 transition hover:border-gold hover:text-gold"><Twitter size={18} /></a>
              </div>
            </div>
            <div className="grid min-h-72 place-items-center border border-dashed border-neutral-300 bg-white p-8 text-center text-mutedText">
              <div>
                <MapPin className="mx-auto text-gold" size={34} />
                <p className="mt-3 font-semibold">Map placeholder</p>
                <p className="mt-1 text-sm">Connect Google Maps when the public store address is finalized.</p>
              </div>
            </div>
          </div>
          <section className="mt-10 bg-white p-6">
            <h2 className="font-display text-3xl font-semibold">FAQ</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {["Where is my order?", "How do returns work?", "Can I ask about sizing?"].map((question) => (
                <article key={question} className="border border-softGray p-4">
                  <h3 className="font-bold">{question}</h3>
                  <p className="mt-2 text-sm leading-6 text-mutedText">Share your order details through the form and our support team will help.</p>
                </article>
              ))}
            </div>
          </section>
        </section>
      </main>
    );
  }
  return (
    <div className="container-pad py-16">
      <SEO title={`${title} | SM Collections`} description={text} />
      <h1 className="font-display text-5xl font-semibold">{title}</h1>
      <p className="mt-6 max-w-3xl leading-8 text-mutedText">{text}</p>
    </div>
  );
};

export default StaticPage;
