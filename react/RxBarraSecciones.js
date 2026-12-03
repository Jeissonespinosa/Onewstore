/*
 * LA FRANJA DE SECCIONES, debajo del header.
 *
 * Resuelve lo que pidio Wilbis: "seria bueno que te marque donde estas en
 * carro o moto o herramientas". Antes la unica pista era la URL.
 *
 * LA SECCION ACTIVA SE MARCA DE TRES FORMAS A LA VEZ —color, negrita y
 * barra roja debajo— y nunca solo con color. Quien no distingue el rojo, o
 * mira el celular al sol, tiene que seguir sabiendo donde esta.
 *
 * NO REEMPLAZA AL MENU "Categorias". Ese ya existe (react/CategoryMenu.js),
 * ya tiene las tres columnas y ya resuelve bien el teclado: Esc cierra y
 * devuelve el foco, las flechas recorren columnas, aria-expanded. Reescribirlo
 * para poner unas pestañas al lado habria sido tirar eso a la basura. Esta
 * franja va al LADO del boton, no en su lugar.
 *
 * LOS ICONOS SON LA LINEA DEL VEHICULO, sin el circulo. El del circulo
 * —con la insignia "+" o relleno— lleva un estado (hay vehiculo o no) que
 * aqui no significa nada: estas pestañas dicen en que seccion estas, no si
 * guardaste el carro. Ademas, un circulo relleno al lado de una llave de
 * linea no combina. Los circulos se quedan en el selector de celular, que
 * es donde ese estado si hace falta.
 *
 * "LO MAS BUSCADO" NO SALE DE BUSQUEDAS. Hoy son las primeras macros de la
 * seccion, que es el orden que el equipo ya definio en
 * catalogo/estructura-categorias-v2.json. VTEX tiene el endpoint
 * top_searches y responde, pero lo unico que registra por ahora son
 * nuestras propias pruebas de desarrollo —"boxer ct" con 2 visitas— y
 * publicarlo seria publicar nuestro testing. Cuando la tienda tenga
 * visitas reales se enciende la prop "usarBuscadas" y pasa a salir de ahi
 * sola; decidido asi con Wilbis.
 */
import React, { useEffect, useState } from 'react'
import { useRuntime } from 'vtex.render-runtime'
import { useCssHandles } from 'vtex.css-handles'
import menuData from './category-menu.json'
import { rutaDe } from './vehiculo'

const CSS_HANDLES = ['rxBarraSecciones']
const BASE = '/api/io/_v/api/intelligent-search'

