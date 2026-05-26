import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import HomeCardsSection from "../components/HomeCardsSection";
import HeroBanner from "../components/HeroBanner";
import Loader from "../components/Loader";
import ProductCard from "../components/ProductCard";
import SEO from "../components/SEO";
import api, { getApiErrorMessage } from "../utils/axios";
import { cacheProducts, productKey, readCachedProducts, safeDebug, toProductArray } from "../utils/data";

const ENABLE_HOME_DECOR = true;

const sectionAccents = {
  "New Arrivals": { watermark: "NEW DROP", badge: "NEW SEASON", align: "right" },
  "Featured Products": { watermark: "LUXURY EDIT", badge: "PREMIUM PICKS", align: "left" },
  "Best Sellers": { watermark: "SM COLLECTIONS", badge: "BEST SELLERS", align: "right" },
  "Trending Products": { watermark: "PREMIUM FASHION", badge: "STYLE RADAR", align: "left" }
};

const SliderDecor = ({ title }) => {
  if (!ENABLE_HOME_DECOR) return null;

  const accent = sectionAccents[title] || sectionAccents["Featured Products"];

  return (
    <div className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block" aria-hidden="true">
      <div className="absolute inset-y-8 left-0 w-40 bg-gradient-to-r from-[#f8f0de]/80 via-white/45 to-transparent" />
      <div className="absolute inset-y-8 right-0 w-40 bg-gradient-to-l from-[#f8f0de]/80 via-white/45 to-transparent" />
      <div className="home-editorial-float absolute left-6 top-16 h-44 w-24 border-l border-gold/25">
        <span className="absolute left-4 top-2 h-28 border-l border-black/10" />
        <span className="absolute left-8 top-10 h-20 border-l border-gold/20" />
        <span className="absolute left-12 top-0 h-36 border-l border-black/5" />
      </div>
      <div className="home-editorial-float-delayed absolute bottom-12 right-8 h-48 w-24 border-r border-gold/25">
        <span className="absolute right-4 bottom-2 h-28 border-r border-black/10" />
        <span className="absolute right-8 bottom-10 h-20 border-r border-gold/20" />
        <span className="absolute right-12 bottom-0 h-36 border-r border-black/5" />
      </div>
      <p className={`absolute top-1/2 hidden -translate-y-1/2 select-none font-display text-[78px] font-semibold uppercase leading-none tracking-[0.18em] text-black/[0.035] xl:block ${accent.align === "left" ? "left-2 -rotate-90 origin-left" : "right-2 rotate-90 origin-right"}`}>
        {accent.watermark}
      </p>
      <div className={`home-editorial-float absolute top-24 hidden rounded-full border border-gold/25 bg-white/70 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.22em] text-black/55 shadow-sm backdrop-blur xl:block ${accent.align === "left" ? "right-14" : "left-14"}`}>
        {accent.badge}
      </div>
    </div>
  );
};

const HomeSectionFrame = ({ children }) => (
  <div className={`relative z-[1] mx-auto w-full px-3 min-[375px]:px-4 sm:px-6 ${ENABLE_HOME_DECOR ? "max-w-[1536px] lg:px-8 2xl:px-10" : "max-w-7xl lg:px-10"}`}>
    {children}
  </div>
);

const SliderEdgeFades = () => {
  if (!ENABLE_HOME_DECOR) return null;

  return (
    <>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white via-white/70 to-transparent sm:w-20" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white via-white/70 to-transparent sm:w-20" />
    </>
  );
};

