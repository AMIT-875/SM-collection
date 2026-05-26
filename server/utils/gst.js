export const roundMoney = (value) => Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export const getDefaultGstRate = (category, price) => {
  const finalPrice = Number(price || 0);
  if (category === "Jewelry") return 3;
  if (category === "Clothes" || category === "Shoes") return finalPrice > 1000 ? 12 : 5;
  return 18;
};

export const getGstBreakdown = (price, gstRate = 0, quantity = 1) => {
  const itemPrice = roundMoney(price);
  const rate = Number(gstRate || 0);
  const qty = Number(quantity || 1);
  const basePrice = rate > 0 ? roundMoney(itemPrice / (1 + rate / 100)) : itemPrice;
  const gstAmount = roundMoney(itemPrice - basePrice);
  return {
    price: itemPrice,
    basePrice,
    gstRate: rate,
    gstAmount,
    quantity: qty,
    lineBasePrice: roundMoney(basePrice * qty),
    lineGstAmount: roundMoney(gstAmount * qty),
    lineTotal: roundMoney(itemPrice * qty)
  };
};
