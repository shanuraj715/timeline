// Dynamically loads Razorpay's Checkout widget script on first use rather
// than shipping it in every page's bundle — it's only needed on the
// pricing page, and only when Razorpay is actually the chosen gateway.
const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loadPromise = null;

export function loadRazorpayCheckout() {
  if (typeof window === "undefined") return Promise.reject(new Error("Razorpay checkout requires a browser."));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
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

// `rzp.close()` only hides the checkout modal/iframe — it's a method on
// one specific instance, and has no documented effect on whatever
// checkout.js itself registered in the page's global scope the moment it
// loaded (any of its own background fetching/telemetry lives there, not
// on our instance). Removing the script tag and the window.Razorpay
// global — and clearing the cached load promise so the next attempt
// starts genuinely fresh instead of reusing anything — is the strongest
// teardown actually reachable from outside their script. Call this once
// we're done with checkout for good (payment succeeded, user cancelled,
// or navigating away), not between repeat purchases in the same session.
export function unloadRazorpayCheckout() {
  if (typeof window === "undefined") return;
  document.querySelector(`script[src="${SCRIPT_SRC}"]`)?.remove();
  delete window.Razorpay;
  loadPromise = null;
}
