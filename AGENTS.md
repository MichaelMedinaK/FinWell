# Instrucciones para agentes de IA · FinWell

PWA de bienestar personal (módulo inicial: Bienestar Financiero). Interfaz y textos de usuario en **español**; código (identificadores) en **inglés**.

## Stack y restricciones

- Next.js 15 (App Router) + React 19 + TypeScript estricto, Tailwind CSS 3, Prisma 6 + PostgreSQL (Docker local en puerto 5433, Supabase en producción), Vitest 3. Deploy en Vercel.
- El entorno usa **Node 18**: no actualizar a Next 16, Prisma 7 ni Tailwind 4 (requieren Node 20+).
- No agregar librerías de UI ni de gráficos sin necesidad; los gráficos son barras CSS ([FlowChart.tsx](src/components/dashboard/FlowChart.tsx)).

## Comandos

```bash
npm run db:up        # PostgreSQL local en Docker (requisito para dev, migrate y seed)
npm run dev          # aplica migraciones (predev) y levanta el servidor
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run build        # prisma generate + next build
npm run db:migrate -- --name <cambio>   # tras editar prisma/schema.prisma
npm run db:seed      # datos de ejemplo (borra los existentes); el usuario demo es ADMIN
npm run db:make-admin -- <correo>   # promueve a un usuario existente a administrador
```

Antes de dar un cambio por terminado: `npm run typecheck`, `npm test` y, si toca rutas/UI, `npm run build`.

Al terminar un cambio, **preguntar al usuario** si quiere hacer commit y push. Si responde que sí, hacer ambos: `git add -A`, commit (mensaje en español, con el trailer `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`) y `git push`. No hacerlos sin que lo confirme.

## Arquitectura (respetar las capas)

| Capa | Ubicación | Responsabilidad |
|------|-----------|-----------------|
| Dominio | `src/domain/` | Reglas de negocio **puras** (sin Prisma ni React). Aquí va toda lógica reutilizable. |
| Validación | `src/lib/validation/` | Convierte `FormData` en datos tipados; devuelve `ValidationResult<T>` con errores por campo en español. |
| Servicios | `src/server/services/` | Acceso a datos con Prisma y composición de vistas. |
| Server Actions | `src/server/actions/` | Mutaciones: validar → persistir → `revalidatePath('/', 'layout')`. |
| UI | `src/components/<módulo>/`, `src/app/(app)/<ruta>/` | Server Components por defecto; `'use client'` solo si hay interacción. |
| Auth | `src/auth.ts`, `src/server/auth/` | Auth.js v5 (credenciales + Google), sesión JWT, guards y hash bcrypt. |

## Autenticación y datos por usuario

