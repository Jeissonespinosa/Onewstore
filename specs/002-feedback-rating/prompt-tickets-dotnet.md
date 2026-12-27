# Prompt: gestión del feedback como tickets en la app .NET

> **Para qué es este archivo.** Es un prompt para pegar en una sesión de Claude Code abierta sobre
> el repositorio de la **aplicación web en .NET** de Repuestox: la página que ya gestiona pedidos
> con la API de VTEX. A partir de él, esa sesión debe escribir la spec, el plan y las tareas de la
> gestión de tickets; no debe implementar nada todavía.
>
> Sale de la spec 002 del theme (`specs/002-feedback-rating/` del repositorio
> `onewstore.store-theme`), con los datos tal como estaban el 2026-12-26. Si el theme cambia las
> entidades de Master Data, hay que actualizar este prompt.
>
> Todo lo que sigue a la línea es el prompt. Pégalo completo.

---

Vas a preparar la **spec, el plan técnico y las tareas** de una funcionalidad nueva de esta
aplicación .NET: que los **asesores** de Repuestox gestionen como **tickets** el feedback que
dejan los clientes en la tienda VTEX. En esta sesión **no implementes**: inspecciona el
repositorio, escribe los documentos y para a pedir aprobación.

## 1. Contexto del negocio

- **Repuestox** es un marketplace colombiano de repuestos para carro y moto y de herramientas. La
  tienda corre en **VTEX IO**, cuenta `onewstore`. Todavía no está en producción con dominio
  propio. El dominio será `repuestox-shop.com`, y su alta en VTEX está pendiente.
- Repuestox actúa **solo como intermediario**. Hoy existe un único seller, de prueba; los sellers
  terceros llegarán más adelante.
- **Esta aplicación .NET** es la página interna para sellers, administradores y asesores. **Ya se
  conecta a la API de VTEX para gestionar pedidos**, así que la autenticación con VTEX
  (App Key y App Token, o el mecanismo que use hoy) ya está resuelta: reutilízala, no crees otra.
- **Decisión de negocio ya tomada** (2026-11-24, pregunta Q11 de la spec 000 del theme):
  - el feedback lo revisan los **asesores como tickets de soporte asignables**;
  - se gestiona en esta aplicación, que **lee el feedback por la API de Master Data**.
- **Idioma:** la interfaz y la documentación van en español de Colombia.
- **Ley 1581 de 2012 (habeas data):** guardar y mostrar solo los datos personales necesarios, con
  una finalidad documentada.

## 2. De dónde sale el feedback (ya construido, no se toca desde aquí)

La tienda tiene dos canales de feedback, implementados en la spec 002 del theme:

1. **Calificación de la compra.** En la confirmación del pedido el cliente da de 1 a 5 estrellas,
   un comentario opcional y, si califica con 1 a 3 estrellas, un motivo opcional.
2. **Botón flotante «Tu opinión».** Desde cualquier página el cliente reporta un problema o
   propone una mejora: elige el tipo y escribe un mensaje.

En ambos el **correo es opcional y lo escribe la persona**. Si tiene sesión iniciada, el campo
arranca con el correo de su cuenta y lo puede borrar. **Puede venir vacío.**

Los dos formularios envían a un servicio propio de VTEX IO, `onewstore.feedback-service`. El
servicio valida, aplica antispam y guarda en **Master Data v2**, en dos entidades con **todos sus
campos privados**: nadie anónimo puede leerlas ni escribir en ellas. **Ese servicio no expone
ninguna ruta de lectura**, así que esta aplicación lee **directamente de Master Data** con sus
credenciales.

### Entidad `purchasefeedback` (calificación de la compra), esquema `v1`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | **Igual a `orderId`**: hay como máximo un documento por grupo de pedidos |
| `orderId` | string, ≤40, indexado | **Ojo: es el grupo de pedidos (`orderGroup`)**, el parámetro `og` de la URL de confirmación, p. ej. `1676760500001`. No es el ID de un pedido (`1676760500001-01`). Un grupo puede tener varios pedidos, uno por seller |
| `rating` | entero 1-5, indexado | Obligatorio |
| `reason` | enum, indexado | `""`, `envio`, `producto`, `precio`, `uso del sitio`, `pago`, `otro`. Solo con 1-3★; si no, vacío |
| `comment` | string ≤1000 | Opcional. **Texto libre del cliente** |
| `email` | string ≤254 | Opcional; puede venir vacío |
| `createdIn` | fecha | Automático de Master Data |

