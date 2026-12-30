# Guía de uso · FinWell

> Documento vivo: actualízalo cada vez que se agregue o cambie una funcionalidad.
> Última actualización: 11-12-2026 · Versión 0.14.0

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

Puedes pulsar **Omitir por ahora**. Si indicaste ingresos, el Resumen mostrará la tarjeta **Carga de deudas**, que indica qué porcentaje de tu ingreso mensual se va en cuotas (cuánto pagas al mes frente a cuánto ganas, con una barra que marca los límites y una frase del tipo "de cada $100 que ganas, $X van a cuotas"): menos de 30 % saludable, 30–49 % moderada, 50 % o más alta.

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
| Celular | Arriba a la izquierda, el logo y el título de la página; a la derecha, el botón **Menú** (despliega el cambio de tema, tu perfil, **Guía de uso** y cerrar sesión). Abajo, la barra: Inicio · Movimientos · Deudas · Amigos · Alertas |
| PC / tablet | Barra lateral izquierda: Resumen · Movimientos · Deudas · Amigos · Alertas |

El logo de FinWell, visible en todas las pantallas (menú, acceso y bienvenida), siempre te lleva al inicio.

El número rojo sobre **Alertas** cuenta los pagos, cobros, recordatorios y avisos de saldos **no leídos**.

### Tema claro / oscuro

Toca el botón de sol / luna / monitor (en la barra lateral en PC, dentro del **Menú** en el celular y en las pantallas de acceso) para pasar por **Claro → Oscuro → Sistema**. "Sistema" sigue la configuración de tu dispositivo. La elección queda guardada en ese navegador.

## 3. Resumen (Inicio)

La primera vez que entras al Resumen, FinWell te muestra una **guía interactiva** que resalta cada zona paso a paso (Siguiente / Atrás / Omitir, o la tecla Esc). Puedes repetirla cuando quieras desde el menú: **Guía de uso** (en el celular, dentro de **Menú**; en PC, en la barra lateral).

El Resumen es solo de consulta: registrar movimientos y administrar cuentas se hace en **Movimientos** (ver sección 4). Aquí ves:

- **Recordatorio de saldos**: si aún no tienes cuentas, FinWell te invita a agregar la primera; si alguna cuenta lleva **más de 3 días** sin que confirmes su saldo, te avisa. Estos avisos llegan como una **alerta** (con punto rojo y en el número de **Alertas**), no como un recuadro en el Resumen. Sus botones **Agregar cuenta** / **Ir a Mis cuentas** te llevan a Movimientos.
- **Dinero que tengo**: la suma de los saldos de tus cuentas en la moneda principal (los movimientos solo sirven para llevar el control y no se suman aparte; los movimientos sin cuenta no cuentan) y, debajo, el saldo de **cada cuenta** (las de otra moneda, ej. USD, se muestran en su propia moneda y no suman al total). Luego van las **Deudas del mes** (solo lo que vence en el mes en curso) y **Falta por conseguir**: lo que te falta para pagarlas con ese dinero; si te alcanza, muestra en cambio **Te sobra tras pagar el mes**.
- Una sola tarjeta de **Entradas y salidas del mes**. Si registraste gastos hormiga con tarjeta, debajo se indica cuánto suman (a pagar el próximo mes).
- **Pagos próximos** (monto de la cuota y fecha de vencimiento) y **gráficos** de 7 días y 6 meses; sin movimientos muestran un mensaje en vez de un recuadro vacío.

## 4. Movimientos

En esta página ves tu **Balance actual** junto con las **Entradas** y **Salidas del mes**, y la lista de movimientos, con tres botones arriba que abren una ventana emergente:

- **Registrar movimiento**: abre el formulario; al guardar se cierra y la lista se actualiza. Si usas **Crear cuenta nueva**, al guardarla vuelves al movimiento con la cuenta nueva seleccionada y los datos que ya ingresaste. Si cancelas, vuelves sin cambiar la cuenta.
- **Agregar cuenta**: escribe solo un nombre para identificarla, como *Mercado Pago*, *Mi banco* o *Efectivo*. Las cuentas nuevas parten con saldo cero en la moneda principal de FinWell.
- **Ver cuentas**: muestra tus cuentas con su saldo, **Actualizar saldo** y la papelera.

Debajo, el bloque **Filtrar movimientos** permite buscar por texto (descripción o categoría), tipo (entrada o salida), cuenta (o *Sin cuenta*) y rango de fechas. Los filtros quedan en la dirección de la página; usa **Limpiar filtros** para volver a la lista completa. Sin filtros se muestran los 50 movimientos más recientes.

