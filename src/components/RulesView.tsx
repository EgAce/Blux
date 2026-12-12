import React from "react";
import { Flag, MessageSquare, Scale, Swords } from "lucide-react";
import { RuleCategory, SITE_CONFIG } from "../config/site";
import { RULE_SECTIONS } from "../data/bluxData";

interface RulesViewProps {
  activeCategory: RuleCategory;
  onSelectCategory: (cat: RuleCategory) => void;
  onOpenAppealReport: () => void;
}

const SIDEBAR_CATEGORIES: {
  id: RuleCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "home", label: "HOME", icon: Scale },
  { id: "minecraft", label: "MINECRAFT SERVER", icon: Swords },
  { id: "discord", label: "DISCORD SERVER", icon: MessageSquare },
];

export const RulesView: React.FC<RulesViewProps> = ({
  activeCategory,
  onSelectCategory,
  onOpenAppealReport,
}) => {
  const currentSection = RULE_SECTIONS[activeCategory];

  return (
    <section
      aria-label="Server Rules"
      className="max-w-[1060px] mx-auto px-4 flex flex-col md:flex-row gap-6 items-start"
    >
      {/* Left Category Sidebar */}
      <aside className="w-full md:w-[250px] shrink-0 bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-5 transition-colors duration-200">
        <h2 className="font-heading text-[15px] font-bold text-[#00B4FF] mb-4">Rules</h2>
        <div className="flex flex-col gap-2" role="tablist" aria-label="Rule Categories">
          {SIDEBAR_CATEGORIES.map(({ id, label, icon: Icon }) => {
            const isSelected = activeCategory === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectCategory(id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-left text-[12px] font-heading font-bold tracking-wider uppercase cursor-pointer border transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF] ${
                  isSelected
                    ? "bg-[#222227] text-[#00B4FF] border-[#00B4FF]/60"
                    : "bg-transparent text-[#8E8E98] border-transparent hover:bg-[#222227]/75 hover:text-white"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isSelected ? "text-[#00B4FF]" : "text-[#6B6B76]"}`}
                />
                <span className="leading-snug">{label}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Content Panel */}
      <div className="flex-1 w-full bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-6 sm:p-10 transition-colors duration-200">
        <div key={activeCategory} className="animate-page-enter">
          <h1 className="font-heading text-2xl sm:text-[32px] font-bold text-white text-center text-balance">
            {currentSection.title}
          </h1>
          <p className="text-[13px] italic text-[#9C9CA6] text-center mt-1.5">
            {currentSection.lastUpdated}
          </p>

          <div className="border-t border-[#26262C] my-6" />

          {/* Overview / HOME Tab */}
          {currentSection.id === "home" && (
            <div className="space-y-4 text-[14px] leading-relaxed text-[#D4D4D8]">
              {currentSection.introParagraphs?.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}

              <div className="pt-2 space-y-1">
                <p className="italic text-[#E4E4E7]">{currentSection.signOff}</p>
                <p className="font-semibold text-white">
                  - {SITE_CONFIG.serverName} Management and Staff
                </p>
              </div>

              <div className="pt-4 flex justify-center">
                <a
                  href={SITE_CONFIG.discordInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-6 py-3 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs sm:text-[13px] font-extrabold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 text-center"
                >
                  Click to join the {SITE_CONFIG.serverName} Support server on Discord.
                </a>
              </div>
            </div>
          )}

          {/* Numbered Rules Lists */}
          {currentSection.rules && (
            <div className="divide-y divide-[#26262C]">
              {currentSection.rules.map((rule) => (
                <div key={rule.number} className="py-5 first:pt-0 last:pb-0">
                  <h3 className="font-heading text-[15px] font-bold text-white flex items-baseline gap-2.5">
                    <span className="text-[#00B4FF] tabular-nums shrink-0">{rule.number}</span>
                    <span>{rule.title}</span>
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#D4D4D8] mt-2">
                    {rule.description}
                  </p>
                  <p className="text-[12px] text-[#8E8E98] mt-2">
                    Punishment: <span className="text-[#E4E4E7] font-medium">{rule.punishment}</span>
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Quick-Action Appeal / Report Bar */}
          <div className="mt-8 pt-6 border-t border-[#26262C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#9C9CA6]">
              Need to appeal a punishment, report a bug, or report a cheater?
            </p>
            <button
              type="button"
              onClick={onOpenAppealReport}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer self-start sm:self-auto whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 text-[#00B4FF]" />
              <span>Appeal / Report</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
