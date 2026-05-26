import { useEffect } from "react";

const setMeta = (name, content, property = false) => {
  if (!content) return;
  const selector = property ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(property ? "property" : "name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

const SEO = ({ title = "SM Collections", description = "Shop clothes, shoes, and jewellery from SM Collections.", image = "/og-image.jpg", schema }) => {
  useEffect(() => {
    document.title = title;
    setMeta("description", description);
    setMeta("og:title", title, true);
    setMeta("og:description", description, true);
    setMeta("og:image", image, true);
    setMeta("og:type", "website", true);
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);
    setMeta("twitter:image", image);
    const canonicalUrl = window.location.href.split("#")[0];
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalUrl);
    const id = "sm-schema";
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema || {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "SM Collections",
      url: window.location.origin,
      sameAs: ["https://www.facebook.com/share/14gE5NP9GXb/", "https://x.com/SM_Collectionx"]
    });
  }, [title, description, image, schema]);
  return null;
};

export default SEO;
