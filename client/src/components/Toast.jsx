import { Toaster } from "react-hot-toast";

const Toast = () => (
  <Toaster
    position="top-right"
    toastOptions={{
      duration: 2600,
      style: { borderRadius: "6px", fontFamily: "Poppins, sans-serif" },
      success: { iconTheme: { primary: "#C9A96E", secondary: "#111111" } }
    }}
  />
);

export default Toast;
