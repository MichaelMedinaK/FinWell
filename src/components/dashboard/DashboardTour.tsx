'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DASHBOARD_TOUR_PARAM, DASHBOARD_TOUR_STEPS, type TourStep } from './tour-steps';

const SPOTLIGHT_PADDING = 6;
const HEADER_OFFSET = 88;
const AUTO_START_DELAY_MS = 600;
const SINGLE_COLUMN_QUERY = '(max-width: 1023px)';

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findTarget(step: TourStep): HTMLElement | null {
  return step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
}

// En una sola columna el orden visual difiere del lógico, así que se ordenan los pasos por su posición en la página.
function buildAvailableSteps(): TourStep[] {
  const [first, ...rest] = DASHBOARD_TOUR_STEPS;
  const last = rest.pop();
  const targeted = rest.filter((step) => findTarget(step));

  if (window.matchMedia(SINGLE_COLUMN_QUERY).matches) {
    const topOf = (step: TourStep) => findTarget(step)?.getBoundingClientRect().top ?? 0;
    targeted.sort((a, b) => topOf(a) - topOf(b));
  }

  return [first, ...targeted, ...(last ? [last] : [])];
}

export function DashboardTour({ userId }: { userId: string }) {
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const nextButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const requestedFromMenu = useSearchParams().has(DASHBOARD_TOUR_PARAM);
  const seenKey = `finwell:tour-seen:${userId}`;

  const start = useCallback(() => {
    setSteps(buildAvailableSteps());
    setIndex(0);
  }, []);

  useEffect(() => {
    if (!requestedFromMenu) return;
    router.replace(pathname, { scroll: false });
    window.scrollTo({ top: 0 });
    start();
  }, [requestedFromMenu, router, pathname, start]);

  const close = useCallback(() => {
    localStorage.setItem(seenKey, '1');
    setIndex(null);
    setRect(null);
  }, [seenKey]);

  useEffect(() => {
    if (localStorage.getItem(seenKey)) return;
    const timer = window.setTimeout(start, AUTO_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [seenKey, start]);

  const step = index === null ? null : steps[index];

  const measure = useCallback(() => {
    const element = step ? findTarget(step) : null;
    if (!element) return setRect(null);
    const box = element.getBoundingClientRect();
    setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
  }, [step]);

  useLayoutEffect(() => {
    if (!step) return;
    const element = findTarget(step);
    if (element) {
      const box = element.getBoundingClientRect();
      const isTall = box.height > window.innerHeight * 0.6;
      const top = isTall ? box.top - HEADER_OFFSET : box.top - (window.innerHeight - box.height) / 2;
      window.scrollTo({ top: window.scrollY + top, behavior: 'auto' });
    }
    measure();
    nextButtonRef.current?.focus({ preventScroll: true });
  }, [step, measure]);

  useEffect(() => {
    if (!step) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [step, measure, close]);

  const isLast = index !== null && index === steps.length - 1;

  function goNext() {
    if (isLast) close();
    else setIndex((current) => (current ?? 0) + 1);
  }

  const placeAbove = rect !== null && rect.top > window.innerHeight - (rect.top + rect.height) && rect.top > 200;

  return (
    <>
      {step && index !== null && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
          {rect ? (
            <div
              className="pointer-events-none fixed rounded-2xl ring-2 ring-emerald-400 transition-all duration-200 motion-reduce:transition-none"
              style={{
                top: rect.top - SPOTLIGHT_PADDING,
                left: rect.left - SPOTLIGHT_PADDING,
                width: rect.width + SPOTLIGHT_PADDING * 2,
                height: rect.height + SPOTLIGHT_PADDING * 2,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.6)',
              }}
            />
          ) : (
            <div className="fixed inset-0 bg-black/60" />
          )}

          <div
            className={`card fixed inset-x-3 mx-auto max-w-sm space-y-3 shadow-xl ${
              rect === null ? 'top-1/2 -translate-y-1/2' : placeAbove ? 'top-3' : 'bottom-24 md:bottom-6'
            }`}
          >
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
              <span>
                Paso {index + 1} de {steps.length}
              </span>
              <button type="button" onClick={close} className="font-medium hover:text-slate-900">
                Omitir
              </button>
            </div>
            <div className="space-y-1">
              <h2 id="tour-title" className="font-semibold text-slate-900">
                {step.title}
              </h2>
              <p id="tour-body" className="text-sm text-slate-600">
                {step.body}
              </p>
            </div>
            <div className="flex justify-between gap-2">
              <button type="button" onClick={() => setIndex(index - 1)} disabled={index === 0} className="btn-secondary px-3.5 py-2 disabled:invisible">
                Atrás
              </button>
              <button ref={nextButtonRef} type="button" onClick={goNext} className="btn-primary px-4 py-2">
                {isLast ? 'Listo' : 'Siguiente'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
