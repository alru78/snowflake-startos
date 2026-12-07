#!/bin/sh
# Cache columns: date, client matches, active proxies, standalone proxies.
URL="${BROKER_URL:-https://snowflake-broker.torproject.net/metrics}"
DIR=/data/network
OUT="$DIR/broker-daily.csv"
ATTEMPT="$DIR/last-attempt"

refresh() {
  if ! wget -q -T 60 -O "$DIR/metrics.tmp" "$URL"; then
    echo "network comparison: download failed, will retry"
    return 1
  fi

  # Each broker day starts with "snowflake-stats-end YYYY-MM-DD hh:mm:ss (86400 s)".
  if ! awk '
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
    }' "$DIR/metrics.tmp" > "$DIR/broker.tmp" || [ ! -s "$DIR/broker.tmp" ]; then
    echo "network comparison: no usable daily totals, keeping the previous data"
    return 1
  fi

  # The published cache's mtime is the last successful refresh.
  mv "$DIR/broker.tmp" "$OUT" || return 1
  echo "network comparison: $(wc -l < "$OUT") days from the broker"
}

mkdir -p "$DIR"
while :; do
  now=$(date +%s)
  last_ok=$(date -r "$OUT" +%s 2>/dev/null || echo 0)
  last_attempt=$(date -r "$ATTEMPT" +%s 2>/dev/null || echo 0)
  if [ "$((now - last_ok))" -ge 72000 ] && [ "$((now - last_attempt))" -ge 3600 ] && touch "$ATTEMPT"; then
    refresh
    rm -f "$DIR/metrics.tmp" "$DIR/broker.tmp"
  fi
  sleep 3600
done
