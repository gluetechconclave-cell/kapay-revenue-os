# KAPAY Revenue OS — React foundation

**Статус:** подготовительная реализация в отдельной feature-ветке; не Production.

## Архитектура
- React + TypeScript + Vite — frontend.
- Существующий Supabase остаётся backend: Auth, Postgres, RLS. Новый проект не создаётся.
- Клиент получает только публичные переменные `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`. Service-role/secret key запрещены в браузере.
- AuthProvider отслеживает сессию через Supabase Auth listener и восстанавливает текущую сессию; права доступа не выводятся из user metadata.
- UI не загружает CRM-данные до завершения проверки RLS.
- DIR-01…DIR-06 представлены конфигурационным списком.

## Авторизация — реализована на frontend
- Вход по email/паролю через `signInWithPassword`.
- Публичная регистрация отсутствует; учётные записи создаются администратором вне клиентского интерфейса.
- Восстановление пароля через `resetPasswordForEmail` и изменение пароля через `updateUser`.
- Выход через `signOut`.
- Защищённое отображение рабочего пространства: dashboard не рендерится без сессии.
- Для password recovery нужно добавить актуальные локальный/staging/production origins в Supabase Auth Redirect URLs. Настройки Auth не менялись.

## Утверждённая модель доступа CRM: комбинированная
- **Компании:** общая база для авторизованных участников рабочего пространства, только с явно разрешёнными полями. Заметки компаний пока считаются внутренними/ограниченными.
- **Контакты:** доступ по владельцу, администраторской роли или явной связи с направлением. Email, телефон и заметки не запрашиваются UI до устранения текущей широкой SELECT policy.
- **Лиды, сделки, задачи, активности:** доступ по назначенным направлениям; чтение через `private.has_direction_access(direction_id)`, изменение через `private.can_edit_direction(direction_id)`.
- **Роли и назначения:** только доверенный provisioning в БД; браузер не назначает роли и не использует user-editable `user_metadata`.

## Текущие факты и оставшийся RLS blocker
Проверка схемы подтвердила:
- `accounts` имеет `created_by`, профильные поля и `notes`.
- `contacts` имеет `account_id`, `created_by`, `email`, `phone`, `notes`, но не имеет прямого `owner_id` или `direction_id`.
- `leads` и `opportunities` содержат `direction_id`, `account_id`, `contact_id`, `owner_id`.
- `activities` содержит `direction_id`, `account_id`, `contact_id`, `opportunity_id`.
- Текущие SELECT policies на `accounts` и `contacts` проверяют только `auth.uid() IS NOT NULL`. Это шире утверждённой целевой модели.
- Direction-scoped SELECT policies уже существуют для leads, opportunities, tasks и activities.

**Важное решение по реализации:** нельзя безопасно вывести доступ к контакту только из существующей схемы. Для контакта, который может относиться к нескольким направлениям, рекомендуемая модель — отдельная таблица назначений contact-to-direction. Не добавлять один `direction_id` прямо в contacts без обоснования.

Подробная спецификация: [hybrid-crm-access-model.md](../security/hybrid-crm-access-model.md). Черновик SQL для review (не применён): [20261208_hybrid_crm_access.sql](../security/proposed-migrations/20261208_hybrid_crm_access.sql). Проверки: [hybrid-crm-rls-test-matrix.md](../security/hybrid-crm-rls-test-matrix.md).

## CI и сборка
- Репозиторий использует Git SHA-256 object format, с которым стандартная инициализация `actions/checkout` на runner не совместима. CI получает immutable source archive через GitHub API, без git clone.
- `package-lock.json` сформирован Node.js 22 / npm 10.9.9 и сохранён в feature-ветку.
- На коммите до перехода на `npm ci` успешно прошли `npm install`, `npm run typecheck` и `npm run build`.
- Текущий workflow переводится на `npm ci`; результат нужно подтвердить после этого изменения.

## Следующие этапы
1. CI с committed lockfile и `npm ci` прошёл на коммите `aa8afc5`; повторно проверять после следующих кодовых изменений.
2. Провести review подготовленного SQL proposal и test matrix; SQL пока не применялся. Production policies менять только после отдельного согласования.
3. Проверить email provider и Redirect URLs в Supabase Auth без изменения настроек без согласования.
4. После RLS tests подключать CRM-модули по одному, начиная с безопасных полей общей компании.
5. Добавить unit/integration tests, error/loading/empty states, accessibility и наблюдаемость.
6. Следовать [Cloudflare preview readiness plan](../deployment/cloudflare-preview-plan.md): существующий Worker не менялся, активный Workers Builds trigger не подтверждён. Production deployment — только после проверки и отдельного одобрения.

## Границы
Supabase schema/data/Auth settings/policies, Cloudflare settings, DNS, secrets, Production deployments и `main` не менялись. PR остаётся Draft.
