# 012 — Ingreso con Apple y Google

- **Estado:** draft (2026-12-26). Investigación hecha y theme listo; esperando a VTEX (ticket #1498298) y la configuración del admin.
- **Responsable:** William
- **Origen:** tarea 10 de la lista de trabajo
- **Rama:** `feat/012-login-social`. La investigación y los estilos ya se fusionaron en `release` desde `feat/sesion_apple_google` (merge `d0e2804`).
- **Depende de:** respuesta de VTEX (ticket #1498298), dar de alta el dominio `www.repuestox-shop.com` en VTEX, 001 (privacidad).

## 1. Qué se pidió
Permitir al usuario ingresar con Apple y Google.

## 2. Lo que ya se sabe (investigación de William, 2026-12-12 a 2026-12-18)
Detalle y fuentes en `docs/login-google-apple.md`; el ticket, en `docs/ticket-vtex-apple.md`.

**Ninguno de los dos requiere desarrollo en el theme**: es configuración de VTEX ID en el admin.
`vtex.login@2.70.0` pinta un botón por cada proveedor que devuelve `oAuthProviders`.

| Proveedor | Estado en `onewstore` | Qué falta |
|---|---|---|
| Google | Habilitado solo para el **Admin**. Con el `scope` de la tienda el endpoint devuelve `[]`, por eso el login de clientes no muestra el botón. | Crear credenciales OAuth en Google Cloud Console y pegarlas en *Configuración de la cuenta → Autenticación → pestaña Tienda virtual*. La URI de redirección es de VTEX (`vtexid.vtex.com.br/…/ReceiveAuthorizationCode.ashx`), pendiente de confirmar en el ticket. |
| Apple | **Existe en VTEX ID, en beta cerrada** (documentado por VTEX); no está habilitado en la cuenta. | Que VTEX habilite la beta (pedido en el ticket #1498298). Después: cuenta de Apple Developer (Key ID, Team ID, Service ID y clave `.p8`) y una *Return URL* con **dominio real** (Apple no acepta localhost). |

Medición que lo respalda:

```
GET /api/vtexid/pub/authentication/providers                                       -> ["Google"]
GET /api/vtexid/pub/authentication/providers?scope=onewstore&accountName=onewstore -> []
```

Ya hecho en el repositorio:
- `styles/css/vtex.login.css`: estilos de `.oauth`, `.oauthProvider` y `.oauthLabel` para que el botón salga como las otras opciones (píldora blanca con borde).
- `scripts/vigilar-link.sh`: apoyo para `vtex link` usado durante la prueba.

Pendiente en el theme (pequeño, cuando Apple se habilite): `vtex.login` solo trae iconos de Google y Facebook; el de Apple habría que ponerlo por CSS.

Plan B si la beta de Apple se alarga: el **Custom OAuth** de VTEX ID (uno por cuenta). No está claro que sirva, porque el `client secret` de Apple es un JWT que caduca, no una cadena fija. Va preguntado en el ticket.

## 3. Requisitos y criterios (borrador)
- `RF-1` El login de la tienda ofrece «Entrar con Google» además de las dos opciones actuales (código por correo y correo con contraseña).
- `RF-2` Cuando VTEX lo habilite, ofrece también «Entrar con Apple», con su icono.
- `RF-3` El botón de cada proveedor tiene el mismo aspecto que las otras opciones del cuadro de login, en móvil y escritorio.
- `AC-1` Dado el endpoint de proveedores con `?scope=onewstore&accountName=onewstore`, cuando Google esté configurado en la pestaña Tienda virtual, entonces devuelve `["Google"]` y `/login` muestra el botón.
- `AC-2` Dado un usuario con cuenta de Google, cuando entra con el botón, entonces vuelve a la tienda con sesión iniciada y su correo aparece en Mi cuenta.
- `AC-3` Igual que AC-1 y AC-2 para Apple, cuando esté habilitado.
- `AC-4` La política de privacidad cubre los datos recibidos del proveedor (Ley 1581) antes de activarlo para el público.

## 4. Preguntas abiertas
- [x] ~~¿VTEX ofrece login con Google y con Apple? ¿Configuración o desarrollo?~~ → Google sí, por configuración. Apple sí, en beta cerrada, por configuración tras habilitarla. (2026-12-18)
- [ ] **Ticket #1498298 (VTEX):** habilitar la beta de Apple; por qué Google no sale con el `scope` de la tienda; URI de redirección y dominios exactos para Google Cloud Console; si el dominio definitivo debe registrarse antes en *Store Settings → Stores*; fecha de disponibilidad general de Apple; si el Custom OAuth sirve para Apple.
- [ ] **Orden de activación (negocio):** ¿se enciende Google ya, o se espera a Apple para lanzarlos juntos? La investigación recomienda saber primero la respuesta sobre Apple, porque sin él la ausencia se nota en iPhone.
- [x] ~~**Dominio definitivo:** Apple lo exige.~~ → **`repuestox-shop.com`**, registrado en Hostinger el 2026-09-15; caduca el 2027-09-15 (certificado del registrador, 2026-12-10).
- [ ] **Dar de alta el dominio en VTEX:** comprobado el 2026-12-26: `www.repuestox-shop.com` ya apunta por CNAME a `www.repuestox-shop.com.cdn.vtex.com`, pero VTEX responde `400` porque el host no está registrado en la cuenta (`licensemanager … hosts/try/www.repuestox-shop.com`). Falta añadirlo en *Store Settings → Stores* (host de la tienda). El dominio sin `www` apunta a Hostinger (`2.57.91.91`); falta decidir si redirige a `www`. Con el host dado de alta, este es el dominio que se declara en Google Cloud Console y en la *Return URL* de Apple.
- [ ] **Titular del dominio:** está registrado a nombre de William como persona, no de la empresa (Empresa: N/A). Conviene pasarlo a la razón social cuando exista (Q1 de la spec 000).
- [ ] **Cuenta de Apple Developer:** ¿la empresa tiene una o hay que crearla (tiene costo anual)? ¿A nombre de quién? Relacionado con Q1 de la spec 000.
- [ ] **Credenciales de Google:** ¿en qué proyecto de Google Cloud y quién las pega en VTEX? El `client secret` no pasa por el repositorio ni por conversaciones.
- [ ] ¿Se mantienen correo/contraseña y código por correo además de los sociales? (Hoy la suposición es que sí, RF-1.)
- [ ] ¿Qué pasa con compradores que ya compraron como invitados con ese correo?

## 5. Relaciones
- 000 (dominio `repuestox-shop.com`, Q1), 001 (privacidad), 002 (correo del usuario autenticado en el feedback), 009 (login en móvil).

## 6. Referencias
- `docs/login-google-apple.md` — investigación completa y pasos del admin.
- `docs/ticket-vtex-apple.md` — texto del ticket #1498298.
- VTEX: `help.vtex.com/es/docs/tutorials/configurar-inicio-de-sesion-con-apple-id-beta` y `developers.vtex.com/docs/guides/registering-credentials-to-set-up-apple-id-login`.
