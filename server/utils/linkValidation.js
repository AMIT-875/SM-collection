export const isAllowedRedirectLink = (value = "") => {
  const link = String(value || "").trim();
  if (!link) return true;
  if (link.startsWith("/") && !link.startsWith("//") && !/\s/.test(link)) return true;

  try {
    const url = new URL(link);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
};

export const normalizeRedirectLink = (value, fallback = "/products") => {
  const link = String(value || "").trim() || fallback;
  if (!isAllowedRedirectLink(link)) {
    throw new Error("Redirect URL must be an internal path starting with / or a valid http(s) URL");
  }
  return link;
};
