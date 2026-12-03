#!/usr/bin/env bash
# Le rythme et les chocs (equipe DSR) : tout reconstruire (Mac / Linux)
cd "$(dirname "$0")"
python3 executer.py --installer --tests "$@"
