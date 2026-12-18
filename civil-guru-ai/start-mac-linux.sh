#!/bin/bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js install nahi hai. https://nodejs.org se install karein."; exit 1; }
(sleep 1; (xdg-open http://localhost:3000 || open http://localhost:3000) >/dev/null 2>&1) &
node server.js
