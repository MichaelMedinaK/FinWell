import { ALERT_WINDOW_DAYS } from '@/domain/debt';

// El menú abre la guía navegando a "/?guia=1".
export const DASHBOARD_TOUR_PARAM = 'guia';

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
    title: 'Tu dinero a favor',
    body: 'Suma los saldos de tus cuentas en la moneda principal más tus entradas menos tus salidas. Abajo ves cuánto falta por pagar de tus deudas y cuánto te falta conseguir (o te sobra) para cubrirlas, además del neto del mes.',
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
    title: 'Sigue con el resto de secciones',
    body: 'En Movimientos registras entradas y salidas y administras tus cuentas; en Deudas agendas tus deudas, tarjetas y cobros. Puedes repetir esta guía cuando quieras desde el menú, en “Guía de uso”.',
  },
];
