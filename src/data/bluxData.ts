import { RuleCategory } from "../config/site";
import { sanitizeSingleLine } from "../utils/sanitize";

export interface NewsPost {
  id: string;
  title: string;
  author: string;
  authorAvatar: string;
  publishedLabel: string;
  category: string;
  greeting: string;
  headline: string;
  summaryParagraphs: string[];
  detailsHeading: string;
  detailsBullets: string[];
  fullPostSections: {
    heading: string;
    items: string[];
  }[];
}

export interface RuleEntry {
  number: string;
  title: string;
  description: string;
  punishment: string;
}

export interface RuleSectionContent {
  id: RuleCategory;
  sidebarLabel: string;
  title: string;
  lastUpdated: string;
  introParagraphs?: string[];
  signOff?: string;
  rules?: RuleEntry[];
}

export interface StoreItem {
  id: string;
  name: string;
  category: "ranks" | "coins";
  priceInr: number;
  priceUsd: string;
  subtitle: string;
  accentLabel: string;
  perks: string[];
  deliveryCommand: string;
}

export type OrderStatus =
  | "Pending Verification"
  | "Approved & Delivered"
  | "Rejected / Invalid UTR";

export interface StoreOrder {
  id: string;
  createdAt: string;
  itemId: string;
  itemName: string;
  itemCategory: "ranks" | "coins";
  priceInr: number;
  priceUsd: string;
  buyerIgn: string;
  recipientIgn: string;
  isGift: boolean;
  giftNote?: string;
  javaIgn: string;
  paymentMobile: string;
  utr?: string;
  status: OrderStatus;
  deliveryCommand: string;
}

export function normalizeStoredOrder(raw: unknown): StoreOrder | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.paymentMobile !== "string") return null;
  const paymentMobile = obj.paymentMobile.replace(/\D/g, "").slice(0, 10);
  if (!/^[6-9]\d{9}$/.test(paymentMobile)) return null;

  const legacyIgn = sanitizeSingleLine(obj.javaIgn, 16);
  const buyerIgn = sanitizeSingleLine(obj.buyerIgn, 16) || legacyIgn;
  const recipientIgn = sanitizeSingleLine(obj.recipientIgn, 16) || buyerIgn;
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(buyerIgn) || !/^[a-zA-Z0-9_]{3,16}$/.test(recipientIgn)) {
    return null;
  }

  let status: OrderStatus = "Pending Verification";
  if (obj.status === "Approved & Delivered" || obj.status === "delivered") {
    status = "Approved & Delivered";
  } else if (obj.status === "Rejected / Invalid UTR" || obj.status === "rejected") {
    status = "Rejected / Invalid UTR";
  } else if (obj.status === "verified") {
    status = "Pending Verification";
  }

  const rawCmd = sanitizeSingleLine(obj.deliveryCommand, 100);
  const deliveryCommand = rawCmd.startsWith("/") ? rawCmd : `/${rawCmd}`;
  const itemCategory: "ranks" | "coins" =
    obj.itemCategory === "coins" || rawCmd.includes("coins give") ? "coins" : "ranks";

  const id = sanitizeSingleLine(obj.id, 24) || `BLUX-${Math.floor(1000 + Math.random() * 9000)}`;
  const itemName = sanitizeSingleLine(obj.itemName, 80) || "Store Package";
  const giftNote = sanitizeSingleLine(obj.giftNote, 60);
  const utr = sanitizeSingleLine(obj.utr, 40);

  return {
    id,
    createdAt: typeof obj.createdAt === "string" ? obj.createdAt : new Date().toISOString(),
    itemId: sanitizeSingleLine(obj.itemId, 40),
    itemName,
    itemCategory,
    priceInr: typeof obj.priceInr === "number" && Number.isFinite(obj.priceInr) ? obj.priceInr : 0,
    priceUsd: sanitizeSingleLine(obj.priceUsd, 20) || "$0",
    buyerIgn,
    recipientIgn,
    isGift: Boolean(obj.isGift),
    giftNote: giftNote || undefined,
    javaIgn: recipientIgn,
    paymentMobile,
    utr: utr || undefined,
    status,
    deliveryCommand,
  };
}

