"""Локальный сервер сайта и обработчик заявок для разработки."""
import os
import re
import unicodedata
from pathlib import Path

import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")
app = Flask(__name__, static_folder=None)
PRODUCTS = {
    "Обычная мышь": 100,
    "Мышь с RGB подсветкой": 200,
    "Мышь с RGB подсветкой и дополнительными кнопками": 300,
}
BAD_NAME_ROOTS = (
    "хуй", "хуя", "хуе", "хуи", "пизд", "бляд", "бля", "еб", "ёб",
    "сука", "мудак", "мудила", "гандон", "шлюх", "пидор", "пидар",
    "долбоеб", "долбоёб", "залуп", "fuck", "shit", "bitch", "asshole", "cunt",
)


def contains_profanity(value):
    normalized = unicodedata.normalize("NFKC", value).lower().replace("ё", "е")
    words = re.findall(r"[a-zа-я0-9]+", normalized)
    return any(word.startswith(root.replace("ё", "е")) for word in words for root in BAD_NAME_ROOTS)


@app.get("/")
def index():
    return send_from_directory(ROOT, "index.html")


@app.get("/<path:filename>")
def static_files(filename):
    if filename in {"server.py", ".env", ".env.example"} or filename.startswith("supabase/"):
        return "Not found", 404
    return send_from_directory(ROOT, filename)


@app.post("/api/orders")
def submit_order():
    data = request.get_json(silent=True) or {}
    if data.get("website"):
        return jsonify({"ok": True})
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    telegram = str(data.get("telegram", "")).strip()
    product = str(data.get("product", "")).strip()
    if not 2 <= len(name) <= 80:
        return jsonify({"error": "Проверь имя."}), 400
    if contains_profanity(name):
        return jsonify({"error": "Имя не должно содержать ненормативную лексику."}), 400
    if not re.fullmatch(r"\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}", phone):
        return jsonify({"error": "Укажи российский номер в формате +7 (999) 123-45-67."}), 400
    if not re.fullmatch(r"@[A-Za-z0-9_]{5,32}", telegram):
        return jsonify({"error": "Укажи Telegram в формате @username."}), 400
    if product not in PRODUCTS:
        return jsonify({"error": "Выбери товар из каталога."}), 400

    token = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.getenv("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        return jsonify({"error": "Telegram ещё не настроен: добавьте токен и chat ID в .env."}), 503
    message = (
        "🖱 Новая заявка — Мыши на заказ\n\n"
        f"Товар: {product} — {PRODUCTS[product]} ₽\nИмя: {name}\nТелефон: {phone}\nTelegram: {telegram}"
    )
    try:
        response = requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": message}, timeout=12,
        )
        result = response.json()
        if not response.ok or not result.get("ok"):
            app.logger.warning("Telegram API rejected an order (HTTP %s)", response.status_code)
            return jsonify({"error": "Не получилось доставить заявку. Попробуйте позже."}), 502
    except (requests.RequestException, ValueError):
        app.logger.exception("Telegram delivery failed")
        return jsonify({"error": "Не удалось связаться с Telegram. Попробуйте позже."}), 502
    return jsonify({"ok": True})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "8000")), debug=False)

