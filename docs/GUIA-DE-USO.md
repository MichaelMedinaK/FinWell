# Guía de uso · FinWell

> Documento vivo: actualízalo cada vez que se agregue o cambie una funcionalidad.
> Última actualización: 28-10-2026 · Versión 0.8.0

## 1. Primeros pasos

1. Abre una terminal en la carpeta del proyecto y asegúrate de tener **Docker Desktop** abierto.
2. Solo la primera vez: `npm install`, copia `.env.example` como `.env` y ejecuta `npx auth secret` (crea el secreto de sesiones en `.env.local`).
3. Levanta la base de datos con `npm run db:up`, inicia la app con `npm run dev` y abre <http://localhost:3000>.
4. (Opcional) Para probar con datos de ejemplo: `npm run db:seed` e ingresa con **demo@finwell.local / demo12345**. ⚠️ Reinicia los datos de esa cuenta demo.

### Crear cuenta e iniciar sesión

- **Registro** (`/registro`): nombre, correo, clave (mínimo 8 caracteres) y fecha de nacimiento (mínimo 13 años).
- **Inicio de sesión** (`/login`): correo y clave, o el botón **Continuar con Google** (visible solo si está configurado, ver README).
- La primera vez que entras con Google se te pedirá tu **fecha de nacimiento**.
- Si tu correo ya está registrado con clave, ingresa con tu clave (no con Google).
- **Cerrar sesión**: en la barra lateral (PC) o en el botón **Menú** de la parte superior (celular).
- Cada cuenta ve solo sus propios movimientos y deudas.

### Bienvenida (primer ingreso)

Al crear tu cuenta verás un asistente rápido de 5 pasos:

1. **Bienvenida**.
2. **Tus ingresos**: agrega cada origen (sueldo, negocio, trabajos informales…) indicando si es **fijo** o **informal / variable** y su monto promedio mensual. FinWell suma el total.
3. **Tus deudas**: monto aproximado total y en cuánto tiempo quieres salir de ellas (el detalle de cada deuda se carga después en **Deudas**).
4. **Gastos fijos**: gastos mensuales aproximados que no son deudas (luz, agua, arriendo…).
5. **Resumen**: revisa todo y pulsa **Ir a mi panel**.

Puedes pulsar **Omitir por ahora**. Si indicaste ingresos, el Resumen mostrará la tarjeta **Carga de deudas** (menos de 30 % saludable, 30–49 % moderada, 50 % o más alta).

### Instalar como app en el celular o PC

La instalación como app (PWA) funciona en modo producción:

```bash
npm run build
npm start
```

Luego, en el navegador, elige **"Instalar aplicación"** (PC) o **"Agregar a pantalla de inicio"** (celular).

## 2. Navegación

| Dispositivo | Menú |
|-------------|------|
| Celular | Arriba a la izquierda, el logo y el título de la página; a la derecha, el botón **Menú** (despliega el cambio de tema, tu perfil y cerrar sesión). Abajo, la barra: Inicio · Movimientos · Deudas · Alertas |
| PC / tablet | Barra lateral izquierda: Resumen · Movimientos · Deudas · Alertas |

El logo de FinWell, visible en todas las pantallas (menú, acceso y bienvenida), siempre te lleva al inicio.

El número rojo sobre **Alertas** incluye pagos, cobros y recordatorios pendientes que requieren atención.

### Tema claro / oscuro

Toca el botón de sol / luna / monitor (en la barra lateral en PC, dentro del **Menú** en el celular y en las pantallas de acceso) para pasar por **Claro → Oscuro → Sistema**. "Sistema" sigue la configuración de tu dispositivo. La elección queda guardada en ese navegador.

## 3. Resumen (Inicio)

La primera vez que entras al Resumen, FinWell te muestra una **guía interactiva** que resalta cada zona paso a paso (Siguiente / Atrás / Omitir, o la tecla Esc). Puedes repetirla cuando quieras con el botón **Guía de uso**, arriba a la derecha del título.

El panel principal permite registrar todo sin cambiar de pantalla:

