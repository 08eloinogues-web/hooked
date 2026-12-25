#!/bin/sh
# Ejecuta los escenarios de dos en dos para no saturar la máquina. Uso: test/all.sh <dir capturas>
cd "$(dirname "$0")/.." && printf '%s\n' "flow 1280 720" "nav 1280 720" "rio 1280 720" "leviatan 1280 720" "dorado 390 844" "menus 390 844" "nav 844 390" | xargs -P 3 -I{} sh -c "timeout 70 node test/play.cjs {} $1"
