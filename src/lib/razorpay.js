// Dynamically loads Razorpay's Checkout widget script on first use rather
// than shipping it in every page's bundle — it's only needed on the
// pricing page, and only when Razorpay is actually the chosen gateway.
let loadPromise = null;

export function loadRazorpayCheckout() {
  if (typeof window === "undefined") return Promise.reject(new Error("Razorpay checkout requires a browser."));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(window.Razorpay);
      script.onerror = () => {
        loadPromise = null;
        reject(new Error("Failed to load Razorpay checkout script."));
      };
      document.body.appendChild(script);
    });
  }
  return loadPromise;
}
