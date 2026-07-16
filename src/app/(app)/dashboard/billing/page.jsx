"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CreditCard } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { apiFetch, ApiError } from "@/lib/apiClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import styles from "./page.module.scss";

const STATUS_VARIANT = { paid: "success", created: "secondary", failed: "destructive", cancelled: "warning" };

// Always formats from the order's own stored currency (never the viewer's
// currently active currency) — a past order is a locked-in historical
// snapshot, not something that should re-price itself. `undefined` locale
// lets Intl render the correct symbol/decimals for any currency code.
function formatPrice(paise, currency) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(paise / 100);
}

export default function BillingPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    apiFetch("/api/payments/orders")
      .then((data) => setOrders(data.orders))
      .catch((err) => {
        if (err instanceof ApiError) toast.error(err.message);
        setOrders([]);
      });
  }, []);

  return (
    <div className={styles.container}>
      <div>
        <h1 className={styles.title}>Billing</h1>
        <p className={styles.subtitle}>Your credit balance and purchase history.</p>
      </div>

      <Card>
        <CardContent className={styles.balanceRow}>
          <div className={styles.balanceLeft}>
            <CreditCard size={20} className={styles.balanceIcon} />
            <div>
              <p className={styles.balanceLabel}>Current balance</p>
              <p className={styles.balanceValue}>{user?.credits ?? 0} credits</p>
            </div>
          </div>
          <Button asChild>
            <Link href="/pricing">Buy more credits</Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Order history</CardTitle>
          <CardDescription>All your credit purchases.</CardDescription>
        </CardHeader>
        <CardContent className={styles.ordersContent}>
          {orders === null && <p className={styles.mutedText}>Loading…</p>}
          {orders?.length === 0 && <p className={styles.mutedText}>No orders yet.</p>}
          {orders?.map((order) => (
            <div key={order.id} className={styles.orderRow}>
              <div>
                <p className={styles.orderPlan}>{order.plan?.name || "Credits"}</p>
                <p className={styles.orderMeta}>
                  {order.credits} credits · {order.gatewayProvider} ·{" "}
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className={styles.orderRight}>
                <span className={styles.orderAmount}>{formatPrice(order.amount, order.currency)}</span>
                <Badge variant={STATUS_VARIANT[order.status] || "secondary"}>{order.status}</Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