export const NEWS_POSTS: NewsPost[] = [
  {
    id: "season-launch-lifesteal",
    title: "BLUXMC LIFESTEAL SEASON 1 • 1.21.11",
    author: "BluxMC Staff",
    authorAvatar: "/logo2.webp",
    publishedLabel: "12 December 2026",
    category: "Announcements",
    greeting: "Hello everyone!",
    headline: "BluxMC India Lifesteal SMP is live on Minecraft 1.21.11!",
    summaryParagraphs: [
      "Welcome to BluxMC — a competitive, low-ping Indian Lifesteal SMP built for Minecraft 1.21.11 players.",
      "Eliminate rivals in PvP to steal their permanent hearts, craft Heart Crystals and Revive Beacons, form clans, and compete for server dominance across the Overworld, Nether, and End.",
    ],
    detailsHeading: "Server Information:",
    detailsBullets: [
      "Hosted in Mumbai, India for ultra-low latency across South Asia.",
      "Target Version: Minecraft 1.21.11.",
      "Lifesteal Cap: Maximum 20 Hearts (40 HP). Eliminate players or craft hearts to scale up.",
      "Fair Play Enforced: Strict GrimAC anti-cheat, balanced PvP progression, and active staff moderation.",
    ],
    fullPostSections: [
      {
        heading: "Core Lifesteal Mechanics",
        items: [
          "Every player starts with 10 Hearts (20 HP). Killing another player in combat transfers 1 Heart directly to you.",
          "Dropping to 0 Hearts results in elimination until a teammate crafts and activates a Revive Beacon with your username.",
          "Withdraw spare hearts with /withdraw <amount> into physical Heart items to store safely or trade with allies.",
          "Combat tagging lasts 15 seconds — logging out during active PvP results in instant death and heart loss.",
        ],
      },
      {
        heading: "World Borders & End Dimension Schedule",
        items: [
          "Overworld Border: 15,000 x 15,000 blocks centered around Spawn.",
          "Nether Border: 7,500 x 7,500 blocks with safe portal linking.",
          "The End opens every Saturday at 7:00 PM IST for clan Dragon Egg battles.",
        ],
      },
    ],
  },
  {
    id: "anti-cheat-clan-update",
    title: "CLAN WARS, ECONOMY & ANTI-CHEAT PATCH NOTES",
    author: "BluxMC Management",
    authorAvatar: "/logo1.png",
    publishedLabel: "08 December 2026",
    category: "Patch Notes",
    greeting: "Survivors,",
    headline: "Fresh optimizations for 1.21.11 clan battles, auction house listings, and combat stability.",
    summaryParagraphs: [
      "Following community feedback on Discord, we tightened crystal and mace PvP hit registration on our Mumbai node and expanded clan ally slots.",
    ],
    detailsHeading: "Key Changes:",
    detailsBullets: [
      "Increased Clan member limit from 6 to 8 players with shared /clan home permissions.",
      "Added /ah price filters and anti-scam confirmation screens for high-value trades.",
      "Updated GrimAC checks tuned specifically for 1.21.11 combat packets.",
    ],
    fullPostSections: [
      {
        heading: "Balance & Quality of Life",
        items: [
          "Auction House listing duration extended to 48 hours for all players.",
          "Spawn PvP arena boundary markers updated with clear visual combat alerts.",
          "Server TPS tuned for 20.00 stability during peak evening IST hours.",
        ],
      },
    ],
  },
];

