#!/usr/bin/env bash
# Request #94: run the solo balance simulation in 4 processes (one per core).
#   RUNS=80 TIER=1 scripts/sim-parallel.sh
set -euo pipefail
cd "$(dirname "$0")/.."
G1='sword+shield,axe+shield,dual dagger,spear,mace+shield,bow'
G2='staff,wand,tome+talisman,greatsword,greataxe'
G3='hand axe x2,hammer+shield,great hammer,morning star+shield,lance'
G4='crossbow,scepter,chakram,scythe,sling'
for g in "$G1" "$G2" "$G3" "$G4"; do
  ONLY="$g" NOGROUPS=1 npx tsx scripts/simulate-balance.ts | grep -v '^solo average' &
done
wait
