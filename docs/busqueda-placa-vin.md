# Buscar por placa o por VIN

Resumen: **identificar el carro es la parte fácil y barata. Lo caro es que
el catálogo sepa distinguirlo.** Hoy no sabe, y mientras siga así la placa
y el VIN no dan ni un gramo más de precisión que los tres desplegables que
ya tenemos.

Diseño de la sección en el canvas «Selector de vehículo Repuestox».

## Son dos problemas, no uno

Cuando iMotriz busca por VIN está haciendo dos cosas seguidas y conviene no
confundirlas, porque cuestan muy distinto:

1. **Identificar el vehículo.** Placa → registro; VIN → decodificación.
   Resuelto con una API de terceros, cuestión de días.
2. **Saber qué piezas le sirven a ESE vehículo.** Eso es un catálogo de
   aplicaciones (qué referencia monta en qué motorización), y es lo que
   iMotriz licencia. Ahí está el dinero y el trabajo.

Nosotros podemos hacer (1) ya. (2) es lo que falta, y no lo arregla ninguna
API de placas.

## Lo que mide hoy el catálogo

La compatibilidad son **tres especificaciones** y nada más. Está en
`scripts/plantilla-seller.py`:

```python
OBLIGATORIAS = {'Marca vehículo', 'Modelo', 'Año'}
```

De las **59 especificaciones** que usan las **524 categorías** hoja de
`catalogo/plantilla-seller.csv`, esas tres aparecen en 455 cada una. **Motor
no aparece en ninguna.** Cilindraje tampoco.

Y hay dos agujeros, uno encima del otro.

### Agujero 1 — el motor no filtra, ni siquiera el que ya escogemos

El selector **ya pregunta el motor**: `motoresDe()` y `pideMotor()` en
`react/vehiculo.js` leen `react/data/motorizaciones.json`, que son 252 KB de
motorizaciones reales con años de inicio y fin. Se guarda y sale en el nombre
del vehículo.

Pero no filtra nada, y se ve en una línea. `rutaConVehiculo()` arma la URL
con esto:

```js
marcasDelCarro(...).forEach(ma => otros.push(['marca-vehiculo', slug(ma)]))
if (veh.modelo) otros.push(['modelo', slug(veh.modelo)])
if (veh.ano) otros.push(['ano', String(veh.ano)])
```

Tres claves. El motor no está. Aunque estuviera, no habría contra qué
filtrar, porque la especificación no existe en VTEX.

**Lo bueno: la mitad del trabajo ya está hecha y olvidada.**
`scripts/crear-motor-vtex.py` crea esa especificación, multi-valor, en el
departamento Carros para que se herede a todo el árbol, y normaliza los 156
rótulos de fabricante («1.4 TSI», «2.0 SkyActiv», «2.0 dCi») a un valor
canónico de cilindraje + aspiración + combustible. El commit que lo trajo se
llama *«listo para ejecutar»* (`7f7446a`) y nunca se ejecutó: la plantilla se
genera leyendo VTEX de verdad, y Motor no sale.

### Agujero 2 — las tres especificaciones se multiplican entre sí

Esto es más grave y no lo arregla añadir un campo. Un producto se etiqueta
así:

```
Marca vehículo:  Toyota, Ford
Modelo:          Hilux, Ranger
Año:             2010 … 2024
```

VTEX no guarda *combinaciones*, guarda tres listas. Ese producto también
responde a **«Ford Hilux 2010»**, que no existe. Con dos marcas y dos modelos
son 4 combinaciones de las que 2 son mentira; con un repuesto que sirve para
diez carros, son 100 de las que sobran 90.

O sea: **por muy bien que identifiquemos el carro, el producto no sabe
distinguirlo.** Es el techo de precisión de toda la tienda, y lo tenemos hoy
sin que nadie lo haya notado.

## Identificar por placa

En Colombia el dato vive en el **RUNT**. No hay API pública gratuita; se pasa
por un revendedor y se paga por consulta. Los que encontré:

| Proveedor | Qué devuelve | Pega |
|---|---|---|
| Verifik | placa, marca, línea, modelo, clase, servicio, estado, fecha de matrícula | tiene endpoint «simplificado» por placa, pero el completo pide **cédula del propietario** |
| PlacApi | marca, línea, modelo, cilindraje, estado, SOAT, tecnomecánica | dice que con placa sola |
| Croma | registro RUNT completo | pide **placa + documento del propietario** |
| CoreSoft | marca, línea, modelo, clase, SOAT, RTM | acepta **placa o VIN** |

**Lo que hay que mirar antes de firmar nada:**

- **Que no pida la cédula.** Un comprador no va a dar su número de documento
  para buscar unas pastillas de freno. Si el proveedor lo exige, la función
  no sirve para la tienda: sirve para el taller, que ya tiene la tarjeta de
  propiedad en la mano.
- **Que devuelva cilindraje.** Es lo único del registro que se acerca al
  motor. Sin eso, la placa no aporta nada que no dé el desplegable.
- **Cuánto cuesta la consulta.** Se paga por cada una, así que hay que
  cachear por placa y limitar por sesión, o cualquiera nos vacía el saldo con
  un bucle.

