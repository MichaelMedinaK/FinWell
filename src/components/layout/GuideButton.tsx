'use client';

import { CircleHelp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { DASHBOARD_TOUR_PARAM } from '@/components/dashboard/tour-steps';

export function GuideButton({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();

  function openGuide() {
    onNavigate?.();
    router.push(`/?${DASHBOARD_TOUR_PARAM}=1`);
  }

  return (
    <button
      type="button"
      onClick={openGuide}
      className="inline-flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
    >
      <CircleHelp className="h-5 w-5" aria-hidden />
      <span>Guía de uso</span>
    </button>
  );
}