### Entidad `sitefeedback` (botón flotante), esquema `v1`

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string | Generado por Master Data |
| `type` | enum, indexado | `problema`, `sugerencia`, `otro` |
| `message` | string ≤1000 | Obligatorio. **Texto libre del cliente** |
| `email` | string ≤254 | Opcional; puede venir vacío |
| `pageUrl` | string ≤500 | Solo la **ruta** de la página (sin dominio, consulta ni fragmento), p. ej. `/carros/frenos` |
| `viewport` | enum, indexado | `movil` o `escritorio` |
| `createdIn` | fecha | Automático de Master Data |

Las definiciones exactas están en `feedback-service/schemas/purchasefeedback.json` y
`sitefeedback.json` del repositorio del theme.

### Cómo se lee hoy (verificado en el theme)

```
GET https://onewstore.vtexcommercestable.com.br/api/dataentities/purchasefeedback/search?_schema=v1&_fields=id,orderId,rating,reason,comment,email,createdIn
GET https://onewstore.vtexcommercestable.com.br/api/dataentities/sitefeedback/search?_schema=v1&_fields=id,type,message,email,pageUrl,viewport,createdIn
GET .../purchasefeedback/search?_schema=v1&_fields=...&_where=orderId=<grupo>
```

- En el theme esto se comprobó con el token de sesión de un administrador
  (`VtexIdclientAutCookie`), contra `<workspace>--onewstore.myvtex.com`. Con App Key y App Token
  se usan las cabeceras `X-VTEX-API-AppKey` y `X-VTEX-API-AppToken`.
- **Sin verificar** (compruébalo en el spike): el host `vtexcommercestable` con App Key, la
  paginación con la cabecera `REST-Range: resources=0-99` o la API de scroll, y los filtros por
  fecha (`_where=createdIn>...`) y por `pageUrl`. Un filtro por una ruta con `/` devolvió
  «O filtro informado é inválido».
- **El admin de Master Data no muestra estas entidades** (verificado): las entidades creadas por
  API no aparecen en la interfaz clásica. La única vía es la API.
- **Master Data es de la cuenta, no del workspace:** no hay un entorno de pruebas separado. Lo que
  se lea o escriba es lo real. Los datos de prueba se crean enviando feedback desde la tienda y se
  borran después con `DELETE /api/dataentities/<entidad>/documents/<id>`.

### Restricciones que no se negocian

- **No modificar el servicio de la tienda ni el esquema de las entidades desde este proyecto.**
  Cualquier campo nuevo en Master Data, como un estado o un asesor asignado, se decide en una
  spec del theme. Si tu diseño lo necesita, plantéalo como dependencia; no lo hagas por tu cuenta.
- **`comment` y `message` son texto que escribe cualquiera**, y pueden traer HTML o `<script>`:
  se guardan tal cual (verificado). Se muestran **siempre escapados, como texto plano**. Nunca
  como HTML.
- **El correo es un dato personal.** No escribirlo en logs, ni en URL o parámetros de consulta,
  ni en mensajes de error. Si se copia a la base de datos de esta aplicación, la spec debe
  justificarlo (Ley 1581).
- **Credenciales:** la App Key necesita un rol con permiso de **lectura** sobre Master Data, y de
  escritura solo si el diseño lo exige. Comprueba qué rol tiene la clave actual y pide el permiso
  mínimo. Las credenciales nunca van al repositorio. Ver §2.1.

### 2.1 Base URL y rol de la App Key (sin verificar: lo resuelve el spike)