export const RULE_SECTIONS: Record<RuleCategory, RuleSectionContent> = {
  home: {
    id: "home",
    sidebarLabel: "HOME",
    title: "BluxMC Official Rules",
    lastUpdated: "Last updated: 12 December 2026",
    introParagraphs: [
      "Welcome to the official rules page for BluxMC. Here you will find our network-wide guidelines for our 1.21.11 Lifesteal SMP and Discord community. Should you fail to abide by these rules, you may lose the ability to participate in our community.",
      "Please keep in mind at all times that members of our Staff team can issue disciplinary actions for offences not listed here, and that you are solely responsible for the security and integrity of your own Minecraft account. If you wish to report a possible rule violation or appeal a punishment, please visit our Support server on Discord using the link below.",
    ],
    signOff: "We hope you enjoy a safe and competitive experience on our server. Thank you!",
  },
  minecraft: {
    id: "minecraft",
    sidebarLabel: "MINECRAFT SERVER",
    title: "Minecraft Server Rules",
    lastUpdated: "Last updated: 12 December 2026",
    rules: [
      {
        number: "01.",
        title: "No Hacked Clients, Cheats, or Unfair Modifications",
        description:
          "Any modification that provides an unfair gameplay advantage — including KillAura, Reach, X-Ray resource packs/mods, AutoTotem, Crystal Aura, Baritone, or hardware macros/autoclickers — is strictly prohibited on BluxMC (1.21.11).",
        punishment: "30-day to Permanent IP/Account Ban",
      },
      {
        number: "02.",
        title: "No Duping, Exploits, or Lag Machines",
        description:
          "Abusing game glitches, chunk-loading lag machines, redstone clocks intended to drop TPS, or item duplication bugs must be reported immediately via Discord instead of exploited.",
        punishment: "Permanent Ban & Full Inventory Wipe",
      },
      {
        number: "03.",
        title: "No Ban Evasion or Alt-Account Heart Farming",
        description:
          "Using alternate Minecraft accounts to bypass active punishments, boost kill streaks, or farm extra Lifesteal hearts is forbidden and strictly logged.",
        punishment: "Permanent Ban on All Linked Accounts",
      },
      {
        number: "04.",
        title: "No Real-World Trading (IRL) or Cross-Server Scamming",
        description:
          "Buying or selling in-game items, hearts, spawners, or coins for real currency (UPI, PayPal, etc.) outside the official BluxMC Store is not allowed.",
        punishment: "Permanent Ban",
      },
      {
        number: "05.",
        title: "Chat Conduct, Respect & No Doxxing",
        description:
          "Keep global chat free of hate speech, slurs, harassment, or sharing private player information (doxxing/DDoS threats). Competitive banter is fine; targeted toxicity is not.",
        punishment: "Mute to Permanent Ban depending on severity",
      },
    ],
  },
  discord: {
    id: "discord",
    sidebarLabel: "DISCORD SERVER",
    title: "Discord Community Rules",
    lastUpdated: "Last updated: 12 December 2026",
    rules: [
      {
        number: "01.",
        title: "Follow Discord Terms of Service",
        description:
          "All members must meet Discord's minimum age requirement and abide by Discord's official Community Guidelines at all times.",
        punishment: "Immediate Kick / Ban",
      },
      {
        number: "02.",
        title: "No Spamming, Pinging Staff, or Mic Earrape",
        description:
          "Avoid flooding text channels, mass-mentioning roles or staff members, or playing disruptive audio inside public voice channels.",
        punishment: "Timeout / Channel Mute",
      },
      {
        number: "03.",
        title: "No NSFW Content or Malicious Links",
        description:
          "Posting explicit imagery, gore, IP loggers, token grabbers, or unverified executable files results in zero-tolerance removal.",
        punishment: "Permanent Discord & In-Game Ban",
      },
      {
        number: "04.",
        title: "No Unsolicited Advertising",
        description:
          "Promoting third-party Minecraft servers, Discord invites, or commercial links in public channels or member DMs is prohibited.",
        punishment: "Ban from Discord",
      },
      {
        number: "05.",
        title: "Use Proper Support Tickets",
        description:
          "For ban appeals, bug reports, or store support, open a structured ticket inside the designated #support channel rather than DMing staff.",
        punishment: "Ticket Closure / Warning",
      },
    ],
  },
};

