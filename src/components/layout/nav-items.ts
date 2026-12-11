import { ArrowLeftRight, Bell, CreditCard, LayoutDashboard, ShieldCheck, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
  showsAlertCount?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    href: '/',
    label: 'Resumen',
    shortLabel: 'Inicio',
    description: 'Balance, cuentas y salud financiera',
    icon: LayoutDashboard,
    iconClassName: 'bg-emerald-100 text-emerald-700',
  },
  {
    href: '/movimientos',
    label: 'Movimientos',
    shortLabel: 'Movimientos',
    description: 'Ingresos, gastos y pagos',
    icon: ArrowLeftRight,
    iconClassName: 'bg-sky-100 text-sky-700',
  },
  {
    href: '/deudas',
    label: 'Deudas',
    shortLabel: 'Deudas',
    description: 'Cuotas, tarjetas y notas personales',
    icon: CreditCard,
    iconClassName: 'bg-amber-100 text-amber-700',
  },
  {
    href: '/amigos',
    label: 'Amigos',
    shortLabel: 'Amigos',
    description: 'Resumen compartido y gastos en común',
    icon: Users,
    iconClassName: 'bg-teal-100 text-teal-700',
  },
  {
    href: '/alertas',
    label: 'Alertas',
    shortLabel: 'Alertas',
    description: 'Vencimientos y recordatorios',
    icon: Bell,
    iconClassName: 'bg-rose-100 text-rose-700',
    showsAlertCount: true,
  },
];

export const ADMIN_NAV_ITEM: NavItem = {
  href: '/admin',
  label: 'Administración',
  shortLabel: 'Admin',
  description: 'Opciones de la app y usuarios',
  icon: ShieldCheck,
  iconClassName: 'bg-slate-100 text-slate-700',
};

export function isActivePath(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}