- **Base URL de la API:** `https://onewstore.vtexcommercestable.com.br`. Lo más seguro es usar la
  misma que ya usa esta aplicación para los pedidos, que está en su configuración y funciona.
  Otras formas del mismo host:
  - `https://onewstore.myvtex.com`, el dominio de la tienda;
  - `https://api.vtex.com/onewstore`.
- **Rol mínimo para leer el feedback.** No se confirmó en la documentación de VTEX: la tabla de
  recursos del administrador de licencias no se pudo leer. Hay que comprobarlo en el admin.
  - Del producto **Dynamic Storage** (Master Data), el recurso **«Read only documents»** permite
    consultar documentos por la API (`/search` y `/documents/{id}`), incluidos los campos
    privados: estos solo bloquean el acceso anónimo.
  - **«Insert or update document (not remove)»:** solo si el diseño escribe en Master Data
    (opción b de §5).
  - **No hacen falta** «Full access to all documents» (permite borrar) ni «Master Data
    administrator» (`ADMIN_DS`, cambia esquemas).
- **Riesgo:** esos recursos **no se pueden limitar a una entidad**. «Read only documents» deja leer
  todas las entidades de la cuenta, incluida `CL` (clientes, con datos personales). Por eso se
  recomienda un **rol aparte**, por ejemplo «Lectura de feedback», en vez de ampliar el rol de
  pedidos.
- **Cómo darlo**, lo hace un administrador:
  1. En *Configuración de la cuenta → Roles*, crear el rol y marcar solo «Read only documents».
  2. En *Configuración de la cuenta → Claves de aplicación*, asignarlo a la App Key de esta
     aplicación, o a una clave nueva si se prefiere separar permisos.
- **Cómo comprobarlo:**
  ```
  GET https://onewstore.vtexcommercestable.com.br/api/dataentities/sitefeedback/search?_schema=v1&_fields=id,type,createdIn
  X-VTEX-API-AppKey: …
  X-VTEX-API-AppToken: …
  ```
  - `200` con una lista: el permiso basta.
  - `403`: falta el recurso, o el cambio aún no se aplicó (puede tardar unos minutos).

## 3. Qué se pide construir (alcance a refinar en la spec)

1. **Ingesta.** Detectar el feedback nuevo de ambas entidades y crear un ticket por cada uno, o
   por los que cumplan la regla que se decida (ver §4). Sin duplicados aunque el proceso se
   repita: la clave natural es la entidad más el `id` del documento.
2. **Bandeja del asesor.**
   - Lista de tickets con filtros: estado, origen (compra o sitio), calificación, motivo o tipo,
     fecha y asignado.
   - Detalle del ticket con el contenido del feedback, escapado.
3. **Gestión del ticket.** Asignar o tomar el ticket, cambiar su estado (por ejemplo: nuevo,
   asignado, en gestión, resuelto, cerrado) y dejar notas internas con su historial: quién hizo
   qué y cuándo.
4. **Contexto del pedido** (solo en las calificaciones de compra). Con la integración de pedidos
   que ya existe, mostrar los pedidos del grupo `orderId`, su estado y su seller.
   - El correo del cliente en OMS es un alias `…@ct.vtex.com.br`, no el real. El correo de
     contacto es el campo `email` del feedback, si vino.
5. **Roles.** El rol **asesor** gestiona los tickets. Hay que definir qué ve y qué hace cada rol
   que ya existe en la aplicación: administrador y seller.

## 4. Preguntas de negocio abiertas: no las resuelvas suponiendo

Recógelas en la spec como preguntas abiertas, propone una opción por defecto razonada y **pregunta
al usuario**. No las des por resueltas:

1. ¿Todo feedback crea un ticket, o solo los negativos (por ejemplo, de 1 a 3★ y los de tipo
   `problema`)? ¿Qué pasa con las calificaciones de 4-5★ sin comentario?
2. ¿Cómo se asigna: lo toma el asesor, lo asigna un supervisor o es automático (por turnos)?
3. ¿Qué estados y transiciones tiene un ticket? ¿Hay tiempos de respuesta (SLA) y alertas?
4. ¿Cómo se entera el asesor de un ticket nuevo: solo la bandeja, o también correo u otra
   notificación?
