import { Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { imageUrl } from "../utils/axios";

const RECENT_KEY = "sm_recent_searches";

const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
};

const saveRecent = (query) => {
  const clean = query.trim();
  if (!clean) return;
  const next = [clean, ...readRecent().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
};

const highlightMatch = (text, query) => {
  const label = String(text || "");
  const clean = query.trim();
  if (!clean) return label;
  const index = label.toLowerCase().indexOf(clean.toLowerCase());
  if (index < 0) return label;
  return (
    <>
      {label.slice(0, index)}
      <mark className="bg-gold/25 px-0.5 text-inherit">{label.slice(index, index + clean.length)}</mark>
      {label.slice(index + clean.length)}
    </>
  );
};

const SmartSearch = ({ value = "", onChange, className = "", inputClassName = "", placeholder = "Search products", compact = false }) => {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [popular, setPopular] = useState(["Saree", "Jewellery", "Shoes", "Dress"]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const listId = useId();

  useEffect(() => setQuery(value), [value]);

  const recent = useMemo(() => readRecent(), [isOpen]);
  const menuItems = query.trim() ? results : recent.map((item) => ({ _id: `recent-${item}`, product_name: item, match: "Recent search", isRecent: true }));

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!searchRef.current?.contains(event.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const search = query.trim();
    onChange?.(query);
    if (!search) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/search", { params: { q: search }, signal: controller.signal });
        setResults(data.products || []);
        setPopular(data.popular || popular);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const goToSearch = (term = query) => {
    const clean = String(term || "").trim();
    saveRecent(clean);
    setIsOpen(false);
    navigate(clean ? `/products?search=${encodeURIComponent(clean)}` : "/products");
  };

  const chooseProduct = (item) => {
    if (item.isRecent) return goToSearch(item.product_name);
    saveRecent(query || item.product_name);
    setIsOpen(false);
    navigate(`/products/${item._id}`);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => Math.min(index + 1, menuItems.length - 1));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, -1));
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && menuItems[activeIndex]) chooseProduct(menuItems[activeIndex]);
      else goToSearch();
    }
  };

  return (
    <div ref={searchRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          goToSearch();
        }}
        className={inputClassName}
      >
        <Search className="shrink-0 text-mutedText" size={compact ? 17 : 20} aria-hidden="true" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-grow bg-transparent px-3 py-3 text-sm outline-none placeholder:text-mutedText"
          placeholder={placeholder}
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
        />
      </form>
      <div
        id={listId}
        role="listbox"
        className={`absolute left-0 right-0 top-[calc(100%+8px)] z-[70] max-h-[70vh] overflow-y-auto rounded-lg border border-neutral-200 bg-white p-2 text-black shadow-2xl transition-all duration-200 ease-out ${isOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"}`}
        aria-hidden={!isOpen}
      >
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setActiveIndex(-1);
              inputRef.current?.blur();
            }}
            className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-mutedText shadow-sm transition hover:bg-softGray hover:text-black"
            aria-label="Close search suggestions"
          >
            <X size={15} aria-hidden="true" />
          </button>
          {loading && <div className="px-3 py-2 text-sm text-mutedText">Searching...</div>}
          {!loading && menuItems.map((item, index) => (
            <button
              key={item._id}
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => chooseProduct(item)}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition ${activeIndex === index ? "bg-softGray" : "hover:bg-softGray"}`}
            >
              {!item.isRecent && <img src={imageUrl(item.main_image)} alt="" className="h-11 w-9 rounded object-cover" loading="lazy" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{highlightMatch(item.product_name, query)}</span>
                <span className="block truncate text-xs text-mutedText">{item.match || item.category || "Product"}</span>
              </span>
            </button>
          ))}
          {!loading && query.trim() && !results.length && <div className="px-3 py-2 text-sm text-mutedText">No matching products yet.</div>}
          {!query.trim() && !!popular.length && (
            <div className="border-t border-neutral-100 px-3 py-2">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-mutedText">Popular</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {popular.map((item) => <button key={item} type="button" onClick={() => goToSearch(item)} className="rounded-full bg-softGray px-3 py-1 text-xs font-bold">{item}</button>)}
              </div>
            </div>
          )}
      </div>
    </div>
  );
};

export default SmartSearch;
