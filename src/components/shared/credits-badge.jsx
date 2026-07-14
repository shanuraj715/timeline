"use client";

import Link from "next/link";
import { Coins } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import styles from "./credits-badge.module.scss";

export function CreditsBadge() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <Link href="/dashboard/billing" className={styles.badge}>
      <Coins size={14} />
      {user.credits ?? 0}
    </Link>
  );
}
