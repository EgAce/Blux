import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronUp,
  Copy,
  Gauge,
  Server,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { NavTab, SITE_CONFIG } from "../config/site";
import { NEWS_POSTS } from "../data/bluxData";

export interface LiveServerStatus {
  online: boolean;
  playersOnline: number;
  playersMax: number;
  versionLabel: string;
  motdClean: string;
}

interface HomeViewProps {
  onCopyIp: () => void;
  copiedIp: boolean;
  onSelectTab: (tab: NavTab) => void;
  serverStatus: LiveServerStatus | null;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onCopyIp,
  copiedIp,
  onSelectTab,
  serverStatus,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const toggleExpand = (postId: string) => {
    setExpandedIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const isOnline = serverStatus?.online === true;

  return (
    <section aria-label="Server Announcements" className="max-w-[1060px] mx-auto px-4 space-y-6">
      {/* Server IP Copy Card + Live Server Status Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Java Server IP Copy Card */}
        <div className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-4 sm:px-5 flex items-center justify-between gap-4 transition-colors duration-200">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#222227] border border-[#26262C] text-[#00B4FF] flex items-center justify-center shrink-0">
              <Server className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                Java Server IP · {SITE_CONFIG.version}
              </div>
              <div className="font-heading text-base font-extrabold text-white truncate">
                {SITE_CONFIG.serverIp}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCopyIp}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedIp ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy IP</span>
              </>
            )}
          </button>
        </div>

        {/* Live Server Status Card (api.mcstatus.io) */}
        <div
          aria-live="polite"
          className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-4 sm:px-5 flex flex-col justify-center gap-1.5 min-w-0 transition-colors duration-200"
        >
          {isOnline && serverStatus ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[11px] font-bold uppercase tracking-wide">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span>ONLINE</span>
                </span>

                <div className="text-xs font-semibold text-white tabular-nums">
                  {serverStatus.playersOnline} / {serverStatus.playersMax} Players{" "}
                  <span className="text-[#8E8E98] font-normal">· Java {SITE_CONFIG.version}</span>
                </div>
              </div>

              <p className="text-xs text-[#9C9CA6] truncate">
                {serverStatus.motdClean || `${SITE_CONFIG.serverName} Lifesteal SMP (${SITE_CONFIG.version})`}
              </p>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[#FBBF24] text-[11px] font-bold tracking-wide">
                  <span>Season Launch Soon • {SITE_CONFIG.version}</span>
                </span>

                <span className="text-xs font-medium text-[#8E8E98]">Offline / Maintenance</span>
              </div>

              <p className="text-xs text-[#9C9CA6] truncate">
                Join Discord for live launch countdown and whitelist updates.
              </p>
            </>
          )}
        </div>
      </div>

      {/* 3-Badge Server Trust Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Server Highlights">
        <div className="bg-[#19191D] border border-[#00B4FF]/35 hover:border-[#00B4FF] rounded-2xl p-4 sm:px-5 flex items-center gap-3.5 transition-colors duration-200">
          <div className="w-10 h-10 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/30 text-[#00B4FF] flex items-center justify-center shrink-0">
            <Wifi className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-extrabold text-white leading-tight">
              Low-Ping India Node
            </h2>
            <p className="text-xs text-[#9C9CA6] mt-0.5 leading-snug">
              Optimized hit-registration &amp; smooth PvP
            </p>
          </div>
        </div>

        <div className="bg-[#19191D] border border-[#00B4FF]/35 hover:border-[#00B4FF] rounded-2xl p-4 sm:px-5 flex items-center gap-3.5 transition-colors duration-200">
          <div className="w-10 h-10 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/30 text-[#00B4FF] flex items-center justify-center shrink-0">
            <Gauge className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-extrabold text-white leading-tight">
              20 TPS Performance
            </h2>
            <p className="text-xs text-[#9C9CA6] mt-0.5 leading-snug">
              Lag-free Lifesteal &amp; Crystal combat
            </p>
          </div>
        </div>

        <div className="bg-[#19191D] border border-[#00B4FF]/35 hover:border-[#00B4FF] rounded-2xl p-4 sm:px-5 flex items-center gap-3.5 transition-colors duration-200">
          <div className="w-10 h-10 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/30 text-[#00B4FF] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-extrabold text-white leading-tight">
              Anti-Cheat Protected
            </h2>
            <p className="text-xs text-[#9C9CA6] mt-0.5 leading-snug">
              Active moderation &amp; fair play
            </p>
          </div>
        </div>
      </div>

      {/* How to Join BluxMC (Java Edition 1.21.11) 3-Step Visual Card */}
      <div className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-6 transition-colors duration-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-[#26262C]">
          <h2 className="font-heading text-base sm:text-lg font-extrabold text-white">
            How to Join {SITE_CONFIG.serverName} (Java Edition {SITE_CONFIG.version})
          </h2>
          <span className="text-xs font-semibold text-[#00B4FF]">
            3 Quick Steps to Start Playing
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4 space-y-2">
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/35 text-[11px] font-heading font-bold uppercase tracking-wide text-[#00B4FF]">
              Step 1
            </div>
            <p className="text-[13px] text-[#D4D4D8] leading-relaxed">
              Open <strong className="text-white">Minecraft Java Edition {SITE_CONFIG.version}</strong>{" "}
              and click <strong className="text-white">Multiplayer &rarr; Add Server</strong>.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/35 text-[11px] font-heading font-bold uppercase tracking-wide text-[#00B4FF]">
                Step 2
              </span>
              <button
                type="button"
                onClick={onCopyIp}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[11px] font-bold text-[#00B4FF] border border-[#26262C] hover:border-[#00B4FF] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                {copiedIp ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy IP</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[13px] text-[#D4D4D8] leading-relaxed">
              Enter Server Address{" "}
              <code className="px-1.5 py-0.5 rounded bg-[#19191D] border border-[#26262C] text-[#00B4FF] font-mono text-xs font-semibold">
                {SITE_CONFIG.serverIp}
              </code>{" "}
              and set <strong className="text-white">Server Resource Packs: Enabled</strong>.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4 space-y-2">
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/35 text-[11px] font-heading font-bold uppercase tracking-wide text-[#00B4FF]">
              Step 3
            </div>
            <p className="text-[13px] text-[#D4D4D8] leading-relaxed">
              Join the world, run{" "}
              <code className="px-1.5 py-0.5 rounded bg-[#19191D] border border-[#26262C] text-[#00B4FF] font-mono text-xs font-semibold">
                /register &lt;password&gt; &lt;password&gt;
              </code>{" "}
              in chat, and start stealing hearts.
            </p>
          </div>
        </div>
      </div>

      {NEWS_POSTS.map((post) => {
        const isExpanded = Boolean(expandedIds[post.id]);
        const fallbackUrl =
          post.authorAvatar === "/logo1.png"
            ? SITE_CONFIG.heroLogoFallbacks[0]
            : SITE_CONFIG.iconLogoFallbackUrl;
        const avatarSrc = failedAvatars[post.id] ? fallbackUrl : post.authorAvatar;

        return (
          <article
            key={post.id}
            className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl overflow-hidden transition-colors duration-200"
          >
            {/* Card Header */}
            <div className="px-6 py-4 border-b border-[#26262C] flex items-center justify-between gap-4">
              <h2 className="font-heading text-sm sm:text-[15px] font-bold uppercase tracking-wide text-[#00B4FF] leading-snug">
                {post.title}
              </h2>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-[13px] font-semibold text-[#00B4FF] leading-tight">
                    {post.author}
                  </div>
                  <div className="text-[12px] text-[#8E8E98] leading-tight mt-0.5">
                    {post.publishedLabel}
                  </div>
                </div>
                <img
                  src={avatarSrc}
                  alt={post.author}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedAvatars((prev) => ({
                      ...prev,
                      [post.id]: true,
                    }))
                  }
                  className="w-10 h-10 rounded-full bg-[#222227] border border-[#26262C] object-contain p-0.5 shrink-0"
                />
              </div>
            </div>

            {/* Card Body */}
            <div className="px-6 sm:px-10 py-8">
              <div className="text-center max-w-[680px] mx-auto space-y-1.5 mb-8">
                <p className="text-[14px] text-[#E4E4E7]">{post.greeting}</p>
                <p className="text-[14px] text-[#E4E4E7] leading-relaxed">{post.headline}</p>
              </div>

              <div className="space-y-4">
                <h3 className="font-heading text-2xl sm:text-[28px] font-bold text-white tracking-tight">
                  {post.detailsHeading}
                </h3>

                <div className="space-y-3 text-[14px] leading-relaxed text-[#D4D4D8]">
                  {post.summaryParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                  <ul className="space-y-2 pt-1 list-disc list-inside text-[#D4D4D8]">
                    {post.detailsBullets.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Expanded Full Post Content */}
              {isExpanded && (
                <div className="mt-7 pt-6 border-t border-[#26262C] space-y-6 animate-page-enter">
                  {post.fullPostSections.map((section) => (
                    <div key={section.heading}>
                      <h4 className="font-heading text-base font-bold text-white mb-2.5">
                        {section.heading}
                      </h4>
                      <ul className="space-y-2 text-[14px] leading-relaxed text-[#D4D4D8] list-disc list-inside">
                        {section.items.map((bullet, bIdx) => (
                          <li key={bIdx}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {/* Connection Details Divider */}
              <div className="border-t border-[#26262C] mt-8 pt-6 text-center text-[13px] text-[#D4D4D8] space-y-1.5">
                <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span>
                    Java Server IP:{" "}
                    <button
                      type="button"
                      onClick={onCopyIp}
                      className="inline-flex items-center gap-1 text-[#00B4FF] hover:underline font-semibold cursor-pointer"
                    >
                      <span>
                        {SITE_CONFIG.serverIp} ({SITE_CONFIG.version})
                      </span>
                      {copiedIp ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-80" />
                      )}
                    </button>
                  </span>
                  <span aria-hidden="true" className="text-[#52525B]">
                    |
                  </span>
                  <span>
                    Discord:{" "}
                    <a
                      href={SITE_CONFIG.discordInviteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00B4FF] hover:underline font-semibold"
                    >
                      discord.gg/7uU4Rm62MX
                    </a>
                  </span>
                </div>
                <div>
                  Store:{" "}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab("store");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-[#00B4FF] hover:underline font-semibold cursor-pointer"
                  >
                    Visit BluxMC Store
                  </button>
                </div>
              </div>
            </div>

            {/* Card Footer */}
            <div className="px-6 py-3.5 border-t border-[#26262C] flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-[12px] text-[#8E8E98]">
                <span>{post.category}</span>
                <span aria-hidden="true">·</span>
                <span>{SITE_CONFIG.version}</span>
              </div>

              <button
                type="button"
                onClick={() => toggleExpand(post.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-[#E4E4E7] text-[12px] font-medium rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>{isExpanded ? "Show less" : "Read full post"}</span>
                {isExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 text-[#00B4FF]" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5 text-[#9C9CA6]" />
                )}
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
};
