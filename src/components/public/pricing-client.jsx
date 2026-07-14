"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Tag } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { loadRazorpayCheckout } from "@/lib/razorpay";
import { useAuth } from "@/components/providers/auth-provider";
import { toast } from "sonner";
import styles from "./pricing-client.module.scss";

function formatPrice(paise, currency) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(paise / 100);
}

export function PricingClient({ plans, gateways, isLoggedIn }) {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [pendingPlan, setPendingPlan] = useState(null); // plan the user clicked "buy" on
  const [mockOrder, setMockOrder] = useState(null); // { orderId, plan }
  const [processing, setProcessing] = useState(false);

  // Coupon state is per-plan-card, since a coupon may only be valid for
  // some plans — keyed by plan id rather than a single shared field.
  const [couponInputs, setCouponInputs] = useState({});
  const [appliedCoupons, setAppliedCoupons] = useState({});
  const [applyingCoupon, setApplyingCoupon] = useState(null); // plan id currently being validated

  async function handleApplyCoupon(plan) {
    const code = (couponInputs[plan.id] || "").trim();
    if (!code) return;
    setApplyingCoupon(plan.id);
    try {
      const result = await apiFetch("/api/coupons/apply", {
        method: "POST",
        body: JSON.stringify({ code, planId: plan.id }),
      });
      setAppliedCoupons((prev) => ({ ...prev, [plan.id]: { code: code.toUpperCase(), ...result } }));
      toast.success("Coupon applied");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't apply that coupon.");
    } finally {
      setApplyingCoupon(null);
    }
  }

  function handleBuyClick(plan) {
    if (!isLoggedIn) {
      router.push(`/login?next=/pricing`);
      return;
    }
    if (gateways.length === 0) {
      toast.error("No payment methods are available right now.");
      return;
    }
    if (gateways.length === 1) {
      startCheckout(plan, gateways[0].provider);
    } else {
      setPendingPlan(plan);
    }
  }

  async function startCheckout(plan, provider) {
    setProcessing(true);
    try {
      const couponCode = appliedCoupons[plan.id]?.code;
      const data = await apiFetch("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ planId: plan.id, gatewayProvider: provider, ...(couponCode ? { couponCode } : {}) }),
      });

      if (provider === "mock") {
        setMockOrder({ orderId: data.orderId, plan });
        setPendingPlan(null);
        return;
      }

      if (provider === "razorpay") {
        await openRazorpayCheckout(data, plan);
        return;
      }

      toast.error("This payment method isn't available yet.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to start checkout.");
    } finally {
      setProcessing(false);
      setPendingPlan(null);
    }
  }

  async function openRazorpayCheckout(order, plan) {
    try {
      const Razorpay = await loadRazorpayCheckout();
      const rzp = new Razorpay({
        key: order.keyId,
        order_id: order.gatewayOrderId,
        amount: order.amount,
        currency: order.currency,
        name: "Timeline",
        description: `${plan.name} — ${plan.credits} credits`,
        handler: async (response) => {
          try {
            await apiFetch("/api/payments/verify", {
              method: "POST",
              body: JSON.stringify({
                orderId: order.orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            await refreshUser();
            toast.success(`${plan.credits} credits added to your account!`);
            router.refresh();
          } catch (err) {
            toast.error(err instanceof ApiError ? err.message : "Payment verification failed.");
          }
        },
      });
      rzp.open();
    } catch {
      toast.error("Couldn't load the Razorpay checkout. Please try again.");
    }
  }

  async function confirmMockPayment() {
    if (!mockOrder) return;
    setProcessing(true);
    try {
      const data = await apiFetch(`/api/payments/mock/${mockOrder.orderId}/complete`, { method: "POST" });
      await refreshUser();
      toast.success(`${mockOrder.plan.credits} credits added! New balance: ${data.credits}`);
      setMockOrder(null);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to complete payment.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <>
      <div className={styles.grid}>
        {plans.map((plan) => {
          const applied = appliedCoupons[plan.id];
          return (
            <Card key={plan.id} className={styles.planCard}>
              <CardHeader>
                <div className={styles.planHeader}>
                  <CardTitle>{plan.name}</CardTitle>
                  {plan.isFeatured && <Badge>Popular</Badge>}
                </div>
                {plan.description && <CardDescription>{plan.description}</CardDescription>}
              </CardHeader>
              <CardContent>
                {applied ? (
                  <div className={styles.priceRow}>
                    <p className={styles.priceStruck}>{formatPrice(plan.priceInPaise, plan.currency)}</p>
                    <p className={styles.price}>{formatPrice(applied.finalAmount, plan.currency)}</p>
                  </div>
                ) : (
                  <p className={styles.price}>{formatPrice(plan.priceInPaise, plan.currency)}</p>
                )}
                <p className={styles.credits}>
                  <Check size={16} /> {plan.credits} credits
                </p>

                {isLoggedIn && (
                  <div className={styles.couponRow}>
                    {applied ? (
                      <Badge variant="secondary" className={styles.couponBadge}>
                        <Tag size={12} /> {applied.code} applied
                      </Badge>
                    ) : (
                      <div className={styles.couponInputRow}>
                        <Input
                          placeholder="Coupon code"
                          value={couponInputs[plan.id] || ""}
                          onChange={(e) => setCouponInputs((prev) => ({ ...prev, [plan.id]: e.target.value }))}
                          className={styles.couponInput}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={applyingCoupon === plan.id || !couponInputs[plan.id]}
                          onClick={() => handleApplyCoupon(plan)}
                        >
                          {applyingCoupon === plan.id ? <Loader2 size={14} className={styles.spin} /> : "Apply"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button className={styles.buyButton} onClick={() => handleBuyClick(plan)} disabled={processing}>
                  Buy now
                </Button>
              </CardFooter>
            </Card>
          );
        })}
        {plans.length === 0 && <p className={styles.empty}>No pricing plans are available right now.</p>}
      </div>

      {/* Gateway picker, shown only when more than one payment method is enabled */}
      <Dialog open={Boolean(pendingPlan)} onOpenChange={(open) => !open && setPendingPlan(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Choose a payment method</DialogTitle>
            <DialogDescription>
              {pendingPlan && `${pendingPlan.name} — ${formatPrice(pendingPlan.priceInPaise, pendingPlan.currency)}`}
            </DialogDescription>
          </DialogHeader>
          <div className={styles.gatewayList}>
            {gateways.map((g) => (
              <Button
                key={g.provider}
                variant="outline"
                className={styles.gatewayButton}
                disabled={processing}
                onClick={() => startCheckout(pendingPlan, g.provider)}
              >
                {g.provider === "mock" ? "Test payment (no real charge)" : g.provider}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Mock gateway "simulate payment" confirmation */}
      <Dialog open={Boolean(mockOrder)} onOpenChange={(open) => !open && setMockOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Simulate payment</DialogTitle>
            <DialogDescription>
              This is a test payment gateway — no real money will be charged.
              {mockOrder && ` You're buying ${mockOrder.plan.name} (${mockOrder.plan.credits} credits).`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMockOrder(null)} disabled={processing}>
              Cancel
            </Button>
            <Button onClick={confirmMockPayment} disabled={processing}>
              {processing ? <Loader2 size={16} className={styles.spin} /> : "Simulate successful payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
