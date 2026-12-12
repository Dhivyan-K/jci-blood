import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, LogOut } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';
import Popover from './Popover.jsx';
import { NAV_ITEMS } from './navItems.js';
import useAuth from '../hooks/useAuth.js';
import { easeOut } from '../lib/motion.js';
import { getNotifications, markNotificationRead } from '../lib/userService.js';

function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

function Avatar({ name, className = 'h-9 w-9 text-[13px]' }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blood-500 to-blood-800 font-bold text-white ring-2 ring-jci/40 ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
}

// Floating pill navigation. Phones get a separate bottom tab bar (BottomTabs).
export default function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState('');
  const unread = notifications.filter((item) => !item.readAt).length;

  const handleSignOut = () => {
    signOut();
    navigate('/login', { replace: true });
  };

  const loadNotifications = async () => {
    try {
      const result = await getNotifications();
      setNotifications(result.notifications || []);
      setNotificationError('');
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not load notifications.');
    }
  };

  const openNotification = async (item, close) => {
    try {
      if (!item.readAt) await markNotificationRead(item._id);
      setNotifications((current) => current.map((notification) => notification._id === item._id ? { ...notification, readAt: new Date().toISOString() } : notification));
      close();
      if (item.request?._id || item.request) navigate(`/request?requestId=${item.request?._id || item.request}`);
      else navigate('/activity');
    } catch (error) {
      setNotificationError(error.response?.data?.message || 'Could not open this notification.');
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <motion.div
        initial={{ y: -28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: easeOut }}
        className="relative mx-auto flex max-w-5xl items-center justify-between rounded-full bg-white/80 py-2 pl-4 pr-2 shadow-pill ring-1 ring-blood-100/80 backdrop-blur-xl"
      >
        <Link to="/home" aria-label="JCI Blood Connect — home" className="rounded-full">
          <BrandLogo size="sm" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive ? 'text-blood-800' : 'text-warm-600 hover:text-blood-700'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-blood-50 ring-1 ring-blood-100"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Popover
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={() => { toggle(); if (!open) loadNotifications(); }}
                aria-label="Notifications"
                aria-expanded={open}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  open ? 'bg-blood-50 text-blood-700' : 'text-warm-700 hover:bg-blood-50'
                }`}
              >
                <motion.span whileHover={{ rotate: [0, -14, 12, -6, 0] }} transition={{ duration: 0.55 }}>
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blood-700 px-1 text-[9px] font-bold text-white">{unread}</span>}
                </motion.span>
              </button>
            )}
          >
            {({ close }) => <>
              <div className="flex items-center justify-between px-3 pb-1 pt-2"><p className="text-sm font-bold text-warm-900">Notifications</p><button type="button" onClick={loadNotifications} className="text-[11px] font-semibold text-blood-700">Refresh</button></div>
              {notificationError && <p role="alert" className="m-2 rounded-xl bg-blood-50 p-3 text-xs text-blood-700">{notificationError}</p>}
              {notifications.length === 0 ? <div className="flex flex-col items-center px-5 pb-7 pt-4 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-jci-soft text-jci-deep"><Bell className="h-5 w-5" /></span><p className="mt-3 text-sm font-semibold text-warm-900">No notifications yet</p><p className="mt-1 text-[13px] leading-relaxed text-warm-500">Updates appear here when a request or donor assignment changes.</p></div> : <div className="max-h-[360px] overflow-y-auto">{notifications.slice(0, 8).map((item) => <NotificationItem key={item._id} item={item} onOpen={() => openNotification(item, close)} />)}</div>}
              <Link to="/activity" onClick={close} className="block rounded-xl px-3 py-2 text-center text-xs font-bold text-blood-700 hover:bg-blood-50">View activity and donation history</Link>
            </>}
          </Popover>

          <Popover
            panelClassName="sm:w-72"
            trigger={({ open, toggle }) => (
              <button
                type="button"
                onClick={toggle}
                aria-label="Profile menu"
                aria-expanded={open}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  open ? 'bg-blood-50' : 'hover:bg-blood-50'
                }`}
              >
                <Avatar name={user?.fullName} />
              </button>
            )}
          >
            {({ close }) => (
              <>
                <div className="flex items-center gap-3 rounded-2xl bg-blush-100 p-3">
                  <Avatar name={user?.fullName} className="h-11 w-11 text-sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-warm-900">{user?.fullName}</p>
                    <p className="truncate text-[13px] text-warm-500">@{user?.username}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    navigate('/activity');
                  }}
                  className="mt-1 flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold text-warm-700 transition-colors hover:bg-blood-50"
                >
                  <BrandLogo size="sm" />
                  My activity
                </button>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    handleSignOut();
                  }}
                  className="mt-1 flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold text-blood-700 transition-colors hover:bg-blood-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Log out
                </button>
              </>
            )}
          </Popover>
        </div>
      </motion.div>
    </header>
  );
}

function NotificationItem({ item, onOpen }) {
  return <button type="button" onClick={onOpen} className={`block w-full rounded-xl px-3 py-3 text-left hover:bg-blood-50 ${item.readAt ? '' : 'bg-rose-50/60'}`}>
    <span className="flex items-center gap-2"><span className="text-xs font-bold text-warm-900">{item.title}</span>{!item.readAt && <span className="h-1.5 w-1.5 rounded-full bg-blood-700" />}</span>
    <span className="mt-1 block text-[11px] leading-4 text-warm-600">{item.message}</span>
    <span className="mt-1.5 block text-[10px] text-warm-400">{new Date(item.createdAt).toLocaleString()}</span>
  </button>;
}
