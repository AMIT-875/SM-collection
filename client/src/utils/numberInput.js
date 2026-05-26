const invalidNumberKeys = new Set(["-", "+", "e", "E"]);

export const preventInvalidNumberKeys = (event) => {
  if (invalidNumberKeys.has(event.key)) event.preventDefault();
};

export const clampNonNegative = (value, fallback = 0) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(numeric, 0);
};

export const sanitizeDigits = (value, maxLength) => {
  const digits = String(value || "").replace(/\D/g, "");
  return typeof maxLength === "number" ? digits.slice(0, maxLength) : digits;
};

export const nonNegativeNumberProps = {
  min: 0,
  onKeyDown: preventInvalidNumberKeys
};
