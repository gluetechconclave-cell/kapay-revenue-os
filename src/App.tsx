import { useState, type FormEvent } from 'react';
import {
  Activity, ArrowUpRight, BarChart3, Bot, BriefcaseBusiness,
  ChevronDown, CircleDollarSign, Command, Gauge, Globe2,
  LayoutDashboard, LockKeyhole, LogOut, Mail, Menu, Search,
  Settings2, ShieldCheck, Target, Users, Workflow,
} from 'lucide-react';
import { isSupabaseConfigured } from './lib/supabase';
import { useAuth } from './auth/AuthContext';

const directions = [
  { id: 'DIR-01', title: 'Реклама и управление трафиком', icon: Target },
  { id: 'DIR-02', title: 'Аналитика и отслеживание', icon: BarChart3 },
  { id: 'DIR-03', title: 'SEO и развитие сайтов', icon: Globe2 },
  { id: 'DIR-04', title: 'ИИ и автоматизация бизнеса', icon: Bot },
  { id: 'DIR-05', title: 'Монетизация площадок и платформ', icon: CircleDollarSign },
  { id: 'DIR-06', title: 'Партнёрская монетизация трафика', icon: Workflow },
];

const navigation = [
  { label: 'Обзор', icon: LayoutDashboard },
  { label: 'Клиенты и CRM', icon: Users },
  { label: 'Возможности продаж', icon: BriefcaseBusiness },
  { label: 'Задачи и процессы', icon: Activity },
  { label: 'Отчёты и аналитика', icon: BarChart3 },
];

const metrics = [
  { label: 'Клиенты', icon: Users },
  { label: 'Активные сделки', icon: BriefcaseBusiness },
  { label: 'Задачи в работе', icon: Activity },
  { label: 'Доход', icon: CircleDollarSign },
];

function messageFromError(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить операцию. Попробуйте ещё раз.';
}

function AuthScreen() {
  const { signIn, requestPasswordReset, updatePassword, signOut, recoveryMode, user } = useAuth();
  const [mode, setMode] = useState<'sign-in' | 'forgot'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const finishRecovery = async () => {
    setBusy(true);
    setError('');
    try {
      await signOut();
      setNotice('Пароль обновлён. Войдите с новым паролем.');
    } catch (caught) {
      setError(messageFromError(caught));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (recoveryMode) {
        if (password.length < 8) throw new Error('Новый пароль должен содержать не менее 8 символов.');
        if (password !== confirmPassword) throw new Error('Пароли не совпадают.');
        await updatePassword(password);
        setPassword('');
        setConfirmPassword('');
        setNotice('Пароль обновлён. Теперь можно продолжить работу.');
      } else if (mode === 'forgot') {
        await requestPasswordReset(email.trim());
        setNotice('Если аккаунт существует, на указанный адрес поступит письмо со ссылкой для восстановления пароля.');
      } else {
        await signIn(email.trim(), password);
      }
    } catch (caught) {
      setError(messageFromError(caught));
    } finally {
      setBusy(false);
    }
  };

  const title = recoveryMode ? 'Создайте новый пароль' : mode === 'forgot' ? 'Восстановление доступа' : 'Вход в рабочее пространство';
  const description = recoveryMode
    ? 'Задайте новый пароль для вашей учётной записи.'
    : mode === 'forgot'
      ? 'Укажите рабочий email. Мы отправим ссылку для восстановления доступа.'
      : 'Используйте учётную запись, созданную администратором KAPAY MARKETING.';

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand"><div className="brand-mark"><Command size={22} /></div><div><strong>KAPAY</strong><span>REVENUE OS</span></div></div>
        <div className="auth-heading"><div className="eyebrow">SECURE WORKSPACE</div><h1 id="auth-title">{title}</h1><p>{description}</p></div>
        {!isSupabaseConfigured && <div className="auth-alert" role="alert">Supabase не настроен. Добавьте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env.local. Не используйте service-role key.</div>}
        {error && <div className="auth-alert error" role="alert">{error}</div>}
        {notice && <div className="auth-alert success" role="status">{notice}</div>}
        {notice && recoveryMode && <button className="auth-submit" type="button" onClick={() => void finishRecovery()} disabled={busy}>Перейти ко входу</button>}
        {!(notice && recoveryMode) && (
          <form className="auth-form" onSubmit={submit}>
            {!recoveryMode && <label>Email <span className="field-wrap"><Mail size={16} /><input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="name@company.com" /></span></label>}
            {(recoveryMode || mode === 'sign-in') && <label>{recoveryMode ? 'Новый пароль' : 'Пароль'} <span className="field-wrap"><LockKeyhole size={16} /><input type="password" autoComplete={recoveryMode ? 'new-password' : 'current-password'} required minLength={recoveryMode ? 8 : 1} value={password} onChange={event => setPassword(event.target.value)} placeholder={recoveryMode ? 'Не менее 8 символов' : 'Введите пароль'} /></span></label>}
            {recoveryMode && <label>Повторите новый пароль <span className="field-wrap"><LockKeyhole size={16} /><input type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Повторите пароль" /></span></label>}
            <button className="auth-submit" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? 'Выполняется…' : recoveryMode ? 'Сохранить новый пароль' : mode === 'forgot' ? 'Отправить ссылку' : 'Войти в систему'}</button>
          </form>
        )}
        {!recoveryMode && <div className="auth-links">{mode === 'sign-in'
          ? <button type="button" onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}>Забыли пароль?</button>
          : <button type="button" onClick={() => { setMode('sign-in'); setError(''); setNotice(''); }}>Вернуться ко входу</button>}</div>}
        <div className="auth-foot"><ShieldCheck size={15} /> Доступ защищён Supabase Auth · Регистрация пользователей — через администратора</div>
        {user && recoveryMode && <p className="auth-note">Восстанавливается учётная запись {user.email ?? ''}</p>}
      </section>
    </main>
  );
}