/* El dibujo de adentro del circulo, recortado. Ver docs/iconos/LEEME.md. */
const LINEA = {"carro": {"vb": "0 0 83.05 27.076004", "d": "<path transform=\"matrix(1,0,0,-1,0,27.076004)\" d=\"M70.859 8.7965C70.859 6.0175 68.606 3.7645 65.827 3.7645 63.048 3.7645 60.795 6.0175 60.795 8.7965 60.795 11.5755 63.048 13.8285 65.827 13.8285 68.606 13.8285 70.859 11.5755 70.859 8.7965\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,27.076004)\" d=\"M60.655 4.884 21.843 4.834C20.459 2.966 18.263 2 15.934 2.293 14.179 2.514 12.633 3.349 11.572 4.832L3.98 4.846C3.414 4.847 2.817 5.01601 2.557 5.51801 2 6.58801 3.508 6.986 3.696 7.298 3.953 7.72601 2.964 8.332 2.509 9.471 2.109 10.473 2.344 11.44901 3.166 12.122 4.52 13.231 5.971 14.15 7.572 14.889 8.682 15.401 9.727 15.923 10.914 16.247 16.409 17.748 22.267 17.61301 27.955 17.801 30.465 19.369 32.859 20.90601 35.442 22.321 36.916 23.12901 38.352 23.85001 40.002 24.236 43.028 24.944 46.068 25.076 49.175 24.799 52.172 24.53101 55.044 24.135 57.968 23.50101L62.363 22.25401C64.235 21.72301 66.002 21.142 67.794 20.399L71.136 19.014C72.575 18.418 73.968 18.026 75.494 17.71001L79.466 16.887C80.089 16.758 80.503 16.211 80.555 15.687 80.614 15.083 80.352 14.5 79.734 14.287L76.746 13.785C78.556 13.012 80.739 13.521 80.925 11.382 81.05 9.93501 80.657 8.41901 79.554 7.409 78.70399 6.631 77.639 6.16 76.509 5.97701L70.955 5.08C69.759 3.40701 67.908 2.401 65.932 2.331 63.905 2.259 61.958 3.16901 60.655 4.884\" fill=\"currentColor\"/><path transform=\"matrix(1,0,0,-1,0,27.076004)\" stroke-width=\"1\" stroke-linecap=\"butt\" stroke-miterlimit=\"10\" stroke-linejoin=\"miter\" fill=\"none\" stroke=\"currentColor\" d=\"M60.655 4.884 21.843 4.834C20.459 2.966 18.263 2 15.934 2.293 14.179 2.514 12.633 3.349 11.572 4.832L3.98 4.846C3.414 4.847 2.817 5.01601 2.557 5.51801 2 6.58801 3.508 6.986 3.696 7.298 3.953 7.72601 2.964 8.332 2.509 9.471 2.109 10.473 2.344 11.44901 3.166 12.122 4.52 13.231 5.971 14.15 7.572 14.889 8.682 15.401 9.727 15.923 10.914 16.247 16.409 17.748 22.267 17.61301 27.955 17.801 30.465 19.369 32.859 20.90601 35.442 22.321 36.916 23.12901 38.352 23.85001 40.002 24.236 43.028 24.944 46.068 25.076 49.175 24.799 52.172 24.53101 55.044 24.135 57.968 23.50101L62.363 22.25401C64.235 21.72301 66.002 21.142 67.794 20.399L71.136 19.014C72.575 18.418 73.968 18.026 75.494 17.71001L79.466 16.887C80.089 16.758 80.503 16.211 80.555 15.687 80.614 15.083 80.352 14.5 79.734 14.287L76.746 13.785C78.556 13.012 80.739 13.521 80.925 11.382 81.05 9.93501 80.657 8.41901 79.554 7.409 78.70399 6.631 77.639 6.16 76.509 5.97701L70.955 5.08C69.759 3.40701 67.908 2.401 65.932 2.331 63.905 2.259 61.958 3.16901 60.655 4.884\"/><path transform=\"matrix(1,0,0,-1,0,27.076004)\" d=\"M4.2205 6.1492C4.5465 6.4992 4.9415 6.7972 5.0265 7.1672 5.3495 8.5842 3.8215 8.9092 3.6705 10.2832L7.0415 10.3012C7.4815 10.3042 7.7645 10.5002 7.7735 10.8862 7.7835 11.3042 7.5255 11.5932 7.0425 11.5882L4.5375 11.5612C5.0055 12.0582 5.6015 12.2712 6.1675 12.6452 8.9075 14.4542 11.9495 15.4162 15.2095 15.8412 18.3045 16.2442 21.2845 16.3772 24.4225 16.4202L47.2755 16.7342C48.7575 16.7552 50.0975 16.9352 51.4415 17.3802 52.9205 17.8702 53.92751 18.9582 54.2045 20.5722 56.20551 20.2322 58.1245 19.7372 60.0635 19.1212 60.4465 19.0002 60.78751 19.0552 60.9265 19.3942 61.0795 19.7672 60.9155 20.1312 60.4915 20.2772 58.5365 20.9472 56.5405 21.4932 54.4985 21.8002 53.6585 21.9262 53.1655 21.3602 52.9935 20.6742 52.7015 19.5122 51.9225 18.7872 50.8125 18.4832 49.6115 18.1532 48.45351 18.0102 47.1585 17.9972L30.5235 17.8262C32.6325 19.2922 34.6765 20.4742 36.84351 21.6322 38.56551 22.5532 40.3185 23.1532 42.2635 23.3992 44.2675 23.6512 46.1985 23.7082 48.2385 23.5742 52.1865 23.3132 55.9985 22.7332 59.8095 21.6942 63.6785 20.6402 67.3425 19.3392 70.97951 17.6942 73.89349 16.3762 76.2905 16.4682 79.21851 15.5512 77.8445 14.9422 75.49451 15.4052 75.1875 14.2692 75.05251 13.7692 75.2265 13.3432 75.61549 13.0092 76.6935 12.0822 78.2075 12.2722 79.5125 11.7092 80.10651 9.8562 79.03149 8.0832 77.1725 7.5322 75.3685 6.9972 73.5645 6.7162 71.67551 6.5752 72.1745 7.7492 72.1815 8.9442 71.9185 10.1472 71.31551 12.8962 69.0535 14.8452 66.2555 15.0582 63.9515 15.2332 61.8985 14.2762 60.5855 12.5062 59.2395 10.6912 58.9335 8.3442 59.8705 6.2352L22.5695 6.1572C23.6185 8.9662 22.7365 12.1662 20.1765 13.8672 18.4025 15.0472 16.0865 15.2162 14.0135 14.2492 11.0745 12.8782 9.5305 9.2132 10.8615 6.1202L4.2205 6.1492\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,27.076004)\" stroke-width=\".5\" stroke-linecap=\"butt\" stroke-miterlimit=\"10\" stroke-linejoin=\"miter\" fill=\"none\" stroke=\"currentColor\" d=\"M4.2205 6.1492C4.5465 6.4992 4.9415 6.7972 5.0265 7.1672 5.3495 8.5842 3.8215 8.9092 3.6705 10.2832L7.0415 10.3012C7.4815 10.3042 7.7645 10.5002 7.7735 10.8862 7.7835 11.3042 7.5255 11.5932 7.0425 11.5882L4.5375 11.5612C5.0055 12.0582 5.6015 12.2712 6.1675 12.6452 8.9075 14.4542 11.9495 15.4162 15.2095 15.8412 18.3045 16.2442 21.2845 16.3772 24.4225 16.4202L47.2755 16.7342C48.7575 16.7552 50.0975 16.9352 51.4415 17.3802 52.9205 17.8702 53.92751 18.9582 54.2045 20.5722 56.20551 20.2322 58.1245 19.7372 60.0635 19.1212 60.4465 19.0002 60.78751 19.0552 60.9265 19.3942 61.0795 19.7672 60.9155 20.1312 60.4915 20.2772 58.5365 20.9472 56.5405 21.4932 54.4985 21.8002 53.6585 21.9262 53.1655 21.3602 52.9935 20.6742 52.7015 19.5122 51.9225 18.7872 50.8125 18.4832 49.6115 18.1532 48.45351 18.0102 47.1585 17.9972L30.5235 17.8262C32.6325 19.2922 34.6765 20.4742 36.84351 21.6322 38.56551 22.5532 40.3185 23.1532 42.2635 23.3992 44.2675 23.6512 46.1985 23.7082 48.2385 23.5742 52.1865 23.3132 55.9985 22.7332 59.8095 21.6942 63.6785 20.6402 67.3425 19.3392 70.97951 17.6942 73.89349 16.3762 76.2905 16.4682 79.21851 15.5512 77.8445 14.9422 75.49451 15.4052 75.1875 14.2692 75.05251 13.7692 75.2265 13.3432 75.61549 13.0092 76.6935 12.0822 78.2075 12.2722 79.5125 11.7092 80.10651 9.8562 79.03149 8.0832 77.1725 7.5322 75.3685 6.9972 73.5645 6.7162 71.67551 6.5752 72.1745 7.7492 72.1815 8.9442 71.9185 10.1472 71.31551 12.8962 69.0535 14.8452 66.2555 15.0582 63.9515 15.2332 61.8985 14.2762 60.5855 12.5062 59.2395 10.6912 58.9335 8.3442 59.8705 6.2352L22.5695 6.1572C23.6185 8.9662 22.7365 12.1662 20.1765 13.8672 18.4025 15.0472 16.0865 15.2162 14.0135 14.2492 11.0745 12.8782 9.5305 9.2132 10.8615 6.1202L4.2205 6.1492\"/><path transform=\"matrix(1,0,0,-1,0,27.076004)\" d=\"M70.7512 8.7468C70.7512 5.9678 68.4982 3.71481 65.7192 3.71481 62.9402 3.71481 60.68719 5.9678 60.68719 8.7468 60.68719 11.5258 62.9402 13.7788 65.7192 13.7788 68.4982 13.7788 70.7512 11.5258 70.7512 8.7468\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,27.076004)\" d=\"M21.7403 8.5419C21.7403 5.7649 19.4893 3.5129 16.7113 3.5129 13.9343 3.5129 11.6833 5.7649 11.6833 8.5419 11.6833 11.3189 13.9343 13.5709 16.7113 13.5709 19.4893 13.5709 21.7403 11.3189 21.7403 8.5419\" fill=\"#fff\"/>"}, "moto": {"vb": "0 0 79.824008 44.307", "d": "<path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M69.2078 16.7666C69.2078 13.9876 66.9548 11.7346 64.1758 11.7346 61.3968 11.7346 59.1438 13.9876 59.1438 16.7666 59.1438 19.5456 61.3968 21.7986 64.1758 21.7986 66.9548 21.7986 69.2078 19.5456 69.2078 16.7666\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M70.913 22.975C72.665 23.837 73.326 25.91 72.248 27.56 71.716 28.373 70.954 28.939 69.994 29.186 67.551 29.81499 65.091 30.135 62.551 30.122 56.49 30.09 54.534 26.531 51.878 26.521L46.443 26.5C45.19 28.217 43.97401 29.72 42.402 31.088 38.9 34.134 34.235 35.56 29.636 34.751 27.769 34.423 26.15701 33.216 25.436 31.499 24.288 28.767 25.346 25.554 27.827 23.993 28.536 23.547 29.399 23.227 30.268 23.226L51.856 23.22C53.191 23.22 54.375 23.633 55.467 24.267L57.831 25.638C61.118 27.544 65.496 26.901 69.11 26.044L62.54 25.995C57.621 25.958 54.477 23.935 52.368 19.414 51.233 20.95 49.603 21.88 47.729 22.271 45.652 22.70399 43.61 22.84299 41.454 22.842L30.395 22.836C29.012 22.836 28.035 21.991 27.692 20.584 26.883 22.559 25.769 24.28699 24.347 25.822 23.725 26.493 22.844 26.321 22.028 25.845L28.491 38.011C28.654 38.317 28.83601 38.527 29.195 38.56L33.314 38.941C34.247 39.027 34.90301 39.619 34.956 40.486 35.007 41.332 34.419 42.307 33.436 42.222L28.949 41.835C27.483 41.709 26.287 40.865 25.598 39.587L23.184 35.107C22.153 35.586 21.211 36.002 20.118 36.127 18.699 36.29 17.428 35.535 17.039 34.143L16.383 30.541C16.106 29.016 17.152 26.967 18.932 27.08L17.768 24.804C15.066 25.528 12.188 25.347 9.713 24.028 3.7 20.825 2 13.032 6.24001 7.676 8.511 4.807 12.074 3.296 15.756 3.654 19.241 3.993 22.471 6.014 24.208 9.247 26.39001 9.687 28.122 11.277 28.639 13.463 28.958 14.811 28.775 16.078 28.677 17.49599L31.32301 11.30199C31.93301 9.872 33.383 8.335 35.094 8.329L54.378 8.259C55.314 8.255 55.959 9.023 55.985 9.794 56.013 10.603 55.413 11.512 54.44 11.513L35.644 11.53C35.011 11.531 34.454 12.236 34.233 12.756L31.329 19.588 41.32101 19.586C43.22401 19.585 44.981 19.399 46.843 19.108 49.03201 18.766 50.596 17.013 50.6 14.745 50.604 13.249 51.534 12.055 53.09901 11.868L55.681 11.78699C56.419 8.408 58.654 5.7 61.833 4.335 67.274 2 73.681 4.6 75.89201 10.105 77.82401 14.91199 75.906 20.673 70.913 22.975\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M53.8522 15.1032 55.4892 15.0892C55.7842 18.0112 57.30421 20.46021 59.6702 22.2732 58.0602 21.9422 56.9492 20.7802 56.1042 19.4882L53.8522 15.1032\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M25.2026 16.9372C25.3356 16.7822 25.3806 16.88921 25.3356 17.2592 24.8526 19.5812 23.6466 21.6462 22.1146 23.4532 21.6466 23.9572 21.5986 24.5252 21.6986 25.2292L20.7476 23.3702C22.9936 21.7892 24.6286 19.5092 25.2026 16.9372\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M19.6598 30.0633 20.1728 29.3203 21.6688 32.1783 20.0498 32.8153C19.8568 31.9303 19.6478 31.0823 19.6598 30.0633\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M25.2026 16.9372 25.5186 14.9122C25.6976 15.7292 25.4986 16.47421 25.3356 17.2592 25.3276 17.0822 25.2846 16.97221 25.2026 16.9372\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M41.3888 20.2856C43.6758 20.2886 47.3968 20.0606 48.9728 19.0886 50.49281 18.1526 51.3168 16.4436 51.3298 14.6636 51.3388 13.4786 52.1818 12.5586 53.3508 12.5466L56.2578 12.5166C56.86781 8.5116 59.8698 5.4406 63.6018 4.4836 67.6278 3.4506 71.8408 5.0966 74.18681 8.4436 77.2798 12.8556 76.1298 18.8546 71.6668 21.7846 70.9878 22.2306 70.2998 22.4236 69.4788 22.4246L62.4158 22.4386C61.4108 22.4396 60.6258 22.0836 59.8408 21.4816 57.6358 19.7906 56.2738 17.2306 56.1408 14.3836L53.2248 14.4396C53.0148 14.5406 53.0658 15.1286 53.1778 15.3476L55.4438 19.7596C56.6288 22.0656 59.0078 23.3896 61.6238 23.4216L69.9638 23.5256C71.5188 23.5446 72.3608 25.1786 71.9108 26.5666 71.5928 27.5476 70.7518 28.2546 69.7258 28.5236 67.4618 29.1166 65.1728 29.4046 62.8178 29.4336 56.77081 29.5086 54.9068 25.8166 51.8418 25.7956L46.0328 25.7556 44.2518 28.1306C42.7478 30.1356 40.8068 31.6836 38.5148 32.7966 35.0928 34.4576 29.0648 35.3216 26.6318 32.1606 25.5428 30.7456 25.4458 28.9346 26.06181 27.2686 26.7468 25.4136 28.3878 23.9436 30.4838 23.9426L51.9338 23.9326C53.2698 23.9316 54.4478 24.4806 55.5558 25.1106L58.0238 26.5146C60.9758 28.1936 66.0218 27.5676 69.3868 26.7196 69.7408 26.6296 69.9108 26.4106 70.0698 26.2196 70.2078 26.0526 70.2828 25.3796 69.9748 25.3746L61.3088 25.2426C58.6118 25.2016 56.2378 23.8986 54.6158 21.7906 53.6988 20.5996 53.0868 19.3436 52.3548 17.9486 51.5808 19.7466 49.9958 20.9376 48.0828 21.4246 46.2078 21.9016 44.3618 22.1106 42.3838 22.1136L30.2678 22.1366C29.6048 22.1386 29.0468 21.7476 28.7898 21.3606 28.3968 20.7676 28.3718 20.0966 28.6418 19.4566L31.8518 11.8456C32.4418 10.4466 33.71581 9.0086 35.3618 9.0036L54.2448 8.9466C54.8248 8.9446 55.2088 9.3696 55.2438 9.7886 55.2948 10.3946 54.9028 10.7946 54.2588 10.7956L35.4888 10.8336C34.7588 10.8346 33.9568 11.6006 33.6948 12.2206L30.2928 20.2736 41.3888 20.2856\" fill=\"currentColor\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M64.1958 12.5556 58.1318 12.5246C58.5818 10.0206 60.2388 8.0036 62.2308 6.9696 64.7388 5.6686 67.4438 5.7376 69.7878 6.96661 74.1728 9.2656 75.4308 14.8786 72.3518 18.7356 71.7218 19.5256 70.9498 20.13461 70.0148 20.5746L61.9638 20.60461C59.5978 19.4186 58.1418 17.0536 58.0098 14.3716L64.0108 14.37061C64.5498 14.37061 64.9608 14.1246 65.0438 13.6176 65.1138 13.18861 64.8248 12.5586 64.1958 12.5556\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M64.225 15.0669C65.14799 15.0649 65.75 14.2789 65.766 13.51991 65.782 12.7179 65.179 11.85191 64.28 11.8429L59.064 11.7879C60.167 8.3399 63.621 6.3049 67.082 6.8199 70.484 7.3269 73.193 10.1509 73.32999 13.7119 73.397 16.3349 72.087 18.7369 69.755 19.89391L62.13 19.8979C60.309 18.9299 59.118 17.1119 58.797 15.0759L64.225 15.0669\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M30.3662 25.8038 43.6972 25.77081C40.62321 30.3238 35.9372 32.9848 30.38721 32.2908 29.4252 32.1708 28.52721 31.68781 27.99921 30.9308 27.37621 30.0358 27.4422 28.9468 27.79321 27.9358 28.1692 26.8548 29.0522 25.8068 30.3662 25.8038\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M30.4513 26.5189 42.2863 26.4939C40.8513 28.2089 39.2873 29.5969 37.3153 30.5259 34.8243 31.7009 30.0463 32.4789 28.6443 30.5849 28.1453 29.9109 28.1943 29.1849 28.3983 28.4099 28.6363 27.5029 29.3163 26.5209 30.4513 26.5189\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M6.1466 19.7416C3.0506 14.7796 4.7956 8.4066 9.7756 5.5936 14.7176 2.8026 21.1256 4.6736 23.7246 9.8676 26.3166 10.2536 28.0946 12.3006 28.1016 14.9226 28.1126 18.8276 26.4666 22.3776 23.9136 25.2476 23.5506 25.6556 22.9886 25.5906 22.6906 25.3346 22.3156 25.0136 22.2156 24.4356 22.5606 24.0296 24.7936 21.4036 26.4976 18.0216 26.2296 14.5446 26.1466 13.4736 25.6116 12.5686 24.6046 12.1106 25.5326 16.4526 23.62659 20.7906 19.7736 23.1046L25.6696 34.3036 27.8126 38.3036C28.1156 38.8806 28.58559 39.2196 29.2396 39.2806L33.40459 39.6726C33.9496 39.7236 34.2396 40.1716 34.23859 40.6186 34.2376 41.1006 33.9006 41.5786 33.3236 41.5246L28.9126 41.1096C27.6766 40.9936 26.7966 40.2736 26.2276 39.2186L23.5026 34.1736C21.2976 35.3396 18.4056 36.3266 17.7376 33.9786 17.3926 32.7706 17.1876 31.5436 17.0676 30.2726 16.9846 29.3966 17.3456 28.5456 17.9976 28.0436 18.5516 27.6176 19.1066 27.8316 19.4396 28.2786 19.9026 28.8996 19.1646 29.1916 19.0326 29.6766 18.6876 30.9426 19.2806 32.3576 19.5416 33.6006 20.7486 33.4726 21.6696 33.0536 22.6366 32.5296L18.0836 23.9346C13.5696 25.5196 8.7036 23.8396 6.1466 19.7416\" fill=\"currentColor\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M15.8836 15.6364C15.6046 15.1024 15.2506 14.8244 14.7086 14.9194 14.3456 14.9844 13.7776 15.5764 14.0406 16.08739L17.2106 22.2474C14.6436 23.1284 11.9556 22.64339 9.8436 21.07339 5.7976 18.0674 5.3166 12.3034 8.7376 8.7014 12.1596 5.0984 17.9876 5.3414 21.1136 9.1994 24.2526 13.07339 23.2776 18.8684 18.9336 21.4794L15.8836 15.6364\" fill=\"#fff\"/><path transform=\"matrix(1,0,0,-1,0,44.307)\" d=\"M16.3096 14.9956C15.8666 14.1656 14.8306 13.9946 14.1366 14.3696 13.2406 14.8536 13.0536 15.84859 13.5106 16.7176L16.1936 21.8036C13.4496 22.4256 10.6706 21.3466 8.9086 19.1996 6.2146 15.91759 6.7516 11.2006 9.9596 8.5646 13.2266 5.8796 18.0546 6.4546 20.6396 9.7736 23.2266 13.0936 22.6286 17.8406 19.2066 20.4226L16.3096 14.9956\" fill=\"#fff\"/>"}}

