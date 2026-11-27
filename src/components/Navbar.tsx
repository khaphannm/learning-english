import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookmarkCheck,
  CheckCircle2,
  Coffee,
  Home,
  Mic,
  MicOff,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppStore } from '../hooks/useAppStore';
import { playSoundTogglePreview, unlockAudio } from '../utils/sound';
import { MicCheckModal } from './MicCheckModal';

export const Navbar: React.FC = () => {
  const { settings, micVerified, dueChunks, updateSettings } = useAppStore();
  const [isMicCheckOpen, setIsMicCheckOpen] = useState(false);
  const { pathname } = useLocation();

  const handleToggleChimes = () => {
    const next = !settings.chimesEnabled;
    unlockAudio();
    updateSettings({ chimesEnabled: next });
    if (next) {
      playSoundTogglePreview(true);
    }
  };

  const navItems = [
    { to: '/', label: 'Hôm nay', icon: Home },
    {
      to: '/chunks',
      label: 'Chunks',
      icon: BookmarkCheck,
      badge: dueChunks.length > 0 ? dueChunks.length : undefined,
    },
    { to: '/progress', label: 'Tiến độ', icon: BarChart3 },
    { to: '/settings', label: 'Cài đặt', icon: Settings },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#FAF9F6]/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto max-w-5xl px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm sm:h-9 sm:w-9">
                <Coffee className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-base">
                  LunchFluency
                </span>
                <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                  20m Midday English Reflex
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav
              aria-label="Điều hướng chính"
              className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-white/80 p-1 dark:border-slate-800 dark:bg-slate-900/80 md:flex"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleToggleChimes}
                title={settings.chimesEnabled ? 'Đang bật âm báo' : 'Đang tắt âm báo'}
                aria-label={settings.chimesEnabled ? 'Tắt âm báo' : 'Bật âm báo'}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition sm:px-2.5 ${
                  settings.chimesEnabled
                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                    : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                }`}
              >
                {settings.chimesEnabled ? (
                  <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                ) : (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                )}
                <span className="hidden lg:inline">
                  {settings.chimesEnabled ? 'Âm báo Bật' : 'Âm báo Tắt'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsMicCheckOpen(true)}
                title={
                  settings.silentMode
                    ? 'Đang bật Chế độ yên tĩnh — bấm để bật hoặc kiểm tra Micro'
                    : micVerified
                      ? 'Micro đã kiểm tra sẵn sàng — bấm để kiểm tra lại hoặc đổi thiết bị'
                      : 'Kiểm tra Micro trước khi luyện nói'
                }
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-medium transition sm:gap-1.5 sm:px-2.5 ${
                  settings.silentMode
                    ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : micVerified
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-teal-200 bg-teal-50/80 text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                }`}
              >
                {settings.silentMode ? (
                  <MicOff className="h-4 w-4 shrink-0" />
                ) : micVerified ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Mic className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                )}
                <span className="whitespace-nowrap">
                  {settings.silentMode
                    ? 'Yên tĩnh'
                    : micVerified
                      ? 'Mic OK'
                      : 'Kiểm tra Mic'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => updateSettings({ darkMode: !settings.darkMode })}
                aria-label="Chuyển giao diện sáng/tối"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {settings.darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Row */}
          <nav
            aria-label="Điều hướng di động"
            className="mt-2 grid grid-cols-4 gap-1 border-t border-slate-200/70 pt-2 dark:border-slate-800/80 md:hidden"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[11px] font-semibold transition ${
                    isActive
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-1 py-0.5 text-[9px] font-bold leading-none ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <MicCheckModal isOpen={isMicCheckOpen} onClose={() => setIsMicCheckOpen(false)} />
    </>
  );
};
