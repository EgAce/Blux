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
const TICKET_ID_REGEX = /^TKT-[A-Z0-9]{4,12}$/i;

const TICKET_COLORS: Record<string, number> = {
  "Ban / Mute Appeal": 16098851, // Amber
  "Bug / Dupe Report": 46335, // Cyan
  "Player / Cheater Report": 15680580, // Red
};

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

function sanitizeMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLen);
}

function sanitizeHttpUrl(value: unknown, maxLen = 300): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!trimmed || trimmed.length > maxLen) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined;
    }
    const normalized = parsed.toString();
    return normalized.length <= maxLen ? normalized : undefined;
  } catch {
    return undefined;
  }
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
    return res.status(400).json({ ok: false, error: "Missing ticket payload." });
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
  const ticketId = sanitizeLine(body.ticketId, 24).toUpperCase();
  const type = sanitizeLine(body.type, 40);
  const ign = sanitizeLine(body.ign, 16);
  const discordTag = sanitizeLine(body.discordTag, 40);
  const details = sanitizeMultiline(body.details, 600);
  const rawProof = typeof body.proofUrl === "string" ? body.proofUrl.trim() : "";
  const proofUrl = rawProof ? sanitizeHttpUrl(rawProof, 300) : undefined;
  const timestampIst =
    sanitizeLine(body.timestampIst, 64) ||
    new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });

  if (!TICKET_ID_REGEX.test(ticketId)) {
    return res.status(400).json({ ok: false, error: "Invalid Ticket ID." });
  }
  if (!Object.prototype.hasOwnProperty.call(TICKET_COLORS, type)) {
    return res.status(400).json({ ok: false, error: "Invalid submission type." });
  }
  if (!IGN_REGEX.test(ign)) {
    return res.status(400).json({ ok: false, error: "Invalid Minecraft IGN." });
  }
  if (discordTag.length < 2) {
    return res.status(400).json({ ok: false, error: "Invalid Discord username." });
  }
  if (details.length < 10) {
    return res.status(400).json({ ok: false, error: "Ticket details must be at least 10 characters." });
  }
  if (rawProof && !proofUrl) {
    return res.status(400).json({ ok: false, error: "Proof link must be a valid http(s) URL." });
  }

  const webhookUrl = process.env.STAFF_WEBHOOK_URL?.trim() ?? "";
  if (!webhookUrl || !isValidDiscordWebhook(webhookUrl)) {
    return res.status(503).json({
      ok: false,
      error: "STAFF_WEBHOOK_URL is not configured on the server.",
    });
  }

  try {
    const discordResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: `📩 ${type} — ${ticketId}`,
            color: TICKET_COLORS[type],
            thumbnail: {
              url: getAvatarUrl(ign),
            },
            fields: [
              { name: "Ticket ID", value: ticketId, inline: true },
              { name: "Type", value: type, inline: true },
              { name: "Minecraft IGN", value: ign, inline: true },
              { name: "Discord Tag", value: discordTag, inline: true },
              { name: "Time (IST)", value: timestampIst, inline: true },
              {
                name: "Proof / Clip Link",
                value: proofUrl ?? "Not provided",
                inline: true,
              },
              {
                name: "Details / Explanation",
                value: details,
                inline: false,
              },
            ],
            footer: {
              text: "BluxMC Staff Portal (1.21.11)",
            },
          },
        ],
      }),
    });

    if (!discordResponse.ok) {
      return res.status(502).json({
        ok: false,
        error: "Failed to forward staff ticket to Discord.",
      });
    }

    return res.status(200).json({ ok: true, ticketId });
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Network error forwarding staff ticket.",
    });
  }
}