/* Herramientas no tiene vehiculo: lleva una llave, dibujada aqui para no
   depender de ninguna libreria ni CDN. */
const LLAVE = {
  vb: '0 0 24 24',
  d: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" ' +
     'stroke-linejoin="round" d="M14.7 6.3a4 4 0 1 0 4.6 4.6l-1.9 1.9-2.7-.7-.7-2.7zM13 11' +
     'L4.5 19.5a1.8 1.8 0 1 0 2.5 2.5L15.5 13.5"/>',
}

const SECCIONES = [
  { id: 'carros', etq: 'Carros', ruta: '/carros', ico: LINEA.carro },
  { id: 'motos', etq: 'Motos', ruta: '/motos', ico: LINEA.moto },
  { id: 'herramientas', etq: 'Herramientas', ruta: '/herramientas', ico: LLAVE },
]

const NOMBRE = { carros: 'Carros', motos: 'Motos', herramientas: 'Herramientas' }

/* La seccion solo si la ruta cuelga de ella. Devuelve null en la home,
   /contacto, /politicas y las fichas de producto. */
export function seccionDeVerdad(ruta) {
  const p = String(ruta || '').toLowerCase().split('?')[0]
  const hit = SECCIONES.find(s => p === s.ruta || p.indexOf(s.ruta + '/') === 0)
  return hit ? hit.id : null
}

