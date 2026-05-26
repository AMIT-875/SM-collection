export const sendWhatsapp = async ({ to, message }) => {
  if (process.env.NODE_ENV !== "production") console.log("[whatsapp:dev]", { to, message });
};
