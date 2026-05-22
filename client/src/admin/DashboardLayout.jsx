import { Ban, BellRing, CalendarDays, CalendarRange, CheckCircle2, ClipboardList, Clock3, LayoutDashboard, LogOut, PlusCircle, Settings, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const links = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Appointments', to: '/admin/appointments', icon: ClipboardList },
  { label: 'Today', to: '/admin/today', icon: CalendarDays },
  { label: 'Calendar', to: '/admin/calendar', icon: CalendarRange },
  { label: 'Pending', to: '/admin/pending', icon: Clock3 },
  { label: 'Completed', to: '/admin/completed', icon: CheckCircle2 },
  { label: 'Rejected', to: '/admin/rejected', icon: Ban },
  { label: 'Patients', to: '/admin/patients', icon: Users },
  { label: 'Follow-Ups', to: '/admin/follow-ups', icon: BellRing },
  { label: 'Slots', to: '/admin/slots', icon: PlusCircle },
  { label: 'Holidays', to: '/admin/holidays', icon: CalendarDays },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

const DashboardLayout = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-72 flex-col border-r border-white/70 bg-brand-dark px-6 py-8 text-white lg:flex">
          <div>
            <p className="font-display text-2xl font-bold">Spine Clinic</p>
            <p className="mt-2 text-sm text-slate-300">Admin dashboard</p>
          </div>
          <nav className="mt-10 space-y-2">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  end={link.end}
                  to={link.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                      isActive ? 'bg-white text-brand-dark' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon size={18} />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>
          <button type="button" onClick={logout} className="mt-auto flex items-center gap-3 rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-slate-300">
            <LogOut size={18} />
            Logout
          </button>
        </aside>

        <main className="flex-1">
          <div className="border-b border-brand-border bg-white/80 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-brand-light">Welcome back</p>
                <h1 className="font-display text-2xl font-bold text-brand-dark">{user?.name || 'Admin'}</h1>
              </div>
              <button type="button" onClick={logout} className="btn-secondary lg:hidden">
                Logout
              </button>
            </div>
          </div>
          <div className="p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
