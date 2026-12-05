import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const products = new Map<string, number>([
  ["Обычная мышь", 100],
  ["Мышь с RGB подсветкой", 200],
  ["Мышь с RGB подсветкой и дополнительными кнопками", 300],
]);

const badNameRoots = [
  "хуй", "хуя", "хуе", "хуи", "пизд", "бляд", "бля", "еб", "ёб",
  "сука", "мудак", "мудила", "гандон", "шлюх", "пидор", "пидар",
  "долбоеб", "долбоёб", "залуп", "fuck", "shit", "bitch", "asshole", "cunt",
];

function containsProfanity(value: string) {
  const normalized = value.normalize("NFKC").toLowerCase().replaceAll("ё", "е");
  const words = normalized.match(/[a-zа-я0-9]+/g) ?? [];
  return words.some((word) => badNameRoots.some((root) => word.startsWith(root.replaceAll("ё", "е"))));
}

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return reply({ error: "Некорректный запрос." }, 400);
  }
  if (typeof data.website === "string" && data.website) return reply({ ok: true });

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const telegram = typeof data.telegram === "string" ? data.telegram.trim() : "";
  const product = typeof data.product === "string" ? data.product.trim() : "";
  if (name.length < 2 || name.length > 80) return reply({ error: "Проверь имя." }, 400);
  if (containsProfanity(name)) return reply({ error: "Имя не должно содержать ненормативную лексику." }, 400);
  if (!/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(phone)) {
    return reply({ error: "Укажи российский номер в формате +7 (999) 123-45-67." }, 400);
  }
  if (!/^@[A-Za-z0-9_]{5,32}$/.test(telegram)) {
    return reply({ error: "Укажи Telegram в формате @username." }, 400);
  }
  const price = products.get(product);
  if (price === undefined) return reply({ error: "Выбери товар из каталога." }, 400);

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chatId = Deno.env.get("TELEGRAM_CHAT_ID");
  if (!token || !chatId) {
    console.error("Required Telegram secrets are missing");
    return reply({ error: "Сервис заявок пока не настроен." }, 503);
  }
  const text = [
    "🖱 Новая заявка — Мыши на заказ",
    "",
    `Товар: ${product} — ${price} ₽`,
    `Имя: ${name}`,
    `Телефон: ${phone}`,
    `Telegram: ${telegram}`,
  ].join("\n");

  try {
    const sent = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await sent.json();
    if (!sent.ok || result.ok !== true) {
      console.error("Telegram rejected a message", sent.status);
      return reply({ error: "Не получилось доставить заявку. Попробуйте позже." }, 502);
    }
    return reply({ ok: true });
  } catch {
    console.error("Telegram delivery request failed");
    return reply({ error: "Не удалось связаться с Telegram. Попробуйте позже." }, 502);
  }
});

