import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Check,
  ClipboardList,
  Home,
  LogIn,
  LogOut,
  Play,
  Scale,
  Shield,
  Store,
} from "lucide-react";
import { NavTab, SITE_CONFIG } from "../config/site";
import { MinecraftAvatar } from "./MinecraftAvatar";

interface HeroBannerProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isAdminUnlocked: boolean;
  playerCount: number | null;
  discordOnline: number | null;
  copiedIp: boolean;
  onCopyIp: () => void;
  loggedInIgn: string | null;
  onOpenAuth: (mode: "login" | "register" | "admin") => void;
  onLogout: () => void;
}

const BASE_NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "rules", label: "Rules", icon: Scale },
  { id: "store", label: "Store", icon: Store },
  { id: "staff", label: "Staff", icon: Shield },
];

export const HeroBanner: React.FC<HeroBannerProps> = ({
  activeTab,
  onSelectTab,
  isAdminUnlocked,
  playerCount,
  discordOnline,
  copiedIp,
  onCopyIp,
  loggedInIgn,
  onOpenAuth,
  onLogout,
}) => {
  const [activeLogoIdx, setActiveLogoIdx] = useState(0);
  const [bannerStage, setBannerStage] = useState<"primary" | "fallback" | "gradient">("primary");
  const [logoFallbacks, setLogoFallbacks] = useState<Record<number, boolean>>({});

  const navItems = isAdminUnlocked
    ? [
        ...BASE_NAV_ITEMS,
        { id: "admin" as NavTab, label: "Admin Orders", icon: ClipboardList },
      ]
    : BASE_NAV_ITEMS;

  const navContainerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<NavTab, HTMLButtonElement | null>>({
    home: null,
    rules: null,
    store: null,
    staff: null,
    admin: null,
  });
  const [underlineStyle, setUnderlineStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // Auto-switch between the two BluxMC hero logos every 4.5 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveLogoIdx((prev) => (prev === 0 ? 1 : 0));
    }, 4500);
    return () => window.clearInterval(timer);
  }, [activeLogoIdx]);

  // Measure active navbar pill for smooth sliding #00B4FF underline
  useLayoutEffect(() => {
    const updateUnderline = () => {
      const container = navContainerRef.current;
      const activeEl = tabRefs.current[activeTab];
      if (!container || !activeEl) return;
      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      setUnderlineStyle({
        left: activeRect.left - containerRect.left,
        width: activeRect.width,
        ready: true,
      });
    };

    updateUnderline();
    window.addEventListener("resize", updateUnderline);
    return () => window.removeEventListener("resize", updateUnderline);
  }, [activeTab, isAdminUnlocked]);

  const handleToggleLogo = () => {
    setActiveLogoIdx((prev) => (prev === 0 ? 1 : 0));
  };

  const bannerSrc =
    bannerStage === "primary" ? SITE_CONFIG.heroBannerUrl : SITE_CONFIG.heroBannerFallbackUrl;

  return (
    <header className="relative w-full min-h-[345px] md:min-h-[380px] overflow-hidden bg-[#121214]">
      {/* Hero Background Artwork */}
      {bannerStage !== "gradient" ? (
        <img
          src={bannerSrc}
          alt={`${SITE_CONFIG.serverName} ${SITE_CONFIG.version} Lifesteal SMP banner`}
          referrerPolicy="no-referrer"
          onError={() =>
            setBannerStage((prev) => (prev === "primary" ? "fallback" : "gradient"))
          }
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02] pointer-events-none select-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#19232E] via-[#151820] to-[#121214]"
        />
      )}

      {/* Measured Scrim & Seamless Matte-Dark Bottom Fade */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(18,18,20,0.62) 0%, rgba(18,18,20,0.44) 42%, rgba(18,18,20,0.88) 84%, #121214 100%)",
        }}
      />

      {/* Foreground Content */}
      <div className="relative z-10 max-w-[1140px] mx-auto px-4 pt-5 pb-10 flex flex-col items-center">
        {/* Top Centered Navigation Bar + Top-Right Player Pill */}
        <div className="w-full relative flex flex-col md:flex-row items-center justify-center gap-3 mb-6 md:mb-8">
          <nav aria-label="Primary Navigation" className="flex justify-center">
            <div
              ref={navContainerRef}
              className="relative inline-flex flex-wrap items-center justify-center gap-2 sm:gap-5 pb-2.5"
            >
              {navItems.map(({ id, label, icon: Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    ref={(el) => {
                      tabRefs.current[id] = el;
                    }}
                    type="button"
                    onClick={() => onSelectTab(id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] sm:text-[14px] whitespace-nowrap shrink-0 cursor-pointer border transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF] ${
                      isActive
                        ? "bg-[#19191D]/85 text-white font-semibold border-[#00B4FF]/60"
                        : "bg-[#19191D]/40 text-[#D4D4D8] font-medium border-transparent hover:text-white hover:bg-[#19191D]/75"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? "text-[#00B4FF]" : "text-current"}`} />
                    <span>{label}</span>
                  </button>
                );
              })}

              {/* Sliding #00B4FF Bottom Indicator */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-[#00B4FF] rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  width: underlineStyle.width,
                  transform: `translateX(${underlineStyle.left}px)`,
                  opacity: underlineStyle.ready ? 1 : 0,
                }}
              />
            </div>
          </nav>

          {/* Top-Right Player Profile / Login Pill */}
          <div className="md:absolute md:right-0 md:top-0 flex items-center">
            {loggedInIgn ? (
              <div className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-full bg-[#19191D]/90 border border-[#26262C] hover:border-[#00B4FF] transition-colors">
                <MinecraftAvatar
                  ign={loggedInIgn}
                  size={32}
                  alt={loggedInIgn}
                  className="w-6 h-6 rounded-full bg-[#222227] object-cover shrink-0"
                />
                <span className="text-xs font-semibold text-white whitespace-nowrap max-w-[120px] truncate">
                  {loggedInIgn}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Logout"
                  aria-label="Logout"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[11px] font-semibold text-[#D4D4D8] hover:text-[#00B4FF] border border-transparent hover:border-[#00B4FF] transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#19191D]/85 hover:bg-[#222227] text-xs font-semibold text-[#E4E4E7] hover:text-white border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-[#00B4FF]" />
                <span>Login / Register</span>
              </button>
            )}
          </div>
        </div>

        {/* Centerpiece Dual-Logo & Flanking Live Status Widgets */}
        <div className="w-full flex flex-col md:flex-row items-center justify-center gap-5 md:gap-10 mt-1">
          {/* Left Widget: Live Server Status / Click to Copy Java IP */}
          <button
            type="button"
            onClick={onCopyIp}
            className="order-2 md:order-1 group flex items-center gap-3.5 px-4 py-2 rounded-full border border-transparent bg-[#121214]/45 hover:bg-[#19191D]/90 transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF]"
          >
            <div className="text-right">
              <div className="font-heading text-[12px] sm:text-[13px] font-extrabold tracking-wide uppercase text-[#00B4FF] tabular-nums whitespace-nowrap">
                {copiedIp
                  ? "IP COPIED TO CLIPBOARD"
                  : playerCount !== null
                    ? `${playerCount} PLAYERS ONLINE`
                    : "JAVA IP • CLICK TO COPY"}
              </div>
              <div className="font-heading text-[11px] sm:text-[12px] font-bold tracking-wider uppercase text-white/95 whitespace-nowrap">
                {SITE_CONFIG.serverIp.toUpperCase()} ({SITE_CONFIG.version})
              </div>
            </div>
            <div className="w-11 h-11 rounded-full bg-[#00B4FF] group-hover:bg-[#0095D6] text-[#121214] flex items-center justify-center shrink-0 transition-colors">
              {copiedIp ? (
                <Check className="w-5 h-5 stroke-[2.75]" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </div>
          </button>

          {/* Centerpiece: Floating Dual-Logo with Smooth Auto-Switch */}
          <div className="order-1 md:order-2 animate-float-logo">
            <button
              type="button"
              onClick={handleToggleLogo}
              title="Click to switch BluxMC emblem"
              aria-label="BluxMC server logo — click to toggle emblem"
              className="group relative w-[168px] h-[140px] sm:w-[196px] sm:h-[164px] flex items-center justify-center cursor-pointer transition-transform duration-200 ease-out hover:scale-[1.06] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF] rounded-2xl"
            >
              {SITE_CONFIG.heroLogos.map((logoUrl, idx) => {
                const isVisible = activeLogoIdx === idx;
                const resolvedLogo = logoFallbacks[idx]
                  ? SITE_CONFIG.heroLogoFallbacks[idx]
                  : logoUrl;
                return (
                  <img
                    key={logoUrl}
                    src={resolvedLogo}
                    alt={`${SITE_CONFIG.serverName} Emblem ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setLogoFallbacks((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }))
                    }
                    className={`absolute inset-0 w-full h-full object-contain select-none transition-all duration-700 ease-in-out drop-shadow-[0_8px_20px_rgba(0,0,0,0.65)] group-hover:drop-shadow-[0_12px_28px_rgba(0,180,255,0.35)] ${
                      isVisible
                        ? "opacity-100 scale-100 rotate-0"
                        : "opacity-0 scale-90 -rotate-2 pointer-events-none"
                    }`}
                  />
                );
              })}
            </button>
          </div>

          {/* Right Widget: Live Discord Online Count / Invite Link */}
          <a
            href={SITE_CONFIG.discordInviteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="order-3 group flex items-center gap-3.5 px-4 py-2 rounded-full border border-transparent bg-[#121214]/45 hover:bg-[#19191D]/90 transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF]"
          >
            <div className="w-11 h-11 rounded-full bg-[#00B4FF] group-hover:bg-[#0095D6] text-[#121214] flex items-center justify-center shrink-0 transition-colors">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
              </svg>
            </div>
            <div className="text-left">
              <div className="font-heading text-[12px] sm:text-[13px] font-extrabold tracking-wide uppercase text-[#00B4FF] tabular-nums whitespace-nowrap">
                {discordOnline !== null ? `${discordOnline} USERS ONLINE` : "JOIN OUR DISCORD"}
              </div>
              <div className="font-heading text-[11px] sm:text-[12px] font-bold tracking-wider uppercase text-white/95 whitespace-nowrap">
                {SITE_CONFIG.discordDisplayText}
              </div>
            </div>
          </a>
        </div>
      </div>
    </header>
  );
};
