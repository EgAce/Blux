import React from "react";
import { Crown, ExternalLink, ShieldCheck } from "lucide-react";
import { SITE_CONFIG } from "../config/site";
import { CUSTOM_SKINS } from "../siteConfig";
import { MinecraftAvatar } from "./MinecraftAvatar";

export interface StaffMember {
  ign: string;
  role: "Owner" | "Manager";
  section: "Owners" | "Manager";
  avatarUrl: string;
}

// Structured cleanly so additional Moderators or Helpers can be added later
export const STAFF_ROSTER: {
  section: "Owners" | "Manager";
  members: StaffMember[];
}[] = [
  {
    section: "Owners",
    members: [
      {
        ign: "SuppiePlayz",
        role: "Owner",
        section: "Owners",
        avatarUrl: "https://minotar.net/helm/SuppiePlayz/64.png",
      },
      {
        ign: "Also_Elight",
        role: "Owner",
        section: "Owners",
        avatarUrl: "https://minotar.net/helm/Also_Elight/64.png",
      },
    ],
  },
  {
    section: "Manager",
    members: [
      {
        ign: "EgRudraksh",
        role: "Manager",
        section: "Manager",
        avatarUrl: CUSTOM_SKINS.egrudraksh,
      },
    ],
  },
];

export const StaffView: React.FC = () => {
  return (
    <section aria-label="Staff Roster" className="max-w-[1060px] mx-auto px-4 space-y-6">
      {/* Header Banner Card */}
      <div className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-200">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-white">
            {SITE_CONFIG.serverName} Staff Team
          </h1>
          <p className="text-[13px] text-[#9C9CA6] mt-1">
            Official Owners and Manager overseeing {SITE_CONFIG.serverIp} ({SITE_CONFIG.version}).
          </p>
        </div>

        <a
          href={SITE_CONFIG.discordInviteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white font-heading text-xs font-bold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 whitespace-nowrap shrink-0"
        >
          <span>Contact Staff on Discord</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#00B4FF]" />
        </a>
      </div>

      {/* Staff Sections (Owners & Manager Only) */}
      {STAFF_ROSTER.map((group) => {
        const isOwners = group.section === "Owners";
        return (
          <div
            key={group.section}
            className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-6 transition-colors duration-200"
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#26262C]">
              <div className="flex items-center gap-2.5">
                {isOwners ? (
                  <Crown className="w-4 h-4 text-[#FBBF24]" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#00B4FF]" />
                )}
                <h2 className="font-heading text-base font-bold uppercase tracking-wide text-white">
                  {group.section}
                </h2>
              </div>
              <span className="text-xs text-[#8E8E98] tabular-nums">
                {group.members.length} {group.members.length === 1 ? "Member" : "Members"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {group.members.map((member) => (
                <article
                  key={member.ign}
                  className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-5 flex items-center gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(0,180,255,0.22)]"
                >
                  <MinecraftAvatar
                    ign={member.ign}
                    size={64}
                    alt={`${member.ign} Minecraft skin head`}
                    className="w-16 h-16 rounded-2xl bg-[#222227] border border-[#26262C] object-cover shrink-0"
                  />
                  <div className="min-w-0 space-y-2">
                    <h3 className="font-heading text-base font-extrabold text-white truncate">
                      {member.ign}
                    </h3>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-heading font-bold uppercase tracking-wide border ${
                          isOwners
                            ? "bg-gradient-to-r from-[#FBBF24]/15 to-[#00B4FF]/15 text-[#FBBF24] border-[#FBBF24]/45"
                            : "bg-[#00B4FF]/15 text-[#00B4FF] border-[#00B4FF]/45"
                        }`}
                      >
                        {isOwners ? (
                          <Crown className="w-3 h-3 text-[#FBBF24]" />
                        ) : (
                          <ShieldCheck className="w-3 h-3 text-[#00B4FF]" />
                        )}
                        <span>{member.role}</span>
                      </span>
                    </div>
                  </article>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
};