function App() {
  const [active, setActive] = useState('Обзор');
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, loading, signOut, recoveryMode } = useAuth();
  const [signOutError, setSignOutError] = useState('');

  if (loading) return <main className="auth-page"><div className="auth-loading"><div className="brand-mark"><Command size={22} /></div><strong>KAPAY REVENUE OS</strong><span>Проверяем защищённую сессию…</span></div></main>;
  if (!user || recoveryMode) return <AuthScreen />;

  const connectionMessage = 'Пользовательская сессия активна. CRM-данные будут подключены после завершения проверки RLS.';
  const handleSignOut = async () => {
    setSignOutError('');
    try { await signOut(); } catch (error) { setSignOutError(messageFromError(error)); }
  };

  return (
    <div className="app-shell">
      <aside className={'sidebar ' + (menuOpen ? 'sidebar-open' : '')}>
        <div className="brand"><div className="brand-mark"><Command size={21} /></div><div><strong>KAPAY</strong><span>REVENUE OS</span></div></div>
        <div className="workspace-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <button className="workspace-switch"><span className="workspace-dot" /> KAPAY MARKETING <ChevronDown size={15} /></button>
        <div className="nav-label">ПЛАТФОРМА</div>
        <nav>{navigation.map(({ label, icon: Icon }) => <button key={label} className={'nav-item ' + (active === label ? 'active' : '')} onClick={() => { setActive(label); setMenuOpen(false); }}><Icon size={17} /><span>{label}</span></button>)}</nav>
        <div className="nav-label directions-label">НАПРАВЛЕНИЯ БИЗНЕСА</div>
        {directions.map(({ id, title, icon: Icon }) => <button key={id} className="direction-link" onClick={() => { setActive(title); setMenuOpen(false); }}><Icon size={16} /><span>{title}</span></button>)}
        <div className="sidebar-bottom"><button className="nav-item"><Settings2 size={17} /> Настройки</button><div className="user-chip"><div className="avatar">{(user.email?.[0] ?? 'K').toUpperCase()}</div><div className="user-identity"><strong>{user.email ?? 'Пользователь'}</strong><span>Авторизованная сессия</span></div><button className="signout-button" type="button" onClick={handleSignOut} aria-label="Выйти из системы" title="Выйти"><LogOut size={16} /></button></div></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu" aria-label="Открыть меню" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20} /></button><div className="breadcrumb">Платформа <span>/</span> <strong>{active}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Поиск"><Search size={18} /></button><div className="avatar small">{(user.email?.[0] ?? 'K').toUpperCase()}</div></div></header>
        <div className="page-content">
          {signOutError && <div className="auth-alert error" role="alert">{signOutError}</div>}
          <div className="welcome-row"><div><div className="eyebrow">REVENUE OPERATING SYSTEM</div><h1>{active === 'Обзор' ? 'Центр управления доходами' : active}</h1><p>Единая система управления клиентами, продажами и монетизацией KAPAY MARKETING.</p></div><div className="date-pill"><Gauge size={15} /> Рабочая среда</div></div>
          <section className="connection-banner"><div className="connection-icon"><ShieldCheck size={20} /></div><div className="connection-copy"><strong>Статус подключения и авторизации</strong><span>{connectionMessage}</span></div><span className="connection-state configured">СЕССИЯ АКТИВНА</span></section>
          <div className="section-heading"><div><h2>Показатели бизнеса</h2><p>Данные появятся после безопасного подключения CRM и аналитики</p></div><span className="period-label">Сводка платформы</span></div>
          <section className="metrics-grid">{metrics.map(({ label, icon: Icon }) => <article className="metric-card" key={label}><div className="metric-top"><span>{label}</span><Icon size={18} /></div><div className="metric-value">—</div><div className="metric-foot">Ожидает подключения источника</div></article>)}</section>
          <div className="section-heading directions-heading"><div><h2>Направления монетизации</h2><p>Расширяемая структура бизнес-направлений</p></div><span className="count-pill">06 направлений</span></div>
          <section className="directions-grid">{directions.map(({ id, title, icon: Icon }) => <article className="direction-card" key={id}><div className="direction-card-top"><div className="direction-icon"><Icon size={19} /></div><span>{id}</span></div><h3>{title}</h3><div className="direction-card-bottom"><span className="status-dot" />Структура подключается<ArrowUpRight size={15} /></div></article>)}</section>
          <footer className="footer"><span>KAPAY MARKETING · Revenue OS</span><span>React foundation · Auth enabled</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
