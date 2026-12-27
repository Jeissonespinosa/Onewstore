# Tickets a soporte de VTEX — login con Google y Apple

## #1499806 — ABIERTO (27/12/2026)

`https://support.vtex.com/hc/es-mx/requests/1499806`
Desde el Admin: `https://onewstore.myvtex.com/admin/app/support-center/1499806`

Cita el 1498298 y pide **solo cuatro confirmaciones por escrito. NO pide la
habilitación de Apple**, a propósito: antes hay que decidir dos cosas de
negocio que planteó soporte —el cliente partido por «Ocultar mi correo» y
los correos transaccionales que pueden no llegar a las direcciones de
reenvío—.

1. Por qué el endpoint de proveedores devuelve `["Google"]` sin parámetros y
   `[]` con `?scope=onewstore&accountName=onewstore`, y qué falta exactamente
   para que Google salga en el ámbito de la tienda.
2. Que confirmen **por escrito** que la URI de redirección de Google es
   `vtexid.vtex.com.br/VtexIdAuthSiteKnockout/ReceiveAuthorizationCode.ashx`
   y que `/api/vtexid/pub/authentication/oauth/authorizationcode` es solo de
   Apple. Se declara una vez en Google Cloud Console y si está mal el login
   no funciona.
3. Si hay que dar de alta `repuestox-shop.com` en VTEX **antes** de crear las
   credenciales, o si da igual el orden. La documentación no lo dice.
4. Cuál es el procedimiento formal para aceptar las condiciones de la beta de
   Apple, para cuando se decida. Solo el procedimiento.

Sin adjuntos: el Client ID y el secreto de Google todavía no están guardados,
justamente para no declarar la URI equivocada antes de que la confirmen.

## #1498298 — CERRADO

Soporte contestó el 21/12/2026 y el ticket se autocerró el 23/12 por falta de
interacción; el plazo de 72 h para reabrirlo venció. **La respuesta está
recogida en `login-google-apple.md`**: Apple existe en beta cerrada y soporte
la habilita si aceptamos las condiciones, la Return URL va en nuestro dominio,
y «Ocultar mi correo» parte el historial del cliente.

Enviado el 18/12/2026 desde el Copilot del Admin.
`https://support.vtex.com/hc/es-mx/requests/1498298`

---

Producto/módulo sugerido: **VTEX ID / Autenticación**.

> Aviso: el Copilot puede ejecutar cambios en la tienda, no solo
> responder. Pide aprobación antes de cada cambio. Para esta consulta no
> hay que aprobarle nada: es una pregunta, no una modificación.

---

**Asunto:** ¿Es posible habilitar Sign in with Apple como proveedor OAuth
para clientes de la tienda?

**Cuerpo:**

Hola,

Cuenta: **onewstore**.

Queremos ofrecer a nuestros clientes entrar con Apple además de con
Google. Antes de abrir el tema con el equipo de diseño quiero confirmar
qué es posible hoy en la plataforma.

Lo que ya verificamos por nuestra cuenta:

1. Consultando `GET /api/vtexid/pub/authentication/providers` sin
   parámetros, la cuenta devuelve `oAuthProviders: ["Google"]`.
2. Consultando el mismo endpoint como lo hace el storefront, con
   `?scope=onewstore&accountName=onewstore`, devuelve `oAuthProviders: []`.
   Entendemos que Google está habilitado para el acceso al Admin pero no
   para el ámbito de la tienda, y que por eso no aparece en el login de
   clientes.
3. Ni `oAuthProviders`, ni `samlProviders`, ni `corporateProviders`
   incluyen Apple en ninguna de las dos consultas.

Las preguntas concretas:

- **¿Soporta VTEX ID «Sign in with Apple» como proveedor OAuth para
  clientes de la tienda?** Si sí, ¿dónde se configura y qué datos hay que
  dar de alta (Services ID, Team ID, Key ID, clave privada)?
- Si no está soportado de forma nativa, **¿la cuenta puede registrar un
  proveedor OAuth genérico propio** (client id, client secret, endpoints
  de autorización y token), de modo que Apple entre por ahí?
- Si ninguna de las dos es posible, **¿cuál es el camino recomendado** por
  VTEX para ofrecer Sign in with Apple, y hay algo previsto en el
  roadmap?
- Por separado, para confirmar: para habilitar **Google en el ámbito de la
  tienda** (no solo Admin), ¿basta con configurarlo en Admin → Store
  Settings → Account → Login, o hace falta alguna habilitación de su lado?
- Y para dejar las credenciales de Google bien dadas de alta: **¿cuál es
  exactamente la URI de redirección autorizada y el dominio** que debemos
  declarar en Google Cloud Console para la cuenta `onewstore`? ¿Se declara
  el dominio de myvtex (`onewstore.myvtex.com`, y el entorno de desarrollo
  `devwilbis--onewstore.myvtex.com`), el dominio definitivo de la tienda, o
  los tres? Si lo correcto es el dominio definitivo, ¿hay que registrarlo
  antes en Admin → Store Settings → Stores para que VTEX ID lo acepte?

Gracias.

---

## Por qué está redactado así

- **Da el trabajo ya hecho.** Las tres comprobaciones evitan la primera
  respuesta de plantilla («revise la documentación de VTEX ID») y mandan
  el ticket directo a alguien que sepa.
- **Pregunta por el plan B en el mismo mensaje.** Si Apple no está
  soportado, la pregunta del proveedor OAuth genérico ya está hecha y no
  se pierde otra ronda de ida y vuelta.
- **Mete la duda de Google al final.** Es barata de responder y de paso
  confirma el único paso que nos falta para encender Google.
- **La del dominio va en el mismo ticket, no en otro.** La URI de
  redirección es un dato de la misma configuración de VTEX ID; abrir un
  ticket aparte lo repartiría entre dos agentes y dos tiempos de respuesta.
