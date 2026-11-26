import React from 'react';
import { Link } from 'react-router-dom';
import { Coffee, Mic, MicOff, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useAppStore } from '../hooks/useAppStore';
import { playSoundTogglePreview, unlockAudio } from '../utils/sound';

export const Navbar: React.FC = () => {
  const { settings, updateSettings } = useAppStore();

  const handleToggleChimes = () => {
    const next = !settings.chimesEnabled;
    unlockAudio();
    updateSettings({ chimesEnabled: next });
    if (next) {
      playSoundTogglePreview(true);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#FAF9F6]/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleToggleChimes}
            title={settings.chimesEnabled ? 'Đang bật âm báo' : 'Đang tắt âm báo'}
            aria-label={settings.chimesEnabled ? 'Tắt âm báo' : 'Bật âm báo'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition sm:px-2.5 ${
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
            <span className="hidden sm:inline">
              {settings.chimesEnabled ? 'Âm báo Bật' : 'Âm báo Tắt'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ silentMode: !settings.silentMode })}
            title={
              settings.silentMode
                ? 'Chế độ yên tĩnh (Không dùng Mic)'
                : 'Chế độ Có Mic (Tự thu âm kiểm tra)'
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition sm:gap-1.5 sm:px-2.5 ${
              settings.silentMode
                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {settings.silentMode ? (
              <MicOff className="h-4 w-4 shrink-0" />
            ) : (
              <Mic className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            )}
            <span className="whitespace-nowrap">
              {settings.silentMode ? 'Yên tĩnh' : 'Có Mic'}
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
    </header>
  );
};
