import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Gift,
  Lock,
  PackageCheck,
  QrCode,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { SITE_CONFIG } from "../config/site";
import { OrderStatus, StoreItem, StoreOrder } from "../data/bluxData";
import { getAdminPasscode } from "../siteConfig";
import {
  safeStorageGet,
  safeStorageRemove,
  safeStorageSet,
  sanitizeProofUrl,
  sanitizeSingleLine,
  sanitizeText,
} from "../utils/sanitize";
import { MinecraftAvatar } from "./MinecraftAvatar";

const USERS_STORAGE_KEY = "bluxmc_users";
const ADMIN_LOCKOUT_STORAGE_KEY = "bluxmc_admin_lockout_v1";
const MAX_ADMIN_ATTEMPTS = 5;
const ADMIN_LOCKOUT_DURATION_MS = 60_000;
const IGN_PATTERN = /^[a-zA-Z0-9_]{3,16}$/;

interface StoredPlayerAccount {
  ign: string;
  passwordHash?: string;
  provider: "credentials" | "google";
  createdAt: string;
}

interface AdminLockoutState {
  attempts: number;
  lockedUntil: number;
}

async function hashPassword(password: string): Promise<string> {
  try {
    if (window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(password);
      const digest = await window.crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fallback below if subtle crypto is unavailable
  }
  let hash = 2166136261;
  for (let i = 0; i < password.length; i += 1) {
    hash ^= password.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

function readStoredUsers(): StoredPlayerAccount[] {
  try {
    const raw = safeStorageGet("local", USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is StoredPlayerAccount => {
      if (!item || typeof item !== "object") return false;
      const obj = item as Record<string, unknown>;
      const validIgn = typeof obj.ign === "string" && IGN_PATTERN.test(obj.ign.trim());
      const validProvider = obj.provider === "credentials" || obj.provider === "google";
      const validHash = obj.passwordHash === undefined || typeof obj.passwordHash === "string";
      return validIgn && validProvider && validHash;
    });
  } catch {
    return [];
  }
}

function writeStoredUsers(users: StoredPlayerAccount[]): void {
  try {
    safeStorageSet("local", USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore serialization or storage errors
  }
}

function readAdminLockout(): AdminLockoutState {
  try {
    const raw = safeStorageGet("local", ADMIN_LOCKOUT_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const attempts =
      typeof parsed.attempts === "number" && Number.isFinite(parsed.attempts) && parsed.attempts >= 0
        ? Math.floor(parsed.attempts)
        : 0;
    const lockedUntil =
      typeof parsed.lockedUntil === "number" &&
      Number.isFinite(parsed.lockedUntil) &&
      parsed.lockedUntil > 0
        ? parsed.lockedUntil
        : 0;

    if (lockedUntil > 0 && Date.now() >= lockedUntil) {
      safeStorageRemove("local", ADMIN_LOCKOUT_STORAGE_KEY);
      return { attempts: 0, lockedUntil: 0 };
    }
    return { attempts, lockedUntil };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeAdminLockout(state: AdminLockoutState): void {
  try {
    safeStorageSet("local", ADMIN_LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function generateOrderId(existingIds: string[] = []): string {
  const existingSet = new Set(existingIds.map((id) => id.toUpperCase()));
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `BLUX-${digits}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `BLUX-${Date.now().toString().slice(-4)}`;
}

async function submitOrderToApi(order: StoreOrder): Promise<void> {
  const timestampIst = new Date(order.createdAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  try {
    await fetch("/api/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        buyerIgn: order.buyerIgn,
        recipientIgn: order.recipientIgn,
        isGift: order.isGift,
        giftNote: order.giftNote ?? "",
        packageName: order.itemName,
        priceDisplay: `₹${order.priceInr} (${order.priceUsd})`,
        currency: "INR / USD",
        mobile: order.paymentMobile,
        utr: order.utr ?? "",
        deliveryCommand: order.deliveryCommand,
        timestampIst,
      }),
    });
  } catch {
    // Graceful fallback if serverless /api/order is unavailable in local dev preview
  }
}

interface PlayerAuthModalProps {
  open: boolean;
  initialMode: "login" | "register" | "admin";
  linkedIgn: string | null;
  isAdminUnlocked: boolean;
  onSaveIgn: (ign: string | null) => void;
  onUnlockAdmin: () => void;
  onClose: () => void;
}

export const PlayerAuthModal: React.FC<PlayerAuthModalProps> = ({
  open,
  initialMode,
  linkedIgn,
  isAdminUnlocked,
  onSaveIgn,
  onUnlockAdmin,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<"login" | "register" | "admin">(initialMode);
  const [googlePromptOpen, setGooglePromptOpen] = useState(false);
  const [ignInput, setIgnInput] = useState(linkedIgn ?? "");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lockoutState, setLockoutState] = useState<AdminLockoutState>(() => readAdminLockout());
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setActiveTab(initialMode);
    setGooglePromptOpen(false);
    setIgnInput(linkedIgn ?? "");
    setPasswordInput("");
    setShowPassword(false);
    setPasscodeInput("");
    setErrorMsg("");
    setSubmitting(false);
    setLockoutState(readAdminLockout());
    setNowMs(Date.now());
  }, [initialMode, linkedIgn, open]);

  useEffect(() => {
    if (!open || activeTab !== "admin" || lockoutState.lockedUntil <= Date.now()) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= lockoutState.lockedUntil) {
        safeStorageRemove("local", ADMIN_LOCKOUT_STORAGE_KEY);
        setLockoutState({ attempts: 0, lockedUntil: 0 });
        setErrorMsg("");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, activeTab, lockoutState.lockedUntil]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const remainingCooldownSeconds =
    lockoutState.lockedUntil > nowMs
      ? Math.max(1, Math.ceil((lockoutState.lockedUntil - nowMs) / 1000))
      : 0;
  const isAdminLockedOut = remainingCooldownSeconds > 0;

  const trimmedIgn = ignInput.trim();
  const isValidIgn = /^[a-zA-Z0-9_]{3,16}$/.test(trimmedIgn);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidIgn) {
      setErrorMsg(
        "Enter a valid Minecraft Username (3–16 letters, numbers, or underscores)."
      );
      return;
    }
    if (passwordInput.length < 4) {
      setErrorMsg("Password must be at least 4 characters long.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    const users = readStoredUsers();
    const passwordHash = await hashPassword(passwordInput);
    const existingIndex = users.findIndex(
      (u) => u.ign.toLowerCase() === trimmedIgn.toLowerCase()
    );

    if (activeTab === "register") {
      if (existingIndex !== -1) {
        setSubmitting(false);
        setErrorMsg("That Minecraft Username is already registered — switch to Login.");
        return;
      }
      const nextUsers: StoredPlayerAccount[] = [
        ...users,
        {
          ign: trimmedIgn,
          passwordHash,
          provider: "credentials",
          createdAt: new Date().toISOString(),
        },
      ];
      writeStoredUsers(nextUsers);
      onSaveIgn(trimmedIgn);
      setSubmitting(false);
      onClose();
      return;
    }

    // Login flow
    if (existingIndex === -1) {
      setSubmitting(false);
      setErrorMsg("Account not found for that username. Please Register first.");
      return;
    }

    const existing = users[existingIndex];
    if (existing.provider === "google" && !existing.passwordHash) {
      setSubmitting(false);
      setErrorMsg('This username uses Google Sign-In. Click "Continue with Google" below.');
      return;
    }

    if (existing.passwordHash !== passwordHash) {
      setSubmitting(false);
      setErrorMsg("Incorrect password. Please try again.");
      return;
    }

    onSaveIgn(existing.ign);
    setSubmitting(false);
    onClose();
  };

  const handleGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidIgn) {
      setErrorMsg(
        "Enter a valid Minecraft Username (3–16 letters, numbers, or underscores)."
      );
      return;
    }

    const users = readStoredUsers();
    const existingIndex = users.findIndex(
      (u) => u.ign.toLowerCase() === trimmedIgn.toLowerCase()
    );

    if (existingIndex === -1) {
      writeStoredUsers([
        ...users,
        {
          ign: trimmedIgn,
          provider: "google",
          createdAt: new Date().toISOString(),
        },
      ]);
      onSaveIgn(trimmedIgn);
    } else {
      onSaveIgn(users[existingIndex].ign);
    }

    setErrorMsg("");
    onClose();
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentLockout = readAdminLockout();
    const now = Date.now();
    if (currentLockout.lockedUntil > now) {
      setLockoutState(currentLockout);
      setNowMs(now);
      const waitSec = Math.max(1, Math.ceil((currentLockout.lockedUntil - now) / 1000));
      setErrorMsg(`Too many incorrect attempts. Please wait ${waitSec}s before trying again.`);
      return;
    }

    if (passcodeInput.trim() !== getAdminPasscode()) {
      const nextAttempts = currentLockout.attempts + 1;
      if (nextAttempts >= MAX_ADMIN_ATTEMPTS) {
        const lockedUntil = now + ADMIN_LOCKOUT_DURATION_MS;
        const nextState = { attempts: 0, lockedUntil };
        writeAdminLockout(nextState);
        setLockoutState(nextState);
        setNowMs(now);
        setPasscodeInput("");
        setErrorMsg("Too many incorrect passcode attempts. Locked for 60s.");
        return;
      }

      const nextState = { attempts: nextAttempts, lockedUntil: 0 };
      writeAdminLockout(nextState);
      setLockoutState(nextState);
      const left = MAX_ADMIN_ATTEMPTS - nextAttempts;
      setErrorMsg(
        `Incorrect admin passcode. ${left} attempt${left === 1 ? "" : "s"} remaining before cooldown.`
      );
      return;
    }

    safeStorageRemove("local", ADMIN_LOCKOUT_STORAGE_KEY);
    setLockoutState({ attempts: 0, lockedUntil: 0 });
    setErrorMsg("");
    onUnlockAdmin();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-auth-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] bg-[#19191D] border border-[#26262C] rounded-2xl p-6 animate-page-enter my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#26262C]">
          <div>
            <h2 id="player-auth-title" className="font-heading text-lg font-extrabold text-white">
              {activeTab === "admin"
                ? "Admin Orders Access"
                : googlePromptOpen
                  ? "Continue with Google"
                  : activeTab === "register"
                    ? "Create Player Account"
                    : "Player Login"}
            </h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">
              {activeTab === "admin"
                ? "Enter staff passcode to unlock the Admin Orders tab."
                : "Sign in to auto-fill your Minecraft Username (IGN) in the Store."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[#9C9CA6] hover:text-white border border-transparent hover:border-[#00B4FF] flex items-center justify-center cursor-pointer transition-all duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher Pills (Players only: Login | Register) */}
        {activeTab !== "admin" && (
          <div className="mt-4 flex items-center gap-1.5 bg-[#121214] p-1 rounded-full border border-[#26262C]">
            <button
              type="button"
              onClick={() => {
                setActiveTab("login");
                setGooglePromptOpen(false);
                setErrorMsg("");
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 cursor-pointer ${
                activeTab === "login"
                  ? "bg-[#00B4FF] text-[#121214] font-bold"
                  : "text-[#9C9CA6] hover:text-white"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("register");
                setGooglePromptOpen(false);
                setErrorMsg("");
              }}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-full transition-all duration-200 cursor-pointer ${
                activeTab === "register"
                  ? "bg-[#00B4FF] text-[#121214] font-bold"
                  : "text-[#9C9CA6] hover:text-white"
              }`}
            >
              Register
            </button>
          </div>
        )}

        {activeTab === "admin" ? (
          <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
            <div className="p-3.5 bg-[#121214] border border-[#26262C] rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#222227] text-[#00B4FF] flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="text-xs text-[#9C9CA6] leading-relaxed">
                {isAdminUnlocked
                  ? "Admin Orders dashboard is currently unlocked in this browser session."
                  : "Authorized BluxMC staff can enter the admin passcode to inspect payment orders."}
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-passcode-input"
                className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
              >
                Admin Passcode
              </label>
              <input
                id="admin-passcode-input"
                type="password"
                value={passcodeInput}
                disabled={isAdminLockedOut}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder={
                  isAdminLockedOut
                    ? `Locked for ${remainingCooldownSeconds}s`
                    : "Enter admin passcode"
                }
                autoFocus
                className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] disabled:opacity-50 rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
              />
              {(isAdminLockedOut || errorMsg) && (
                <p className="text-xs text-[#F87171] mt-1.5">
                  {isAdminLockedOut
                    ? `Too many incorrect attempts. Try again in ${remainingCooldownSeconds}s.`
                    : errorMsg}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="submit"
                disabled={isAdminLockedOut}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] disabled:opacity-50 disabled:cursor-not-allowed text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isAdminLockedOut
                    ? `Locked (${remainingCooldownSeconds}s)`
                    : "Unlock Admin Orders"}
                </span>
              </button>
            </div>
          </form>
        ) : googlePromptOpen ? (
          <form onSubmit={handleGoogleSubmit} className="mt-5 space-y-4 animate-page-enter">
            <div className="flex items-center gap-3.5 p-3.5 bg-[#121214] border border-[#26262C] rounded-2xl">
              <MinecraftAvatar
                ign={isValidIgn ? trimmedIgn : null}
                size={48}
                alt={trimmedIgn || "BluxMC Player Preview"}
                className="w-11 h-11 rounded-full bg-[#222227] object-cover shrink-0 border border-[#26262C]"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#00B4FF]">Google Sign-In</div>
                <div className="text-sm font-medium text-white truncate">
                  {trimmedIgn || "Enter your In-Game Name (IGN)"}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="google-ign-input"
                className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
              >
                Minecraft Username (IGN)
              </label>
              <input
                id="google-ign-input"
                type="text"
                value={ignInput}
                onChange={(e) => {
                  setIgnInput(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="3–16 characters (e.g. SuppiePlayz)"
                maxLength={16}
                autoFocus
                className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
              />
              {errorMsg && <p className="text-xs text-[#F87171] mt-1.5">{errorMsg}</p>}
            </div>

            <div className="flex items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setGooglePromptOpen(false);
                  setErrorMsg("");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-[#D4D4D8] text-xs font-semibold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <button
                type="submit"
                className="px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer"
              >
                Complete Sign-In
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              {/* Live Skin Head Preview */}
              <div className="flex items-center gap-3.5 p-3.5 bg-[#121214] border border-[#26262C] rounded-2xl">
                <MinecraftAvatar
                  ign={isValidIgn ? trimmedIgn : null}
                  size={48}
                  alt={trimmedIgn || "BluxMC Player Preview"}
                  className="w-11 h-11 rounded-full bg-[#222227] object-cover shrink-0 border border-[#26262C]"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#00B4FF]">
                    Live Skin Preview ({SITE_CONFIG.version})
                  </div>
                  <div className="text-sm font-medium text-white truncate">
                    {trimmedIgn || "Enter your Minecraft Username"}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="player-ign-input"
                  className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
                >
                  Minecraft Username (IGN)
                </label>
                <input
                  id="player-ign-input"
                  type="text"
                  value={ignInput}
                  onChange={(e) => {
                    setIgnInput(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="3–16 characters (e.g. SuppiePlayz)"
                  maxLength={16}
                  autoFocus
                  className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="player-password-input"
                  className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="player-password-input"
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder={
                      activeTab === "register" ? "Create password (min 4 chars)" : "Enter password"
                    }
                    className="w-full pl-4 pr-11 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 text-[#8E8E98] hover:text-white cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && <p className="text-xs text-[#F87171]">{errorMsg}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] disabled:opacity-60 text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer"
              >
                {activeTab === "register" ? "Create Account & Sign In" : "Sign In"}
              </button>
            </form>

            {/* OR Divider */}
            <div className="flex items-center gap-3 py-1">
              <span className="h-[1px] flex-1 bg-[#26262C]" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B6B76]">
                OR
              </span>
              <span className="h-[1px] flex-1 bg-[#26262C]" aria-hidden="true" />
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setGooglePromptOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.225 1.18-3.25 0-6.01-2.19-7-5.14H1.01v3.14C3.05 21.22 7.21 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5 14.03A7.19 7.19 0 0 1 4.62 12c0-.71.13-1.4.38-2.03V6.83H1.01A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.01 5.17L5 14.03z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.83c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.78 1.01 6.83L5 9.97c.99-2.95 3.75-5.14 7-5.14z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface StoreCheckoutModalProps {
  item: StoreItem | null;
  linkedIgn: string | null;
  existingOrderIds?: string[];
  onSaveIgn: (ign: string) => void;
  onSubmitOrder: (order: StoreOrder) => void;
  onClose: () => void;
}

export const StoreCheckoutModal: React.FC<StoreCheckoutModalProps> = ({
  item,
  linkedIgn,
  existingOrderIds = [],
  onSaveIgn,
  onSubmitOrder,
  onClose,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [ignInput, setIgnInput] = useState(linkedIgn ?? "");
  const [isGift, setIsGift] = useState(false);
  const [recipientIgnInput, setRecipientIgnInput] = useState("");
  const [giftNoteInput, setGiftNoteInput] = useState("");
  const [paymentMobile, setPaymentMobile] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [qrStage, setQrStage] = useState<"primary" | "fallback" | "error">("primary");
  const [createdOrder, setCreatedOrder] = useState<StoreOrder | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  useEffect(() => {
    if (!item) return;
    setStep(1);
    setIgnInput(linkedIgn ?? "");
    setIsGift(false);
    setRecipientIgnInput("");
    setGiftNoteInput("");
    setPaymentMobile("");
    setErrorMsg("");
    setQrStage("primary");
    setCreatedOrder(null);
    setCopiedOrderId(false);
    setCopiedReceipt(false);
  }, [item, linkedIgn]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const trimmedIgn = sanitizeSingleLine(ignInput, 16);
  const trimmedRecipientIgn = sanitizeSingleLine(recipientIgnInput, 16);
  const trimmedGiftNote = sanitizeSingleLine(giftNoteInput, 60);
  const cleanedMobile = paymentMobile.replace(/\D/g, "").slice(0, 10);
  const ignPattern = /^[a-zA-Z0-9_]{3,16}$/;
  const isValidIgn = ignPattern.test(trimmedIgn);
  const isValidRecipientIgn = ignPattern.test(trimmedRecipientIgn);
  const isValidMobile = /^[6-9]\d{9}$/.test(cleanedMobile);
  const targetIgn = isGift ? trimmedRecipientIgn : trimmedIgn;

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidIgn) {
      setErrorMsg(
        isGift
          ? "Enter a valid Sender / Buyer Minecraft Username (3–16 letters, numbers, or underscores)."
          : "Enter a valid Minecraft Username (3–16 letters, numbers, or underscores)."
      );
      return;
    }
    if (isGift && !isValidRecipientIgn) {
      setErrorMsg(
        "Enter a valid Recipient Minecraft Username (3–16 letters, numbers, or underscores)."
      );
      return;
    }
    if (!isValidMobile) {
      setErrorMsg(
        "Enter a valid 10-digit Indian mobile number (starting with 6–9) from which you are paying."
      );
      return;
    }
    setErrorMsg("");
    onSaveIgn(trimmedIgn);
    setStep(2);
  };

  const handlePaymentDone = () => {
    const rawCmd = item.deliveryCommand.replace("{ign}", targetIgn);
    const deliveryCommand = rawCmd.startsWith("/") ? rawCmd : `/${rawCmd}`;

    const order: StoreOrder = {
      id: generateOrderId(existingOrderIds),
      createdAt: new Date().toISOString(),
      itemId: item.id,
      itemName: item.name,
      itemCategory: item.category,
      priceInr: item.priceInr,
      priceUsd: item.priceUsd,
      buyerIgn: trimmedIgn,
      recipientIgn: targetIgn,
      isGift,
      giftNote: isGift && trimmedGiftNote ? trimmedGiftNote : undefined,
      javaIgn: targetIgn,
      paymentMobile: cleanedMobile,
      status: "Pending Verification",
      deliveryCommand,
    };

    onSubmitOrder(order);
    void submitOrderToApi(order);
    setCreatedOrder(order);
    setErrorMsg("");
    setStep(3);
  };

  const handleCopyOrderId = async () => {
    if (!createdOrder) return;
    try {
      await navigator.clipboard.writeText(createdOrder.id);
      setCopiedOrderId(true);
      window.setTimeout(() => setCopiedOrderId(false), 2200);
    } catch {
      setCopiedOrderId(false);
    }
  };

  const handleCopyReceipt = async () => {
    if (!createdOrder) return;
    const giftPart = createdOrder.isGift
      ? ` | Gift Recipient: ${createdOrder.recipientIgn} (from ${createdOrder.buyerIgn})`
      : ` | In-Game Name (IGN): ${createdOrder.buyerIgn}`;
    const text = `BluxMC Order #${createdOrder.id} | Package: ${createdOrder.itemName} (₹${createdOrder.priceInr} / ${createdOrder.priceUsd})${giftPart} | Payment Mobile: +91 ${createdOrder.paymentMobile}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReceipt(true);
      window.setTimeout(() => setCopiedReceipt(false), 2200);
    } catch {
      setCopiedReceipt(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[490px] bg-[#19191D] border border-[#26262C] rounded-2xl p-6 animate-page-enter my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#26262C]">
          <div>
            <h2 id="checkout-modal-title" className="font-heading text-lg font-extrabold text-white">
              {item.name}
            </h2>
            <p className="text-xs text-[#00B4FF] font-semibold mt-0.5 tabular-nums">
              &#8377;{item.priceInr} / {item.priceUsd} · {SITE_CONFIG.serverName} Store (
              {SITE_CONFIG.version})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout dialog"
            className="w-8 h-8 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[#9C9CA6] hover:text-white border border-transparent hover:border-[#00B4FF] flex items-center justify-center cursor-pointer transition-all duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Step Progress Indicator */}
        {step < 3 && (
          <div className="mt-4 flex items-center gap-2 text-xs">
            <span
              className={`px-3 py-1 rounded-full font-semibold ${
                step === 1 ? "bg-[#00B4FF] text-[#121214]" : "bg-[#222227] text-[#00B4FF]"
              }`}
            >
              1. Player &amp; Verification
            </span>
            <span className="h-[1px] flex-1 bg-[#26262C]" aria-hidden="true" />
            <span
              className={`px-3 py-1 rounded-full font-semibold ${
                step === 2 ? "bg-[#00B4FF] text-[#121214]" : "bg-[#222227] text-[#8E8E98]"
              }`}
            >
              2. Scan &amp; Confirm
            </span>
          </div>
        )}

        {/* STEP 1: Minecraft Username (IGN) + Gift Toggle + Continue to Payment + Payment Mobile Field Underneath */}
        {step === 1 && (
          <form onSubmit={handleContinueToPayment} className="mt-5 space-y-4 animate-page-enter">
            {/* Buyer / Sender Skin Preview */}
            <div className="flex items-center gap-3.5 p-3 bg-[#121214] border border-[#26262C] rounded-2xl">
              <MinecraftAvatar
                ign={isValidIgn ? trimmedIgn : null}
                size={48}
                alt={trimmedIgn || "Player Skin Preview"}
                className="w-11 h-11 rounded-full bg-[#222227] border border-[#26262C] object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#00B4FF]">
                  {isGift
                    ? `Sender / Buyer Skin (${SITE_CONFIG.version})`
                    : `Live Skin Preview (${SITE_CONFIG.version})`}
                </div>
                <div className="text-sm font-medium text-white truncate">
                  {trimmedIgn || "Enter your In-Game Name (IGN)"}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="checkout-ign"
                className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
              >
                {isGift ? "Sender / Buyer Minecraft Username (IGN)" : "Minecraft Username (IGN)"}
              </label>
              <input
                id="checkout-ign"
                type="text"
                value={ignInput}
                onChange={(e) => {
                  setIgnInput(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="Exact In-Game Name (3–16 characters)"
                maxLength={16}
                autoFocus
                className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
              />
            </div>

            {/* Gift-a-Friend Toggle */}
            <div className="p-3.5 bg-[#121214] border border-[#26262C] rounded-2xl space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#00B4FF]/15 text-[#00B4FF] flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="checkout-gift-toggle"
                      className="block text-xs font-semibold text-white cursor-pointer"
                    >
                      Buying as a gift for another player?
                    </label>
                    <span className="block text-[11px] text-[#8E8E98]">
                      Deliver this package directly to a friend&apos;s IGN
                    </span>
                  </div>
                </div>

                <button
                  id="checkout-gift-toggle"
                  type="button"
                  role="switch"
                  aria-checked={isGift}
                  onClick={() => {
                    setIsGift((prev) => !prev);
                    setErrorMsg("");
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 cursor-pointer ${
                    isGift
                      ? "bg-[#00B4FF] border-[#00B4FF]"
                      : "bg-[#222227] border-[#26262C] hover:border-[#00B4FF]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                      isGift ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {isGift && (
                <div className="pt-2 border-t border-[#26262C] space-y-3 animate-page-enter">
                  {/* Live Recipient Skin Preview */}
                  <div className="flex items-center gap-3 p-2.5 bg-[#19191D] border border-[#26262C] rounded-2xl">
                    <MinecraftAvatar
                      ign={isValidRecipientIgn ? trimmedRecipientIgn : null}
                      size={48}
                      alt={trimmedRecipientIgn || "Recipient Skin Preview"}
                      className="w-10 h-10 rounded-full bg-[#222227] border border-[#26262C] object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#00B4FF]">
                        Gift Recipient Skin Preview
                      </div>
                      <div className="text-xs font-medium text-white truncate">
                        {trimmedRecipientIgn || "Enter friend's Minecraft Username"}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-recipient-ign"
                      className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
                    >
                      Recipient&apos;s Minecraft Username (IGN)
                    </label>
                    <input
                      id="checkout-recipient-ign"
                      type="text"
                      value={recipientIgnInput}
                      onChange={(e) => {
                        setRecipientIgnInput(e.target.value);
                        if (errorMsg) setErrorMsg("");
                      }}
                      placeholder="Friend's IGN (3–16 characters)"
                      maxLength={16}
                      className="w-full px-4 py-2 bg-[#19191D] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-gift-note"
                      className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
                    >
                      Gift Note <span className="text-[#8E8E98] font-normal">(optional)</span>
                    </label>
                    <input
                      id="checkout-gift-note"
                      type="text"
                      value={giftNoteInput}
                      onChange={(e) => setGiftNoteInput(e.target.value.slice(0, 60))}
                      placeholder="Short note for your friend (max 60 chars)"
                      maxLength={60}
                      className="w-full px-4 py-2 bg-[#19191D] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              )}
            </div>

            {errorMsg && <p className="text-xs text-[#F87171]">{errorMsg}</p>}

            {/* Strictly labeled "Continue to Payment" button */}
            <div className="pt-1">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>Continue to Payment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Directly underneath "Continue to Payment": +91 10-digit verification mobile input */}
            <div className="pt-1">
              <label
                htmlFor="checkout-payment-mobile"
                className="block text-xs font-semibold text-[#D4D4D8] mb-2"
              >
                Enter the mobile number from which you are doing payment (for verification)
              </label>
              <div className="flex items-center bg-[#121214] border border-[#26262C] focus-within:border-[#00B4FF] rounded-full overflow-hidden transition-colors">
                <span className="px-4 py-2.5 text-xs font-heading font-bold text-[#00B4FF] bg-[#222227] border-r border-[#26262C] select-none shrink-0">
                  +91
                </span>
                <input
                  id="checkout-payment-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={paymentMobile}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setPaymentMobile(digits);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  className="w-full px-4 py-2.5 bg-transparent text-sm text-white placeholder-[#6B6B76] tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </form>
        )}

        {/* STEP 2: QR Scan & "Payment Done ✓" Confirmation */}
        {step === 2 && (
          <div className="mt-5 space-y-4 animate-page-enter">
            <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-5 text-center space-y-4">
              <div className="space-y-1">
                <div className="text-xs text-[#9C9CA6]">
                  Scan QR &amp; pay{" "}
                  <span className="text-[#00B4FF] font-heading font-extrabold tabular-nums">
                    &#8377;{item.priceInr} ({item.priceUsd})
                  </span>
                </div>
                <div className="text-xs text-[#9C9CA6]">
                  {isGift ? (
                    <>
                      Gift Recipient:{" "}
                      <span className="text-[#00B4FF] font-semibold">{trimmedRecipientIgn}</span>{" "}
                      <span className="text-[#8E8E98]">(from {trimmedIgn})</span> · Mobile:{" "}
                    </>
                  ) : (
                    <>
                      In-Game Name (IGN):{" "}
                      <span className="text-white font-semibold">{trimmedIgn}</span> · Mobile:{" "}
                    </>
                  )}
                  <span className="text-[#00B4FF] font-semibold tabular-nums">
                    +91 {cleanedMobile}
                  </span>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border-4 border-black mx-auto w-64 h-64 flex items-center justify-center shadow-[0_0_25px_rgba(0,0,0,0.65)]">
                {qrStage !== "error" ? (
                  <img
                    src={
                      qrStage === "primary"
                        ? SITE_CONFIG.phonePeQrUrl
                        : SITE_CONFIG.phonePeQrFallbackUrl
                    }
                    alt={`Payment QR Code for ₹${item.priceInr}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setQrStage((prev) => (prev === "primary" ? "fallback" : "error"))
                    }
                    className="w-full h-full object-contain rounded-lg border-2 border-black"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-[#121214] gap-2 p-3">
                    <QrCode className="w-10 h-10 text-[#00B4FF]" />
                    <span className="text-xs font-semibold">
                      QR unavailable — contact Discord Support
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handlePaymentDone}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <span>Payment Done &#10003;</span>
              </button>
            </div>

            <div className="flex items-center justify-start">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-[#D4D4D8] text-xs font-semibold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Logged Confirmation Screen */}
        {step === 3 && createdOrder && (
          <div className="mt-5 space-y-4 animate-page-enter">
            <div className="p-5 bg-[#121214] border border-[#00B4FF]/40 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#00B4FF] mx-auto" />
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                  Order Logged for Verification
                </div>
                <div className="font-heading text-2xl font-extrabold text-[#00B4FF] tracking-wide">
                  {createdOrder.id}
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  {copiedOrderId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00B4FF]" />
                      <span>Order ID Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#00B4FF]" />
                      <span>Copy Order ID</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-[#9C9CA6] leading-relaxed">
                Payment mobile{" "}
                <span className="font-semibold text-white tabular-nums">
                  +91 {createdOrder.paymentMobile}
                </span>{" "}
                {createdOrder.isGift ? (
                  <>
                    and gift delivery for{" "}
                    <span className="text-[#00B4FF] font-semibold">
                      {createdOrder.recipientIgn}
                    </span>{" "}
                    (sent by{" "}
                    <span className="text-white font-semibold">{createdOrder.buyerIgn}</span>)
                  </>
                ) : (
                  <>
                    and In-Game Name (IGN){" "}
                    <span className="text-[#00B4FF] font-semibold">{createdOrder.buyerIgn}</span>
                  </>
                )}{" "}
                have been saved. Track live status anytime in the Store via{" "}
                <span className="text-white font-semibold">Track Order</span>.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopyReceipt}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                {copiedReceipt ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#00B4FF]" />
                    <span>Receipt Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Receipt</span>
                  </>
                )}
              </button>

              <a
                href={SITE_CONFIG.discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                <span>Discord Support</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#00B4FF]" />
              </a>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface TrackOrderModalProps {
  open: boolean;
  orders: StoreOrder[];
  linkedIgn: string | null;
  onClose: () => void;
}

const TRACK_STATUS_META: Record<
  OrderStatus,
  {
    badgeClasses: string;
    helperText: string;
    icon: "pending" | "approved" | "rejected";
  }
> = {
  "Pending Verification": {
    badgeClasses: "bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40",
    helperText: "Staff are verifying your payment. Usually delivered within 10–30 mins.",
    icon: "pending",
  },
  "Approved & Delivered": {
    badgeClasses: "bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40",
    helperText: `Completed! Rejoin ${SITE_CONFIG.serverIp} if your perks haven't synced.`,
    icon: "approved",
  },
  "Rejected / Invalid UTR": {
    badgeClasses: "bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40",
    helperText:
      "Payment could not be verified. Open a ticket on Discord with your screenshot.",
    icon: "rejected",
  },
};

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({
  open,
  orders,
  linkedIgn,
  onClose,
}) => {
  const [query, setQuery] = useState(linkedIgn ?? "");

  useEffect(() => {
    if (!open) return;
    setQuery(linkedIgn ?? "");
  }, [open, linkedIgn]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedQuery = query.trim().replace(/^#/, "").toLowerCase();
  const matchingOrders = trimmedQuery
    ? orders.filter((order) => {
        const idMatch = order.id.toLowerCase().includes(trimmedQuery);
        const buyerMatch = order.buyerIgn.toLowerCase().includes(trimmedQuery);
        const recipientMatch = order.recipientIgn.toLowerCase().includes(trimmedQuery);
        const legacyMatch = order.javaIgn.toLowerCase().includes(trimmedQuery);
        return idMatch || buyerMatch || recipientMatch || legacyMatch;
      })
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-order-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] bg-[#19191D] border border-[#26262C] rounded-2xl p-6 animate-page-enter my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#26262C]">
          <div>
            <h2 id="track-order-title" className="font-heading text-lg font-extrabold text-white">
              Track My Order
            </h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">
              Search by Order ID (e.g. BLUX-4821) or Minecraft Username (IGN)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close track order modal"
            className="w-8 h-8 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[#9C9CA6] hover:text-white border border-transparent hover:border-[#00B4FF] flex items-center justify-center cursor-pointer transition-all duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="mt-4 relative">
          <Search className="w-4 h-4 text-[#8E8E98] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Order ID (BLUX-4821) or Minecraft Username (IGN)"
            aria-label="Search order by ID or IGN"
            autoFocus
            className="w-full pl-11 pr-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
          />
        </div>

        {/* Results */}
        <div className="mt-4 max-h-[360px] overflow-y-auto space-y-3 pr-0.5">
          {!trimmedQuery ? (
            <div className="p-6 bg-[#121214] border border-[#26262C] rounded-2xl text-center space-y-1.5">
              <div className="text-xs font-semibold text-white">
                Check Live Store Order Status
              </div>
              <p className="text-xs text-[#8E8E98] leading-relaxed">
                Enter your Order ID or Minecraft Username above to view verification and delivery
                progress.
              </p>
            </div>
          ) : matchingOrders.length === 0 ? (
            <div className="p-6 bg-[#121214] border border-[#26262C] rounded-2xl text-center space-y-1.5">
              <div className="text-xs font-semibold text-white">No Matching Orders Found</div>
              <p className="text-xs text-[#8E8E98] leading-relaxed">
                No orders matched &ldquo;{query.trim()}&rdquo; in this browser&apos;s order
                history. Double-check your Order ID or IGN, or open a Discord ticket below.
              </p>
            </div>
          ) : (
            matchingOrders.map((order) => {
              const targetIgn = order.recipientIgn || order.javaIgn;
              const statusMeta =
                TRACK_STATUS_META[order.status] ?? TRACK_STATUS_META["Pending Verification"];
              const istTime = new Date(order.createdAt).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
                dateStyle: "medium",
                timeStyle: "short",
              });

              return (
                <article
                  key={order.id}
                  className="bg-[#121214] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-4 space-y-3 transition-colors duration-200"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <MinecraftAvatar
                        ign={targetIgn}
                        size={48}
                        alt={targetIgn}
                        className="w-10 h-10 rounded-full bg-[#222227] border border-[#26262C] object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-xs font-extrabold text-[#00B4FF]">
                            {order.id}
                          </span>
                          <span className="text-xs font-bold text-white truncate">
                            {order.itemName}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9C9CA6] mt-0.5 tabular-nums">
                          &#8377;{order.priceInr} / {order.priceUsd} · {istTime} IST
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold shrink-0 self-start sm:self-center ${statusMeta.badgeClasses}`}
                    >
                      {statusMeta.icon === "pending" && <Clock className="w-3 h-3" />}
                      {statusMeta.icon === "approved" && <PackageCheck className="w-3 h-3" />}
                      {statusMeta.icon === "rejected" && <AlertTriangle className="w-3 h-3" />}
                      <span>{order.status}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#8E8E98]">Recipient IGN:</span>
                    <span className="text-white font-semibold">{targetIgn}</span>
                    {order.isGift && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/40 text-[#00B4FF] text-[11px] font-semibold">
                        <span>🎁 Gift from {order.buyerIgn}</span>
                      </span>
                    )}
                  </div>

                  {order.isGift && order.giftNote && (
                    <div className="text-[11px] text-[#9C9CA6] bg-[#19191D] border border-[#26262C] rounded-xl px-3 py-2">
                      Note: &ldquo;{order.giftNote}&rdquo;
                    </div>
                  )}

                  <p className="text-xs text-[#9C9CA6] leading-relaxed border-t border-[#26262C] pt-2.5">
                    {statusMeta.helperText}
                  </p>
                </article>
              );
            })
          )}
        </div>

        {/* Bottom CTA */}
        <div className="mt-5 pt-4 border-t border-[#26262C] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <a
            href={SITE_CONFIG.discordInviteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
          >
            <span>Need Help? Open Discord Ticket</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#00B4FF]" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export type TicketSubmissionType =
  | "Ban / Mute Appeal"
  | "Bug / Dupe Report"
  | "Player / Cheater Report";

interface StaffTicketPayload {
  ticketId: string;
  type: TicketSubmissionType;
  ign: string;
  discordTag: string;
  details: string;
  proofUrl?: string;
  createdAt: string;
}

const TICKET_TYPE_OPTIONS: {
  id: TicketSubmissionType;
  icon: React.ComponentType<{ className?: string }>;
  embedColor: number;
}[] = [
  { id: "Ban / Mute Appeal", icon: ShieldAlert, embedColor: 16098851 }, // Amber #F59E0B
  { id: "Bug / Dupe Report", icon: Bug, embedColor: 46335 }, // Cyan #00B4FF
  { id: "Player / Cheater Report", icon: Flag, embedColor: 15680580 }, // Red #EF4444
];

function generateTicketId(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `TKT-${digits}`;
}

async function submitTicketToApi(ticket: StaffTicketPayload): Promise<void> {
  const timestampIst = new Date(ticket.createdAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  try {
    await fetch("/api/ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticketId: ticket.ticketId,
        type: ticket.type,
        ign: ticket.ign,
        discordTag: ticket.discordTag,
        details: ticket.details,
        proofUrl: ticket.proofUrl,
        timestampIst,
      }),
    });
  } catch {
    // Graceful fallback if serverless /api/ticket is unavailable in local dev preview
  }
}

interface AppealReportModalProps {
  open: boolean;
  linkedIgn: string | null;
  onClose: () => void;
}

export const AppealReportModal: React.FC<AppealReportModalProps> = ({
  open,
  linkedIgn,
  onClose,
}) => {
  const [submissionType, setSubmissionType] =
    useState<TicketSubmissionType>("Ban / Mute Appeal");
  const [ignInput, setIgnInput] = useState(linkedIgn ?? "");
  const [discordTag, setDiscordTag] = useState("");
  const [details, setDetails] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<StaffTicketPayload | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubmissionType("Ban / Mute Appeal");
    setIgnInput(linkedIgn ?? "");
    setDiscordTag("");
    setDetails("");
    setProofUrl("");
    setErrorMsg("");
    setSubmitting(false);
    setSubmittedTicket(null);
    setCopiedTicketId(false);
  }, [open, linkedIgn]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmedIgn = sanitizeSingleLine(ignInput, 16);
  const trimmedDiscord = sanitizeSingleLine(discordTag, 40);
  const trimmedDetails = sanitizeText(details, 600);
  const trimmedProof = proofUrl.trim();
  const safeProofUrl = trimmedProof ? sanitizeProofUrl(trimmedProof, 300) : undefined;
  const isValidIgn = /^[a-zA-Z0-9_]{3,16}$/.test(trimmedIgn);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isValidIgn) {
      setErrorMsg(
        "Enter a valid Minecraft Username (3–16 letters, numbers, or underscores)."
      );
      return;
    }
    if (trimmedDiscord.length < 2) {
      setErrorMsg("Enter your Discord username so staff can follow up.");
      return;
    }
    if (trimmedDetails.length < 10) {
      setErrorMsg("Please provide at least 10 characters explaining your appeal or report.");
      return;
    }
    if (trimmedProof && !safeProofUrl) {
      setErrorMsg("Proof link must be a valid https:// or http:// URL (or leave it empty).");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    const ticket: StaffTicketPayload = {
      ticketId: generateTicketId(),
      type: submissionType,
      ign: trimmedIgn,
      discordTag: trimmedDiscord,
      details: trimmedDetails,
      proofUrl: safeProofUrl,
      createdAt: new Date().toISOString(),
    };

    await submitTicketToApi(ticket);
    setSubmittedTicket(ticket);
    setSubmitting(false);
  };

  const handleCopyTicketId = async () => {
    if (!submittedTicket) return;
    try {
      await navigator.clipboard.writeText(submittedTicket.ticketId);
      setCopiedTicketId(true);
      window.setTimeout(() => setCopiedTicketId(false), 2200);
    } catch {
      setCopiedTicketId(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="appeal-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] bg-[#19191D] border border-[#26262C] rounded-2xl p-6 animate-page-enter my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#26262C]">
          <div>
            <h2 id="appeal-report-title" className="font-heading text-lg font-extrabold text-white">
              Appeal &amp; Staff Report
            </h2>
            <p className="text-xs text-[#8E8E98] mt-0.5">
              Submit a ban/mute appeal, bug report, or player report directly to BluxMC Staff.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close appeal or report modal"
            className="w-8 h-8 rounded-full bg-[#222227] hover:bg-[#2A2A30] text-[#9C9CA6] hover:text-white border border-transparent hover:border-[#00B4FF] flex items-center justify-center cursor-pointer transition-all duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedTicket ? (
          <div className="mt-5 space-y-4 animate-page-enter">
            <div className="p-5 bg-[#121214] border border-[#00B4FF]/40 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#00B4FF] mx-auto" />
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                  Ticket Submitted ({submittedTicket.type})
                </div>
                <div className="font-heading text-2xl font-extrabold text-[#00B4FF] tracking-wide">
                  {submittedTicket.ticketId}
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={handleCopyTicketId}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  {copiedTicketId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00B4FF]" />
                      <span>Ticket ID Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#00B4FF]" />
                      <span>Copy Ticket ID</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-[#9C9CA6] leading-relaxed">
                Your submission for IGN{" "}
                <span className="text-white font-semibold">{submittedTicket.ign}</span> has been
                logged. Join the BluxMC Discord server so staff can contact{" "}
                <span className="text-[#00B4FF] font-semibold">{submittedTicket.discordTag}</span>.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
              <a
                href={SITE_CONFIG.discordInviteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-[#26262C] hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              >
                <span>Join BluxMC Discord</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#00B4FF]" />
              </a>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitTicket} className="mt-5 space-y-4">
            {/* 3 Submission Type Pills */}
            <div>
              <span className="block text-xs font-semibold text-[#D4D4D8] mb-2">
                Submission Type
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {TICKET_TYPE_OPTIONS.map(({ id, icon: Icon }) => {
                  const active = submissionType === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSubmissionType(id);
                        if (errorMsg) setErrorMsg("");
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-[#00B4FF] text-[#121214] border-[#00B4FF] font-bold"
                          : "bg-[#121214] text-[#9C9CA6] border-[#26262C] hover:border-[#00B4FF] hover:text-white"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{id}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Skin Preview */}
            <div className="flex items-center gap-3.5 p-3 bg-[#121214] border border-[#26262C] rounded-2xl">
              <MinecraftAvatar
                ign={isValidIgn ? trimmedIgn : null}
                size={48}
                alt={trimmedIgn || "Player Skin Preview"}
                className="w-10 h-10 rounded-full bg-[#222227] border border-[#26262C] object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-[#00B4FF]">
                  Player Skin Preview
                </div>
                <div className="text-xs font-medium text-white truncate">
                  {trimmedIgn || "Enter Minecraft Username (IGN)"}
                </div>
              </div>
            </div>

            {/* Minecraft IGN & Discord Username */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ticket-ign-input"
                  className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
                >
                  Minecraft Username (IGN)
                </label>
                <input
                  id="ticket-ign-input"
                  type="text"
                  value={ignInput}
                  onChange={(e) => {
                    setIgnInput(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="3–16 characters"
                  maxLength={16}
                  className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="ticket-discord-input"
                  className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
                >
                  Discord Username
                </label>
                <input
                  id="ticket-discord-input"
                  type="text"
                  value={discordTag}
                  onChange={(e) => {
                    setDiscordTag(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="e.g. egrudraksh"
                  maxLength={40}
                  className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Details / Explanation */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="ticket-details-input"
                  className="block text-xs font-semibold text-[#D4D4D8]"
                >
                  Details / Explanation
                </label>
                <span className="text-[11px] text-[#8E8E98] tabular-nums">
                  {details.length}/600
                </span>
              </div>
              <textarea
                id="ticket-details-input"
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value.slice(0, 600));
                  if (errorMsg) setErrorMsg("");
                }}
                rows={4}
                maxLength={600}
                placeholder={
                  submissionType === "Ban / Mute Appeal"
                    ? "Explain what happened and why your punishment should be reviewed..."
                    : submissionType === "Bug / Dupe Report"
                      ? "Describe the steps to reproduce this bug or exploit..."
                      : "Enter the accused player's IGN, time (IST), and rule broken..."
                }
                className="w-full px-4 py-3 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-2xl text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors resize-none"
              />
            </div>

            {/* Optional Proof / Clip Link */}
            <div>
              <label
                htmlFor="ticket-proof-input"
                className="block text-xs font-semibold text-[#D4D4D8] mb-1.5"
              >
                Proof / Clip Link <span className="text-[#8E8E98] font-normal">(optional)</span>
              </label>
              <input
                id="ticket-proof-input"
                type="url"
                value={proofUrl}
                onChange={(e) => {
                  setProofUrl(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder="https://medal.tv/... or YouTube / Imgur link"
                className="w-full px-4 py-2.5 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-sm text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
              />
            </div>

            {errorMsg && <p className="text-xs text-[#F87171]">{errorMsg}</p>}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-[#222227] hover:bg-[#2A2A30] text-[#D4D4D8] text-xs font-semibold rounded-full border border-transparent hover:border-[#00B4FF] transition-all duration-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#00B4FF] hover:bg-[#0095D6] disabled:opacity-60 text-[#121214] font-heading text-xs font-extrabold uppercase tracking-wide rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "Submitting..." : "Submit to Staff"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

