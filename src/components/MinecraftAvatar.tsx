import React, { useEffect, useState } from "react";
import { SITE_CONFIG } from "../config/site";
import { CUSTOM_SKIN_FALLBACKS, CUSTOM_SKINS } from "../siteConfig";

const IGN_REGEX = /^[a-zA-Z0-9_]{3,16}$/;

export function getMinecraftAvatarUrl(ign: string, size = 64): string {
  const trimmed = ign.trim();
  const normalized = trimmed.toLowerCase();
  if (CUSTOM_SKINS[normalized]) {
    return CUSTOM_SKINS[normalized];
  }
  return `https://minotar.net/helm/${encodeURIComponent(trimmed)}/${size}.png`;
}

interface MinecraftAvatarProps {
  ign?: string | null;
  size?: number;
  alt?: string;
  className?: string;
  fallbackUrl?: string;
}

export const MinecraftAvatar: React.FC<MinecraftAvatarProps> = ({
  ign,
  size = 48,
  alt,
  className = "w-11 h-11 rounded-full bg-[#222227] border border-[#26262C] object-cover shrink-0",
  fallbackUrl = SITE_CONFIG.iconLogoFallbackUrl,
}) => {
  const trimmed = ign?.trim() ?? "";
  const normalized = trimmed.toLowerCase();
  const isValidIgn = IGN_REGEX.test(trimmed);
  const customPrimary = isValidIgn ? CUSTOM_SKINS[normalized] : undefined;
  const customSecondary = isValidIgn ? CUSTOM_SKIN_FALLBACKS[normalized] : undefined;

  const [stage, setStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setStage(0);
  }, [trimmed, size]);

  let src = fallbackUrl;
  if (isValidIgn) {
    if (customPrimary) {
      if (stage === 0) {
        src = customPrimary;
      } else if (stage === 1 && customSecondary) {
        src = customSecondary;
      } else {
        src = fallbackUrl;
      }
    } else if (stage === 0) {
      src = `https://minotar.net/helm/${encodeURIComponent(trimmed)}/${size}.png`;
    } else {
      src = fallbackUrl;
    }
  }

  const handleError = () => {
    if (!isValidIgn) return;
    if (customPrimary && customSecondary) {
      setStage((prev) => (prev === 0 ? 1 : 2));
    } else {
      setStage(2);
    }
  };

  return (
    <img
      src={src}
      alt={alt ?? (trimmed || "Player Skin Preview")}
      referrerPolicy="no-referrer"
      onError={handleError}
      className={className}
    />
  );
};