**Descargar Excel** (junto al título de la lista) baja un archivo `.xlsx` con **todos** los movimientos que cumplen los filtros puestos (sin filtros, todo tu historial, no solo los 50 de la pantalla): fecha, tipo, categoría, descripción, cuenta, moneda y el monto en la columna **Entrada** o **Salida**.

| Campo | Obligatorio | Notas |
|-------|:-----------:|-------|
| Entrada o salida y categoría | Sí | La **categoría** (antes «tipo» y «categoría» por separado) es la lista que define el administrador. Por defecto, salidas: *gasto diario*, *pago de una deuda agendada*, *gasto fijo* u *otro gasto*, más los **gastos hormiga** (ver abajo); entradas: *sueldo*, *ingreso informal* u *otro ingreso*. Un administrador puede agregar, renombrar o desactivar estas opciones (ver Administración). Al pagar una deuda, FinWell descuenta el monto y mueve el próximo vencimiento (ver **Cómo se descuentan los pagos** en Deudas) |
| Deuda | Solo en pago de deuda | La descripción es opcional en ese caso |
| Monto | Sí | Mayor a 0 |
| Cuenta | No | Define el saldo que cambia |
| Detalle o descripción | Opcional en ingresos; según la categoría en gastos | Máx. 120 caracteres. Por ejemplo, si la categoría es *Me pagaron una deuda*, en **Detalle** puedes escribir quién te pagó. Si lo dejas vacío o la categoría no lo muestra (por defecto, *Sueldo*), se usa el nombre de la categoría |
| Fecha | Sí | Por defecto, hoy |

**Gastos hormiga**: para controlar tus gastos pequeños (una gaseosa, un café) elige la categoría *Gasto hormiga (pagado al momento)* o *Gasto hormiga con tarjeta (a pagar el próximo mes)*. Son solo un registro informativo: suman a las **salidas del mes** pero **no descuentan saldo** de ninguna cuenta ni del dinero total (por eso no piden cuenta). Los de tarjeta se resumen en el Resumen para que sepas cuánto llegará en el estado de cuenta; el monto que pagarás de la tarjeta lo sigues ingresando tú en **Deudas**.

Para eliminar un movimiento usa la papelera. **No se puede deshacer** (el saldo de la cuenta se recalcula, pero una deuda ya pagada no se revierte).

## 5. Deudas y tarjetas de crédito

Arriba de **Deudas** encontrarás **+ Deuda** (deuda o tarjeta) y **+ Cobro** (dinero que te deben) y, a la derecha, el **selector de mes** (lista desplegable). Va desde el mes actual hasta el mes de la última cuota pendiente (mínimo el mes actual y los seis siguientes); el mes elegido queda en la dirección de la página. Debajo, una sola barra resume los importes **de ese mes**:

- **Deuda total del mes**: lo ya pagado más lo que falta en ese mes, con la barra de avance.
- **Ya pagada**: pagos de deudas registrados en **Movimientos** con fecha de ese mes, más el saldo de las deudas que marcaste como pagadas ese mes.
- **Falta por pagar**: lo que toca pagar en ese mes (el monto de ese mes en cada plan de pagos y gasto mensual; una deuda vencida cuenta en el mes actual).

**Deudas** y **Tarjetas** cuentan lo que queda por pagar en el mes elegido.

La lista de abajo muestra qué debes pagar en el mes elegido. Cada fila indica la fecha de pago de ese mes, el monto de ese mes y, en un plan de pagos, cuántas cuotas quedan después; lo que ya pagaste ese mes aparece al final. El **✓** marca pagado **solo ese mes** (en una deuda de un solo pago, la deuda completa). En el mes actual también aparecen, al final, las tarjetas o compras con saldo **sin planificar** y ningún mes asignado, para que puedas abrirlas y completar su plan.

Con **Ordenar por** eliges **Fecha de pago** (predeterminado), **Orden alfabético** o **Monto (mayor primero)**.

Cada deuda ocupa una fila compacta tanto en el celular como en el PC. Toca o pulsa la fila para ver el detalle, **Editar** o eliminar. Más abajo están **Cobros y compromisos** y **Notas y recordatorios**.

**Descargar Excel** (debajo de la lista) baja todas tus deudas, sin importar el mes elegido, en dos hojas: **Deudas** (una fila por deuda, con estado, monto, próximo vencimiento y hasta cuándo se repite) y **Pagos por mes** (lo pagado y lo que falta de cada mes, hasta el último mes del selector). No incluye cobros ni notas.