- **Todo dato pertenece a un usuario**: cada servicio recibe `userId` como primer parámetro y filtra por él (también en `delete`: `where: { id, userId }`).
- Páginas privadas (`src/app/(app)/`): llamar `requireCompleteUser()` en el layout **y** en cada página (Next los renderiza en paralelo). Server Actions: `requireUserId()` antes de tocar datos.
- `requireCompleteUser()` exige fecha de nacimiento **y** onboarding (`onboardedAt`); si falta, redirige a `/completar-perfil` o `/bienvenida`. `/bienvenida` usa `requireUserWithProfile()` para no entrar en bucle.
- Carga de deudas (`src/domain/financial-health.ts`): cuotas del mes / ingreso, donde `sumMonthlyInstallments(debts, referenceDay, monthOffset)` suma el monto de cada mes según el calendario de [debt-schedule.ts](src/domain/debt-schedule.ts) (vencidas → mes actual). El Resumen muestra el mes actual y el próximo (`monthOffset = 1`). Umbrales: < 30 % saludable, < 50 % moderada, resto alta. Cambiar solo ahí.
- Cuentas de dinero (`MoneyAccount`, no confundir con `Account` de Auth.js): cada una tiene moneda propia. El balance general del Resumen es la suma de los saldos de las cuentas en `APP_CURRENCY` (`sumAccountBalances`; los movimientos solo sirven de control y los movimientos sin cuenta no suman); las demás cuentas se muestran en su moneda. Un movimiento `DEBT_PAYMENT` actualiza la deuda vía `applyDebtPayment`.
- Recordatorio de saldos: `balanceUpdatedAt` marca la última confirmación del saldo; `buildBalanceReminder` ([account.ts](src/domain/account.ts)) avisa si no hay cuentas o si alguna lleva más de `BALANCE_REMINDER_DAYS` (3) días sin confirmar. Confirmar el saldo recalcula `initialBalance` (`initialBalanceFor`) para no perder los movimientos. El aviso se muestra como notificación en `/alertas`, no en el Resumen.
- Notificaciones: se calculan al vuelo (deudas, cobros, notas, saldos) en `getNotifications` ([notification-service.ts](src/server/services/notification-service.ts)); el estado leído se guarda en `NotificationRead` (`userId` + `key`, claves en [notification.ts](src/domain/notification.ts)). El contador de la navegación son solo las **no leídas**; si cambia el motivo (nueva clave) vuelve como no leída. Una notificación nueva debe tener su clave en `notification.ts` y sumarse en `getNotifications`.
- Rutas públicas en `src/app/(auth)/`. Usuarios sin `birthDate` (Google) se redirigen a `/completar-perfil`.
- No activar `allowDangerousEmailAccountLinking`: evita el secuestro de cuentas por correo.
- Secretos (`AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `GMAIL_APP_PASSWORD`) solo en `.env.local`; nunca en `.env` ni en el código.
- Recuperación de clave: token aleatorio de un solo uso, solo se guarda su hash (`PasswordResetToken`, 60 min); `forgot` responde igual exista o no el correo. `signInWithPassword` distingue `CredentialsSignin` (clave incorrecta) de otros `AuthError` (falla del servicio).
- El service worker no cachea páginas HTML para no dejar datos privados en el dispositivo.

## Administración y tipos de movimiento (`/admin`)

- `User.role` (`USER | ADMIN`, [user-role.ts](src/domain/user-role.ts)). `/admin` usa `requireAdmin()`; las Server Actions de [admin-actions.ts](src/server/actions/admin-actions.ts) usan `requireAdminId()`. El rol se lee de la base, no del JWT. Un admin no puede cambiar su propio rol.
- Las opciones de "Categoría del ingreso/gasto" (columna `Transaction.subtype`; ya no hay un campo de categoría de texto libre en el formulario) viven en la tabla `TransactionSubtype` (no en código): `Transaction.subtype` guarda su `code`, que **no cambia** al renombrar. `requiresDescription = false` oculta el campo Detalle o Descripción. El detalle de un ingreso es siempre opcional: si no se ingresa, se guarda el nombre de la opción (ej. *Sueldo*). `DEBT_PAYMENT` es `isSystem` (no se desactiva ni elimina). Cada tipo conserva al menos una opción activa; no se elimina una opción usada por movimientos (se desactiva). Los valores iniciales están en la migración y en `DEFAULT_TRANSACTION_SUBTYPES` ([transaction.ts](src/domain/transaction.ts)); mantenerlos iguales.
- `parseTransactionInput(values, subtypes)` valida contra las opciones **activas** recibidas.
- Gastos hormiga (`ANT_CASH`, `ANT_CARD`, `INFORMATIONAL_SUBTYPES` en [transaction.ts](src/domain/transaction.ts)): son opciones `isSystem` **informativas**. Suman a las salidas del mes pero no mueven ningún saldo: se guardan sin cuenta y todo cálculo de saldo filtra con `AFFECTS_BALANCE` ([transaction-service.ts](src/server/services/transaction-service.ts)). No bajan ni suben la deuda de la tarjeta; ese monto lo ingresa el usuario en Deudas.

## Deudas, cobros y notas (`/deudas`)

- Tipos de deuda en `DEBT_TYPES` ([debt.ts](src/domain/debt.ts)): `DEBT` (un solo pago), `INSTALLMENT_PURCHASE` (en cuotas), `CREDIT_CARD` y `MONTHLY_RECURRING` (gasto de cada mes, `isRecurringDebt`). El formulario no expone el tipo: pregunta "¿Cómo se paga?" (Una vez / Cada mes / En cuotas). **En cuotas es solo para préstamos** (`allowsInstallments` en [debt-concept.ts](src/domain/debt-concept.ts), según el concepto); las deudas ya guardadas en cuotas siguen editables. Las tarjetas se cargan como "Cada mes" y se reconocen con `isCardDebt`; `CREDIT_CARD` queda solo por registros ya guardados. En una deuda nueva "Cada mes" propone como vencimiento el mes siguiente.
- **Calendario de pagos** ([debt-schedule.ts](src/domain/debt-schedule.ts), puro): todo cálculo por mes (Resumen, Deudas, Alertas, Movimientos) sale de `listPendingInstallments` / `withSchedule`; no calcular cuotas por otra vía. Las filas `DebtMonth` son el monto de un mes: en un gasto mensual solo existen si el mes tiene monto propio o pagos (`Debt.endMonth` = último mes, nulo = sin fin); en un plan hay una por mes. Una compra o tarjeta **sin filas** reparte el saldo en `remainingInstallments` cuotas iguales.
- En un plan, `Debt.totalAmount` es el saldo pendiente y `remainingInstallments` los meses pendientes; lo sin planificar es saldo menos meses pendientes (`calculateUnplanned`) y lo planificado nunca supera el saldo. Los meses pagados no se modifican. Los cambios devuelven un `DebtState` que se persiste con `saveDebtState` ([debt-state.ts](src/server/services/debt-state.ts)).
- ✓ de un mes: `checkDebtMonth` / `uncheckDebtMonth` (no crea movimientos; `checkedAmount` evita contar dos veces en "pagado"). Movimiento `DEBT_PAYMENT`: `applyDebtPayment` (`applyInstallmentPayment` solo para `DEBT`).
- **No hay tasa de interés** en formularios, tabla ni validación. La columna `Debt.interestRate` sigue en la base (opcional, sin uso); no reintroducirla sin pedirlo.
- Conceptos ([debt-concept.ts](src/domain/debt-concept.ts)): catálogo fijo `FIXED_DEBT_CONCEPTS` (editable solo en código) más conceptos propios por usuario en `DebtConcept` (`listCustomDebtConcepts`). El campo "Concepto" del formulario es un desplegable con buscador ([ConceptCombobox.tsx](src/components/debts/ConceptCombobox.tsx), `searchDebtConcepts`) que sugiere ambos; los nuevos se guardan solo para ese usuario.
- En "Cada mes → Hasta un mes" el formulario muestra el monto de cada mes ([MonthlyAmountsEditor.tsx](src/components/debts/MonthlyAmountsEditor.tsx)) y lo envía en `plan`; `buildDebtState` solo crea filas para los meses distintos al monto mensual.
- Los cobros saldados van ocultos tras "Mostrar saldados" (`<details>` en la página de Deudas).
- Las deudas se pueden editar y marcar como pagadas (`paidAt`); las pagadas no cuentan en los contadores de pendientes.
- La lista compacta ([DebtList.tsx](src/components/debts/DebtList.tsx)) muestra **solo el mes elegido** (`listMonthlyDebtPayments`; no reintroducir las vistas "Del mes / Todas"), ordenable por fecha de pago (defecto), alfabético o monto (`sortMonthlyPayments`, pagadas al final). En el mes actual se añaden las deudas con saldo sin ningún mes asignado, para que no queden inaccesibles.
- Fila de deuda ([DebtCardItem.tsx](src/components/debts/DebtCardItem.tsx)): máximo 2 líneas. Izquierda: ícono, concepto en negrita y subtítulo "Tipo · Vence 5 dic" (+ cuotas que quedan o sin planificar). Derecha: monto y badge de estado (`DebtStatus compact`), más un check ✓ (`DebtPaidButton iconOnly`) que paga solo ese mes (sin mes asignado, salda la deuda). **No** mostrar "Cuota aprox." en la fila.
- Detalle: `<dialog>` nativo (bottom sheet en móvil, modal centrado desde `sm`) con los datos, **Editar** (reutiliza `DebtForm` en el mismo diálogo), eliminar, "Pagos mes a mes" ([DebtSchedule.tsx](src/components/debts/DebtSchedule.tsx)) y **Marcar como pagada** (no en gastos mensuales). El editor del plan es [PaymentPlanEditor.tsx](src/components/debts/PaymentPlanEditor.tsx).
- Resumen de la página: una sola tarjeta compacta (total del mes a la izquierda, "N deudas · N tarjetas" a la derecha y barra de avance). No volver a las tres tarjetas separadas.
- Resumen por mes (`?mes=YYYY-MM`, dropdown [DebtMonthSelect.tsx](src/components/debts/DebtMonthSelect.tsx)): desde el mes actual hasta el de la última cuota pendiente (`countProjectionMonths`, mínimo `DEBT_PROJECTION_MONTHS` = 7 (mes actual + 6), tope `MAX_DEBT_PROJECTION_MONTHS`); `summarizeMonthlyDebtProgress` ([financial-health.ts](src/domain/financial-health.ts)) usa los montos del mes y lo pagado en ese mes, y los contadores "N deudas · N tarjetas" son los pendientes de ese mes.
- Cobros y compromisos (`PersonalDebt`) y notas (`PersonalNote`): no afectan el balance ni la carga de deudas. El botón **Ingresar cobro** crea siempre `direction = 'RECEIVABLE'` (no se pregunta "Debo / Me deben"); `PAYABLE` queda solo por registros antiguos. Aparecen en Alertas desde 5 días antes y mientras estén pendientes.
- Parte superior de la página: [DebtActions.tsx](src/components/debts/DebtActions.tsx) con dos botones compactos (**+ Deuda**, **+ Cobro**) que despliegan su formulario y, a la derecha, el selector de mes (recibido como `children`); el título "Deudas" es `sr-only` en el contenido móvil porque ya figura en el encabezado.

## Amigos: resumen compartido y gastos en común (`/amigos`)

- `Friendship` (`requesterId`/`addresseeId`, `status` `PENDING | ACCEPTED`) une a dos usuarios; aceptar es obligatorio y rechazar la elimina. Un par tiene una sola fila (se valida en `sendFriendRequest`, que responde igual exista o no el correo). Helpers puros en [friendship.ts](src/domain/friendship.ts).
- Cada lado decide si comparte su resumen (`requesterSharesSummary` / `addresseeSharesSummary`, apagado por defecto). `getSharedSummary` ([friendship-service.ts](src/server/services/friendship-service.ts)) expone **solo** saldo (moneda principal) y deuda total pendiente: nunca movimientos, cuentas ni detalle. Solo se llama tras `findAcceptedFriendship` y `friendSharesSummary`.
- Gastos en común (`SharedExpense`, `SharedSettlement`; [shared-expense.ts](src/domain/shared-expense.ts)): `owedAmount` es lo que le toca a quien no pagó; `computeSharedBalance` suma gastos y liquidaciones. No afectan el balance ni la carga de deudas. Todo acceso pasa por `findAcceptedFriendship(userId, id)` (la pertenencia a la amistad es el filtro de usuario).
- Las solicitudes recibidas son una notificación más (`friendRequestNotificationKey` en `notification.ts`).

## Navegación y marca

- [BrandLogo.tsx](src/components/layout/BrandLogo.tsx) es siempre un enlace a `/` (sidebar, encabezado móvil, acceso y bienvenida); usarlo en cualquier vista nueva en lugar de duplicar el logo.
- Encabezado móvil ([MobileHeader.tsx](src/components/layout/MobileHeader.tsx)): solo el ícono del logo + título de la página (sale de `NAV_ITEMS`) y el botón **Menú**; dentro del menú solo van tema, perfil, **Guía de uso** (también en la barra lateral; abre el tour del Resumen con `/?guia=1`) y cerrar sesión (la navegación ya está en la barra inferior, no repetirla; única excepción: el enlace **Administración**, solo para admins, también en la barra lateral vía `ADMIN_NAV_ITEM`). Las etiquetas de navegación están en [nav-items.ts](src/components/layout/nav-items.ts) (la de Deudas es "Deudas").

## Descargas en Excel

- Route handlers GET en `src/app/api/export/` (`requireCompleteUser()`, `Cache-Control: no-store`); las hojas se arman en `src/server/export/` y [excel.ts](src/server/export/excel.ts) genera el `.xlsx` con `write-excel-file` **3.x** (la 4.x exige Node 20). Las filas de deudas por mes salen de [debt-report.ts](src/domain/debt-report.ts).
- Los enlaces usan [ExcelDownloadLink.tsx](src/components/ui/ExcelDownloadLink.tsx) (`<a>`, no `<Link>`).

## Convenciones clave

- **Fechas de negocio** en medianoche UTC: usar siempre los helpers de [dates.ts](src/domain/dates.ts) (`parseDateOnly`, `toDateOnly`, `daysBetween`…), nunca `new Date(string)` directo. Formatear con `timeZone: 'UTC'` ([format.ts](src/lib/format.ts)).
- **Alertas**: ventana de 5 días (`ALERT_WINDOW_DAYS` en [debt.ts](src/domain/debt.ts)); las deudas vencidas también se incluyen.
- Pantalla `/alertas`: una sola lista; cada aviso es una fila ([NotificationRow.tsx](src/components/alerts/NotificationRow.tsx)) con punto rojo (urgente/vencida) o ámbar si no está leída, mensaje corto ("Alquiler / Arriendo venció ayer") y un ✓ para marcar como leída (optimista con `useOptimistic`). Las leídas quedan con `opacity-50` y sin punto. Arriba, el enlace sutil **Marcar todas como leídas** ([MarkAllReadButton.tsx](src/components/alerts/MarkAllReadButton.tsx)).
- El contador de no leídas aparece **solo** en la pestaña Alertas de la barra inferior ([BottomNav.tsx](src/components/layout/BottomNav.tsx), `showsAlertCount` en `nav-items.ts`). No agregar badges en el botón **Menú** del encabezado móvil.
- **Sin enums de base de datos** (para agregar valores sin migrar): los tipos se guardan como `String` (`DEBT | CREDIT_CARD`, `INCOME | EXPENSE`) y se validan en dominio/validación.
- Los archivos `'use server'` solo exportan funciones async; tipos/constantes compartidos van en [form-state.ts](src/lib/form-state.ts).
- Formularios: `useActionState` + [useResettableFormSubmit.ts](src/components/ui/useResettableFormSubmit.ts) (evita que React 19 borre los campos ante errores de validación).
- Errores: capturar solo errores de Prisma con `isPersistenceError` ([persistence-errors.ts](src/server/persistence-errors.ts)) y relanzar el resto.
- Iconos de `lucide-react` no son serializables: los componentes de navegación cliente importan `NAV_ITEMS` directamente.
- Diseño **mobile-first**: barra inferior en móvil, sidebar desde `md`. Reutilizar las clases `.card`, `.form-input`, `.btn-primary`… de [globals.css](src/app/globals.css).
- **Tema claro/oscuro**: no se usan variantes `dark:`. [theme-palette.ts](src/lib/theme/theme-palette.ts) remapea la paleta de Tailwind con variables CSS (`slate` se invierte, con tonos crema en claro y casi negros en oscuro; identidad verde `emerald` + azul `sky`; en los acentos solo se invierten 50–200 y 700–800). Por eso: usar `bg-surface` (no `bg-white`) para tarjetas y paneles, y no poner `text-white` sobre fondos de acento 50–200 ni 700–800 (usar 500/600). `text-white` no cambia de color. Clases como `bg-slate-50`, `text-slate-900` o `border-slate-200` **sí** funcionan en modo oscuro (se remapean bajo `.dark`); no "corregirlas" con `dark:`.
- Listas compactas (Deudas, Alertas): contenedor `divide-y divide-slate-200 rounded-xl border border-slate-200 bg-surface`, filas con `p-2/p-3` y `gap-2`, secciones con `space-y-3`, para que entren varias filas en móvil sin scroll y se vean bien en escritorio.
- Diálogo de deuda: un solo contenedor de vidrio (el formulario de edición no lleva `.card`) con pie fijo (total + guardar). Los bordes y fondos translúcidos usan `slate-900/5–10` (equivale a `white/10` en oscuro y se ve en claro). Montos con [MoneyInput.tsx](src/components/ui/MoneyInput.tsx) (símbolo de la moneda, sin spinners).
- Moneda y locale vía `.env` (`NEXT_PUBLIC_CURRENCY`, `NEXT_PUBLIC_LOCALE`), leídos en [config.ts](src/lib/config.ts); no hardcodear CLP.

## Calidad

- SOLID y DRY; nombres descriptivos; comentarios solo para explicar el **por qué**.
- Toda regla nueva de dominio o validación lleva tests en `__tests__/` junto al módulo.
- Solución más simple que resuelva el problema; sin sobreingeniería.

## Documentación

- Al agregar o cambiar una funcionalidad visible para el usuario, actualizar [docs/GUIA-DE-USO.md](docs/GUIA-DE-USO.md).
- Cambios de comandos o estructura → actualizar [README.md](README.md) y este archivo.
