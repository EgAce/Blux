interface VercelApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelApiResponse {
  status: (code: number) => VercelApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
}

const MAX_BODY_BYTES = 8192;
const IGN_REGEX = /^[a-zA-Z0-9_]{3,16}$/;
const MOBILE_REGEX = /^[6-9]\d{9}$/;
const ORDER_ID_REGEX = /^BLUX-[A-Z0-9]{4,12}$/i;

function sanitizeLine(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function getAvatarUrl(ign: string): string {
  const normalized = ign.trim().toLowerCase();
  if (normalized === "egrudraksh") {
    return "https://mc-heads.net/avatar/slrns/64";
  }
  return `https://minotar.net/helm/${encodeURIComponent(ign.trim())}/64.png`;
}

function isValidDiscordWebhook(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname === "discord.com" || parsed.hostname === "discordapp.com") &&
      parsed.pathname.startsWith("/api/webhooks/")
    );
  } catch {
    return false;
  }
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed." });
  }

  const contentLengthHeader = req.headers["content-length"];
  const rawLength = Array.isArray(contentLengthHeader)
    ? Number(contentLengthHeader[0])
    : Number(contentLengthHeader);
  if (Number.isFinite(rawLength) && rawLength > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, error: "Request payload too large." });
  }

  let parsedBody: unknown = req.body;
  if (typeof req.body === "string") {
    if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
      return res.status(413).json({ ok: false, error: "Request payload too large." });
    }
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
    }
  }

  if (!parsedBody || typeof parsedBody !== "object") {
    return res.status(400).json({ ok: false, error: "Missing order payload." });
  }

  try {
    const serializedBytes = Buffer.byteLength(JSON.stringify(parsedBody), "utf8");
    if (serializedBytes > MAX_BODY_BYTES) {
      return res.status(413).json({ ok: false, error: "Request payload too large." });
    }
  } catch {
    return res.status(400).json({ ok: false, error: "Malformed request payload." });
  }

  const body = parsedBody as Record<string, unknown>;
  const orderId = sanitizeLine(body.orderId, 24).toUpperCase();
  const buyerIgn = sanitizeLine(body.buyerIgn, 16);
  const recipientIgn = sanitizeLine(body.recipientIgn, 16) || buyerIgn;
  const giftNote = sanitizeLine(body.giftNote, 60);
  const packageName = sanitizeLine(body.packageName, 80);
  const priceDisplay = sanitizeLine(body.priceDisplay, 40);
  const currency = sanitizeLine(body.currency, 24) || "INR / USD";
  const mobile = sanitizeLine(body.mobile, 10).replace(/\D/g, "");
  const utr = sanitizeLine(body.utr, 40);
  const deliveryCommandRaw = sanitizeLine(body.deliveryCommand, 100);
  const timestampIst =
    sanitizeLine(body.timestampIst, 64) ||
    new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });

  if (!ORDER_ID_REGEX.test(orderId)) {
    return res.status(400).json({ ok: false, error: "Invalid Order ID." });
  }
  if (!IGN_REGEX.test(buyerIgn)) {
    return res.status(400).json({ ok: false, error: "Invalid buyer Minecraft IGN." });
  }
  if (!IGN_REGEX.test(recipientIgn)) {
    return res.status(400).json({ ok: false, error: "Invalid recipient Minecraft IGN." });
  }
  if (!MOBILE_REGEX.test(mobile)) {
    return res.status(400).json({ ok: false, error: "Invalid 10-digit payment mobile number." });
  }
  if (!packageName || !priceDisplay) {
    return res.status(400).json({ ok: false, error: "Missing package or price details." });
  }

  const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim() ?? "";
  if (!webhookUrl || !isValidDiscordWebhook(webhookUrl)) {
    return res.status(503).json({
      ok: false,
      error: "DISCORD_WEBHOOK_URL is not configured on the server.",
    });
  }

  const isGift =
    Boolean(body.isGift) || recipientIgn.toLowerCase() !== buyerIgn.toLowerCase();
  const targetIgn = isGift ? recipientIgn : buyerIgn;
  const footerCommand = deliveryCommandRaw
    ? deliveryCommandRaw.startsWith("/")
      ? deliveryCommandRaw
      : `/${deliveryCommandRaw}`
    : `/lp user ${targetIgn} parent add ...`;

  const fields: { name: string; value: string; inline: boolean }[] = [
    { name: "Java IGN", value: buyerIgn, inline: true },
    ...(isGift
      ? [
          {
            name: "🎁 Gift Recipient",
            value: `${recipientIgn} (sent by ${buyerIgn})`,
            inline: true,
          },
        ]
      : []),
    { name: "Payment Mobile", value: `+91 ${mobile}`, inline: true },
    { name: "Package", value: packageName, inline: true },
    { name: "Amount", value: `${priceDisplay} (${currency})`, inline: true },
    ...(isGift && giftNote
      ? [{ name: "Gift Note", value: giftNote, inline: true }]
      : []),
    { name: "UTR / Ref", value: utr || "Not provided", inline: true },
    { name: "Time (IST)", value: timestampIst, inline: true },
  ];

  try {
    const discordResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: `🛒 New BluxMC Store Order — ${orderId}`,
            color: 46335,
            thumbnail: {
              url: getAvatarUrl(targetIgn),
            },
            fields,
            footer: {
              text: `BluxMC Store • Verify in PhonePe & run ${footerCommand}`,
            },
          },
        ],
      }),
    });

    if (!discordResponse.ok) {
      return res.status(502).json({
        ok: false,
        error: "Failed to forward order notification to Discord.",
      });
    }

    return res.status(200).json({ ok: true, orderId });
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Network error forwarding order notification.",
    });
  }
}