const Section = ({ title, products }) => {
  const trackRef = useRef(null);
  const loopWidthRef = useRef(0);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const draggingRef = useRef(false);
  const glidingRef = useRef(false);
  const draggedRef = useRef(false);
  const pointerXRef = useRef(0);
  const pointerTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const glideFrameRef = useRef(null);
  const nudgeFrameRef = useRef(null);
  const copyCount = products.length > 1 ? 4 : 1;

  useEffect(() => {
    if (products.length <= 1 || !trackRef.current) return undefined;
    const track = trackRef.current;
    let frame;
    let previous = performance.now();

    const measure = () => {
      loopWidthRef.current = track.scrollWidth / copyCount;
      if (offsetRef.current >= loopWidthRef.current) offsetRef.current = 0;
      track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
    };

    measure();
    window.addEventListener("resize", measure);

    const animate = (time) => {
      const delta = time - previous;
      previous = time;
      const loopWidth = loopWidthRef.current;

      if (!pausedRef.current && !document.hidden && loopWidth > 0) {
        offsetRef.current += delta * 0.045;
        if (offsetRef.current >= loopWidth) offsetRef.current -= loopWidth;
        track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
      }

      frame = window.requestAnimationFrame(animate);
    };

    frame = window.requestAnimationFrame(animate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      if (glideFrameRef.current) window.cancelAnimationFrame(glideFrameRef.current);
      if (nudgeFrameRef.current) window.cancelAnimationFrame(nudgeFrameRef.current);
    };
  }, [copyCount, products.length]);

  const loopedProducts = products.length > 1 ? Array.from({ length: copyCount }, () => products).flat() : products;
  const pause = () => {
    pausedRef.current = true;
  };
  const resume = () => {
    if (!draggingRef.current && !glidingRef.current) pausedRef.current = false;
  };
  const moveBy = (distance) => {
    const loopWidth = loopWidthRef.current;
    if (!loopWidth || !trackRef.current) return;
    offsetRef.current = (offsetRef.current + distance + loopWidth) % loopWidth;
    trackRef.current.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
  };
  const productStride = () => {
    const item = trackRef.current?.firstElementChild;
    if (!item) return 280;
    const styles = window.getComputedStyle(trackRef.current);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "0");
    return item.getBoundingClientRect().width + (Number.isFinite(gap) ? gap : 0);
  };
  const buttonStep = () => {
    const wrapperWidth = trackRef.current?.parentElement?.clientWidth || 0;
    const stride = productStride();
    return Math.max(stride, Math.min(wrapperWidth * 0.68, stride * 3));
  };
  const stopGlide = () => {
    if (glideFrameRef.current) window.cancelAnimationFrame(glideFrameRef.current);
    glideFrameRef.current = null;
  };
  const nudge = (direction) => {
    if (!trackRef.current) return;
    if (nudgeFrameRef.current) window.cancelAnimationFrame(nudgeFrameRef.current);
    stopGlide();
    draggedRef.current = false;
    glidingRef.current = false;
    pausedRef.current = false;

    const distance = direction * buttonStep();
    const duration = 620;
    const start = performance.now();
    let moved = 0;

    const animateNudge = (time) => {
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextMoved = distance * eased;
      moveBy(nextMoved - moved);
      moved = nextMoved;

      if (progress < 1) {
        nudgeFrameRef.current = window.requestAnimationFrame(animateNudge);
      } else {
        nudgeFrameRef.current = null;
      }
    };

    nudgeFrameRef.current = window.requestAnimationFrame(animateNudge);
  };
  const handleButtonPointer = (event) => {
    event.stopPropagation();
  };
  const handleNavClick = (event, direction) => {
    event.preventDefault();
    event.stopPropagation();
    nudge(direction);
  };
  const handlePointerDown = (event) => {
    if (!trackRef.current) return;
    trackRef.current.setPointerCapture?.(event.pointerId);
    draggingRef.current = true;
    glidingRef.current = false;
    draggedRef.current = false;
    pointerXRef.current = event.clientX;
    pointerTimeRef.current = performance.now();
    velocityRef.current = 0;
    stopGlide();
    if (nudgeFrameRef.current) window.cancelAnimationFrame(nudgeFrameRef.current);
    pause();
  };
  const handlePointerMove = (event) => {
    if (!draggingRef.current) return;
    event.preventDefault();
    const now = performance.now();
    const delta = event.clientX - pointerXRef.current;
    if (Math.abs(delta) > 3) draggedRef.current = true;
    pointerXRef.current = event.clientX;
    velocityRef.current = delta / Math.max(now - pointerTimeRef.current, 16);
    pointerTimeRef.current = now;
    moveBy(delta);
  };
  const handlePointerUp = (event) => {
    if (!draggingRef.current) return;
    trackRef.current?.releasePointerCapture?.(event.pointerId);
    draggingRef.current = false;
    glidingRef.current = true;
    let velocity = velocityRef.current * 18;
    const glide = () => {
      velocity *= 0.92;
      if (Math.abs(velocity) < 0.12) {
        glidingRef.current = false;
        glideFrameRef.current = null;
        window.setTimeout(resume, 220);
        window.setTimeout(() => {
          draggedRef.current = false;
        }, 120);
        return;
      }
      moveBy(velocity);
      glideFrameRef.current = window.requestAnimationFrame(glide);
    };
    glideFrameRef.current = window.requestAnimationFrame(glide);
  };

  return (
  <section className="relative overflow-hidden py-10 sm:py-14 md:py-16">
    <SliderDecor title={title} />
    <HomeSectionFrame>
    <div className="mb-5 flex flex-col gap-2 sm:mb-8 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold sm:text-xs">SM Collections</p>
        <h2 className="mt-2 font-display text-3xl font-semibold text-darkText sm:text-4xl md:text-5xl">{title}</h2>
      </div>
      <p className="max-w-md text-sm leading-6 text-mutedText md:leading-7">Minimal pieces selected for elegant everyday styling and special occasions.</p>
    </div>
    <div
      className="relative overflow-hidden rounded-md"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClickCapture={(event) => {
        if (!draggedRef.current) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <SliderEdgeFades />
      {products.length > 1 && (
        <button
          type="button"
          aria-label={`Move ${title} backward`}
          onPointerDown={handleButtonPointer}
          onPointerUp={handleButtonPointer}
          onPointerMove={handleButtonPointer}
          onClick={(event) => handleNavClick(event, -1)}
          className="absolute left-1 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/80 text-black shadow-[0_12px_35px_rgba(17,17,17,0.14)] backdrop-blur transition hover:scale-105 hover:border-gold hover:bg-white hover:text-gold active:scale-95 sm:left-2 md:h-12 md:w-12"
        >
          <ChevronLeft size={20} />
        </button>
      )}
      <div ref={trackRef} className="flex w-max touch-pan-y gap-3 pb-2 will-change-transform md:gap-4" aria-label={`${title} product carousel`}>
        {loopedProducts.map((product, index) => (
          <div key={`${productKey(product, index)}-${index}`} className="w-[46vw] shrink-0 select-none sm:w-[220px] lg:w-[245px]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
      {products.length > 1 && (
        <button
          type="button"
          aria-label={`Move ${title} forward`}
          onPointerDown={handleButtonPointer}
          onPointerUp={handleButtonPointer}
          onPointerMove={handleButtonPointer}
          onClick={(event) => handleNavClick(event, 1)}
          className="absolute right-1 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/80 text-black shadow-[0_12px_35px_rgba(17,17,17,0.14)] backdrop-blur transition hover:scale-105 hover:border-gold hover:bg-white hover:text-gold active:scale-95 sm:right-2 md:h-12 md:w-12"
        >
          <ChevronRight size={20} />
        </button>
      )}
    </div>
    </HomeSectionFrame>
  </section>
  );
};

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const cachedProducts = readCachedProducts();
    if (cachedProducts.length) setProducts(cachedProducts);
    const loadProducts = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/products", { signal: controller.signal });
        const nextProducts = toProductArray(data);
        safeDebug("[home:products]", { received: nextProducts.length, raw: data });
        if (!active) return;
        setProducts(nextProducts);
        cacheProducts(nextProducts);
      } catch (error) {
        if (!active || error.name === "CanceledError") return;
        const message = getApiErrorMessage(error, "Failed to load products");
        setError(message);
        if (!cachedProducts.length) setProducts([]);
        toast.error(message, { id: "home-products-load-error" });
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProducts();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);
  const latest = products.slice(0, 8);
  const trending = products.filter((item) => item.is_trending).slice(0, 10);
  const featured = products.filter((item) => item.is_featured).slice(0, 8);
  const best = products.filter((item) => item.is_bestseller).slice(0, 8);
  return (
    <>
      <SEO title="SM Collections | Premium Clothes, Shoes & Jewellery" description="Shop premium clothes, shoes, and jewellery from SM Collections with secure checkout, tracked shipping, and curated luxury style." />
      <HeroBanner />
      <HomeCardsSection placement="hero" />
      <HomeCardsSection placement="middle" />
      {loading && !products.length ? <div className="container-pad py-10 sm:py-16"><Loader cards={8} columns="mobile-safe-grid gap-3 sm:grid-cols-3 lg:grid-cols-4" /></div> : error && !products.length ? (
        <div className="container-pad py-16">
          <div className="bg-white p-12 text-center font-semibold text-mutedText">{error}</div>
        </div>
      ) : (
        <>
          {error && <div className="container-pad pt-8"><div className="bg-white p-5 text-sm font-semibold text-mutedText">{error} Showing saved products while the backend recovers.</div></div>}
          {!!trending.length && <Section title="Trending Products" products={trending} />}
          <Section title="New Arrivals" products={latest} />
          <HomeCardsSection placement="featured" className="bg-softGray" />
          {!!featured.length && <div className="bg-softGray">
            <Section title="Featured Products" products={featured} />
          </div>}
          {!!best.length && <Section title="Best Sellers" products={best} />}
          <HomeCardsSection placement="footer" />
        </>
      )}
    </>
  );
};

export default Home;
