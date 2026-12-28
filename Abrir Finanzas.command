#!/bin/bash -l
# Doble clic para abrir el programa. Deja esta ventana abierta mientras lo uses.
cd "$(dirname "$0")" || exit 1
if curl -s -o /dev/null http://localhost:5180/; then open http://localhost:5180/; exit 0; fi
npm run dev -- --open
