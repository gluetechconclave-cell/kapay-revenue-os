# KAPAY Revenue OS

Расширяемая платформа управления клиентами, продажами, маркетинговыми направлениями и монетизацией.

## Локальный запуск

1. Установите Node.js 22 LTS.
2. Скопируйте `.env.example` в `.env.local` и заполните публичные параметры существующего Supabase-проекта.
3. Установите зависимости по lockfile: `npm ci`.
4. Запустите: `npm run dev`.

Проверки: `npm run typecheck`, `npm run build`.

## Авторизация

- Вход выполняется по email и паролю через Supabase Auth.
- Самостоятельная регистрация в интерфейсе отключена: учётные записи создаёт администратор через утверждённый процесс.
- Реализованы выход из системы и запрос письма для сброса пароля.
- После перехода по recovery-ссылке пользователь задаёт новый пароль в интерфейсе.
- Для восстановления пароля добавьте локальный URL разработки и будущие staging/production origins в Supabase Auth → URL Configuration → Redirect URLs. Не добавляйте wildcard-домены без необходимости.
- Email provider должен быть включён в существующем Supabase-проекте. Его настройки и Auth policies этим PR не меняются.

## Безопасность

Не добавляйте во frontend service-role key, пароли или другие секреты. Используйте только публичные параметры `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`. Не подключайте реальные CRM-данные до проверки RLS.

Архитектура: `docs/architecture/react-foundation.md`.
Модель CRM: `docs/security/hybrid-crm-access-model.md`.

Текущая версия — frontend foundation в отдельной ветке. Production не изменяется.