Los botones de **Marcar como pagada** y **Marcar como leída** responden al instante y actualizan la página en segundo plano.

### Cobros y compromisos

Pulsa **+ Cobro** para anotar dinero que te deben a ti. No hay que elegir entre "Debo" y "Me deben": el botón ya lo define. Indica una persona o referencia (por ejemplo, "Derek - préstamo"), un monto mayor a cero y, opcionalmente, una posible fecha de pago y notas. No necesitas indicar cuotas ni intereses.

Puedes **Registrar abono** cuando te paguen una parte: escribe el monto y el saldo pendiente baja (la tarjeta muestra *Abonado X de Y*). Un abono no puede superar el saldo; al completarlo, el cobro queda **saldado**. También puedes **Marcar como saldado** de una vez, y **Volver a pendiente** si fue un error. Con el lápiz de la tarjeta puedes **editar** la referencia, el monto, la fecha y las notas (el monto no puede quedar bajo lo ya abonado). Se conserva el registro hasta que lo elimines con la papelera. Estos compromisos no modifican el balance ni el cálculo de carga de deudas; registra el ingreso o gasto en **Movimientos** cuando el dinero realmente cambie de manos. Evita registrar una misma deuda tanto aquí como en cuotas.

Los cobros saldados no se muestran: pulsa **Mostrar saldados** para ver el historial.

### Notas y recordatorios

En **Notas y recordatorios**, pulsa **Añadir nota** y escribe, por ejemplo, "Derek me pagó por Mercado Pago". Puedes añadir una fecha en **Recordar el**, o guardar solo el texto. Las notas y los compromisos con fecha aparecen en **Alertas** desde cinco días antes y permanecen mientras estén pendientes, incluso si su fecha ya pasó. No se envían notificaciones fuera de la app.

Usa **Marcar como realizada** para retirar una nota de las alertas sin borrar su contenido; puedes volver a dejarla pendiente o eliminarla. Las notas admiten hasta 2000 caracteres y son privadas de tu cuenta.

### Ingresar una deuda o un gasto

| Campo | Obligatorio | Notas |
|-------|:-----------:|-------|
| Concepto | Sí | Lista desplegable con buscador: elige uno precargado (alquiler, recibo del agua, luz, gas, internet, préstamos…) o escribe uno nuevo (máx. 80 caracteres). Escribir *master* o *visa* sugiere **Tarjeta de crédito** |
| ¿Cómo se paga? | Sí | **Una vez**, **Cada mes** (se repite: alquiler, luz, tarjeta de crédito…) o **En cuotas** (**solo para préstamos**: aparece al elegir un concepto con *préstamo* o *crédito* que no sea una tarjeta) |
| Monto | Sí | Mayor a 0. Se llama **Monto mensual** en un gasto de cada mes y **Total que debo** en un plan |
| Fecha | Sí | Fecha límite, próximo vencimiento o primer pago. **Su mes define en qué mes cuenta**. Al elegir **Cada mes** viene puesta en el mes siguiente y puedes cambiarla |
| ¿Hasta cuándo? | Solo en Cada mes | **Sin fecha de fin** o **Hasta un mes** (eliges mes y año) |

- Los conceptos precargados son un catálogo fijo definido por el administrador. Si escribes uno nuevo, queda guardado en la lista (marcado como *Tuyo*) **solo para tu cuenta**; nadie más lo ve.
- Si un dato es inválido, se muestra el error bajo el campo y se conserva lo escrito.
- Para eliminar, usa el ícono de papelera y confirma.

### Gastos que se repiten cada mes

El monto se copia a todos los meses. Si el monto varía (por ejemplo, el resumen de la tarjeta), elige **Hasta un mes**: aparece **Monto de cada mes**, con la fecha de pago de cada uno, para escribir lo que toca pagar en cada mes y ver el total. La fecha es el mismo día todos los meses y los campos vacíos usan el monto mensual. También puedes cambiarlos después con **Editar**. Si la deuda ya figuraba como pagada y le agregas meses, vuelve a quedar pendiente: el mes que pagaste se mantiene pagado y los siguientes no.

Abre la fila para ver **Pagos mes a mes**:

- **Cambiar un mes**: toca su monto y elige **Solo este mes** (los demás no cambian) o **De este mes en adelante** (los meses anteriores conservan su monto).
- **Pagar un mes**: usa su **✓**. El vencimiento pasa solo al mes siguiente. Puedes deshacerlo con la flecha circular.
- **Cortar la repetición**: en **Se repite hasta** elige el último mes que se paga (o **No pagar más**) y pulsa **Guardar**. Los meses anteriores y lo ya pagado se conservan; puedes reanudarla eligiendo **Sin fecha de fin**. Si figuraba como pagada, al guardar con meses por delante vuelve a contar y solo queda pagado el mes en que la marcaste.

Los gastos de cada mes no suman a la **Deuda total** que ven tus amigos (no son un saldo), pero sí a lo que debes pagar en cada mes y a la carga de deudas.

### Plan de pagos (préstamos)

Las cuotas son solo para préstamos; las tarjetas de crédito se cargan con **Cada mes** y el monto de cada resumen. Ingresa el total que debes y reparte cuánto pagas cada mes:

- **+ Agregar _mes_** añade el mes siguiente con el monto anterior propuesto.
- **Dividir en N cuotas iguales** llena los meses de una vez; después puedes cambiar cualquiera.
- **Poner lo que falta** suma el saldo pendiente al último mes.
- Arriba siempre ves cuánto **falta asignar**. No puedes guardar un plan que supere el saldo.
- Puedes **guardar un plan incompleto**: el detalle y la fila muestran cuánto queda **sin planificar**.

Para cambiar los meses pendientes, abre la fila y pulsa **Editar plan** (o **Completar plan**). Lo ya pagado aparece bloqueado y no cambia. Si cambia el saldo, actualiza el **Saldo que debo** y agrega o ajusta los meses; si la deuda ya estaba saldada, vuelve a quedar pendiente.

Las tarjetas y compras que ya tenías cargadas en cuotas se conservan y puedes seguir editando su plan.

### Cómo se descuentan los pagos

- El **✓** de un mes solo marca ese mes como pagado: no descuenta dinero de ninguna cuenta.
- Al registrar un **pago de deuda** en **Movimientos**: en un plan se cubren los meses pendientes en orden (si pagas menos, queda el resto en ese mes); en un gasto de cada mes se da por pagado el próximo mes con el monto que ingresaste.
- La tarjeta **Carga de deudas** del Resumen usa el monto de cada mes y muestra además lo **ya comprometido para el próximo mes**.

### Indicadores de vencimiento

Cada deuda muestra un texto ("Vence hoy", "Vence en 3 días", "Venció ayer"…) con un color según la urgencia:

| Color | Significado |
|-------|-------------|
| 🔴 Rojo | Vencida: la fecha límite ya pasó |
| 🟠 Naranjo | Urgente: vence hoy o en 2 días o menos |
| 🟡 Amarillo | Próxima: vence en 3 a 5 días |
| 🟢 Verde | Al día: faltan más de 5 días |

> Las deudas se pueden editar desde su detalle. Los movimientos, en cambio, solo se crean y eliminan.

## 6. Alertas

Lista todas las deudas **vencidas** o que vencen en los **próximos 5 días**, de la más urgente a la menos urgente, con el monto que toca pagar. Si un plan de pagos tiene saldo sin planificar y ya no le quedan meses, también aparece un aviso.

También incluye los compromisos personales no saldados y las notas no realizadas con fecha en esa misma ventana. Los registros sin fecha se conservan en **Deudas**, pero no generan alertas.

El aviso de **saldos** aparece cuando aún no tienes cuentas o alguna lleva más de 3 días sin confirmar su saldo. Cada fila lleva a la sección donde puedes atender ese aviso: **Mis cuentas**, **Deudas** o **Amigos**.

**Leídas y no leídas**: cada alerta no leída tiene un punto rojo o ámbar. Usa el **✓** de la fila o **Marcar todas como leídas** arriba. Las leídas se atenúan y dejan de contar en el número rojo, que solo aparece en **Alertas** de la barra inferior del celular. Puedes volver a dejar una alerta sin leer con el botón de flecha circular. Una alerta leída vuelve como no leída si cambia su motivo (por ejemplo, al pagar una cuota y moverse el vencimiento).

Las **solicitudes de amistad** recibidas también aparecen aquí (ver sección 7).

## 7. Amigos (compartir resumen y gastos en común)

Pensado para una pareja o familia: cada persona mantiene su propia cuenta y sus datos privados, y se conectan desde **Amigos**.

