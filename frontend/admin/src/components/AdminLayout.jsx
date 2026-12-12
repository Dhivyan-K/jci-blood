import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Droplet, HeartPulse, LayoutDashboard, LogOut, Menu, Settings, Users, X } from 'lucide-react';
import { Avatar, IconButton } from './ui.jsx';
import { useAdminAuth } from '../context/AdminContext.jsx';
import { adminApi } from '../lib/api.js';
import jciKarurDiamondLogo from '../../../public/brand/jci-logo.jpeg';

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'Users', to: '/users', icon: Users },
  { label: 'Donors', to: '/donors', icon: Droplet },
  { label: 'Blood Requests', to: '/requests', icon: HeartPulse },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Settings', to: '/settings', icon: Settings },
];

function Sidebar({ open, close }) {
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAdminAuth();

  useEffect(() => {
    let active = true;
    const refresh = () => adminApi.notifications({ limit: 1 }).then((result) => {
      if (active) setUnread(result.unread || 0);
    }).catch(() => {
      if (active) setUnread(0);
    });
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [location.pathname]);

  const logout = () => {
    signOut();
    close();
    navigate('/login', { replace: true });
  };
  return <>
    {open && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-ink/35 backdrop-blur-sm lg:hidden" onClick={close} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-stone-200/80 bg-white transition-transform duration-300 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-stone-100 px-5">
        <NavLink to="/" onClick={close} className="flex items-center gap-3">
          <img src={jciKarurDiamondLogo} alt="JCI Karur Diamond logo" className="h-10 w-10 shrink-0 rounded-xl bg-white object-contain" />
          <span><span className="block font-display text-sm font-extrabold text-ink">JCI Blood Connect</span><span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[.14em] text-wine-600">Admin console</span></span>
        </NavLink>
        <IconButton label="Close menu" onClick={close} className="lg:hidden"><X className="h-4 w-4" /></IconButton>
      </div>
      <p className="px-7 pb-2 pt-6 text-[10px] font-extrabold uppercase tracking-[.16em] text-stone-400">Workspace</p>
      <nav aria-label="Admin sections" className="flex-1 space-y-1 px-3">
        {navigation.map(({ label, to, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={close} className={({ isActive }) => `group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition ${isActive ? 'bg-wine-50 text-wine-700' : 'text-stone-600 hover:bg-stone-50 hover:text-ink'}`}>
          {({ isActive }) => <><Icon className={`h-[18px] w-[18px] ${isActive ? 'text-wine-600' : 'text-stone-400'}`} /><span className="flex-1">{label}</span>{label === 'Notifications' && unread > 0 && <span className="rounded-full bg-wine-600 px-2 py-0.5 text-[10px] font-bold text-white">{unread}</span>}</>}
        </NavLink>)}
      </nav>
      <div className="border-t border-stone-100 p-3">
        <button type="button" onClick={logout} className="group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-semibold text-stone-600 hover:bg-red-50 hover:text-red-700"><LogOut className="h-[18px] w-[18px] text-stone-400 group-hover:text-red-600" />Sign out</button>
      </div>
    </aside>
  </>;
}

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, signOut } = useAdminAuth();
  const title = location.pathname.startsWith('/requests') ? 'Blood Requests' : navigation.find((item) => item.to === location.pathname)?.label || 'Admin';

  const logout = () => {
    signOut();
    navigate('/login', { replace: true });
  };
  return <div className="min-h-screen bg-canvas">
    <Sidebar open={mobileOpen} close={() => setMobileOpen(false)} />
    <div className="min-h-screen lg:pl-[264px]">
      <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-stone-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
        <div className="flex min-w-0 items-center gap-3">
          <IconButton label="Open navigation" onClick={() => setMobileOpen(true)} className="lg:hidden"><Menu className="h-5 w-5" /></IconButton>
          <div className="min-w-0"><p className="text-[10px] font-semibold text-stone-400">JCI Blood Connect / Admin</p><h1 className="mt-0.5 truncate font-display text-base font-extrabold text-ink sm:text-lg">{title}</h1></div>
        </div>
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen} className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-stone-50">
            <Avatar name={admin?.fullName || admin?.username} size="sm" />
            <span className="hidden text-left sm:block"><span className="block max-w-36 truncate text-xs font-bold text-ink">{admin?.fullName || admin?.username}</span><span className="text-[10px] text-muted">Administrator</span></span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-stone-400 sm:block" />
          </button>
          {profileOpen && <><button className="fixed inset-0 z-30" aria-label="Close profile menu" onClick={() => setProfileOpen(false)} /><div className="absolute right-0 top-full z-40 mt-2 w-52 rounded-2xl border border-stone-200 bg-white p-2 shadow-pop"><div className="border-b border-stone-100 px-3 py-2"><p className="text-xs font-bold text-ink">{admin?.fullName}</p><p className="mt-1 text-[10px] text-muted">@{admin?.username}</p></div><button onClick={logout} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Sign out</button></div></>}
        </div>
      </header>
      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9"><div key={location.pathname} className="page-in"><Outlet /></div></main>
    </div>
  </div>;
}
