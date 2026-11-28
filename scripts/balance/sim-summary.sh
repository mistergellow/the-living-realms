#!/usr/bin/env bash
# Request #94: solo win rate per build and the average, for one tier.
#   RUNS=100 TIER=1 scripts/balance/sim-summary.sh
cd "$(dirname "$0")/../.."
scripts/sim-parallel.sh 2>&1 | sort | awk '{
  for (i = 1; i <= NF; i++) if ($i == "win") { w = $(i+1); sub("%", "", w); name = ""; for (j = 1; j < i; j++) name = name $j " "; printf "%-22s %3d%%\n", name, w; s += w; n++ }
} END { printf "AVERAGE %d%%  MIN-MAX shown above (%d builds)\n", s / n, n }'
