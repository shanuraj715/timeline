import {
  getPublicPricingPlans,
  getPublicPaymentGateways,
  getPublicFeatureFlags,
  getCurrentUserFromBackend,
  getDetectedCurrency,
} from "@/lib/backendClient";
import { PricingClient } from "@/components/public/pricing-client";
import styles from "./page.module.scss";

export const metadata = {
  title: "Pricing",
  // The root layout sets site-wide noindex — this route is a deliberate
  // exception, same as / and /why-mytimelyne, so it has to override that
  // explicitly rather than inherit it.
  robots: { index: true, follow: true },
};

export default async function PricingPage() {
  const [plans, gateways, flags, user, currency] = await Promise.all([
    getPublicPricingPlans(),
    getPublicPaymentGateways(),
    getPublicFeatureFlags(),
    getCurrentUserFromBackend(),
    getDetectedCurrency(),
  ]);

  if (flags.pricing_page_enabled === false) {
    return (
      <div className={styles.disabled}>
        <h1>Pricing is temporarily unavailable</h1>
        <p>Please check back soon.</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <h1 className={styles.heroTitle}>Buy credits</h1>
        <p className={styles.heroSubtitle}>Top up your account to unlock more of Timeline.</p>
      </div>
      <PricingClient plans={plans} gateways={gateways} isLoggedIn={Boolean(user)} currency={currency} />
    </div>
  );
}
