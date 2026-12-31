import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, BookMarked, History, TrendingUp, HeartPulse, Columns2, LogOut, Moon, Sun } from 'lucide-react';
import { useData } from '../../context/DataProvider';
import { Avatar } from '../ui';
import { formatNumber } from '../../utils';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/registrar', label: 'Registrar', icon: PlusCircle },
  { to: '/treinos', label: 'Meus treinos', icon: BookMarked },
  { to: '/historico', label: 'Histórico', icon: History },
  { to: '/evolucao', label: 'Evolução', icon: TrendingUp },
  { to: '/cardio', label: 'Cardio', icon: HeartPulse },
  { to: '/comparacao', label: 'Comparação', icon: Columns2 },
];

export default function Layout() {
  const { profile, signOut, isSupabaseConfigured } = useData();
  const [theme, setTheme] = useState(() => localStorage.getItem('bokylog:theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('bokylog:theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <div className="shell">
      <aside className="sidebar">
        <strong className="brand">Boky<span>Log</span></strong>
        {profile && (
          <div className="sidebar-profile">
            <Avatar src={profile.avatar} name={profile.name} size={38} />
            <div>
              <strong>Olá, {profile.name}</strong>
              <span>{formatNumber(profile.weight)} kg · {formatNumber(profile.height)} cm</span>
            </div>
          </div>
        )}
        <nav>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className="nav-link">
              <Icon size={20} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
          {isSupabaseConfigured && (
            <button type="button" className="nav-link nav-logout" onClick={signOut}>
              <LogOut size={20} strokeWidth={1.8} /><span>Sair</span>
            </button>
          )}
        </nav>
      </aside>
      <button
        type="button"
        role="switch"
        aria-checked={theme === 'dark'}
        aria-label={theme === 'dark' ? 'Desativar modo escuro' : 'Ativar modo escuro'}
        className={`theme-switch ${theme === 'dark' ? 'is-dark' : ''}`}
        onClick={toggleTheme}
      >
        <span className="theme-switch-thumb">
          {theme === 'dark' ? <Moon size={13} /> : <Sun size={13} />}
        </span>
      </button>
      <main className="content"><Outlet /></main>
    </div>
  );
}
