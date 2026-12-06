import { CircleCheck } from 'lucide-react';

export function PaidBadge() {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
      <CircleCheck className="h-3.5 w-3.5" aria-hidden />
      Pagada
    </span>
  );
}