**Privacidad: la placa identifica a una persona.** No se guarda. Se usa para
resolver el vehículo, se muestra lo encontrado, y lo único que queda guardado
es el vehículo que el cliente confirme. Así está planteado en el diseño, y es
también la razón de la pantalla de confirmación: el registro se equivoca y se
desactualiza.

## Identificar por VIN

Son 17 caracteres y no llevan I, O ni Q. Los primeros tres (WMI) dan
fabricante y país; del cuarto al noveno (VDS) describen la carrocería y, según
el fabricante, el motor.

El problema: **el VDS no está estandarizado entre fabricantes.** Decodificarlo
hasta la motorización exacta es, otra vez, una base licenciada. Hay decodifi-
cadores gratuitos (el de la NHTSA es el conocido) pero cubren bien el mercado
norteamericano, y buena parte de lo que rueda en Colombia se ensambla en
México, Brasil, India o Japón para otros mercados.

Conclusión práctica: **el VIN sale rentable solo si llegamos a tener
referencias OEM en los productos.** Si no, la placa es más cómoda y da lo
mismo.

## El orden en que yo lo haría

**1. Ejecutar `crear-motor-vtex.py` y meter el motor en la URL.**
   *El lado de la tienda ya está hecho y apagado.* `rutaConVehiculo()` arma la
   clave `motor`, `motorCanonico()` traduce el rótulo del selector al valor
   del filtro, y `scripts/tests/motor-filtro.test.js` compara esa función con
   la del script de Python sobre las 488 motorizaciones del archivo: si
   alguien toca una y no la otra, se pone roja.

   Falta lo que necesita sesión de VTEX:

   ```
   vtex login onewstore
   python3 scripts/crear-motor-vtex.py            # el plan, no toca nada
   python3 scripts/crear-motor-vtex.py --ejecutar
   python3 scripts/plantilla-seller.py            # regenerar la plantilla
   ```

   Y después, **solo después**, poner `MOTOR_FILTRA = true` en
   `react/vehiculo.js`. En ese orden y no al revés: VTEX no ignora una clave
   de `map` que no conoce, devuelve cero resultados, así que encenderlo antes
   dejaría la página vacía para todo el que escoja motor.

   `catalogo/guia-seller.md` hay que actualizarlo a la vez o el campo entra
   vacío y no sirve de nada.

**2. Decidir qué hacer con el producto cartesiano.**
   Ya no es invisible. `scripts/validar-aplicaciones.py` lo caza:

   ```
   python3 scripts/validar-aplicaciones.py          # productos-prueba.json
   python3 scripts/validar-aplicaciones.py --vtex   # el catálogo real
   python3 scripts/validar-aplicaciones.py --anos   # y los años fuera de producción
   ```

   Sobre los 45 productos de prueba encuentra **5 productos con 31 pares
   fantasma**: «Chevrolet Logan», «BMW Mazda 3», «Bajaj Boxer CT 100». No
   marca los gemelos reales —el Vitara existe bajo Chevrolet y bajo Suzuki— y
   eso está probado, porque un validador que grita de más enseña a ignorarlo.

   Y la tienda dejó de tragárselo callado: `vehiculoDeRuta()` distingue «no
   venía modelo» de «venía uno que esa marca nunca hizo», y la página lo dice
   en rojo en vez de fingir que filtró. Eso avisa al cliente; no arregla el
   dato. Para arreglarlo hay dos caminos, y hay que escoger:
   - *Aguantarlo.* Pedirle al seller que publique un producto por marca
     cuando sirva para varias. Cero desarrollo, más trabajo de carga, y se
     rompe en cuanto alguien publica «rápido».
   - *Una sola especificación de aplicación*, multi-valor, con un valor por
     combinación real: `Toyota|Hilux|2016-2020|2.4D`. Exacto y a prueba de
     descuidos; a cambio, los valores admitidos se cuentan por miles y la
     carga hay que generarla con un script, no a mano.

**3. Placa y VIN como relleno del selector, no como buscador aparte.**
   Es lo que está diseñado: la placa resuelve marca / modelo / año, se le
   muestran al cliente, él confirma, y a partir de ahí es exactamente el mismo
   filtro de siempre. Una sola ruta de código, una sola cosa que mantener. Y
   si la API se cae, el selector sigue funcionando.

**4. Referencia OEM en el producto.** Lo que de verdad hace que el VIN valga
   la pena, y lo que convierte el buscador en algo que un mecánico usa: pegar
   el número que trae la pieza vieja y que salga. Es un campo más en el
   producto y un sinónimo más en Intelligent Search, pero el trabajo está en
   conseguir las referencias y mantenerlas.

El paso 1 está a un `--ejecutar` de distancia y el 3 se puede hacer ya. El 2 es una decisión de negocio sobre
cuánto trabajo se le carga al seller. El 4 es un proyecto.

## Lo que NO hay que hacer

Montar la búsqueda por placa antes del paso 1. Quedaría un formulario bonito
que identifica el carro al detalle y después filtra por marca, modelo y año
igual que siempre — y encima costando plata por consulta. La promesa de
precisión que hace la pantalla no la podría cumplir el catálogo, y eso se
nota en las devoluciones.
