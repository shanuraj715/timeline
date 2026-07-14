"use client";

import { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import { Check, Coins, Loader2, Lock, X } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  useTimelineTheme,
  useThemeCatalog,
  useSetBaseTheme,
  useAddThemeOverride,
  useRemoveThemeOverride,
} from "@/hooks/useThemes";
import { useCreditConfirm } from "@/hooks/useCreditConfirm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import styles from "./theme-panel.module.scss";

function ThemeSwatch({ theme }) {
  return (
    <span
      className={styles.swatch}
      style={{
        backgroundImage: theme.imageUrl
          ? `url(${theme.imageUrl})`
          : `linear-gradient(135deg, ${theme.colors.primary}, ${theme.colors.secondary})`,
      }}
    />
  );
}

function dateInputValue(date) {
  return format(new Date(date), "yyyy-MM-dd");
}

export function ThemePanel({ slug, canChangeTheme }) {
  const { user, refreshUser } = useAuth();
  const { data: themeState, isLoading } = useTimelineTheme(slug);
  const { data: catalog, isLoading: catalogLoading } = useThemeCatalog(slug, canChangeTheme);
  const setBaseTheme = useSetBaseTheme(slug);
  const addOverride = useAddThemeOverride(slug);
  const removeOverride = useRemoveThemeOverride(slug);
  const { confirmSpend, dialog: creditConfirmDialog } = useCreditConfirm();

  const [overrideThemeId, setOverrideThemeId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [label, setLabel] = useState("");

  async function handleUseTheme(theme) {
    if (!theme.isUnlocked) {
      const ok = await confirmSpend({
        cost: theme.priceCredits,
        description: `Unlock "${theme.name}" for this timeline for ${theme.priceCredits} credits. This is a one-time purchase — anyone with permission can reuse it on this timeline afterward for free.`,
      });
      if (!ok) return;
    }
    try {
      await setBaseTheme.mutateAsync(theme.id);
      await refreshUser();
      toast.success("Theme applied");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleAddOverride(e) {
    e.preventDefault();
    if (!overrideThemeId || !startDate || !endDate) {
      toast.error("Pick a theme and a date range");
      return;
    }
    const selectedTheme = catalog?.find((t) => t.id === overrideThemeId);
    if (selectedTheme && !selectedTheme.isUnlocked) {
      const ok = await confirmSpend({
        cost: selectedTheme.priceCredits,
        description: `Unlock "${selectedTheme.name}" for this timeline for ${selectedTheme.priceCredits} credits, applied to ${startDate} – ${endDate}. This is a one-time purchase — anyone with permission can reuse it on this timeline afterward for free.`,
      });
      if (!ok) return;
    }
    try {
      await addOverride.mutateAsync({ themeId: overrideThemeId, startDate, endDate, label });
      await refreshUser();
      toast.success("Date theme added");
      setOverrideThemeId("");
      setStartDate("");
      setEndDate("");
      setLabel("");
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleRemoveOverride(id) {
    try {
      await removeOverride.mutateAsync(id);
      toast.success("Removed");
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (isLoading) {
    return (
      <div className={styles.wrapper}>
        <Skeleton className={styles.skeletonCard} />
      </div>
    );
  }

  const baseTheme = themeState?.baseTheme;
  const overrides = themeState?.overrides ?? [];

  return (
    <div className={styles.wrapper}>
      <Card>
        <CardHeader>
          <CardTitle>Current theme</CardTitle>
          <CardDescription>Applies to the whole timeline unless a specific date has its own theme below.</CardDescription>
        </CardHeader>
        <CardContent>
          {baseTheme ? (
            <div className={styles.currentTheme}>
              <ThemeSwatch theme={baseTheme} />
              <div>
                <p className={styles.themeName}>{baseTheme.name}</p>
                {baseTheme.category && <p className={styles.themeCategory}>{baseTheme.category}</p>}
              </div>
            </div>
          ) : (
            <p className={styles.emptyText}>No theme set yet — using the default look.</p>
          )}
        </CardContent>
      </Card>

      {canChangeTheme && (
        <Card>
          <CardHeader>
            <CardTitle>Choose a theme</CardTitle>
            <CardDescription>
              Changing to a paid theme unlocks it for this timeline forever, using credits from your own
              balance.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.creditsRow}>
              <span className={styles.creditsBalance}>
                <Coins size={14} /> {user?.credits ?? 0} credits
              </span>
              <Link href="/dashboard/billing" className={styles.buyLink}>
                Buy more
              </Link>
            </div>

            {catalogLoading ? (
              <Skeleton className={styles.skeletonGrid} />
            ) : (
              <div className={styles.themeGrid}>
                {catalog?.map((theme) => (
                  <div key={theme.id} className={styles.themeCard}>
                    <ThemeSwatch theme={theme} />
                    <div className={styles.themeCardBody}>
                      <p className={styles.themeName}>{theme.name}</p>
                      {theme.category && <p className={styles.themeCategory}>{theme.category}</p>}
                      <div className={styles.themeCardMeta}>
                        {theme.isCurrent ? (
                          <Badge variant="secondary">
                            <Check size={12} /> Current
                          </Badge>
                        ) : theme.priceCredits === 0 ? (
                          <Badge variant="secondary">Free</Badge>
                        ) : theme.isUnlocked ? (
                          <Badge variant="secondary">Unlocked</Badge>
                        ) : (
                          <Badge variant="outline">
                            <Lock size={12} /> {theme.priceCredits} credits
                          </Badge>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant={theme.isCurrent ? "outline" : "default"}
                        disabled={theme.isCurrent || setBaseTheme.isPending}
                        onClick={() => handleUseTheme(theme)}
                        className={styles.useButton}
                      >
                        {setBaseTheme.isPending ? <Loader2 size={14} className={styles.spinIcon} /> : null}
                        {theme.isCurrent ? "In use" : theme.isUnlocked ? "Use this theme" : `Unlock & use`}
                      </Button>
                    </div>
                  </div>
                ))}
                {catalog?.length === 0 && <p className={styles.emptyText}>No published themes yet.</p>}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {canChangeTheme && (
        <Card>
          <CardHeader>
            <CardTitle>Theme for specific dates</CardTitle>
            <CardDescription>
              Give a date range its own theme — like a birthday theme for June 1st — which auto-applies
              whenever that day is viewed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddOverride} className={styles.overrideForm}>
              <div className={styles.field}>
                <Label>Theme</Label>
                <Select value={overrideThemeId} onValueChange={setOverrideThemeId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a theme" />
                  </SelectTrigger>
                  <SelectContent>
                    {catalog?.map((theme) => (
                      <SelectItem key={theme.id} value={theme.id}>
                        {theme.name} {theme.priceCredits > 0 && !theme.isUnlocked ? `(${theme.priceCredits} credits)` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className={styles.dateRow}>
                <div className={styles.field}>
                  <Label htmlFor="override-start">Start date</Label>
                  <Input id="override-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className={styles.field}>
                  <Label htmlFor="override-end">End date</Label>
                  <Input id="override-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
              <div className={styles.field}>
                <Label htmlFor="override-label">Label (optional)</Label>
                <Input
                  id="override-label"
                  placeholder="e.g. Sam's birthday"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={addOverride.isPending} className={styles.submitButton}>
                {addOverride.isPending && <Loader2 size={16} className={styles.spinIcon} />}
                Add date theme
              </Button>
            </form>

            {overrides.length > 0 && (
              <div className={styles.overrideList}>
                {overrides.map((o) => (
                  <div key={o.id} className={styles.overrideRow}>
                    <ThemeSwatch theme={o.theme} />
                    <div className={styles.overrideInfo}>
                      <p className={styles.themeName}>{o.label || o.theme.name}</p>
                      <p className={styles.themeCategory}>
                        {dateInputValue(o.startDate)} – {dateInputValue(o.endDate)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemoveOverride(o.id)}
                      disabled={removeOverride.isPending}
                      aria-label="Remove date theme"
                    >
                      <X size={16} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {creditConfirmDialog}
    </div>
  );
}