5. ¿Se responde al cliente desde la aplicación (correo saliente), o el asesor le escribe por
   fuera? La spec 002 de la tienda dice que el equipo contacta por correo si el cliente lo dejó.
6. **¿Los sellers ven el feedback?** Una calificación de compra puede afectar a un pedido de un
   seller, y un grupo de pedidos puede tener varios sellers. Hoy no hay sellers terceros.
7. **Retención y privacidad:** ¿cuánto tiempo se conservan los tickets y los datos del cliente? En
   la tienda la política de retención y el aviso de privacidad siguen pendientes (spec 001,
   decisión D5). ¿Quién puede ver el correo?
8. ¿Con qué frecuencia se sincroniza (minutos u horas), y se necesita un botón para refrescar a
   mano?

## 5. Decisiones técnicas que la spec o el plan deben tomar (con alternativas)

- **Dónde vive el estado del ticket.**
  - (a) En la base de datos de esta aplicación, guardando como referencia la entidad y el `id`
    del documento. **Es la opción recomendada**, porque no exige cambiar Master Data ni la
    tienda.
  - (b) En campos nuevos de las entidades de Master Data. Exigiría una spec en el theme y
    permisos de escritura.

  Además hay que decidir si el contenido del feedback se **copia** (más rápido y con historial,
  pero duplica datos personales) o se **lee bajo demanda** de Master Data.
- **Cómo se detecta lo nuevo.** El servicio de la tienda **no marca** «leído» ni «asignado». Las
  opciones son:
  - consultar periódicamente por `createdIn` mayor que el último procesado, con margen de solape
    y sin duplicados gracias a la clave natural;
  - un trigger de Master Data hacia un webhook de esta aplicación. Sin explorar; exigiría crear
    el trigger en la cuenta.
- **Proceso en segundo plano**, por ejemplo un `BackgroundService` o el mecanismo que ya use el
  proyecto: reintentos, límites de la API de VTEX y qué pasa si VTEX no responde.
- **Autorización por rol** en cada endpoint y pantalla.
- **Pruebas:** unitarias de la ingesta, sin duplicados y con paginación; del escapado del texto
  libre; de la autorización por rol; y de integración con un cliente de Master Data simulado.

## 6. Cómo trabajar en esta sesión

1. **Lee primero este repositorio** (solo lectura). Busca cómo se conecta hoy a VTEX: cliente
   HTTP, credenciales, configuración y manejo de errores. Revisa también cómo están modelados los
   usuarios y los roles, la persistencia, los procesos en segundo plano y las pruebas. Separa lo
   **observado** de lo **asumido**.
2. Si el repositorio ya tiene un flujo de specs (carpeta `specs/`, plantilla o constitución),
   síguelo. Si no, propón uno sencillo: `spec.md` (contexto, objetivos y no-objetivos, requisitos
   `RF-n`, requisitos no funcionales, criterios de aceptación `AC-n` verificables, preguntas
   abiertas), `plan.md` (decisiones con alternativas, riesgos, reversión) y `tasks.md`.
3. En `tasks.md`, organiza las tareas así:
   - grupos numerados, cada tarea como `- [ ] N.M` y con su **verificación** (test, comando o
     comportamiento observable);
   - las pruebas y la documentación van en el mismo grupo que el trabajo que las exige;
   - **el grupo 1 es un spike** que resuelve lo incierto antes de construir. Su **primera
     tarea** es la de §2.1: confirmar la base URL y el rol mínimo de la App Key con el `GET` de
     prueba, y anotar el nombre exacto del recurso tal como aparece en el admin. Después:
     - leer ambas entidades con esas credenciales;
     - paginación y filtro por `createdIn`;
     - leer los pedidos de un `orderGroup`.
4. Lleva las preguntas de §4 a la spec como **abiertas**, y **para y pide aprobación** de la spec,
   el plan y las tareas antes de implementar.
5. No uses ni muestres credenciales reales. No escribas ni borres en Master Data sin avisar
   antes: los datos son de la cuenta real.
