#!/bin/bash
# Vigila el "vtex link" y lo reinicia cuando se cae.
#
#   bash scripts/vigilar-link.sh &
#   tail -f /tmp/vigilante.log
#
# POR QUE EXISTE. El link se cayo cinco veces en una sola sesion y las
# cinco de la misma forma: el PROCESO SIGUE VIVO pero deja de reconstruir.
# No sirve mirar si existe el proceso. La señal buena es el canal de
# eventos: un link sano acumula 1-3 errores de SSE en toda su vida; uno
# colgado los cuenta por miles (medido: 133.249 en un solo log).
#
# Ademas, al arrancar pregunta si usar la sesion anterior y se queda
# esperando para siempre si nadie contesta: de ahi el printf.
PROY=~/Desktop/Repuestox/projects/site-web-vtex
LOG=/tmp/vtexlink-vigilado.log
VLOG=/tmp/vigilante.log
UMBRAL=40          # errores de SSE por ciclo que ya son un cuelgue
CICLO=60

anotar() { echo "$(date '+%H:%M:%S') $*" >> "$VLOG"; }

# OJO: "grep -c ... || echo 0" imprime DOS ceros cuando no hay
# coincidencias —grep ya escribe el suyo y el || añade otro— y entonces
# "$(( ahora - previo ))" revienta con "bad math expression". Pasa
# tambien si el fichero no existe. head -1 y el respaldo lo zanjan.
contar_sse() {
  local n
  n=$(grep -c "Connection to event server has failed" "$LOG" 2>/dev/null | head -1)
  [ -z "$n" ] && n=0
  echo "$n"
}

arrancar() {
  pkill -f "^node .*vtex link" 2>/dev/null; sleep 2
  : > "$LOG"
  ( printf 'y\n'; sleep 86400 ) | nohup vtex link --verbose >> "$LOG" 2>&1 &
  for i in $(seq 1 40); do
    grep -q "App linked successfully" "$LOG" 2>/dev/null && { anotar "arriba"; return 0; }
    grep -q "App build failed" "$LOG" 2>/dev/null && { anotar "ARRANCO CON FALLO DE BUILD"; return 1; }
    sleep 4
  done
  anotar "no confirmo arranque en 160s"; return 1
}

cd "$PROY" || exit 1
anotar "vigilante en marcha (umbral $UMBRAL caidas de SSE por minuto)"
# Siempre arranca el link EL VIGILANTE, aunque ya hubiera uno corriendo.
# Si no, el que esta vivo escribe en otro log y el contador de SSE mira un
# archivo vacio: el vigilante no se enteraria nunca del cuelgue. Cuesta una
# reconstruccion al empezar y a cambio la señal es de verdad.
arrancar
previo=$(contar_sse)

while true; do
  sleep "$CICLO"
  if ! pgrep -f "^node .*vtex link" >/dev/null; then
    anotar "el proceso desaparecio -> reinicio"; arrancar
    previo=0; continue
  fi
  ahora=$(contar_sse)
  delta=$(( ahora - previo )); previo=$ahora
  if [ "$delta" -ge "$UMBRAL" ]; then
    anotar "colgado: $delta caidas de SSE en el ultimo minuto -> reinicio"
    arrancar; previo=0
  fi
done
