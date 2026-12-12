# Entrar con Google o con Apple

Resumen: **Google es configuración, no código, y está a medias.** **Apple
no se puede hoy**: VTEX ID no lo ofrece.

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
   client ID* para aplicación web. Hay que declarar como URI de redirección
   autorizada la que indique VTEX para la cuenta.
2. **Pegarlas en VTEX.** Admin → Store Settings → Account → Login (según la
   versión del admin puede llamarse *Authentication* o *Seguridad*), en la
   sección de proveedores OAuth, y **habilitarlo para el ámbito de la
   tienda**, no solo para el admin. Ese es justo el paso que falta.
3. Comprobar que la primera consulta de arriba, la que lleva `?scope=`, ya
   devuelve `["Google"]`.

El `client secret` lo pega quien tenga acceso: no es algo que deba pasar
por el repositorio ni por una conversación.

### El theme ya está listo

`styles/css/vtex.login.css` trae las reglas de `.oauth`, `.oauthProvider` y
`.oauthLabel` para que el botón salga como las otras dos opciones —píldora
blanca con borde— en vez de con el aspecto por defecto del Styleguide.
Sin ellas aparece, pero descuadrado.

## Apple: hoy no se puede

`vtex.login` solo trae iconos para dos proveedores:

```js
PROVIDERS_ICONS = { Google, Facebook }
```

Y VTEX ID no lista Apple entre los proveedores disponibles de la cuenta
(`oAuthProviders`, `samlProviders` y `corporateProviders` no lo incluyen).
No es que falte encenderlo: no está.

Las salidas posibles, de menos a más trabajo:

1. **Preguntar a soporte de VTEX** si la cuenta puede registrar un proveedor
   OAuth propio. Algunos planes lo permiten, y Apple es un OAuth estándar
   (Sign in with Apple). Si se puede, el botón saldría igual que el de
   Google y sin icono, porque el paquete no trae el de Apple; habría que
   añadirlo por CSS.
2. **Login externo con sesión propia**, integrando Sign in with Apple contra
   VTEX ID por API. Es un desarrollo serio y toca el flujo de sesión, que es
   lo último que conviene tocar a mano en una tienda.

Antes de presupuestar nada conviene (1): es una pregunta de media hora y
decide si (2) hace falta.

## Por qué importa el orden

Si se habilita Google y Apple no, el cuadro de login queda con tres
opciones y una ausencia que se nota en iPhone. Vale la pena saber la
respuesta de VTEX sobre Apple **antes** de encender Google, y así se
anuncian juntas o se asume la diferencia a sabiendas.
