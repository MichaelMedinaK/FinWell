import { ALERT_WINDOW_DAYS } from '@/domain/debt';

export interface TourStep {
  title: string;
  body: string;
  // Valor del atributo data-tour del elemento a resaltar; sin él, el paso se muestra centrado.
  target?: string;
}

export const DASHBOARD_TOUR_STEPS: readonly TourStep[] = [
  {
    title: 'Bienvenido a FinWell',
    body: 'En menos de un minuto te muestro cómo usar tu resumen financiero. Puedes salir cuando quieras.',
  },
  {
    target: 'balance',
    title: 'Tu balance actual',
    body: 'Suma los saldos de tus cuentas en la moneda principal más tus entradas menos tus salidas. Abajo ves el neto del mes.',
  },
  {
    target: 'accounts',
    title: 'Mis cuentas',
    body: 'Registra tu banco, billetera digital o efectivo con lo que tienes hoy. Confirma el saldo cada pocos días para que tu balance siga siendo real.',
  },
  {
    target: 'register',
    title: 'Registrar movimiento',
    body: 'Anota cada entrada o salida. Si pagas una deuda agendada, FinWell baja la cuota y mueve el próximo vencimiento.',
  },
  {
    target: 'flow-summary',
    title: 'Entradas y salidas',
    body: 'Cambia entre Hoy y Mes para ver cuánto dinero entró y cuánto salió.',
  },
  {
    target: 'alerts',
    title: 'Pagos próximos',
    body: `Aquí aparecen las deudas y cobros que vencen en los próximos ${ALERT_WINDOW_DAYS} días o que ya vencieron.`,
  },
  {
    target: 'charts',
    title: 'Gráficos',
    body: 'Compara tus entradas y salidas de los últimos 7 días y de los últimos 6 meses.',
  },
  {
    title: 'Sigue con tus deudas',
    body: 'En la sección Deudas agendas tus deudas, tarjetas y cobros. Puedes repetir esta guía cuando quieras con el botón “Guía de uso”.',
  },
];
