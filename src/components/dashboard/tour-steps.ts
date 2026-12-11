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
    title: 'Tu dinero',
    body: 'Muestra la suma de lo que tienes en tus cuentas (moneda principal) y el saldo de cada una. Abajo ves las deudas que vencen este mes y cuánto te falta conseguir para pagarlas (o cuánto te sobra).',
  },
  {
    target: 'flow-summary',
    title: 'Entradas y salidas',
    body: 'Cuánto dinero entró y cuánto salió en el mes actual.',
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