1. **Conectar**: en **Amigos** escribe el correo de la otra persona y pulsa **Enviar solicitud**. Ella la ve en **Alertas** y en **Amigos**, y puede **Aceptar** o **Rechazar**. Por privacidad, el aviso al enviar es el mismo exista o no una cuenta con ese correo. Puedes cancelar una solicitud enviada.
2. **Compartir tu resumen (solo lectura)**: dentro de la conexión, el interruptor **Compartir mi resumen** (apagado por defecto) permite que la otra persona vea **solo cuánto dinero tienes y cuánto debes en total** (moneda principal; sin movimientos, cuentas ni detalle de deudas). Cada uno decide por separado; puedes dejar de compartir cuando quieras.
3. **Gastos en común**: **Nuevo gasto en común** registra descripción, monto total, fecha, **quién pagó** y **tu parte** (vacía = mitad y mitad). FinWell calcula en **Cuentas en común** quién le debe a quién y cuánto. Estos gastos no afectan tu balance ni tu carga de deudas.
4. **Pagos entre ustedes**: **Registrar un pago entre ustedes** (*Le pagué* / *Me pagó*) descuenta lo pagado de la deuda en común.
5. Ambos pueden agregar gastos y pagos. Un gasto solo lo borra quien lo registró; un pago, cualquiera de los dos. **Terminar conexión** (papelera) borra también los gastos y pagos en común.

## 8. Configuración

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

## 9. Administración (solo administradores)

Los administradores ven **Administración** en la barra lateral (en el celular, dentro del **Menú**). Desde ahí pueden:

- **Tipos de ingreso y de gasto**: agregar opciones nuevas (ej. *Me pagaron una deuda*), renombrarlas, elegir si los ingresos **muestran un detalle opcional** o si los gastos **piden descripción**, **desactivarlas** (dejan de aparecer en el formulario, pero los movimientos antiguos conservan su nombre) o eliminarlas si ningún movimiento las usa. *Pago de deuda agendada* es una opción del sistema: solo se puede renombrar. Cada tipo debe conservar al menos una opción activa.
- **Usuarios**: ver quién está registrado y darle o quitarle el rol de administrador (no puedes cambiar tu propio rol).

El primer administrador se crea desde la terminal con `npm run db:make-admin -- correo@ejemplo.com` (el usuario demo del seed ya es administrador).

## 10. Limitaciones conocidas y próximas mejoras

- No hay chat entre conexiones (ni avisos de gastos en común nuevos); la conexión es de a dos personas por vínculo.
- Los gastos en común se dividen entre dos (sin grupos de más personas).
- No hay edición de movimientos (solo crear y eliminar).
- Las alertas se ven dentro de la app; no hay notificaciones push.
- En local, los datos viven en el volumen Docker `finwell-db-data`; en producción, en Supabase.
- Aún no hay verificación de correo.
- Sin conexión, la app no muestra datos (por privacidad no se guardan páginas en el dispositivo).

## 11. Historial de cambios

| Fecha | Versión | Cambios |
|-------|---------|---------|
| 30-12-2026 | 0.17.0 | **Descargar Excel** en Movimientos (respeta los filtros) y en Deudas (deudas y pagos por mes). |
| 30-12-2026 | 0.16.0 | **En cuotas** queda solo para préstamos (las tarjetas se cargan con **Cada mes**) y el vencimiento de **Cada mes** se propone en el mes siguiente. |
| 29-12-2026 | 0.15.0 | **Deudas**: gastos de cada mes con fecha de fin y monto propio por mes; **plan de pagos** mes a mes para tarjetas y compras en cuotas; **✓** por mes. |
| 11-12-2026 | 0.14.0 | Sección **Amigos**: solicitudes de conexión, resumen compartido de solo lectura (dinero y deuda total) y gastos en común con pagos entre ustedes. |
| 06-12-2026 | 0.13.0 | El Resumen ya no incluye el formulario de movimientos, Mis cuentas ni el botón flotante **+**: esas acciones viven solo en Movimientos. |
| 06-12-2026 | 0.12.0 | Panel de **Administración**: tipos de ingreso/gasto configurables (ej. *Sueldo* sin descripción), roles de usuario. |
| 06-12-2026 | 0.12.0 | El aviso de saldos pasó del Resumen a Alertas; las alertas se pueden marcar como leídas / no leídas y el contador cuenta solo las no leídas. |
| 06-12-2026 | 0.11.0 | Guía de uso interactiva en el Resumen (automática la primera vez y repetible desde el menú, en **Guía de uso**). |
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
