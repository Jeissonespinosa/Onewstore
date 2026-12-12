# Texto para el ticket a soporte de VTEX — Sign in with Apple

Dónde: Admin → Help → Support → *Create request*
(lleva a `supporticket.vtex.com/support`; pide confirmar identidad con el
correo de la cuenta).

Producto/módulo sugerido: **VTEX ID / Autenticación**.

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
