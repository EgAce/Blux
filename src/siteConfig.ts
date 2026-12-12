/**
 * BluxMC Portal Configuration
 *
 * Production Secrets (Configure in Vercel Project Settings -> Environment Variables):
 * - DISCORD_WEBHOOK_URL : Private #store-orders Discord webhook (used by /api/order)
 * - STAFF_WEBHOOK_URL   : Private #staff-tickets / #appeals Discord webhook (used by /api/ticket)
 * - VITE_ADMIN_PASSCODE : Staff passcode for the hidden Admin Orders modal (?admin=true or Ctrl+Shift+A)
 */

// CHANGE BEFORE LAUNCH or override via VITE_ADMIN_PASSCODE in Vercel Environment Variables
export const ADMIN_FALLBACK_PASSCODE = "bluxadmin2026";

export function getAdminPasscode(): string {
  const envPasscode = import.meta.env.VITE_ADMIN_PASSCODE;
  return typeof envPasscode === "string" && envPasscode.trim().length > 0
    ? envPasscode.trim()
    : ADMIN_FALLBACK_PASSCODE;
}

export const CUSTOM_SKINS: Record<string, string> = {
  egrudraksh: "https://mc-heads.net/avatar/slrns/64",
};

export const CUSTOM_SKIN_FALLBACKS: Record<string, string> = {
  egrudraksh: "https://minotar.net/helm/slrns/64.png",
};

export const STORE_SPOTLIGHT = {
  enabled: true,
  rankId: "rank-legend", // Highlights Legend Rank (or swap to "rank-reap", etc.)
  eyebrow: "MOST POPULAR • BEST VALUE STARTER",
  badgeText: "BEST VALUE",
  headline: "Legend Rank — Best Value Starter",
  description:
    "Start strong with the [LEGEND] prefix, exclusive /kit legend (7-day cooldown), 4 /sethome slots, and 5 Auction House slots.",
  ctaLabel: "Quick Buy",
};