- **Registrar movimiento**: elige Entrada o Salida y su tipo. Por defecto, Salidas: *gasto diario*, *pago de una deuda agendada*, *gasto fijo* u *otro gasto*. Entradas: *sueldo*, *ingreso informal* u *otro ingreso*; un administrador puede agregar, renombrar o desactivar estas opciones (ver sección Administración). Opcionalmente indica la cuenta; si no tienes una, el enlace **Crear cuenta nueva** te lleva al panel **Mis cuentas** (disponible también en Movimientos). Al pagar una deuda, FinWell descuenta el monto adeudado, baja una cuota y mueve el próximo vencimiento un mes (en un pago mensual recurrente solo mueve el vencimiento).
- **Recordatorio de saldos**: al entrar, si aún no tienes cuentas, FinWell te pide registrar con cuánto dinero partes (botón **Agregar cuenta** lleva directo al formulario). Si alguna cuenta lleva **más de 3 días** sin que confirmes su saldo, aparece un aviso con las cuentas atrasadas. Puedes cerrarlo con la **X**; vuelve en tu próxima sesión mientras siga pendiente.
- **Mis cuentas**: crea cuentas (banco, Mercado Pago, efectivo, dólares físicos…) con su moneda y saldo actual. Los movimientos asociados a una cuenta actualizan su saldo. Cada cuenta muestra cuándo confirmaste su saldo por última vez y el enlace **Actualizar saldo** para corregirlo con lo que tienes hoy (FinWell ajusta el saldo inicial y conserva tus movimientos). Eliminar una cuenta borra también sus movimientos.
- **Balance actual**: saldos iniciales de tus cuentas en la moneda principal más entradas menos salidas. Las cuentas en otra moneda (ej. USD) se muestran solo en su propio saldo y no entran al balance.
- **Neto del mes** y una sola tarjeta de **Entradas | Salidas** con selector **Hoy / Mes**.
- **Pagos próximos** (monto de la cuota y fecha de vencimiento) y **gráficos** de 7 días y 6 meses; sin movimientos muestran un mensaje en vez de un recuadro vacío.
- En el celular, el botón verde flotante **+** te lleva al formulario de **Registrar movimiento**.

## 4. Movimientos

Lista de los últimos movimientos y el panel **Mis cuentas**. El botón **Registrar movimiento** (arriba) abre el formulario en una ventana emergente; al guardar se cierra y la lista se actualiza con el nuevo movimiento.

| Campo | Obligatorio | Notas |
|-------|:-----------:|-------|
| Tipo y subtipo | Sí | Ver sección Resumen |
| Deuda | Solo en pago de deuda | La descripción es opcional en ese caso |
| Monto | Sí | Mayor a 0 |
| Cuenta | No | Define el saldo que cambia |
| Descripción | Según el tipo | Máx. 120 caracteres. Se oculta en tipos que no la necesitan (por defecto, *Sueldo*); en ese caso se guarda el nombre del tipo |
| Categoría | No | Máx. 40 caracteres |
| Fecha | Sí | Por defecto, hoy |

Para eliminar un movimiento usa la papelera. **No se puede deshacer** (el saldo de la cuenta se recalcula, pero una deuda ya pagada no se revierte).

## 5. Deudas y tarjetas de crédito

Arriba de **Deudas** hay dos botones: **Ingresar deuda** (cuotas o tarjeta, ver más abajo) e **Ingresar cobro** (dinero que te deben a ti). Justo debajo aparece la **lista de tus deudas**, ordenada por fecha límite: en el celular, una tarjeta compacta por deuda (concepto, tipo, estado, monto y vencimiento; si tiene cuotas, se indican junto al tipo) que al tocarla abre el detalle completo; en PC/tablet, una tabla (monto, cuotas, vencimiento y estado). En el detalle (o en la fila de la tabla) puedes **Marcar pagada** (pasa al final y deja de contar en la deuda total, las alertas y la carga de deudas) o **Volver a pendiente** si fue un error, además de editarla o eliminarla. Más abajo están **Cobros y compromisos** y **Notas y recordatorios**.

### Cobros y compromisos

Pulsa **Ingresar cobro** para anotar dinero que te deben a ti. No hay que elegir entre "Debo" y "Me deben": el botón ya lo define. Indica una persona o referencia (por ejemplo, "Derek - préstamo"), un monto mayor a cero y, opcionalmente, una posible fecha de pago y notas. No necesitas indicar cuotas ni intereses.

Puedes **Marcar como saldado** cuando pagues o te paguen, y **Volver a pendiente** si fue un error. Se conserva el registro hasta que lo elimines con la papelera. Estos compromisos no modifican el balance ni el cálculo de carga de deudas; registra el ingreso o gasto en **Movimientos** cuando el dinero realmente cambie de manos. Evita registrar una misma deuda tanto aquí como en cuotas.

### Notas y recordatorios

