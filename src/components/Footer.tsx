import React from "react";
import { Check, ChevronsRight, Flag, ShoppingCart } from "lucide-react";
import { NavTab, SITE_CONFIG } from "../config/site";

interface FooterProps {
  onSelectTab: (tab: NavTab) => void;
  copiedIp: boolean;
  onCopyIp: () => void;
  onOpenAppealReport: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectTab,
  copiedIp,
  onCopyIp,
  onOpenAppealReport,
}) => {
  const navigateAndScroll = (tab: NavTab) => {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-16 bg-[#161619] border-t border-[#26262C]">
      <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Column 1: Play Now */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="font-heading text-lg font-extrabold text-white">Play Now</h3>
            <span className="w-4 h-1.5 rounded-full bg-[#00B4FF]" aria-hidden="true" />
          </div>
          <p className="text-[14px] leading-relaxed text-[#9C9CA6] mb-5 max-w-[280px]">
            Start your journey today! Connect via Java Server IP{" "}
            <span className="text-white font-medium">{SITE_CONFIG.serverIp}</span> (
            {SITE_CONFIG.version}) to play India&apos;s premier Lifesteal SMP.
          </p>
          <button
            type="button"
            onClick={onCopyIp}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white font-heading text-xs font-bold tracking-wider uppercase rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <span>{copiedIp ? "COPIED IP!" : SITE_CONFIG.serverIp.toUpperCase()}</span>
            {copiedIp ? (
              <Check className="w-4 h-4 text-[#00B4FF]" />
            ) : (
              <ChevronsRight className="w-4 h-4 text-[#9C9CA6]" />
            )}
          </button>
        </div>

        {/* Column 2: Links */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="font-heading text-lg font-extrabold text-white">Links</h3>
            <span className="w-4 h-1.5 rounded-full bg-[#00B4FF]" aria-hidden="true" />
          </div>
          <ul className="space-y-2.5 text-[14px]">
            <li>
              <button
                type="button"
                onClick={() => navigateAndScroll("rules")}
                className="text-[#9C9CA6] hover:text-white transition-colors cursor-pointer"
              >
                Server Rules
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigateAndScroll("store")}
                className="text-[#9C9CA6] hover:text-white transition-colors cursor-pointer"
              >
                Server Store
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigateAndScroll("staff")}
                className="text-[#9C9CA6] hover:text-white transition-colors cursor-pointer"
              >
                Staff Directory
              </button>
            </li>
            <li>
              <a
                href={SITE_CONFIG.discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#9C9CA6] hover:text-white transition-colors"
              >
                Discord Support
              </a>
            </li>
          </ul>
        </div>

        {/* Column 3: Store */}
        <div>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="font-heading text-lg font-extrabold text-white">Store</h3>
            <span className="w-4 h-1.5 rounded-full bg-[#00B4FF]" aria-hidden="true" />
          </div>
          <p className="text-[14px] leading-relaxed text-[#9C9CA6] mb-5 max-w-[280px]">
            Check out our built-in store to purchase lifetime ranks and Coins for{" "}
            {SITE_CONFIG.serverName} ({SITE_CONFIG.version})!
          </p>
          <button
            type="button"
            onClick={() => navigateAndScroll("store")}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold tracking-wide uppercase rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <span>Shop Now</span>
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="bg-[#111113] border-t border-[#222227]">
        <div className="max-w-[1060px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]">
          <div>
            <p className="text-[#E4E4E7] font-medium">
              {SITE_CONFIG.serverName} &copy; 2026. All rights reserved.
            </p>
            <p className="text-[#6B6B76] text-[12px] mt-0.5">
              Not affiliated with Mojang or Microsoft. Java Server IP: {SITE_CONFIG.serverIp} (
              {SITE_CONFIG.version}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={onOpenAppealReport}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#19191D] hover:bg-[#222227] border border-[#26262C] hover:border-[#00B4FF] text-xs font-medium text-[#E4E4E7] hover:text-white transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 text-[#00B4FF]" />
              <span>Appeal / Report</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
