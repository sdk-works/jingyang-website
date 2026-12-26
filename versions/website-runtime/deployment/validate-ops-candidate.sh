#!/bin/bash
set -euo pipefail
case "$(pwd -P)" in /home/ubuntu/jy-website-ops-candidate-*) ;; *) echo 'Candidate only'; exit 1;; esac
export PATH=/opt/jy-website-node/bin:$PATH
export NEXT_TELEMETRY_DISABLED=1
node --env-file=.env node_modules/payload/bin.js generate:types
node --env-file=.env node_modules/payload/bin.js generate:importmap
node node_modules/typescript/bin/tsc --noEmit
node --import tsx --test tests/*.test.ts
NODE_OPTIONS=--max-old-space-size=768 node --env-file=.env node_modules/next/dist/bin/next build --webpack
