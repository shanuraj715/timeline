"use client";

import Link from "next/link";
import { Coins } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { cn } from "@/lib/utils";
import styles from "./credits-badge.module.scss";

export function CreditsBadge({ className }) {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <Link href="/dashboard/billing" className={cn(styles.badge, className)}>
      <Coins size={14} />
      {user.credits ?? 0}
    </Link>
  );
}
