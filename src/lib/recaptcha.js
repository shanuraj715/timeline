// Dynamically loads Google reCAPTCHA v3's script on first use, same pattern
// as lib/razorpay.js. A no-op when NEXT_PUBLIC_RECAPTCHA_SITE_KEY isn't set
// — getRecaptchaToken() just resolves to null, and the backend skips
// verification too when its own secret key isn't configured.
let loadPromise = null;

const SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

export function isRecaptchaEnabled() {
  return Boolean(SITE_KEY);
}

function loadRecaptcha() {
  if (typeof window === "undefined") return Promise.reject(new Error("reCAPTCHA requires a browser."));
  if (window.grecaptcha) return Promise.resolve(window.grecaptcha);

  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://www.google.com/recaptcha/api.js?render=${SITE_KEY}`;
      script.async = true;
      script.onload = () => resolve(window.grecaptcha);
      script.onerror = () => {
        loadPromise = null;
        reject(new Error("Failed to load reCAPTCHA script."));
      };
      document.body.appendChild(script);
    });
  }
  return loadPromise;
}

/** Resolves to a v3 token for the given action, or null if reCAPTCHA isn't configured. */
export async function getRecaptchaToken(action) {
  if (!isRecaptchaEnabled()) return null;
  const grecaptcha = await loadRecaptcha();
  return new Promise((resolve, reject) => {
    grecaptcha.ready(() => {
      grecaptcha.execute(SITE_KEY, { action }).then(resolve).catch(reject);
    });
  });
}
