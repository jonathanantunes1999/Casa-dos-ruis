#!/bin/sh
# Junta os 3 ficheiros de CSS num só (menos pedidos a bloquear o arranque da página).
cd "$(dirname "$0")/.." && cat css/tokens.css css/base.css css/components.css > css/site.css
