export const sendSms = async ({ to, message }) => {
  if (process.env.NODE_ENV !== "production") console.log("[sms:dev]", { to, message });
};
