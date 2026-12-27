# Entrar con Google o con Apple

Resumen: **Google es configuración, no código, y está a medias.** **Apple
sí existe en VTEX ID, en beta cerrada, y soporte lo habilita si aceptamos
las condiciones** — pero ata el calendario al dominio definitivo. Ticket
#1498298, ya contestado y cerrado; lo que dijo está en la sección siguiente.

> Corrección del 2026-12-18. Este documento decía antes que Apple «no
> está». Era una conclusión mía sacada solo del endpoint de proveedores, y
> estaba mal: que `oAuthProviders` no liste Apple significa que no está
> **habilitado en esta cuenta**, no que VTEX no lo soporte. La
> documentación oficial sí lo documenta.

## Lo que hay hoy, medido

La misma API que consulta la tienda para saber qué opciones de entrada
mostrar, preguntada de las dos formas:

```
GET /api/vtexid/pub/authentication/providers
    -> oAuthProviders: ["Google"]

GET /api/vtexid/pub/authentication/providers?scope=onewstore&accountName=onewstore
    -> oAuthProviders: []
```

La segunda es la que hace el storefront (se puede ver en la pestaña de red
al abrir `/login`). O sea: **Google está habilitado para entrar al ADMIN,
no para los clientes de la tienda.** Por eso el cuadro de login solo
muestra «Recibir código de acceso por e-mail» y «Entrar con e-mail y
contraseña».

No es un fallo del theme. `vtex.login@2.70.0` recorre `oAuthProviders` y
pinta un botón por cada uno, sin que haya que declarar nada en el bloque:

```js
options.oAuthProviders?.map(({ providerName }) => ...)
```

En cuanto el proveedor aparezca en esa lista con `scope` de la tienda, el
botón sale solo.

## Google: qué falta

Es trabajo de admin, no de repositorio.

1. **Credenciales en Google.** En Google Cloud Console, crear un proyecto
   (o usar el de la empresa) y dentro unas credenciales de tipo *OAuth
   client ID* para aplicación web. Lo que hay que declarar, **pendiente de
   confirmación escrita de soporte**:

   - URI de redirección autorizada:
     `https://vtexid.vtex.com.br/VtexIdAuthSiteKnockout/ReceiveAuthorizationCode.ashx`
     — es una URL de VTEX, **no un dominio nuestro**. La redirección de
     Google no pasa por la tienda; la de Apple sí, y por eso son distintas.
   - Orígenes JavaScript autorizados: las direcciones exactas del sitio.
   - Dominios autorizados (pantalla de consentimiento): el dominio de la
     tienda sin `www`, y `vtex.com.br`.

   **Sobre el orden con el dominio, la documentación no dice nada.** No fija
   un orden obligatorio ni aclara si hay que rehacer las credenciales si el
   dominio cambia después. Lo prudente —y es una inferencia, no una
   indicación documentada— es dar de alta `repuestox-shop.com` en VTEX
   antes de declararlo en Google o en Apple. Preguntado en el ticket.
2. **Pegarlas en VTEX.** La ruta buena es **avatar → Configuración de la
   cuenta → Autenticación → pestaña Tienda virtual**: ahí van el Client ID,
   el secreto y el toggle de activación. (Antes este documento decía
   *Store Settings → Account → Login*; esa ruta no existe en la
   documentación.) La pestaña **Tienda virtual** es la clave: es lo que
   distingue el ámbito de la tienda del ámbito del Admin, y es justo el
   paso que falta.
3. Comprobar que la segunda consulta de arriba, la que lleva `?scope=`, ya
   devuelve `["Google"]`. Mientras siga devolviendo `[]`, el botón no sale.

El `client secret` lo pega quien tenga acceso: no es algo que deba pasar
por el repositorio ni por una conversación.

### El theme ya está listo

`styles/css/vtex.login.css` trae las reglas de `.oauth`, `.oauthProvider` y
`.oauthLabel` para que el botón salga como las otras dos opciones —píldora
blanca con borde— en vez de con el aspecto por defecto del Styleguide.
Sin ellas aparece, pero descuadrado.

## Lo que contestó soporte (ticket #1498298, 21/12/2026)

> **Cómo leer esto.** El ticket se autocerró el 23/12 por falta de
> interacción y el plazo de reapertura venció. Lo de abajo es el **resumen
> que hizo el Copilot** del mensaje de soporte, no el mensaje literal: su
> herramienta devuelve el cuerpo cortado (`[truncated]`). Lo que está aquí
> es lo que sí se pudo leer. Para el texto exacto hay que abrir el ticket en
> el Help Center con la cuenta.

**Apple se puede, y soporte lo habilita.** Confirma lo que ya sabíamos —beta
cerrada, no sale en el Admin por defecto, no aparece en
`/api/vtexid/pub/authentication/providers`— y añade dos cosas nuevas:

- **No tiene evolución prevista en el roadmap ni soporte prioritario.** Es
  decir: si se rompe, no hay SLA. Eso pesa a la hora de ofrecerlo como forma
  principal de entrar.
- **Si aceptamos esas condiciones, soporte pide al equipo responsable que lo
  habilite en `onewstore`** y deje la configuración lista. O sea que el
  camino está abierto; es una decisión, no un bloqueo.

El orden que marcan: registrar las credenciales en el Apple Developer Program
y después compartirles Key ID, Team ID, Service ID y el archivo `.p8`.

