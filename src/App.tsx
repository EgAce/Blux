import { useCallback, useEffect, useState } from "react";
import { AdminOrdersView } from "./components/AdminOrdersView";
import { FloatingAuthRail } from "./components/FloatingAuthRail";
import { Footer } from "./components/Footer";
import { HeroBanner } from "./components/HeroBanner";
import { HomeView, LiveServerStatus } from "./components/HomeView";
import {
  AppealReportModal,
  PlayerAuthModal,
  StoreCheckoutModal,
  TrackOrderModal,
} from "./components/Modals";
import { RulesView } from "./components/RulesView";
import { SnowOverlay } from "./components/SnowOverlay";
import { StaffView } from "./components/StaffView";
import { StoreView } from "./components/StoreView";
import { NavTab, RuleCategory, SITE_CONFIG } from "./config/site";
import { normalizeStoredOrder, OrderStatus, StoreItem, StoreOrder } from "./data/bluxData";
import { safeStorageGet, safeStorageRemove, safeStorageSet } from "./utils/sanitize";

const IGN_STORAGE_KEY = "bluxmc_java_ign";
const ORDERS_STORAGE_KEY = "bluxmc_orders_v1";
const ADMIN_SESSION_KEY = "bluxmc_admin_unlocked";

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [activeRuleCategory, setActiveRuleCategory] = useState<RuleCategory>("home");

  const [playerCount, setPlayerCount] = useState<number | null>(null);
  const [discordOnline, setDiscordOnline] = useState<number | null>(null);
  const [copiedIp, setCopiedIp] = useState(false);

  const [linkedIgn, setLinkedIgn] = useState<string | null>(() => {
    const stored = safeStorageGet("local", IGN_STORAGE_KEY);
    return stored && /^[a-zA-Z0-9_]{3,16}$/.test(stored.trim()) ? stored.trim() : null;
  });

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(
    () => safeStorageGet("session", ADMIN_SESSION_KEY) === "true"
  );

  const [orders, setOrders] = useState<StoreOrder[]>(() => {
    try {
      const raw = safeStorageGet("local", ORDERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed
            .map((o) => normalizeStoredOrder(o))
            .filter((o): o is StoreOrder => o !== null)
        : [];
    } catch {
      return [];
    }
  });

  const [authModal, setAuthModal] = useState<{
    open: boolean;
    mode: "login" | "register" | "admin";
  }>({
    open: false,
    mode: "login",
  });
  const [selectedStoreItem, setSelectedStoreItem] = useState<StoreItem | null>(null);
  const [trackOrderOpen, setTrackOrderOpen] = useState(false);
  const [appealReportOpen, setAppealReportOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<LiveServerStatus | null>(null);

  // Fetch real Minecraft Java server status (hero badge + live status card via mcstatus.io every 60s)
  useEffect(() => {
    const controller = new AbortController();

    fetch(`https://api.mcsrvstat.us/3/${SITE_CONFIG.serverIp}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.online === true && typeof data.players?.online === "number") {
          setPlayerCount(data.players.online);
        } else {
          setPlayerCount(null);
        }
      })
      .catch(() => {
        setPlayerCount(null);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchMcStatus = () => {
      fetch(`https://api.mcstatus.io/v2/status/java/${SITE_CONFIG.serverIp}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active) return;
          if (data && data.online === true) {
            const online = typeof data.players?.online === "number" ? data.players.online : 0;
            const max = typeof data.players?.max === "number" ? data.players.max : 100;
            const motdRaw = typeof data.motd?.clean === "string" ? data.motd.clean : "";
            const motdClean = motdRaw.replace(/\s+/g, " ").trim();
            const versionLabel =
              typeof data.version?.name_clean === "string" && data.version.name_clean.trim()
                ? data.version.name_clean.trim()
                : SITE_CONFIG.version;
            setServerStatus({
              online: true,
              playersOnline: online,
              playersMax: max,
              versionLabel,
              motdClean,
            });
            setPlayerCount(online);
          } else {
            setServerStatus({
              online: false,
              playersOnline: 0,
              playersMax: 0,
              versionLabel: SITE_CONFIG.version,
              motdClean: "",
            });
          }
        })
        .catch(() => {
          if (!active) return;
          setServerStatus(null);
        });
    };

    fetchMcStatus();
    const timer = window.setInterval(fetchMcStatus, 60_000);

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  // Fetch real Discord invite online presence count (no fake numbers)
  useEffect(() => {
    const controller = new AbortController();

    fetch("https://discord.com/api/v9/invites/7uU4Rm62MX?with_counts=true", {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.approximate_presence_count === "number") {
          setDiscordOnline(data.approximate_presence_count);
        } else {
          setDiscordOnline(null);
        }
      })
      .catch(() => {
        setDiscordOnline(null);
      });

    return () => controller.abort();
  }, []);

  // Hidden admin access via ?admin=true query parameter or Ctrl + Shift + A shortcut
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("admin") === "true") {
        setAuthModal({ open: true, mode: "admin" });
      }
    } catch {
      // Ignore malformed URL search params
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        setAuthModal({ open: true, mode: "admin" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const persistOrders = useCallback((nextOrders: StoreOrder[]) => {
    setOrders(nextOrders);
    try {
      safeStorageSet("local", ORDERS_STORAGE_KEY, JSON.stringify(nextOrders));
    } catch {
      // Ignore serialization errors
    }
  }, []);

  const handleCopyIp = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.serverIp);
      setCopiedIp(true);
      window.setTimeout(() => setCopiedIp(false), 2200);
    } catch {
      setCopiedIp(false);
    }
  }, []);

  const handleSaveIgn = useCallback((ign: string | null) => {
    setLinkedIgn(ign);
    if (ign) {
      safeStorageSet("local", IGN_STORAGE_KEY, ign);
    } else {
      safeStorageRemove("local", IGN_STORAGE_KEY);
    }
  }, []);

  const handleUnlockAdmin = useCallback(() => {
    setIsAdminUnlocked(true);
    setActiveTab("admin");
    safeStorageSet("session", ADMIN_SESSION_KEY, "true");
  }, []);

  const handleLockAdmin = useCallback(() => {
    setIsAdminUnlocked(false);
    setActiveTab("home");
    safeStorageRemove("session", ADMIN_SESSION_KEY);
  }, []);

  const handleSubmitOrder = useCallback(
    (order: StoreOrder) => {
      persistOrders([order, ...orders]);
    },
    [orders, persistOrders]
  );

  const handleUpdateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      persistOrders(orders.map((o) => (o.id === orderId ? { ...o, status } : o)));
    },
    [orders, persistOrders]
  );

  const handleDeleteOrder = useCallback(
    (orderId: string) => {
      persistOrders(orders.filter((o) => o.id !== orderId));
    },
    [orders, persistOrders]
  );

  const safeActiveTab = activeTab === "admin" && !isAdminUnlocked ? "home" : activeTab;

  return (
    <div className="min-h-screen flex flex-col bg-[#121214] text-[#E4E4E7] relative">
      <SnowOverlay />

      <HeroBanner
        activeTab={safeActiveTab}
        onSelectTab={setActiveTab}
        isAdminUnlocked={isAdminUnlocked}
        playerCount={playerCount}
        discordOnline={discordOnline}
        copiedIp={copiedIp}
        onCopyIp={handleCopyIp}
        loggedInIgn={linkedIgn}
        onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
        onLogout={() => handleSaveIgn(null)}
      />

      <FloatingAuthRail
        linkedIgn={linkedIgn}
        onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
      />

      <main className="flex-1 pt-2 pb-4 relative z-10">
        <div key={safeActiveTab} className="animate-page-enter">
          {safeActiveTab === "home" && (
            <HomeView
              onCopyIp={handleCopyIp}
              copiedIp={copiedIp}
              onSelectTab={setActiveTab}
              serverStatus={serverStatus}
            />
          )}
          {safeActiveTab === "rules" && (
            <RulesView
              activeCategory={activeRuleCategory}
              onSelectCategory={setActiveRuleCategory}
              onOpenAppealReport={() => setAppealReportOpen(true)}
            />
          )}
          {safeActiveTab === "store" && (
            <StoreView
              linkedIgn={linkedIgn}
              onOpenAuth={(mode) => setAuthModal({ open: true, mode })}
              onOpenTrackOrder={() => setTrackOrderOpen(true)}
              onSelectStoreItem={setSelectedStoreItem}
            />
          )}
          {safeActiveTab === "staff" && <StaffView />}
          {safeActiveTab === "admin" && isAdminUnlocked && (
            <AdminOrdersView
              orders={orders}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
              onLockAdmin={handleLockAdmin}
            />
          )}
        </div>
      </main>

      <Footer
        onSelectTab={setActiveTab}
        copiedIp={copiedIp}
        onCopyIp={handleCopyIp}
        onOpenAppealReport={() => setAppealReportOpen(true)}
      />

      <PlayerAuthModal
        open={authModal.open}
        initialMode={authModal.mode}
        linkedIgn={linkedIgn}
        isAdminUnlocked={isAdminUnlocked}
        onSaveIgn={handleSaveIgn}
        onUnlockAdmin={handleUnlockAdmin}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
      />

      <StoreCheckoutModal
        item={selectedStoreItem}
        linkedIgn={linkedIgn}
        existingOrderIds={orders.map((o) => o.id)}
        onSaveIgn={handleSaveIgn}
        onSubmitOrder={handleSubmitOrder}
        onClose={() => setSelectedStoreItem(null)}
      />

      <TrackOrderModal
        open={trackOrderOpen}
        orders={orders}
        linkedIgn={linkedIgn}
        onClose={() => setTrackOrderOpen(false)}
      />

      <AppealReportModal
        open={appealReportOpen}
        linkedIgn={linkedIgn}
        onClose={() => setAppealReportOpen(false)}
      />
    </div>
  );
}
