import React, { useState } from "react";
import { ArrowRight, Check, PackageSearch, Sparkles, User, X } from "lucide-react";
import { SITE_CONFIG } from "../config/site";
import { STORE_ITEMS, StoreItem } from "../data/bluxData";
import { STORE_SPOTLIGHT } from "../siteConfig";
import { MinecraftAvatar } from "./MinecraftAvatar";

interface StoreViewProps {
  linkedIgn: string | null;
  onOpenAuth: (mode: "login" | "register" | "admin") => void;
  onOpenTrackOrder: () => void;
  onSelectStoreItem: (item: StoreItem) => void;
}

type StoreFilter = "all" | "ranks" | "coins";
type CurrencyMode = "inr" | "usd";

const FILTER_TABS: { id: StoreFilter; label: string }[] = [
  { id: "all", label: "All Packages" },
  { id: "ranks", label: "Ranks" },
  { id: "coins", label: "Coins" },
];

export const StoreView: React.FC<StoreViewProps> = ({
  linkedIgn,
  onOpenAuth,
  onOpenTrackOrder,
  onSelectStoreItem,
}) => {
  const [filter, setFilter] = useState<StoreFilter>("all");
  const [currency, setCurrency] = useState<CurrencyMode>("inr");
  const [spotlightDismissed, setSpotlightDismissed] = useState(false);

  const ranks = STORE_ITEMS.filter((item) => item.category === "ranks");
  const coins = STORE_ITEMS.filter((item) => item.category === "coins");
  const spotlightItem = STORE_SPOTLIGHT.enabled
    ? ranks.find((item) => item.id === STORE_SPOTLIGHT.rankId) ?? null
    : null;

  const renderCard = (item: StoreItem) => {
    const isSpotlightCard = Boolean(spotlightItem && spotlightItem.id === item.id);
    return (
      <article
        key={item.id}
        className={`bg-[#19191D] border rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_22px_rgba(0,180,255,0.14)] ${
          isSpotlightCard
            ? "border-[#00B4FF]/60 hover:border-[#00B4FF]"
            : "border-[#26262C] hover:border-[#00B4FF]"
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#26262C]">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#222227] border border-[#26262C] text-[10px] font-semibold uppercase tracking-wider text-[#00B4FF]">
                  {item.accentLabel}
                </span>
                {isSpotlightCard && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00B4FF] text-[#121214] text-[10px] font-heading font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>{STORE_SPOTLIGHT.badgeText}</span>
                  </span>
                )}
              </div>
              <h2 className="font-heading text-lg font-extrabold text-white mt-2">{item.name}</h2>
              <p className="text-xs text-[#8E8E98] mt-0.5">{item.subtitle}</p>
            </div>
          <div className="text-right shrink-0">
            {currency === "inr" ? (
              <>
                <div className="font-heading text-2xl font-extrabold text-white tabular-nums">
                  &#8377;{item.priceInr}
                </div>
                <div className="font-heading text-xs font-bold text-[#00B4FF] tabular-nums">
                  {item.priceUsd}
                </div>
              </>
            ) : (
              <>
                <div className="font-heading text-2xl font-extrabold text-white tabular-nums">
                  {item.priceUsd}
                </div>
                <div className="font-heading text-xs font-bold text-[#00B4FF] tabular-nums">
                  &#8377;{item.priceInr}
                </div>
              </>
            )}
          </div>
        </div>

        <ul className="mt-4 space-y-2.5 text-[13px] text-[#D4D4D8]">
          {item.perks.map((perk, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-[#00B4FF] shrink-0 mt-0.5" />
              <span className="leading-snug">{perk}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 pt-4 border-t border-[#26262C]">
        <button
          type="button"
          onClick={() => onSelectStoreItem(item)}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
        >
          <span>Continue to Payment</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </article>
    );
  };

  return (
    <section aria-label="Server Store" className="max-w-[1060px] mx-auto px-4 space-y-6">
      {/* Store Header & Filter Utility Bar */}
      <div className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-colors duration-200">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            {SITE_CONFIG.serverName} Store
          </h1>
          <p className="text-[13px] text-[#9C9CA6] mt-1">
            Official Ranks &amp; Coins for {SITE_CONFIG.serverName} Lifesteal SMP (
            {SITE_CONFIG.version} · INR &#8377; / USD $).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* INR / USD Currency Toggle */}
          <div
            role="group"
            aria-label="Currency Toggle"
            className="inline-flex items-center bg-[#121214] p-1 rounded-full border border-[#26262C]"
          >
            <button
              type="button"
              onClick={() => setCurrency("inr")}
              className={`px-3 py-1.5 text-xs font-bold rounded-full transition-all duration-200 cursor-pointer whitespace-nowrap ${
                currency === "inr"
                  ? "bg-[#00B4FF] text-[#121214]"
                  : "text-[#9C9CA6] hover:text-white"
              }`}
            >
              INR &#8377;
            </button>
            <button
              type="button"
              onClick={() => setCurrency("usd")}
              className={`px-3 py-1.5 text-xs font-bold rounded-full transition-all duration-200 cursor-pointer whitespace-nowrap ${
                currency === "usd"
                  ? "bg-[#00B4FF] text-[#121214]"
                  : "text-[#9C9CA6] hover:text-white"
              }`}
            >
              USD $
            </button>
          </div>

          {/* Track Order Button */}
          <button
            type="button"
            onClick={onOpenTrackOrder}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-xs font-semibold text-white rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <PackageSearch className="w-4 h-4 text-[#00B4FF]" />
            <span>Track Order</span>
          </button>

          {/* Linked Player Selector */}
          <button
            type="button"
            onClick={() => onOpenAuth("login")}
            className="inline-flex items-center gap-2.5 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-xs font-medium text-[#E4E4E7] rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            {linkedIgn ? (
              <MinecraftAvatar
                ign={linkedIgn}
                size={24}
                alt={linkedIgn}
                className="w-5 h-5 rounded-full object-cover shrink-0"
              />
            ) : (
              <User className="w-4 h-4 text-[#00B4FF]" />
            )}
            <span>{linkedIgn ? `IGN: ${linkedIgn}` : "Login / Set IGN"}</span>
          </button>

          {/* Category Filter Controls */}
          <div className="flex items-center flex-wrap gap-1.5 bg-[#121214] p-1 rounded-full border border-[#26262C]">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#00B4FF] text-[#121214] font-bold border-[#00B4FF]"
                      : "text-[#9C9CA6] border-transparent hover:text-white hover:bg-[#222227]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Store Sections */}
      <div key={filter} className="space-y-8 animate-page-enter">
        {(filter === "all" || filter === "ranks") && (
          <div className="space-y-4">
            {/* Best Value Starter Spotlight Banner */}
            {spotlightItem && !spotlightDismissed && (
              <div className="bg-[#19191D] border border-[#26262C] border-l-4 border-l-[#00B4FF] rounded-2xl p-5 sm:px-6 shadow-[0_0_24px_rgba(0,180,255,0.12)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-heading font-extrabold uppercase tracking-wider text-[#00B4FF]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{STORE_SPOTLIGHT.eyebrow}</span>
                    </span>
                    <span className="text-xs font-heading font-extrabold text-white tabular-nums">
                      ·{" "}
                      {currency === "inr"
                        ? `₹${spotlightItem.priceInr} (${spotlightItem.priceUsd})`
                        : `${spotlightItem.priceUsd} (₹${spotlightItem.priceInr})`}
                    </span>
                  </div>
                  <h2 className="font-heading text-lg font-extrabold text-white">
                    {STORE_SPOTLIGHT.headline}
                  </h2>
                  <p className="text-xs text-[#9C9CA6] leading-relaxed max-w-[660px]">
                    {STORE_SPOTLIGHT.description}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 self-start md:self-center">
                  <button
                    type="button"
                    onClick={() => onSelectStoreItem(spotlightItem)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>{STORE_SPOTLIGHT.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpotlightDismissed(true)}
                    aria-label="Hide starter spotlight"
                    className="w-9 h-9 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[#9C9CA6] hover:text-white border border-[#26262C] hover:border-[#00B4FF] flex items-center justify-center cursor-pointer transition-all duration-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between px-1 gap-3">
              <div className="flex items-center gap-3">
                <h2 className="font-heading text-lg font-extrabold text-white">Ranks</h2>
                {spotlightItem && spotlightDismissed && (
                  <button
                    type="button"
                    onClick={() => setSpotlightDismissed(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#19191D] hover:bg-[#222227] border border-[#26262C] hover:border-[#00B4FF] text-[11px] font-semibold text-[#00B4FF] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Show Starter Pick</span>
                  </button>
                )}
              </div>
              <span className="text-xs text-[#8E8E98] tabular-nums">{ranks.length} Ranks</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {ranks.map(renderCard)}
            </div>
          </div>
        )}

        {(filter === "all" || filter === "coins") && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-heading text-lg font-extrabold text-white">Coins</h2>
              <span className="text-xs text-[#8E8E98] tabular-nums">{coins.length} Packages</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {coins.map(renderCard)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
