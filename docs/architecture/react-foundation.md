# KAPAY Revenue OS — React foundation

**Статус:** подготовительная реализация в отдельной ветке; не Production.

## Архитектура
- React + TypeScript + Vite — frontend.
- Существующий Supabase остаётся backend: Auth, Postgres, RLS. Новый проект не создаётся.
- Клиент получает только публичные переменные `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`. Service-role/secret key запрещены в браузере.
- AuthProvider отслеживает сессию через Supabase Auth listener и восстанавливает текущую сессию; права доступа не выводятся из user metadata.
- Интерфейс не загружает CRM-данные до завершения проверки RLS.
- DIR-01…DIR-06 представлены конфигурационным списком.

## Утверждённая модель доступа CRM: комбинированная
- **Компании:** общая база для авторизованных участников рабочего пространства, но только с явно разрешёнными полями. Текстовые заметки компаний пока считаются внутренними/ограниченными.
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

**Важное решение по реализации:** нельзя безопасно вывести доступ к контакту только из существующей схемы. Для контакта, который может относиться к нескольким направлениям, рекомендуемая модель — отдельная таблица назначений contact-to-direction. Альтернатива — выводить доступ через связанные leads/opportunities/activities, но необходимо формально определить поведение при удалении/переназначении последней связи. Не добавлять один `direction_id` прямо в contacts без обоснования.

Подробная спецификация и тест-матрица: [hybrid-crm-access-model.md](../security/hybrid-crm-access-model.md).

## Роли и безопасное назначение
- Роли хранятся в `private.user_roles`, членство направлений — в `private.direction_memberships`.
- Клиентский интерфейс не должен самостоятельно назначать роли или изменять membership.
- Provisioning выполняется доверенным администратором через защищённую серверную операцию после отдельного review.
- Не использовать `user_metadata` для авторизационных решений.

## Следующие этапы
1. Разобрать первопричину CI checkout failure; typecheck/build пока не выполнены.
2. Зафиксировать lockfile и проверить цепочку зависимостей.
3. Подготовить контактную модель и RLS migration/test suite в feature branch; Production policies менять только после отдельного согласования.
4. Реализовать экран входа, logout, восстановление пароля и защищённые маршруты.
5. Подключать модули по одному после подтверждения RLS, начиная с безопасных полей общей компании.
6. Добавить тесты, error/loading/empty states, accessibility и наблюдаемость.

## Границы
В этой итерации не меняются Supabase schema/data/Auth policies, Cloudflare settings, DNS, secrets, Production deployments и main. PR остаётся Draft.
