import React, { useState } from "react";
import { Check, Copy, Gift, Lock, Search, Trash2 } from "lucide-react";
import { SITE_CONFIG } from "../config/site";
import { OrderStatus, StoreOrder } from "../data/bluxData";
import { MinecraftAvatar } from "./MinecraftAvatar";

interface AdminOrdersViewProps {
  orders: StoreOrder[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onLockAdmin: () => void;
}

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "Pending Verification",
  "Approved & Delivered",
  "Rejected / Invalid UTR",
];

const STATUS_FILTERS: { id: "all" | OrderStatus; label: string }[] = [
  { id: "all", label: "All Orders" },
  { id: "Pending Verification", label: "Pending Verification" },
  { id: "Approved & Delivered", label: "Approved & Delivered" },
  { id: "Rejected / Invalid UTR", label: "Rejected / Invalid UTR" },
];

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  "Pending Verification": "bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40",
  "Approved & Delivered": "bg-[#10B981]/15 text-[#34D399] border-[#10B981]/40",
  "Rejected / Invalid UTR": "bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40",
};

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({
  orders,
  onUpdateOrderStatus,
  onDeleteOrder,
  onLockAdmin,
}) => {
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const pendingCount = orders.filter((o) => o.status === "Pending Verification").length;
  const completedCount = orders.filter((o) => o.status === "Approved & Delivered").length;
  const verifiedRevenue = orders
    .filter((o) => o.status === "Approved & Delivered")
    .reduce((sum, o) => sum + o.priceInr, 0);

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === "all" || order.status === statusFilter;
    const q = searchQuery.trim().replace(/^#/, "").toLowerCase();
    const matchesQuery =
      !q ||
      order.id.toLowerCase().includes(q) ||
      order.buyerIgn.toLowerCase().includes(q) ||
      order.recipientIgn.toLowerCase().includes(q) ||
      order.javaIgn.toLowerCase().includes(q) ||
      order.paymentMobile.includes(q) ||
      order.itemName.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleCopyCommand = async (order: StoreOrder) => {
    const normalizedCommand = order.deliveryCommand.startsWith("/")
      ? order.deliveryCommand
      : `/${order.deliveryCommand}`;
    try {
      await navigator.clipboard.writeText(normalizedCommand);
      setCopiedId(order.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <section aria-label="Admin Orders Dashboard" className="max-w-[1060px] mx-auto px-4 space-y-6">
      {/* Header & Real Order Totals */}
      <div className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-6 transition-colors duration-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#26262C]">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-white">
              Admin Orders Dashboard
            </h1>
            <p className="text-[13px] text-[#9C9CA6] mt-1">
              Verify player payment mobile numbers and deliver {SITE_CONFIG.serverName} (
              {SITE_CONFIG.version}) packages.
            </p>
          </div>

          <button
            type="button"
            onClick={onLockAdmin}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#222227] hover:bg-[#2A2A30] text-white text-xs font-semibold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] hover:shadow-[0_0_18px_rgba(0,180,255,0.3)] transition-all duration-200 cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5 text-[#00B4FF]" />
            <span>Lock Admin</span>
          </button>
        </div>

        {/* Real Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4">
            <div className="text-xs text-[#8E8E98]">Total Orders</div>
            <div className="font-heading text-2xl font-extrabold text-white mt-1 tabular-nums">
              {orders.length}
            </div>
          </div>
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4">
            <div className="text-xs text-[#8E8E98]">Pending Verification</div>
            <div className="font-heading text-2xl font-extrabold text-[#FBBF24] mt-1 tabular-nums">
              {pendingCount}
            </div>
          </div>
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4">
            <div className="text-xs text-[#8E8E98]">Approved &amp; Delivered</div>
            <div className="font-heading text-2xl font-extrabold text-[#34D399] mt-1 tabular-nums">
              {completedCount}
            </div>
          </div>
          <div className="bg-[#121214] border border-[#26262C] rounded-2xl p-4">
            <div className="text-xs text-[#8E8E98]">Approved Revenue</div>
            <div className="font-heading text-2xl font-extrabold text-white mt-1 tabular-nums">
              &#8377;{verifiedRevenue}
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#19191D] border border-[#26262C] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center flex-wrap gap-1.5">
          {STATUS_FILTERS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-all duration-200 hover:scale-[1.04] active:scale-[0.98] hover:border-[#00B4FF] cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#00B4FF] text-[#121214] border-[#00B4FF]"
                    : "bg-[#121214] text-[#9C9CA6] border-[#26262C] hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-[290px]">
          <Search className="w-4 h-4 text-[#8E8E98] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search IGN, mobile, package, Order ID"
            aria-label="Search orders"
            className="w-full pl-10 pr-4 py-2 bg-[#121214] border border-[#26262C] focus:border-[#00B4FF] rounded-full text-xs text-white placeholder-[#6B6B76] focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-[#19191D] border border-[#26262C] rounded-2xl p-10 text-center space-y-2">
          <h2 className="font-heading text-lg font-bold text-white">
            {orders.length === 0 ? "No Orders Submitted Yet" : "No Matching Orders"}
          </h2>
          <p className="text-xs text-[#8E8E98] max-w-[440px] mx-auto leading-relaxed">
            {orders.length === 0
              ? "Orders submitted through the Store checkout will appear here automatically with the player's In-Game Name (IGN) and payment mobile number."
              : "Try clearing your search filter or switching status tabs."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const targetIgn = order.recipientIgn || order.javaIgn;
            const normalizedCommand = order.deliveryCommand.startsWith("/")
              ? order.deliveryCommand
              : `/${order.deliveryCommand}`;
            const formattedDate = new Date(order.createdAt).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
              dateStyle: "medium",
              timeStyle: "short",
            });

            return (
              <article
                key={order.id}
                className="bg-[#19191D] border border-[#26262C] hover:border-[#00B4FF] rounded-2xl p-5 space-y-4 transition-colors duration-200"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <MinecraftAvatar
                      ign={targetIgn}
                      size={48}
                      alt={targetIgn}
                      className="w-11 h-11 rounded-full bg-[#222227] border border-[#26262C] object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-heading text-sm font-extrabold text-white">
                          #{order.id}
                        </span>
                        <span className="text-xs text-[#00B4FF] font-bold">{order.itemName}</span>
                        <span className="text-xs text-white font-heading font-bold tabular-nums">
                          &#8377;{order.priceInr} ({order.priceUsd})
                        </span>
                        {order.isGift && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00B4FF]/15 border border-[#00B4FF]/40 text-[#00B4FF] text-[11px] font-bold">
                            <Gift className="w-3 h-3" />
                            <span>
                              🎁 GIFT (From: {order.buyerIgn} → To: {order.recipientIgn})
                            </span>
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#9C9CA6] mt-0.5 truncate">
                        {order.isGift ? (
                          <>
                            Recipient IGN:{" "}
                            <span className="text-white font-medium">{order.recipientIgn}</span> ·{" "}
                            Buyer: <span className="text-[#D4D4D8]">{order.buyerIgn}</span> ·{" "}
                            {formattedDate} IST
                          </>
                        ) : (
                          <>
                            In-Game Name (IGN):{" "}
                            <span className="text-white font-medium">{order.buyerIgn}</span> ·{" "}
                            {formattedDate} IST
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full border text-xs font-semibold shrink-0 self-start md:self-center ${
                      STATUS_BADGE_CLASSES[order.status] ??
                      STATUS_BADGE_CLASSES["Pending Verification"]
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                {order.isGift && order.giftNote && (
                  <div className="text-xs text-[#9C9CA6] bg-[#121214] border border-[#26262C] rounded-xl px-3.5 py-2">
                    <span className="text-[#00B4FF] font-semibold">Gift Note:</span> &ldquo;
                    {order.giftNote}&rdquo;
                  </div>
                )}

                {/* Payment Mobile & Console Command */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-[#121214] border border-[#26262C] rounded-2xl p-3.5">
                  <div>
                    <span className="text-[#8E8E98]">Payment Mobile: </span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      +91 {order.paymentMobile}
                    </span>
                  </div>
                  <div className="truncate">
                    <span className="text-[#8E8E98]">Console Cmd: </span>
                    <span className="font-mono text-[#00B4FF]">{normalizedCommand}</span>
                  </div>
                </div>

                {/* Admin Actions: Status Selector + 1-Click Copy Command */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`order-status-${order.id}`}
                        className="text-xs font-semibold text-[#8E8E98]"
                      >
                        Status:
                      </label>
                      <select
                        id={`order-status-${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="px-3.5 py-1.5 bg-[#121214] border border-[#26262C] hover:border-[#00B4FF] focus:border-[#00B4FF] rounded-full text-xs font-semibold text-white focus:outline-none transition-colors cursor-pointer"
                      >
                        {ORDER_STATUS_OPTIONS.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCommand(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#00B4FF] hover:bg-[#0095D6] text-[#121214] text-xs font-bold rounded-full border border-transparent hover:border-[#00B4FF] hover:scale-[1.04] active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap"
                    >
                      {copiedId === order.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Command Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Command</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteOrder(order.id)}
                    aria-label={`Delete order ${order.id}`}
                    className="inline-flex items-center justify-center w-8 h-8 bg-[#222227] hover:bg-[#2A2A30] text-[#9C9CA6] hover:text-[#F87171] rounded-full border border-transparent hover:border-[#F87171]/60 transition-all duration-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

