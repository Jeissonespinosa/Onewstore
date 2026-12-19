# Entrar con Google o con Apple

Resumen: **Google es configuración, no código, y está a medias.** **Apple
sí existe en VTEX ID, pero en beta cerrada**: hay que pedir el acceso a
soporte. Ticket abierto: **#1498298** (ver `ticket-vtex-apple.md`).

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
   que soporte lo confirme en el ticket #1498298**:

   - URI de redirección autorizada:
     `https://vtexid.vtex.com.br/VtexIdAuthSiteKnockout/ReceiveAuthorizationCode.ashx`
     — es una URL de VTEX, **no un dominio nuestro**. Era la duda que
     teníamos y la respuesta cambia el planteamiento: la redirección no
     pasa por la tienda.
   - Orígenes JavaScript autorizados: el dominio de la tienda y
     `https://onewstore.myvtex.com`.
   - Dominios autorizados: el dominio de la tienda sin `www`, y
     `vtex.com.br`.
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
