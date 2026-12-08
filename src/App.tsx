import { useState } from 'react';
import {
  Activity, ArrowUpRight, BarChart3, Bot, BriefcaseBusiness,
  ChevronDown, CircleDollarSign, Command, Gauge, Globe2,
  LayoutDashboard, Menu, Search, Settings2, ShieldCheck,
  Target, Users, Workflow,
} from 'lucide-react';
import { isSupabaseConfigured } from './lib/supabase';

const directions = [
  { id: 'DIR-01', title: 'Реклама и управление трафиком', icon: Target, status: 'Структура подключается' },
  { id: 'DIR-02', title: 'Аналитика и отслеживание', icon: BarChart3, status: 'Структура подключается' },
  { id: 'DIR-03', title: 'SEO и развитие сайтов', icon: Globe2, status: 'Структура подключается' },
  { id: 'DIR-04', title: 'ИИ и автоматизация бизнеса', icon: Bot, status: 'Структура подключается' },
  { id: 'DIR-05', title: 'Монетизация площадок и платформ', icon: CircleDollarSign, status: 'Структура подключается' },
  { id: 'DIR-06', title: 'Партнёрская монетизация трафика', icon: Workflow, status: 'Структура подключается' },
];

const navigation = [
  { label: 'Обзор', icon: LayoutDashboard },
  { label: 'Клиенты и CRM', icon: Users },
  { label: 'Возможности продаж', icon: BriefcaseBusiness },
  { label: 'Задачи и процессы', icon: Activity },
  { label: 'Отчёты и аналитика', icon: BarChart3 },
];

function App() {
  const [active, setActive] = useState('Обзор');
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Command size={21} /></div>
          <div><strong>KAPAY</strong><span>REVENUE OS</span></div>
        </div>
        <div className="workspace-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <button className="workspace-switch"><span className="workspace-dot" /> KAPAY MARKETING <ChevronDown size={15} /></button>
        <div className="nav-label">ПЛАТФОРМА</div>
        <nav>
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`} onClick={() => { setActive(label); setMenuOpen(false); }}>
              <Icon size={17} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="nav-label directions-label">НАПРАВЛЕНИЯ БИЗНЕСА</div>
        {directions.map(({ id, title, icon: Icon }) => (
          <button key={id} className="direction-link" onClick={() => setActive(title)}>
            <Icon size={16} /><span>{title}</span>
          </button>
        ))}
        <div className="sidebar-bottom">
          <button className="nav-item"><Settings2 size={17} /> Настройки</button>
          <div className="user-chip"><div className="avatar">K</div><div><strong>KAPAY MARKETING</strong><span>Рабочий аккаунт</span></div></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Открыть меню" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20} /></button>
          <div className="breadcrumb">Платформа <span>/</span> <strong>{active}</strong></div>
          <div className="top-actions"><button className="icon-button" aria-label="Поиск"><Search size={18} /></button><div className="avatar small">K</div></div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow">REVENUE OPERATING SYSTEM</div><h1>{active === 'Обзор' ? 'Центр управления доходами' : active}</h1><p>Единая система управления клиентами, продажами и монетизацией KAPAY MARKETING.</p></div>
            <div className="date-pill"><Gauge size={15} /> Рабочая среда</div>
          </div>

          <section className="connection-banner">
            <div className="connection-icon"><ShieldCheck size={20} /></div>
            <div className="connection-copy"><strong>Основа платформы подготовлена</strong><span>{isSupabaseConfigured ? 'Переменные Supabase обнаружены. Подключение данных будет включено после проверки политик доступа.' : 'Для подключения данных добавьте переменные Supabase в локальное окружение. Секреты не хранятся в репозитории.'}</span></div>
            <span className={`connection-state ${isSupabaseConfigured ? 'configured' : ''}`}>{isSupabaseConfigured ? 'ENV НАЙДЕН' : 'ОЖИДАЕТ НАСТРОЙКИ'}</span>
          </section>

          <div className="section-heading"><div><h2>Показатели бизнеса</h2><p>Данные появятся после безопасного подключения CRM и аналитики</p></div><span className="period-label">Сводка платформы</span></div>
          <section className="metrics-grid">
            {[['Клиенты','—','Users'],['Активные сделки','—','BriefcaseBusiness'],['Задачи в работе','—','Activity'],['Доход','—','CircleDollarSign']].map(([label,value,icon]) => {
              const Icon = ({ Users, BriefcaseBusiness, Activity, CircleDollarSign } as const)[icon as 'Users' | 'BriefcaseBusiness' | 'Activity' | 'CircleDollarSign'];
              return <article className="metric-card" key={label}><div className="metric-top"><span>{label}</span><Icon size={18} /></div><div className="metric-value">{value}</div><div className="metric-foot">Ожидает подключения источника</div></article>;
            })}
          </section>

          <div className="section-heading directions-heading"><div><h2>Направления монетизации</h2><p>Расширяемая структура бизнес-направлений</p></div><span className="count-pill">06 направлений</span></div>
          <section className="directions-grid">
            {directions.map(({ id, title, icon: Icon, status }) => <article className="direction-card" key={id}><div className="direction-card-top"><div className="direction-icon"><Icon size={19} /></div><span>{id}</span></div><h3>{title}</h3><div className="direction-card-bottom"><span className="status-dot" />{status}<ArrowUpRight size={15} /></div></article>)}
          </section>
          <footer className="footer"><span>KAPAY MARKETING · Revenue OS</span><span>Архитектура платформы · Foundation 0.1</span></footer>
        </div>
      </main>
    </div>
  );
}

export default App;