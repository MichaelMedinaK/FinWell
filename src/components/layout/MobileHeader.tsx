'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { BrandLogo } from './BrandLogo';
import { GuideButton } from './GuideButton';
import { ADMIN_NAV_ITEM, isActivePath, NAV_ITEMS } from './nav-items';

interface MobileHeaderProps {
  userName: string;
  userEmail: string;
  isAdmin: boolean;
}

export function MobileHeader({ userName, userEmail, isAdmin }: MobileHeaderProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const closeMenu = () => setIsOpen(false);
  const pageTitle = [...NAV_ITEMS, ADMIN_NAV_ITEM].find((item) => isActivePath(pathname, item.href))?.label ?? 'FinWell';

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-[35] bg-slate-900/40 md:hidden" onClick={closeMenu} aria-hidden />}

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/95 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0">
              <BrandLogo showName={false} onNavigate={closeMenu} />
            </div>
            <p className="truncate text-lg font-bold tracking-tight text-slate-900">{pageTitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            aria-label={isOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-surface px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            {isOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
            Menú
          </button>
        </div>

        {isOpen && (
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-slate-200 bg-surface p-4 shadow-xl"
          >
            <div className="rounded-xl border border-slate-200">
              <ThemeToggle />
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-sky-600 text-base font-bold text-white"
                aria-hidden
              >
                {userName.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
                <p className="truncate text-xs text-slate-500">{userEmail}</p>
              </div>
            </div>

            {isAdmin && (
              <Link
                href={ADMIN_NAV_ITEM.href}
                onClick={closeMenu}
                className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <ADMIN_NAV_ITEM.icon className="h-5 w-5" aria-hidden />
                {ADMIN_NAV_ITEM.label}
              </Link>
            )}

            <div className="mt-3 rounded-xl border border-slate-200">
              <GuideButton onNavigate={closeMenu} />
            </div>

            <div className="mt-3 rounded-xl border border-slate-200">
              <LogoutButton />
            </div>
          </div>
        )}
      </header>
    </>
  );
}
