#!/bin/sh
# Opt-in network comparison. Runs only while it is turned on (Actions → Enable network
# comparison). Once a day it downloads the Snowflake broker's public metrics page — the same
# page for everyone, with nothing about this proxy in the request — and keeps one line per day
# for the dashboard: date, client matches, active proxies, standalone proxies.
URL="${BROKER_URL:-https://snowflake-broker.torproject.net/metrics}"
DIR=/data/network
OUT="$DIR/broker-daily.csv"

mkdir -p "$DIR"
while :; do
  now=$(date +%s)
  last=$(cat "$DIR/last-ok" 2>/dev/null || echo 0)
  case "$last" in *[!0-9]* | '') last=0 ;; esac
  # at most one download per 20 h; after a failed attempt, try again an hour later
  if [ $((now - last)) -ge 72000 ]; then
    echo "$now" > "$DIR/last-attempt"
    if wget -q -T 60 -O "$DIR/metrics.tmp" "$URL"; then
      # One block per day, headed "snowflake-stats-end YYYY-MM-DD hh:mm:ss (86400 s)".
      # Keep the last 400 days; only digits and dates are written.
      awk '
        /^snowflake-stats-end / {
          d = $2
          if (d !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/) { d = ""; next }
          if (!(d in seen)) { seen[d] = 1; days[++n] = d }
          next
        }
        d != "" && $1 == "client-snowflake-match-count" { m[d] = $2 + 0 }
        d != "" && $1 == "snowflake-ips-total" { p[d] = $2 + 0 }
        d != "" && $1 == "snowflake-ips-standalone" { s[d] = $2 + 0 }
        END {
          for (i = (n > 400 ? n - 399 : 1); i <= n; i++) {
            d = days[i]
            if (m[d] > 0 && p[d] > 0) printf "%s,%d,%d,%d\n", d, m[d], p[d], s[d]
          }
        }' "$DIR/metrics.tmp" > "$DIR/broker.tmp"
      if [ -s "$DIR/broker.tmp" ]; then
        mv "$DIR/broker.tmp" "$OUT"
        echo "$now" > "$DIR/last-ok"
        echo "network comparison: $(wc -l < "$OUT") days from the broker"
      else
        echo "network comparison: the broker page had no daily blocks, keeping the previous data"
      fi
    else
      echo "network comparison: download failed, retrying in an hour"
    fi
    rm -f "$DIR/metrics.tmp" "$DIR/broker.tmp"
  fi
  sleep 3600
done
