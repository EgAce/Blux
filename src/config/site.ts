export const SITE_CONFIG = {
  serverName: "BluxMC",
  edition: "Java Edition",
  version: "1.21.11",
  serverIp: "play.bluxmc.fun",
  discordInviteUrl: "https://discord.gg/7uU4Rm62MX",
  discordDisplayText: "DISCORD.GG/7UU4RM62MX",
  heroBannerUrl: "/banner.webp",
  heroBannerFallbackUrl: "https://i.postimg.cc/L5yN85jR/watermark-removed-1000163438.webp",
  heroLogos: ["/logo1.png", "/logo2.webp"],
  heroLogoFallbacks: [
    "https://i.postimg.cc/bJy5yK47/image.png",
    "https://i.postimg.cc/yYxzXSp4/blux-1.webp",
  ],
  iconLogoUrl: "/logo2.webp",
  iconLogoFallbackUrl: "https://i.postimg.cc/yYxzXSp4/blux-1.webp",
  phonePeQrUrl: "/qr.png",
  phonePeQrFallbackUrl: "https://i.postimg.cc/vZ99TDsW/image.png",
} as const;

export type NavTab = "home" | "rules" | "store" | "staff" | "admin";
export type RuleCategory = "home" | "minecraft" | "discord";