const Icono = ({ ico }) => (
  <svg viewBox={ico.vb} aria-hidden="true" focusable="false"
    dangerouslySetInnerHTML={{ __html: ico.d }} />
)

/* Las macros de la seccion, en el orden del catalogo. */
function macrosDe(seccion) {
  const s = (menuData.sections || []).find(x => x.nombre === NOMBRE[seccion])
  return (s && s.children) || []
}

export default function RxBarraSecciones({
  etiqueta = 'Lo más buscado',
  cuantas = 5,
  usarBuscadas = false,
  /* En CELULAR las dos mitades van en sitios distintos del header, asi que
     el bloque se monta dos veces:
       'pestanas' — encima de la barra, pegadas al borde
       'atajos'   — debajo de la barra
     En escritorio cabe todo en una fila: 'todo'. */
  parte = 'todo',
}) {
  const handles = useCssHandles(CSS_HANDLES)
  const { route } = useRuntime()
  const ruta = rutaDe(route)
  /* NO se usa seccionDe() para decidir que pestaña se enciende. Esa funcion
     devuelve 'carros' para TODO lo que no sea /motos ni /herramientas —la
     home, /contacto, /politicas, una ficha de producto— y hace bien, porque
     el selector de vehiculo del header necesita una seccion siempre. Pero
     aqui esa misma respuesta es una mentira: enciende Carros en /contacto y
     la persona cree que esta navegando filtrada por carros.

     Marcar de menos es un detalle; marcar mal es un error. Asi que la
     pestaña solo se enciende si la ruta DE VERDAD cuelga de la seccion.

     Importa mas desde que el menu "Categorias" se fia de esta misma señal
     para decidir si enseña la columna de secciones. */
  const seccion = seccionDeVerdad(ruta)
  /* Para los atajos si hace falta UNA seccion: sin estar en ninguna, se
     muestran los de carros, que es la mas pedida, pero sin marcar nada. */
  const seccionAtajos = seccion || 'carros'
  const [deBusquedas, setDeBusquedas] = useState(null)

  const tope = Math.max(2, Math.min(8, Number(cuantas) || 5))

  useEffect(() => {
    if (!usarBuscadas) { setDeBusquedas(null); return undefined }
    let vivo = true
    fetch(BASE + '/top_searches')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!vivo) return
        const t = ((d && d.searches) || [])
          .filter(x => x && x.term && x.count > 2)
          .slice(0, tope)
        /* Si no hay suficientes busquedas reales, se queda el orden del
           catalogo: media fila de terminos sueltos es peor que la fila fija. */
        setDeBusquedas(t.length >= tope ? t : null)
      })
      .catch(() => {})
    return () => { vivo = false }
  }, [usarBuscadas, tope])

  const atajos = deBusquedas
    ? deBusquedas.map(t => ({ n: t.term, p: '/' + seccion + '?_q=' + encodeURIComponent(t.term) }))
    : macrosDe(seccionAtajos).slice(0, tope).map(m => ({ n: m.nombre, p: m.path }))

  const css = `
    .rx-bs{border-bottom:1px solid rgba(1,1,1,.1);background:#fff}
    .rx-bs__in{max-width:96rem;margin:0 auto;display:flex;align-items:stretch;
      gap:.25rem;padding:0 1rem;min-height:3rem}
    .rx-bs__sec{display:flex;align-items:center;gap:.4375rem;padding:0 .75rem;
      font-weight:600;font-size:.9375rem;color:#55555C;text-decoration:none;
      white-space:nowrap;border-bottom:3px solid transparent;min-height:3rem}
    .rx-bs__sec svg{height:1.0625rem;width:auto;max-width:1.75rem;flex-shrink:0}
    .rx-bs__sec:hover{color:#010101;background:#F7F7F8}
    .rx-bs__sec[aria-current="page"]{color:#FF371E;font-weight:800;border-bottom-color:#FF371E}
    .rx-bs__sep{width:1px;background:rgba(1,1,1,.1);margin:.75rem .5rem;flex-shrink:0}
    .rx-bs__etq{align-self:center;font-size:.6875rem;font-weight:800;letter-spacing:.09em;
      text-transform:uppercase;color:#8C8481;white-space:nowrap;margin-right:.25rem}
    .rx-bs__chips{display:flex;align-items:center;gap:.25rem;overflow-x:auto;
      scrollbar-width:none;min-width:0}
    .rx-bs__chips::-webkit-scrollbar{display:none}
    .rx-bs__chip{padding:.375rem .6875rem;border-radius:999px;font-size:.8125rem;
      font-weight:600;color:#55555C;text-decoration:none;white-space:nowrap;
      border:1px solid transparent}
    .rx-bs__chip:hover{color:#FF371E;border-color:#FF371E;background:rgba(255,55,30,.06)}
    .rx-bs__secs{display:flex}
    .rx-bs__resto{display:flex;align-items:center;gap:.25rem;min-width:0;flex:1 1 auto}

    /* ---- CELULAR: las pestañas van PEGADAS ENCIMA de la barra ----
       Es la metafora de las pestañas del navegador: la activa se "une" al
       fondo blanco de la barra y las otras dos quedan hundidas sobre el
       gris. Se entiende sin leer nada, que es justo lo que hace falta
       cuando el rotulo no cabe y solo queda el dibujo.

       Encima y no debajo porque en el telefono lo de arriba del todo es lo
       que se ve sin bajar, y "en que seccion estoy" condiciona todo lo
       demas: el buscador, el vehiculo y las categorias. */
    .rx-bs--pestanas{border-bottom:0;background:#F2F0EF;
      padding:.375rem .375rem 0}
    .rx-bs--pestanas .rx-bs__in{padding:0;gap:.25rem;min-height:0}
    .rx-bs--pestanas .rx-bs__secs{flex:1 1 100%}
    .rx-bs--pestanas .rx-bs__sec{flex:1 1 0;justify-content:center;padding:0 .25rem;
      min-height:2.75rem;border-bottom:0;border-radius:.625rem .625rem 0 0;
      font-size:.8125rem;background:transparent}
    .rx-bs--pestanas .rx-bs__sec svg{height:.9375rem;max-width:1.5rem}
    .rx-bs--pestanas .rx-bs__sec:hover{background:rgba(255,255,255,.55)}
    .rx-bs--pestanas .rx-bs__sec[aria-current="page"]{background:#fff;color:#FF371E;
      font-weight:800;box-shadow:inset 0 2px 0 #FF371E}

    /* ---- CELULAR: los atajos, debajo de la barra ----
       Sin el rotulo "LO MAS BUSCADO": en un telefono de 390 px se come un
       tercio del ancho antes de que se vea el primer atajo. Los atajos se
       explican solos; el rotulo solo cabe en escritorio. */
    .rx-bs--atajos .rx-bs__in{padding:.5rem 1rem}
    .rx-bs--atajos .rx-bs__etq{display:none}
    .rx-bs--atajos .rx-bs__chip{background:#F7F7F8}

    /* ---- La fila completa de escritorio ---- */
    .rx-bs--todo .rx-bs__in{flex-wrap:wrap}
    .rx-bs--todo .rx-bs__secs{flex:1 1 100%}
    .rx-bs--todo .rx-bs__secs .rx-bs__sec{flex:1 1 0;justify-content:center;padding:0 .25rem}
    .rx-bs--todo .rx-bs__resto{flex:1 1 100%;padding-bottom:.5rem}
    .rx-bs--todo .rx-bs__sep,.rx-bs--todo .rx-bs__etq{display:none}
    @media screen and (min-width:48rem){
      .rx-bs--todo .rx-bs__in{flex-wrap:nowrap;padding:0 1.5rem}
      .rx-bs--todo .rx-bs__secs{flex:0 0 auto}
      .rx-bs--todo .rx-bs__secs .rx-bs__sec{flex:0 0 auto;justify-content:flex-start;
        padding:0 .875rem}
      .rx-bs--todo .rx-bs__resto{flex:1 1 auto;padding-bottom:0}
      .rx-bs--todo .rx-bs__sep,.rx-bs--todo .rx-bs__etq{display:block}
    }
  `

  const verPestanas = parte !== 'atajos'
  const verAtajos = parte !== 'pestanas'

  return (
    <nav className={`rx-bs rx-bs--${parte} ${handles.rxBarraSecciones || ''}`}
      aria-label={verPestanas ? 'Secciones de la tienda' : 'Categorías más pedidas'}>
      <style>{css}</style>
      <div className="rx-bs__in">
        {verPestanas && (
          <div className="rx-bs__secs">
            {SECCIONES.map(s => (
              <a key={s.id} className="rx-bs__sec" href={s.ruta}
                {...(s.id === seccion ? { 'aria-current': 'page' } : {})}>
                <Icono ico={s.ico} />
                {s.etq}
              </a>
            ))}
          </div>
        )}
        {verPestanas && verAtajos ? <span className="rx-bs__sep" aria-hidden="true" /> : null}
        {verAtajos && (
          <div className="rx-bs__resto">
            {etiqueta ? <span className="rx-bs__etq">{etiqueta}</span> : null}
            <div className="rx-bs__chips">
              {atajos.map(a => (
                <a key={a.n} className="rx-bs__chip" href={a.p}>{a.n}</a>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

RxBarraSecciones.schema = {
  title: 'Franja de secciones',
  description: 'Marca en qué sección estás y deja a mano las categorías más pedidas.',
  type: 'object',
  properties: {
    etiqueta: { title: 'Rótulo de los atajos', type: 'string' },
    cuantas: { title: 'Cuántos atajos', type: 'number', default: 5 },
    parte: {
      title: 'Qué mitad pinta',
      description: 'En celular las pestañas van encima de la barra y los atajos debajo, ' +
        'así que el bloque se monta dos veces. En computador cabe todo: "todo".',
      type: 'string',
      enum: ['todo', 'pestanas', 'atajos'],
      enumNames: ['Todo (computador)', 'Solo las pestañas', 'Solo los atajos'],
      default: 'todo',
    },
    usarBuscadas: {
      title: 'Usar las búsquedas reales',
      description: 'Apagado mientras la tienda no tenga visitas: hoy el único registro ' +
        'son nuestras pruebas de desarrollo. Enciéndelo cuando haya tráfico y los ' +
        'atajos pasan a salir de lo que la gente busca de verdad.',
      type: 'boolean',
      default: false,
    },
  },
}
