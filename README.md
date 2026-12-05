# Мыши на заказ

Адаптивный сайт каталога: HTML, CSS и JavaScript; Python Flask сервер для локальной работы; Supabase Edge Function для публичного сайта. Заявки доставляются в Telegram, бот-токен хранится только в серверных секретах.

## Локальный запуск

1. Установите Python 3.10+ и выполните `python -m venv .venv`.
2. Активируйте окружение и выполните `pip install -r requirements.txt`.
3. Скопируйте `.env.example` в `.env`, добавьте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`.
4. Запустите `python server.py` и откройте `http://127.0.0.1:8000`.

Чтобы Telegram присылал сообщения, сначала откройте своего бота и нажмите **Start**. `TELEGRAM_CHAT_ID` — ID вашего чата с ботом (или группы, куда добавлен бот). Один только токен не позволяет боту начать личный диалог.

## Supabase

Разверните `supabase/functions/orders/index.ts` как Edge Function `orders` с проверкой JWT выключенной: посетители сайта не входят в аккаунт. Добавьте серверные secrets `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` в настройках Supabase Functions. Значения никогда не помещаются во frontend.

Для GitHub Pages укажите в `config.js` адрес `https://<project-ref>.supabase.co/functions/v1/orders`. Этот URL публичен; секреты туда не добавляются. Домен функции принимает CORS-запросы от сайта. Не добавляйте `.env` в Git.

## Контакты

г. Москва, ул. Садовая-Спасская, д. 19, стр. 1. Адрес указан как демонстрационный.

