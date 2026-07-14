"use client";

import { CreditCard, Smartphone, Landmark, FlaskConical, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./payment-method-picker.module.scss";

// Metadata for known providers — anything the admin panel enables that
// isn't in this map (a future gateway) still renders with a sane generic
// fallback below rather than breaking.
const PROVIDER_META = {
  razorpay: {
    label: "Razorpay",
    description: "Cards, UPI, netbanking & wallets",
    icon: CreditCard,
    tint: "blue",
  },
  phonepe: {
    label: "PhonePe",
    description: "Pay with your PhonePe balance or UPI",
    icon: Smartphone,
    tint: "violet",
  },
  upi: {
    label: "UPI",
    description: "Pay directly via any UPI app",
    icon: Landmark,
    tint: "teal",
  },
  mock: {
    label: "Test Payment",
    description: "Simulated — no real charge",
    icon: FlaskConical,
    tint: "amber",
  },
};

const FALLBACK_META = { description: "Pay securely", icon: CreditCard, tint: "blue" };

export function PaymentMethodPicker({ gateways, onSelect, pendingProvider, disabled }) {
  return (
    <div className={styles.list}>
      {gateways.map((gateway, index) => {
        const meta = PROVIDER_META[gateway.provider] || { ...FALLBACK_META, label: gateway.provider };
        const Icon = meta.icon;
        const isPending = pendingProvider === gateway.provider;

        return (
          <button
            key={gateway.provider}
            type="button"
            className={cn(styles.option, styles[`tint-${meta.tint}`])}
            style={{ "--index": index }}
            onClick={() => onSelect(gateway.provider)}
            disabled={disabled}
            data-pending={isPending || undefined}
          >
            <span className={styles.iconBadge}>
              <Icon size={20} strokeWidth={2} />
            </span>
            <span className={styles.text}>
              <span className={styles.label}>{meta.label}</span>
              <span className={styles.description}>{meta.description}</span>
            </span>
            <span className={styles.trailing}>
              {isPending ? <Loader2 size={18} className={styles.spin} /> : <ChevronRight size={18} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
