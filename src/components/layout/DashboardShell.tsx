import { NavLink, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

interface DashboardNavItem {
  to: string;
  label: string;
  end?: boolean;
}

interface DashboardShellProps {
  title: string;
  subtitle: string;
  navItems: DashboardNavItem[];
  children: ReactNode;
}

export function DashboardShell({ title, subtitle, navItems, children }: DashboardShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-brand-light">
      <header className="border-b border-brand-border bg-white">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-3 sm:py-4">
          <NavLink to="/" className="flex items-center gap-3">
            <img
              src="/creativewebtech-logo.png"
              alt="Creativeweb Technologies logo"
              className="h-9 w-auto sm:h-10"
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink sm:text-xs">
              CREATIVEWEB TECHNOLOGIES LIMITED
            </span>
          </NavLink>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <span className="hidden text-sm text-slate-600 sm:inline">{user?.name}</span>
            <span className="rounded-full bg-brand-pale px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-turquoiseDark">
              {user?.role}
            </span>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <div className="container grid gap-6 py-6 sm:gap-8 sm:py-10 lg:grid-cols-[220px_1fr]">
        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <nav className="no-scrollbar flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Dashboard navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  clsx(
                    'whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-ink text-white'
                      : 'bg-white text-slate-600 hover:bg-mint hover:text-ink'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="mb-6 sm:mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoiseDark">
              {user?.role === 'admin' ? 'Administration' : 'Academy portal'}
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-brand-charcoal sm:text-3xl md:text-4xl">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">{subtitle}</p>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
