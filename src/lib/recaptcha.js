// reCAPTCHA config (site key + on/off) is fetched at runtime from the
// backend (admin-panel-managed, see Platform > Settings), not baked in at
// build time — that's what actually lets an admin change/rotate keys or
// flip it off without a redeploy. Config and the Google script itself are
// each fetched/loaded at most once per page load and cached.
import { apiFetch } from "./apiClient";

let configPromise = null;
let scriptLoadPromise = null;

function getRecaptchaConfig() {
  if (!configPromise) {
    configPromise = apiFetch("/api/public/recaptcha").catch(() => ({ enabled: false, siteKey: null }));
  }
  return configPromise;
}

function loadRecaptchaScript(siteKey) {
  if (typeof window === "undefined") return Promise.reject(new Error("reCAPTCHA requires a browser."));
  if (window.grecaptcha) return Promise.resolve(window.grecaptcha);

  if (!scriptLoadPromise) {
    scriptLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://www.google.com/recaptcha/api.js?render=${siteKey}`;
      script.async = true;
      script.onload = () => resolve(window.grecaptcha);
      script.onerror = () => {
        scriptLoadPromise = null;
        reject(new Error("Failed to load reCAPTCHA script."));
      };
      document.body.appendChild(script);
    });
  }
  return scriptLoadPromise;
}

/** Resolves to a v3 token for the given action, or null if reCAPTCHA isn't configured/enabled. */
export async function getRecaptchaToken(action) {
  const config = await getRecaptchaConfig();
  if (!config.enabled || !config.siteKey) return null;

  const grecaptcha = await loadRecaptchaScript(config.siteKey);
  return new Promise((resolve, reject) => {
    grecaptcha.ready(() => {
      grecaptcha.execute(config.siteKey, { action }).then(resolve).catch(reject);
    });
  });
}
