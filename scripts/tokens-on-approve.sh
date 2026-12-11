#!/bin/sh
# PostToolUse hook of catalog-design-agent. Reads the hook JSON on stdin and,
# when the written file is inside design/approved/, regenerates app/tokens.css.
# By hand: echo '{"tool_input":{"file_path":"design/approved/x"}}' | scripts/tokens-on-approve.sh
path=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).tool_input.file_path||"")}catch{console.log("")}})')
case "$path" in
  *design/approved/*) cd "$(dirname "$0")/.." && node scripts/tokens-from-design.mjs design/approved ;;
esac
exit 0
