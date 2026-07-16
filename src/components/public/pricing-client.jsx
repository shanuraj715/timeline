"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Tag, X } from "lucide-react";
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
import { loadRazorpayCheckout, unloadRazorpayCheckout } from "@/lib/razorpay";
import { useAuth } from "@/components/providers/auth-provider";
import { PaymentMethodPicker } from "./payment-method-picker";
import { PaymentResultDialog } from "./payment-result-dialog";
import { toast } from "sonner";
import styles from "./pricing-client.module.scss";

// `undefined` locale lets Intl use the runtime's own locale while still
// rendering the correct symbol/decimal-places for whatever `currency` code
// is given.
function formatPrice(paise, currency) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(paise / 100);
}

export function PricingClient({ plans, gateways, isLoggedIn, currency: detectedCurrency }) {
  const router = useRouter();
  const { refreshUser } = useAuth();
  // `currency` is resolved server-side (see pricing/page.jsx's
  // getDetectedCurrency()) so the correct one is already in the first HTML
  // — no client-side detection gap, so no flash of a fallback currency
  // before swapping to the real one. Only falls back here if detection
  // itself came back empty (e.g. no currencies configured at all).
  const currency = detectedCurrency || Object.keys(plans[0]?.prices || {})[0] || "INR";
  const [pendingPlan, setPendingPlan] = useState(null); // plan the user clicked "buy" on
  const [checkoutStep, setCheckoutStep] = useState("coupon"); // "coupon" | "gateway", within the same dialog
  const [mockOrder, setMockOrder] = useState(null); // { orderId, plan }
  const [paymentResult, setPaymentResult] = useState(null); // { status: "success" | "failure", plan, credits?, message? }
  const [processing, setProcessing] = useState(false);
  const [pendingProvider, setPendingProvider] = useState(null); // which gateway option is mid-request, for its own spinner
  const rzpRef = useRef(null); // current Razorpay checkout instance, so it can be closed rather than orphaned

  // Coupons are still tracked per plan id (a plan card keeps showing its
  // discount if the user backs out and comes back later), but the coupon
  // field itself is asked once — in the buy dialog for whichever plan is
  // currently pending — rather than cluttering every single plan card.
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupons, setAppliedCoupons] = useState({});
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Full teardown (not just closing the modal — see unloadRazorpayCheckout's
  // own comment) for whatever exit path wasn't already covered by the
  // handler/ondismiss callbacks below: browser back button, closing the
  // tab, or any other way this component can go away while checkout is
  // still open. A client-side route change doesn't reload the page, so
  // without this the widget and its script just keep running after the
  // user navigates away.
  useEffect(() => {
    return () => {
      rzpRef.current?.close();
      rzpRef.current = null;
      unloadRazorpayCheckout();
    };
  }, []);

  async function handleApplyCoupon() {
    const code = couponInput.trim();
    if (!code || !pendingPlan) return;
    setApplyingCoupon(true);
    try {
      const result = await apiFetch("/api/coupons/apply", {
        method: "POST",
        body: JSON.stringify({ code, planId: pendingPlan.id, currency }),
      });
      setAppliedCoupons((prev) => ({ ...prev, [pendingPlan.id]: { code: code.toUpperCase(), ...result } }));
      toast.success("Coupon applied");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't apply that coupon.");
    } finally {
      setApplyingCoupon(false);
    }
  }

  function handleRemoveCoupon() {
    if (!pendingPlan) return;
    setAppliedCoupons((prev) => {
      const next = { ...prev };
      delete next[pendingPlan.id];
      return next;
    });
    setCouponInput("");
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
    setCouponInput("");
    setCheckoutStep("coupon");
    setPendingPlan(plan);
  }

  function handleContinueFromCoupon() {
    if (gateways.length === 1) {
      startCheckout(pendingPlan, gateways[0].provider);
    } else {
      setCheckoutStep("gateway");
    }
  }

  async function startCheckout(plan, provider) {
    setProcessing(true);
    setPendingProvider(provider);
    try {
      const couponCode = appliedCoupons[plan.id]?.code;
      const data = await apiFetch("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({
          planId: plan.id,
          gatewayProvider: provider,
          currency,
          ...(couponCode ? { couponCode } : {}),
        }),
      });

      if (provider === "mock") {
        setMockOrder({ orderId: data.orderId, plan });
        setPendingPlan(null);
        return;
      }

      if (provider === "razorpay") {
        // Close our own dialog (and let its scroll-lock fully release)
        // *before* Razorpay's overlay opens and applies its own — opening
        // Razorpay first and closing ours afterward, as this used to do,
        // raced the two libraries' body-scroll-lock logic against each
        // other and could leave the page's real content scrolled out from
        // under a blank body, showing as a plain white backdrop behind the
        // widget instead of the dimmed pricing page.
        setPendingPlan(null);
        await new Promise((resolve) => requestAnimationFrame(resolve));
        await openRazorpayCheckout(data, plan);
        return;
      }

      toast.error("This payment method isn't available yet.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to start checkout.");
    } finally {
      setProcessing(false);
      setPendingProvider(null);
      setPendingPlan(null);
    }
  }

  async function openRazorpayCheckout(order, plan) {
    try {
      const Razorpay = await loadRazorpayCheckout();

      // Close out any previous attempt before opening a new one — e.g. the
      // user opened checkout, backed out without paying, and hit "Buy"
      // again. Without this, a second widget/iframe piles up alongside the
      // never-closed first one, each independently fetching its own set of
      // payment-method chunks in the background.
      rzpRef.current?.close();

      const rzp = new Razorpay({
        key: order.keyId,
        order_id: order.gatewayOrderId,
        amount: order.amount,
        currency: order.currency,
        name: "Timeline",
        description: `${plan.name} — ${plan.credits} credits`,
        modal: {
          // Fires when the user closes Razorpay's own modal (X button,
          // clicking outside) without completing payment — checkout is
          // fully done at that point, so tear the whole script down rather
          // than leaving it loaded on the off chance they retry.
          ondismiss: () => {
            rzpRef.current = null;
            unloadRazorpayCheckout();
          },
        },
        handler: async (response) => {
          rzpRef.current = null;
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
            setPaymentResult({ status: "success", plan, credits: plan.credits });
            router.refresh();
          } catch (err) {
            setPaymentResult({
              status: "failure",
              plan,
              message: err instanceof ApiError ? err.message : "Payment verification failed.",
            });
          } finally {
            // Payment is settled (or definitively failed) either way — the
            // widget has nothing left to do, so stop it from continuing to
            // run in the background regardless of where the user goes next.
            unloadRazorpayCheckout();
          }
        },
      });
      rzpRef.current = rzp;
      rzp.open();
    } catch {
      toast.error("Couldn't load the Razorpay checkout. Please try again.");
    }
  }

  async function confirmMockPayment() {
    if (!mockOrder) return;
    setProcessing(true);
    try {
      await apiFetch(`/api/payments/mock/${mockOrder.orderId}/complete`, { method: "POST" });
      await refreshUser();
      setPaymentResult({ status: "success", plan: mockOrder.plan, credits: mockOrder.plan.credits });
      setMockOrder(null);
      router.refresh();
    } catch (err) {
      setPaymentResult({
        status: "failure",
        plan: mockOrder.plan,
        message: err instanceof ApiError ? err.message : "Failed to complete payment.",
      });
      setMockOrder(null);
    } finally {
      setProcessing(false);
    }
  }

  function handleRetryPayment() {
    const plan = paymentResult?.plan;
    setPaymentResult(null);
    if (plan) handleBuyClick(plan);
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
                    <p className={styles.priceStruck}>{formatPrice(plan.prices[currency], currency)}</p>
                    <p className={styles.price}>{formatPrice(applied.finalAmount, currency)}</p>
                  </div>
                ) : (
                  <p className={styles.price}>{formatPrice(plan.prices[currency], currency)}</p>
                )}
                <p className={styles.credits}>
                  <Check size={16} /> {plan.credits} credits
                </p>

                {applied && (
                  <div className={styles.couponRow}>
                    <Badge variant="secondary" className={styles.couponBadge}>
                      <Tag size={12} /> {applied.code} applied
                    </Badge>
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

      {/* Buy flow: a coupon step (asked once, regardless of plan or gateway
          count) followed by a payment-method step — skipped straight to
          checkout when only one gateway is enabled. */}
      <Dialog open={Boolean(pendingPlan)} onOpenChange={(open) => !open && setPendingPlan(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{checkoutStep === "coupon" ? "Have a coupon?" : "Choose a payment method"}</DialogTitle>
            <DialogDescription>
              {pendingPlan &&
                (appliedCoupons[pendingPlan.id] ? (
                  <>
                    {pendingPlan.name} —{" "}
                    <span className={styles.priceStruck}>
                      {formatPrice(pendingPlan.prices[currency], currency)}
                    </span>{" "}
                    {formatPrice(appliedCoupons[pendingPlan.id].finalAmount, currency)}
                  </>
                ) : (
                  `${pendingPlan.name} — ${formatPrice(pendingPlan.prices[currency], currency)}`
                ))}
            </DialogDescription>
          </DialogHeader>

          {checkoutStep === "coupon" ? (
            <div className={styles.couponStep}>
              {pendingPlan && appliedCoupons[pendingPlan.id] ? (
                <div className={styles.appliedCoupon}>
                  <span className={styles.appliedCouponLabel}>
                    <Tag size={14} />
                    {appliedCoupons[pendingPlan.id].code} applied
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className={styles.removeCouponButton}
                    aria-label="Remove coupon"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className={styles.couponInputRow}>
                  <Input
                    placeholder="Coupon code (optional)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className={styles.couponInput}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={applyingCoupon || !couponInput}
                    onClick={handleApplyCoupon}
                  >
                    {applyingCoupon ? <Loader2 size={14} className={styles.spin} /> : "Apply"}
                  </Button>
                </div>
              )}
              <Button className={styles.buyButton} onClick={handleContinueFromCoupon} disabled={processing}>
                Continue
              </Button>
            </div>
          ) : (
            <PaymentMethodPicker
              gateways={gateways}
              onSelect={(provider) => startCheckout(pendingPlan, provider)}
              pendingProvider={pendingProvider}
              disabled={processing}
            />
          )}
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

      <PaymentResultDialog result={paymentResult} onClose={() => setPaymentResult(null)} onRetry={handleRetryPayment} />
    </>
  );
}