En **Notas y recordatorios**, pulsa **Añadir nota** y escribe, por ejemplo, "Derek me pagó por Mercado Pago". Puedes añadir una fecha en **Recordar el**, o guardar solo el texto. Las notas y los compromisos con fecha aparecen en **Alertas** desde cinco días antes y permanecen mientras estén pendientes, incluso si su fecha ya pasó. No se envían notificaciones fuera de la app.

Usa **Marcar como realizada** para retirar una nota de las alertas sin borrar su contenido; puedes volver a dejarla pendiente o eliminarla. Las notas admiten hasta 2000 caracteres y son privadas de tu cuenta.

### Deudas en cuotas y tarjetas

| Campo | Obligatorio | Notas |
|-------|:-----------:|-------|
| Concepto | Sí | Elige uno precargado (alquiler, recibo del agua, luz, gas, internet, préstamos…) o escribe uno nuevo (máx. 80 caracteres) |
| Tipo | Sí | Deuda (un solo pago), Compra en cuotas, Tarjeta de crédito o **Pago mensual recurrente** (se repite cada mes sin fin: alquiler, luz, agua…) |
| Monto total | Sí | Mayor a 0. En un pago mensual recurrente se llama **Monto mensual** |
| Cuotas restantes | Solo en Compra en cuotas y Tarjeta de crédito | Número entero, mínimo 1. Con Deuda y Pago mensual recurrente el campo no aparece |
| Fecha límite de pago | Sí | Próximo vencimiento |

- Los conceptos precargados son un catálogo fijo definido por el administrador. Si escribes uno nuevo, queda guardado como sugerencia (en azul) **solo para tu cuenta**; nadie más lo ve.
- La **cuota aproximada** (compras en cuotas y tarjetas) se calcula como *monto total ÷ cuotas restantes*.
- Un **pago mensual recurrente** no se vuelve a ingresar cada mes: al registrar su pago en **Movimientos**, el monto y las cuotas no cambian y el vencimiento pasa solo al mes siguiente. No suma a la **Deuda total** (es un gasto mensual, no un saldo), pero sí cuenta en la carga mensual de deudas.
- Si el monto cambia (por ejemplo, sube el alquiler), usa el ícono de lápiz de la fila para **editar** la deuda y cambiar el monto, el vencimiento o las cuotas.
- Si un dato es inválido, se muestra el error bajo el campo y se conserva lo escrito.
- Para eliminar, usa el ícono de papelera y confirma.

### Indicadores de vencimiento

Cada deuda muestra un texto ("Vence hoy", "Vence en 3 días", "Venció ayer"…) con un color según la urgencia:

| Color | Significado |
|-------|-------------|
| 🔴 Rojo | Vencida: la fecha límite ya pasó |
| 🟠 Naranjo | Urgente: vence hoy o en 2 días o menos |
| 🟡 Amarillo | Próxima: vence en 3 a 5 días |
| 🟢 Verde | Al día: faltan más de 5 días |

> Las deudas se pueden editar con el lápiz de su fila. Los movimientos, en cambio, solo se crean y eliminan.

## 6. Alertas

Lista todas las deudas **vencidas** o que vencen en los **próximos 5 días**, de la más urgente a la menos urgente.

También incluye los compromisos personales no saldados y las notas no realizadas con fecha en esa misma ventana. Los registros sin fecha se conservan en **Deudas**, pero no generan alertas.

## 7. Configuración

En el archivo `.env` de la raíz del proyecto:

| Variable | Ejemplo | Uso |
|----------|---------|-----|
| `NEXT_PUBLIC_CURRENCY` | `CLP`, `USD`, `EUR` | Moneda en que se muestran los montos |
| `NEXT_PUBLIC_LOCALE` | `es-CL`, `es-MX`, `es-ES` | Formato de números y fechas |
| `DATABASE_URL` | `postgresql://finwell:finwell@localhost:5433/finwell` | Conexión a PostgreSQL usada por la app |
| `DIRECT_URL` | igual que `DATABASE_URL` en local | Conexión usada por las migraciones |

`.env` tampoco se sube a git; usa `.env.example` como plantilla. En producción estas variables se configuran en Vercel (ver README).

En `.env.local` (privado, no se sube a git):

| Variable | Uso |
|----------|-----|
| `AUTH_SECRET` | Firma las sesiones (obligatoria) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Habilitan el ingreso con Google (opcional) |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Envían el correo de recuperación de clave (contraseña de aplicación de Google) |
| `APP_URL` | URL pública para el enlace del correo (opcional; en Vercel se detecta) |

