"use client";

import { Coins } from "lucide-react";
import { useCurrency } from "@/lib/currency";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import styles from "./currency-switcher.module.scss";

export function CurrencySwitcher() {
  const { currency, currencies, setCurrency, loading } = useCurrency();

  // No point offering a switcher when there's nothing to switch to.
  if (loading || currencies.length <= 1) return null;

  const active = currencies.find((c) => c.code === currency);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={styles.trigger} aria-label="Change currency">
          <Coins size={14} />
          {active ? `${active.symbol} ${active.code}` : "Currency"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {currencies.map((c) => (
          <DropdownMenuItem key={c.code} onSelect={() => setCurrency(c.code)}>
            {c.symbol} {c.code} — {c.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