### El dato que decide el calendario: la Return URL

En el Service ID de Apple hay que registrar:

```
https://{dominio-de-la-tienda}/api/vtexid/pub/authentication/oauth/authorizationcode
```

Y soporte avisa: **el dominio tiene que ser exactamente aquel desde el que
los clientes inician sesión.** Si no coincide, Apple rechaza la
autenticación con `Invalid web redirect url`.

Eso ata Apple al dominio definitivo. `repuestox-shop.com` ya está registrado
pero todavía no dado de alta en VTEX (ver `specs/012-login-social`), así que
**el orden es: dominio en producción primero, credenciales de Apple
después.** Hacerlo al revés obliga a rehacer el Service ID.

> **La contradicción aparente, resuelta: son dos flujos distintos.**
> Preguntado de nuevo el 27/12, el Copilot revisó las dos guías y separó las
> rutas: la de `vtexid.vtex.com.br/VtexIdAuthSiteKnockout/
> ReceiveAuthorizationCode.ashx` es la de **Google**, y
> `/api/vtexid/pub/authentication/oauth/authorizationcode` aparece en la
> documentación **solo para Apple**. Encaja con que Google pase por la
> página de VTEX y Apple exija dominio propio.
>
> Aun así sigue siendo lectura de documentación, no confirmación de un
> humano de VTEX, y es un dato que se declara una vez y rompe el login si
> está mal. Está preguntado por escrito en el ticket nuevo.

### «Ocultar mi correo» parte el historial del cliente

Esto no lo habíamos previsto y es de negocio, no técnico.

Cuando alguien usa «Ocultar mi correo» de Apple, **VTEX crea la cuenta con
la dirección de reenvío** (`…@privaterelay.appleid.com`). Si esa persona ya
había comprado con su correo real, **queda como un cliente distinto y su
historial no se unifica.**

Y encima: **los correos transaccionales enviados a esas direcciones pueden no
llegar**, salvo que el dominio remitente esté autorizado en el servicio de
reenvío privado de Apple. Es decir, confirmaciones de pedido que se pierden.

Las dos cosas hay que decidirlas antes de encender Apple, no después.

### Lo que quedó sin responder

El mensaje seguía con el proveedor OAuth personalizado y ahí se cortó. Es
probable que esa parte respondiera las dos preguntas de Google —el ámbito de
la tienda y la URI de redirección— pero **no se pudo leer y el ticket ya no
admite respuesta.** Hay que abrir uno nuevo citando el 1498298.

## Apple: existe, pero en beta cerrada

Dos páginas oficiales de VTEX lo documentan (comprobadas el 2026-12-18):

- `help.vtex.com/es/docs/tutorials/configurar-inicio-de-sesion-con-apple-id-beta`
- `developers.vtex.com/docs/guides/registering-credentials-to-set-up-apple-id-login`

Las dos dicen lo mismo: *«Esta funcionalidad se encuentra en fase beta
cerrada»*, solo para clientes concretos, y para entrar hay que pedirlo a
soporte. Por eso el endpoint de proveedores no lo lista: no está
habilitado en `onewstore`, no es que no exista.

Dónde se configura, una vez habilitado: **avatar → Configuración de la
cuenta → Autenticación → pestaña Tienda virtual → fila Apple →
Configurar**, y luego activar el toggle. Los cuatro datos que pide:

| Dato | Qué es |
| --- | --- |
| Key ID | identificador de la clave privada; VTEX la usa para generar el `client secret` de OAuth |
| Team ID | identificador del equipo en el Apple Developer Portal |
| Service ID | identificador del servicio, hace de `client_id` |
| certificado P8 | la clave privada, un fichero `.p8` |

**Ojo con el dominio.** Al crear el Service ID en Apple hay que declarar
una *Return URL*, y la guía avisa de que *Apple no permite URLs de
localhost* en ese paso: hace falta un dominio real. O sea que el dominio
definitivo de la tienda es un requisito de Apple, no un detalle
administrativo.

### Lo que sigue sin estar documentado

Y por eso va en el ticket: cómo se pide entrar en la beta, si hay fecha de
disponibilidad general, y qué `Return URL` concreta hay que declarar en
Apple para una cuenta VTEX.

### El icono

`vtex.login@2.70.0` solo trae iconos para dos proveedores:

```js
PROVIDERS_ICONS = { Google, Facebook }
```

Así que, aun con Apple habilitado, el botón saldría sin icono y habría que
ponerlo por CSS, igual que se hizo con los estilos de `.oauth`.

### El plan B, si la beta se alarga

Existe un **Custom OAuth** en VTEX ID, con un máximo de uno activo por
cuenta: pide `client_id`, `client_secret`, URL de autorización, URL de
token y URL de user info. La documentación no dice que sirva para Apple, y
hay un motivo para dudar: el `client secret` de Apple no es una cadena
fija, es un **JWT firmado con la clave P8** que caduca. Si el campo espera
un secreto estático, no encaja. Es la segunda pregunta del ticket.

## Por qué importa el orden

Si se habilita Google y Apple no, el cuadro de login queda con tres
opciones y una ausencia que se nota en iPhone. Vale la pena saber la
respuesta de VTEX sobre Apple **antes** de encender Google, y así se
anuncian juntas o se asume la diferencia a sabiendas.
