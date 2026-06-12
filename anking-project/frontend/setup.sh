#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────
# House of Ravana Frontend — One-command setup
# Usage: bash setup.sh
# ──────────────────────────────────────────────────────────
set -e
GREEN='\033[0;32m'; CYAN='\033[0;36m'; RESET='\033[0m'

echo -e "${CYAN}━━━  House of Ravana Frontend Setup  ━━━${RESET}"

# 1. Check Node
node_version=$(node -v 2>/dev/null | cut -d'v' -f2 | cut -d'.' -f1)
if [ -z "$node_version" ] || [ "$node_version" -lt 18 ]; then
  echo "❌  Node.js 18+ required. Install from https://nodejs.org"
  exit 1
fi
echo -e "${GREEN}✓${RESET} Node.js $(node -v)"

# 2. Install deps
echo -e "\n${CYAN}Installing dependencies…${RESET}"
npm install
echo -e "${GREEN}✓${RESET} Dependencies installed"

# 3. Env file
if [ ! -f .env ]; then
  cp .env.example .env
  echo -e "${GREEN}✓${RESET} Created .env — please fill in your Supabase credentials"
  echo ""
  echo "  Edit .env and set:"
  echo "    VITE_SUPABASE_URL=https://your-project.supabase.co"
  echo "    VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key"
  echo "    VITE_SUPABASE_PROJECT_ID=your_project_id"
else
  echo -e "${GREEN}✓${RESET} .env already exists"
fi

echo ""
echo -e "${GREEN}━━━  Setup complete!  ━━━${RESET}"
echo -e "Run: ${CYAN}npm run dev${RESET}  →  http://localhost:8080"