export const STORE_ITEMS: StoreItem[] = [
  // Exact 6 Ranks (7-Day Kit Cooldown on every rank)
  {
    id: "rank-custom",
    name: "Custom Rank",
    category: "ranks",
    priceInr: 1550,
    priceUsd: "$16.78",
    subtitle: "Lifetime Custom Tier",
    accentLabel: "Custom Prefix & Perks",
    perks: [
      "Custom chat & tab prefix of your choice",
      "Exclusive Custom Rank Kit (/kit custom • 7-Day Cooldown)",
      "Access to /nick, /echest, /craft, /anvil & /hat",
      "15 /sethome slots & 20 Auction House (/ah) slots",
      "Highest server queue priority",
    ],
    deliveryCommand: "lp user {ign} parent add custom",
  },
  {
    id: "rank-reap",
    name: "Reap Rank",
    category: "ranks",
    priceInr: 1100,
    priceUsd: "$11.58",
    subtitle: "Lifetime Elite Rank",
    accentLabel: "Top Combat Tier",
    perks: [
      "[REAP] stylized prefix & bold chat color",
      "Exclusive Reap Rank Kit (/kit reap • 7-Day Cooldown)",
      "Portable /echest, /craft & /anvil access",
      "12 /sethome slots & 15 Auction House (/ah) slots",
      "Priority login queue during events",
    ],
    deliveryCommand: "lp user {ign} parent add reap",
  },
  {
    id: "rank-imposter",
    name: "Imposter Rank",
    category: "ranks",
    priceInr: 700,
    priceUsd: "$7.37",
    subtitle: "Lifetime Pro Rank",
    accentLabel: "Popular Rank",
    perks: [
      "[IMPOSTER] cyan-accent chat & tab prefix",
      "Exclusive Imposter Rank Kit (/kit imposter • 7-Day Cooldown)",
      "Portable /echest & /craft commands",
      "10 /sethome slots & 12 Auction House (/ah) slots",
      "Bypass standard player queue",
    ],
    deliveryCommand: "lp user {ign} parent add imposter",
  },
  {
    id: "rank-king",
    name: "King Rank",
    category: "ranks",
    priceInr: 350,
    priceUsd: "$3.69",
    subtitle: "Lifetime Royal Rank",
    accentLabel: "Clan Leader Pick",
    perks: [
      "[KING] gold-cyan crown prefix in chat & tab",
      "Exclusive King Rank Kit (/kit king • 7-Day Cooldown)",
      "Portable /echest command anywhere",
      "8 /sethome slots & 10 Auction House (/ah) slots",
      "Colored chat formatting access",
    ],
    deliveryCommand: "lp user {ign} parent add king",
  },
  {
    id: "rank-gladiator",
    name: "Gladiator Rank",
    category: "ranks",
    priceInr: 200,
    priceUsd: "$2.11",
    subtitle: "Lifetime Warrior Rank",
    accentLabel: "PvP Ready",
    perks: [
      "[GLADIATOR] distinct arena tag in chat & tab",
      "Exclusive Gladiator Rank Kit (/kit gladiator • 7-Day Cooldown)",
      "Portable /craft workbench command",
      "6 /sethome slots & 8 Auction House (/ah) slots",
      "Priority spawn protection notifications",
    ],
    deliveryCommand: "lp user {ign} parent add gladiator",
  },
  {
    id: "rank-legend",
    name: "Legend Rank",
    category: "ranks",
    priceInr: 100,
    priceUsd: "$1.05",
    subtitle: "Lifetime Starter Rank",
    accentLabel: "Starter Tier",
    perks: [
      "[LEGEND] tag in chat & player tab list",
      "Exclusive Legend Rank Kit (/kit legend • 7-Day Cooldown)",
      "4 /sethome slots (2 extra homes)",
      "5 Auction House (/ah) listing slots",
      "Supporter recognition on BluxMC (1.21.11)",
    ],
    deliveryCommand: "lp user {ign} parent add legend",
  },

  // Exact 6 Coin Packages
  {
    id: "coins-15600",
    name: "15600 Coins ❄",
    category: "coins",
    priceInr: 900,
    priceUsd: "$11",
    subtitle: "Mega Coin Vault",
    accentLabel: "Maximum Value",
    perks: [
      "15,600 BluxMC Store Coins added to your balance",
      "Spend in-game via /coinshop for kits, keys & perks",
      "Valid across BluxMC Lifesteal SMP (1.21.11)",
    ],
    deliveryCommand: "coins give {ign} 15600",
  },
  {
    id: "coins-7800",
    name: "7800 Coins ❄",
    category: "coins",
    priceInr: 530,
    priceUsd: "$6.5",
    subtitle: "Large Coin Pack",
    accentLabel: "Clan Favorite",
    perks: [
      "7,800 BluxMC Store Coins added to your balance",
      "Spend in-game via /coinshop for keys, boosts & tags",
      "Valid across BluxMC Lifesteal SMP (1.21.11)",
    ],
    deliveryCommand: "coins give {ign} 7800",
  },
  {
    id: "coins-5660",
    name: "5660 Coins ❄",
    category: "coins",
    priceInr: 375,
    priceUsd: "$4.6",
    subtitle: "Super Coin Pack",
    accentLabel: "Popular Pack",
    perks: [
      "5,660 BluxMC Store Coins added to your balance",
      "Spend in-game via /coinshop for seasonal items",
      "Valid across BluxMC Lifesteal SMP (1.21.11)",
    ],
    deliveryCommand: "coins give {ign} 5660",
  },
  {
    id: "coins-2800",
    name: "2800 Coins ❄",
    category: "coins",
    priceInr: 200,
    priceUsd: "$2.5",
    subtitle: "Medium Coin Pack",
    accentLabel: "Mid-Tier Pack",
    perks: [
      "2,800 BluxMC Store Coins added to your balance",
      "Spend in-game via /coinshop for crate keys & items",
      "Valid across BluxMC Lifesteal SMP (1.21.11)",
    ],
    deliveryCommand: "coins give {ign} 2800",
  },
  {
    id: "coins-1500",
    name: "1500 Coins ❄",
    category: "coins",
    priceInr: 100,
    priceUsd: "$1.2",
    subtitle: "Standard Coin Pack",
    accentLabel: "Quick Boost",
    perks: [
      "1,500 BluxMC Store Coins added to your balance",
      "Spend in-game via /coinshop immediately after verification",
      "Valid across BluxMC Lifesteal SMP (1.21.11)",
    ],
    deliveryCommand: "coins give {ign} 1500",
  },
  {
    id: "coins-700",
    name: "700 Coins ❄",
    category: "coins",
    priceInr: 75,
    priceUsd: "$0.80",
    subtitle: "Starter Coin Pack",
    accentLabel: "Entry Pack",
    perks: [
      "700 BluxMC Store Coins added to your balance",
      "Spend in-game via /coinshop for starter gear & tags",
      "Valid across BluxMC Lifesteal SMP (1.21.11)",
    ],
    deliveryCommand: "coins give {ign} 700",
  },
];
