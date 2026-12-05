import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const products = new Set([
  "Обычная мышь",
  "Мышь с RGB подсветкой",
  "Мышь с RGB подсветкой и дополнительными кнопками",
]);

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
  const digits = phone.replace(/\D/g, "");
  if (name.length < 2 || name.length > 80 || digits.length < 7 || digits.length > 15) {
    return reply({ error: "Проверь имя и номер телефона." }, 400);
  }
  if (!/^@[A-Za-z0-9_]{5,32}$/.test(telegram)) {
    return reply({ error: "Укажи Telegram в формате @username." }, 400);
  }
  if (!products.has(product)) return reply({ error: "Выбери товар из каталога." }, 400);

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const chatId = Deno.env.get("TELEGRAM_CHAT_ID");
  if (!token || !chatId) {
    console.error("Required Telegram secrets are missing");
    return reply({ error: "Сервис заявок пока не настроен." }, 503);
  }
  const text = [
    "🖱 Новая заявка — Мыши на заказ",
    "",
    `Товар: ${product}`,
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