Reinicia `npm run dev` después de cambiarlas. Sin las variables de Gmail, en desarrollo el enlace de recuperación se imprime en la consola del servidor.

### Recuperar la clave

1. En **Iniciar sesión** pulsa **¿Olvidaste tu clave?** e ingresa tu correo.
2. Recibirás un enlace válido por 60 minutos y de un solo uso (siempre se muestra el mismo aviso, exista o no el correo).
3. Elige la clave nueva; luego inicia sesión.

Si el servidor falla al iniciar sesión, la app muestra "No pudimos conectar con el servidor". Los errores de ingreso son explícitos: "No existe una cuenta con este correo" (bajo Correo), "La clave es incorrecta" (bajo Clave) o "Esta cuenta se creó con Google" si nunca definió una clave. En los campos de clave, el ojo permite ver lo que escribes.

## 8. Administración (solo administradores)

Los administradores ven **Administración** en la barra lateral (en el celular, dentro del **Menú**). Desde ahí pueden:

- **Tipos de ingreso y de gasto**: agregar opciones nuevas (ej. *Comisión de ventas*), renombrarlas, elegir si **piden descripción** al registrar un movimiento, **desactivarlas** (dejan de aparecer en el formulario, pero los movimientos antiguos conservan su nombre) o eliminarlas si ningún movimiento las usa. *Pago de deuda agendada* es una opción del sistema: solo se puede renombrar. Cada tipo debe conservar al menos una opción activa.
- **Usuarios**: ver quién está registrado y darle o quitarle el rol de administrador (no puedes cambiar tu propio rol).

El primer administrador se crea desde la terminal con `npm run db:make-admin -- correo@ejemplo.com` (el usuario demo del seed ya es administrador).

## 9. Limitaciones conocidas y próximas mejoras

- No hay edición de movimientos (solo crear y eliminar).
- Las alertas se ven dentro de la app; no hay notificaciones push.
- En local, los datos viven en el volumen Docker `finwell-db-data`; en producción, en Supabase.
- Aún no hay verificación de correo.
- Sin conexión, la app no muestra datos (por privacidad no se guardan páginas en el dispositivo).

## 10. Historial de cambios

| Fecha | Versión | Cambios |
|-------|---------|---------|
| 06-12-2026 | 0.12.0 | Panel de **Administración**: tipos de ingreso/gasto configurables (ej. *Sueldo* sin descripción), roles de usuario. |
| 06-12-2026 | 0.11.0 | Guía de uso interactiva en el Resumen (automática la primera vez y repetible con el botón **Guía de uso**). |
| 06-12-2026 | 0.10.0 | Resumen más compacto: tarjeta única Entradas/Salidas con selector Hoy/Mes, aviso de saldos con botón y cierre, estado vacío en gráficos y botón flotante para registrar movimientos. |
| 29-10-2026 | 0.9.0 | Recordatorio al iniciar para registrar el dinero inicial y para actualizar los saldos con más de 3 días sin confirmar, con edición de saldo por cuenta. |
| 28-10-2026 | 0.8.0 | Compromisos Debo / Me deben con fecha opcional, notas y recordatorios privados, estados saldado/realizada y alertas personales. |
| 23-10-2026 | 0.1.0 | Versión inicial: resumen, movimientos, deudas/tarjetas, alertas y PWA. |
| 23-10-2026 | 0.2.0 | Registro e inicio de sesión (correo/clave y Google), completar perfil, cerrar sesión y datos por usuario. Se eliminó la caché offline de páginas. |
| 23-10-2026 | 0.3.0 | Asistente de bienvenida (ingreso mensual y deudas conocidas) y tarjeta "Carga de deudas" en el Resumen. |
| 23-10-2026 | 0.4.0 | Tema claro, oscuro o según el sistema, con botón para cambiarlo. |
| 23-10-2026 | 0.5.0 | Base de datos PostgreSQL (Docker en local, Supabase en producción) y despliegue en Vercel. |
| 28-10-2026 | 0.7.0 | Onboarding con ingresos fijos/informales, meta de deudas y gastos fijos; tema verde/azul; registro rápido con tipos de movimiento, pago de deudas y cuentas de dinero. |
| 27-10-2026 | 0.6.0 | Recuperación de clave por correo (Gmail) y mensajes de error de inicio de sesión que distinguen clave incorrecta de falla del servidor. |
