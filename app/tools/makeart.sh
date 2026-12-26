#!/bin/sh
# sh app/tools/makeart.sh : draws all the art anew (about a minute): the models, then what is added by hand
cd "$(dirname "$0")/.." && node tools/art.js && for k in chute yard mine lot factory haul bubble; do python3 tools/add$k.py || exit 1; done
