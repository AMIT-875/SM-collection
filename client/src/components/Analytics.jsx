import { useEffect } from "react";

const Analytics = () => {
  useEffect(() => {
    const gaId = import.meta.env.VITE_GA_ID;
    if (gaId && !document.getElementById("ga-script")) {
      const script = document.createElement("script");
      script.id = "ga-script";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
      document.head.appendChild(script);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", gaId);
    }

    const pixelId = import.meta.env.VITE_META_PIXEL_ID;
    if (pixelId && !window.fbq) {
      window.fbq = function fbq() { window.fbq.callMethod ? window.fbq.callMethod.apply(window.fbq, arguments) : window.fbq.queue.push(arguments); };
      window.fbq.queue = [];
      window.fbq.version = "2.0";
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
      window.fbq("init", pixelId);
      window.fbq("track", "PageView");
    }
  }, []);
  return null;
};

export default Analytics;
