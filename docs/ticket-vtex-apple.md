# Ticket a soporte de VTEX — Sign in with Apple

> **Enviado el 2026-12-18. Ticket #1498298.**
> `https://support.vtex.com/hc/es-mx/requests/1498298`
> También desde el Admin: `https://onewstore.myvtex.com/admin/app/support-center/1498298`
> Sin adjuntos. Si soporte pide capturas o un HAR de un intento de login,
> se añaden directamente en el ticket.
>
> Lo pedido, en cuatro puntos: habilitar la beta de Sign in with Apple en
> `onewstore`; explicar por qué el endpoint de proveedores responde
> distinto con y sin `scope` y qué falta para que Google salga en el
> ámbito de la tienda; confirmar qué URI de redirección y qué dominios
> declarar en Google Cloud Console (y si el dominio definitivo debe
> registrarse antes en Store Settings → Stores); e informar de si hay
> roadmap o fecha de disponibilidad general para Apple.
>
> Lo que el Copilot ya respondió antes de abrirlo está recogido en
> `login-google-apple.md`. El texto de abajo es el que se preparó a mano y
> se usó como base.

Dónde: **ya no es el portal.** La cuenta `onewstore` entró en la beta del
*AI Co-Pilot* y `supporticket.vtex.com/support` lo bloquea: al elegir
categoría salta un aviso de VTEX que dice que, para esta cuenta, las
solicitudes de soporte se crean desde el Admin.

El canal ahora es: **Admin → botón «Copilot» (arriba a la derecha)**. Se
escribe la consulta en el chat y, si no la resuelve, se escala a un agente
de soporte desde ahí mismo.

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
