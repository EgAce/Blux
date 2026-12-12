import React from "react";
import { LogIn, UserPlus } from "lucide-react";

interface FloatingAuthRailProps {
  linkedIgn: string | null;
  onOpenAuth: (mode: "login" | "register") => void;
}

export const FloatingAuthRail: React.FC<FloatingAuthRailProps> = ({
  linkedIgn,
  onOpenAuth,
}) => {
  return (
    <aside
      aria-label="Player Account Actions"
      className="fixed left-2 top-[235px] z-40 hidden sm:flex flex-col gap-2"
    >
      <button
        type="button"
        onClick={() => onOpenAuth("login")}
        title={linkedIgn ? `Signed in as ${linkedIgn}` : "Player Login"}
        aria-label={linkedIgn ? `Signed in as ${linkedIgn}` : "Player Login"}
        className="w-10 h-10 bg-[#19191D] hover:bg-[#222227] text-[#E4E4E7] hover:text-[#00B4FF] rounded-full border border-[#26262C] flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF]"
      >
        <LogIn className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => onOpenAuth("register")}
        title="Register Player Account"
        aria-label="Register Player Account"
        className="w-10 h-10 bg-[#19191D] hover:bg-[#222227] text-[#E4E4E7] hover:text-[#00B4FF] rounded-full border border-[#26262C] flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00B4FF]"
      >
        <UserPlus className="w-4 h-4" />
      </button>
    </aside>
  );
};
