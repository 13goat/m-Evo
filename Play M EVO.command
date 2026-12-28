#!/bin/zsh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v npm >/dev/null; then echo "ต้องติดตั้ง Node.js ก่อน (nodejs.org)"; read -r; exit 1; fi
[ -d node_modules ] || npm install || exit 1
npm run build || { echo "สร้างเกมไม่สำเร็จ"; read -r; exit 1; }
echo "กำลังเปิดเกม ปิดหน้าต่างนี้เมื่อเล่นเสร็จ"
npx vite preview --port 4180 --strictPort --open
