import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api, { imageUrl } from "../utils/axios";
import SmartLink from "./SmartLink";

const fallbackSlides = [
  {
    image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=2200&q=85",
    title: "New Collection",
    subtitle: "Elevated pieces for clothes, shoes, and jewellery with a quiet luxury sensibility.",
    buttonText: "Shop Now",
    buttonLink: "/products"
  },
  {
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=2200&q=85",
    title: "Clothes With Presence",
    subtitle: "Clean silhouettes, refined fabrics, and statement occasionwear for a polished look.",
    buttonText: "Shop Clothes",
    buttonLink: "/products?category=Clothes"
  },
  {
    image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=2200&q=85",
    title: "Shoes & Jewellery",
    subtitle: "Complete every outfit with graceful footwear and timeless accessories.",
    buttonText: "Explore",
    buttonLink: "/products"
  }
];

const HeroBanner = () => {
  const [slides, setSlides] = useState(fallbackSlides);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const goTo = (index) => setActive((index + slides.length) % slides.length);

  useEffect(() => {
    let mounted = true;
    api.get("/banners")
      .then(({ data }) => {
        const banners = Array.isArray(data?.banners) ? data.banners : [];
        if (mounted && banners.length) {
          setSlides(banners);
          setActive(0);
        }
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Homepage banners could not be loaded", { id: "home-banners-load-error" });
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || paused) return undefined;
    const timer = setInterval(() => goTo(active + 1), 4000);
    return () => clearInterval(timer);
  }, [active, paused, slides.length]);

  const handleTouchEnd = (event) => {
    if (touchStart === null) return;
    const delta = touchStart - event.changedTouches[0].clientX;
    if (Math.abs(delta) > 45) goTo(active + (delta > 0 ? 1 : -1));
    setTouchStart(null);
  };

  const slide = slides[active];

  return (
    <section
      className="relative min-h-[480px] overflow-hidden bg-black sm:min-h-[560px] lg:min-h-[calc(100vh-5rem)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => setTouchStart(event.touches[0].clientX)}
      onTouchEnd={handleTouchEnd}
      aria-roledescription="carousel"
      aria-label="Homepage hero banners"
    >
      <motion.img
        key={slide.image}
        src={imageUrl(slide.image)}
        alt={slide.title}
        initial={{ opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8 }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-black/35" />
      <div className="container-pad relative flex min-h-[480px] items-center pb-10 pt-8 sm:min-h-[560px] lg:min-h-[calc(100vh-5rem)]">
        <motion.div key={slide.title} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }} className="max-w-2xl text-white">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold sm:text-sm sm:tracking-[0.35em]">SM Collections</p>
          <h1 className="mt-4 max-w-[12ch] font-display text-4xl font-semibold leading-[1] min-[375px]:text-5xl md:text-7xl lg:text-8xl">{slide.title}</h1>
          <p className="mt-4 max-w-lg text-sm font-light leading-6 text-white/85 sm:text-base md:mt-6 md:text-lg md:leading-8">{slide.subtitle}</p>
          <SmartLink to={slide.buttonLink || "/products"} className="btn-primary mt-7 md:mt-10">{slide.buttonText || "Shop Now"}</SmartLink>
        </motion.div>
      </div>
      {slides.length > 1 && <button aria-label="Previous slide" onClick={() => goTo(active - 1)} className="absolute left-2 top-1/2 z-10 hidden -translate-y-1/2 border border-white/30 bg-black/25 p-3 text-white backdrop-blur transition hover:border-gold hover:text-gold sm:block md:left-8">
        <ChevronLeft />
      </button>}
      {slides.length > 1 && <button aria-label="Next slide" onClick={() => goTo(active + 1)} className="absolute right-2 top-1/2 z-10 hidden -translate-y-1/2 border border-white/30 bg-black/25 p-3 text-white backdrop-blur transition hover:border-gold hover:text-gold sm:block md:right-8">
        <ChevronRight />
      </button>}
      <div className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 gap-3">
        {slides.map((item, index) => (
          <button key={item.title} aria-label={`Go to slide ${index + 1}`} onClick={() => goTo(index)} className={`h-2.5 w-2.5 rounded-full transition ${active === index ? "bg-gold" : "bg-white/60 hover:bg-white"}`} />
        ))}
      </div>
    </section>
  );
};

export default HeroBanner;
