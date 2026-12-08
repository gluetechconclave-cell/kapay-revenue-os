# KAPAY Revenue OS

Расширяемая платформа управления клиентами, продажами, маркетинговыми направлениями и монетизацией.

## Локальный запуск

1. Установите Node.js 22 LTS.
2. Скопируйте `.env.example` в `.env.local` и заполните публичные параметры существующего Supabase-проекта.
3. Установите зависимости: `npm install`.
4. Запустите: `npm run dev`.

Проверки: `npm run typecheck`, `npm run build`.

Не добавляйте во frontend service-role key, пароли или другие секреты. Не используйте реальные CRM-данные до проверки RLS. Архитектура: `docs/architecture/react-foundation.md`.

Текущая версия — frontend foundation в отдельной ветке. Production не изменяется.
