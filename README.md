<p align="center">
  <img src="icon.svg" alt="Snowflake Logo" width="21%">
</p>

# Snowflake on StartOS

> Everything not listed in this document should behave the same as upstream
> Snowflake. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Snowflake](https://snowflake.torproject.org/) is a Tor pluggable transport that gets people in censored networks onto Tor by relaying their traffic through volunteer-run proxies. This package runs the standalone Go proxy from the Tor Project's own image, with every setting left at upstream's defaults, and adds a small web dashboard that turns the proxy's hourly log summaries into NAT type, bandwidth and connection figures.

- **Upstream repo:** <https://gitlab.torproject.org/tpo/anti-censorship/pluggable-transports/snowflake>
- **Wrapper repo:** <https://github.com/Start9-Community/snowflake-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

One image, built by this repo's `Dockerfile`: the statically linked `proxy` binary and the GeoIP databases are copied out of the Tor Project's published `thetorproject/snowflake-proxy` image into an Alpine base that also carries `busybox-extras` for its `httpd`. Upstream's image is `FROM scratch`, with no shell, which is the only reason the package does not run it as-is.

| Property      | Value                                                                  |
| ------------- | ---------------------------------------------------------------------- |
| Image         | `snowflake`, built from `./Dockerfile`                                 |
| Base          | `alpine`, with `thetorproject/snowflake-proxy`'s binary                |
| Architectures | x86_64, aarch64                                                        |
| User          | `snowflake` (a `chown` oneshot running as root first hands it `/data`) |

Three daemons share one subcontainer:

| Subcontainer | Daemon      | Command                                                                                                           | Purpose                                              |
| ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `snowflake`  | `proxy`     | `snowflake-proxy -log /data/snowflake.log -metrics -metrics-address 127.0.0.1 -ephemeral-ports-range 30000:30249` | The proxy itself                                     |
| `snowflake`  | `dashboard` | `busybox-extras httpd -f -p 80 -h /www -u snowflake`                                                              | Serves the stats page, rendered per request by a CGI |
| `snowflake`  | `network`   | `/usr/local/bin/network-stats.sh`                                                                                 | Keeps the broker's daily network totals              |

The proxy runs with upstream's defaults — broker, STUN servers, relay pattern, unlimited capacity, hourly summaries — plus three flags. `-log` makes it append its event log (start, NAT type, hourly summary) to a file on the data volume as well as to stderr, which is what the dashboard reads; `-metrics` binds a Prometheus endpoint on loopback port 9999, which is what the health check probes, since the proxy opens no other TCP port; the dashboard also reads its per-country connection counters from it. `-ephemeral-ports-range` pins its WebRTC ports to the range the Proxy Relay Ports interface publishes (see [Network Access and Interfaces](#network-access-and-interfaces)).

The dashboard is `dashboard/index.cgi`, installed as `/www/cgi-bin/index.cgi`. `httpd` runs it for every request to `/`: one `awk` pass over the log extracts the hourly summaries, the latest NAT type and the last `Proxy starting` line into a small JSON-like data block, and the page's inline script computes every figure from that one list — rolling 24-hour and 7-day windows anchored to the request time with trends against the preceding window (shown only once the log covers it), daily totals, the cumulative total, peak hourly throughput, and a weekday-by-summary-hour-ending (UTC) heatmap of average MB per hour. A second `awk` pass reads `tor_snowflake_proxy_connections_total{country=…}` from `http://127.0.0.1:9999/internal/metrics` (busybox `wget`) for the clients-by-country panel; those counters are in memory and reset when the proxy restarts, so the panel covers the time since the last `Proxy starting` line, folds unparseable or empty codes into `??` (shown as Unknown), and says so when the endpoint is unreachable. The seven-day sparkline uses seven rolling 24-hour buckets, including empty ones; the daily average and its sparkline both normalize by logged hours (24 summaries per day), not elapsed calendar days. So the page is always current, all figures agree with each other, and there is no generator loop. It loads nothing from outside the server (no web fonts or CDN scripts) and refreshes itself every five minutes.

The **Ports in use · now** gauge counts the distinct UDP ports bound in the proxy's ephemeral range in `/proc/net/udp` and `/proc/net/udp6`. It counts ports, not clients: Pion's ICE can bind more than one socket per peer connection (IPv4 and IPv6, several interfaces). The range is this package's own setting, from `utils.ts` through the `dashboard` daemon's `PORT_RANGE` environment variable; the broker does not know about it. It is shown as a percentage of the range (headroom < 75 %, busy, at cap ≥ 90 %); when the range is full, new client connections fail to bind. It is a snapshot at request time, since the package keeps no port history.

The **Network share** gauge compares the proxy with the whole network. The CGI reads the last 60 lines of `/data/network/broker-daily.csv` (date, client matches, active proxies, standalone proxies, as written by `network-stats.sh`). The script then divides the proxy's connections over the last 7 complete UTC days by the broker's client matches on the same days, counting only days the broker reported and the proxy's log covers from the start (at least 4 of the 7) and shows the result per million and as a multiple of an average proxy (1 / `snowflake-ips-total` on the latest broker day: the day's distinct proxy IPs, most of them short-lived browser-extension proxies, so an always-on proxy nearly always reads above average) on a 0–10× arc. The grey part of the track runs up to 1× (the average), a white mark shows the previous 7 days, and the status word reads above avg (≥ 1.25×), average, below avg, or falling (amber: down by more than a quarter week on week while the network's own matches changed by less than 10 %). Broker days end around 18:30 UTC, so a single day shifts a little against the proxy's UTC days. Until the first download and 4 days of summaries exist, the card is greyed out and says what it is waiting for. The page itself never fetches anything.

## Volume and Data Layout

One volume, holding the proxy's log.

| Volume | Mount Point | Purpose                                                                                      |
| ------ | ----------- | -------------------------------------------------------------------------------------------- |
| `main` | `/data`     | `snowflake.log`, the event log the dashboard is built from; `network/` (broker daily totals) |

The log is append-only and grows by a few lines an hour: it holds no client addresses (upstream's logging scrubs them unless `-unsafe-logging` is passed, which the package never does). `network/broker-daily.csv` keeps at most 400 days of network-wide totals, about 15 KB, plus `last-ok` and `last-attempt` timestamps. Nothing else is stored.

## File Models

None. The proxy takes no configuration file, and the package passes no options the user can change.

## Dependencies

None.

## Network Access and Interfaces

Two interfaces. The proxy listens on a range of UDP ports (`-ephemeral-ports-range 30000:30249`) for WebRTC/ICE peer connections with Snowflake clients; each client's connection holds one of these ports for as long as it lasts, so the range's size also caps how many clients can be relaying through this proxy at once.

| Interface         | Id          | Type | Port        | Description                                                           |
| ----------------- | ----------- | ---- | ----------- | --------------------------------------------------------------------- |
| Dashboard         | `ui`        | ui   | 80          | NAT type, bandwidth and connections relayed by this proxy             |
| Proxy Relay Ports | `proxy-udp` | api  | 30000-30249 | UDP range used for WebRTC/ICE peer connections with Snowflake clients |

The dashboard is bound on the `ui-multi` MultiHost over plain HTTP and is not masked; it's read-only and holds nothing sensitive, but does reveal that this server runs a Snowflake proxy and how much it relays. The proxy range is bound separately on its own `proxy-udp` MultiHost via `bindPortRange`/`createRangeInterface`.

The proxy makes outbound connections to the Snowflake broker (HTTPS) and to STUN servers to learn its public address and NAT type, plus outbound WebSocket to the Snowflake bridge it relays clients to; WebRTC (UDP, within the ephemeral range above) carries the actual relayed traffic and is negotiated in both directions with clients. `network-stats.sh` also downloads `https://snowflake-broker.torproject.net/metrics` (busybox `wget`) at most once every 20 hours, retrying hourly after a failure. The request is the same public page for everyone and names nothing about this proxy, and it goes to the same host the proxy already polls all the time. None of this needs port forwarding to work — the proxy runs and relays clients fine without it — but a NAT that lets UDP in freely ("open" on the dashboard; "unrestricted" before Snowflake 2.15) can also serve clients whose own NAT is restrictive, and is worth having if the router allows it.

## Installation and First-Run Flow

Nothing to configure. Install, start, and the proxy registers with the broker on its own; the dashboard's NAT type appears within a minute or two, and the first bandwidth figures after the first full hour. No task, no account, no credential.

## Actions

None.

## Tasks

None. This package raises no tasks, so the service is never held on a prompt and its ordinary controls are always available.

## Health Checks

One check per daemon.

| Check       | Displayed         | Method                                    |
| ----------- | ----------------- | ----------------------------------------- |
| `proxy`     | "Snowflake Proxy" | Loopback port 9999 (metrics) is listening |
| `dashboard` | "Dashboard"       | Port 80 is listening                      |

**Snowflake Proxy** failing means the proxy process is not running — the metrics listener is bound at startup, before any network activity, so a failure is a crash, not a connectivity problem, and the service logs carry the reason. The check says nothing about whether the proxy is reaching the broker or serving anyone; the dashboard's NAT type staying at "unknown" and the hourly summaries showing zero connections are the signals for that, and both usually mean outbound UDP or the broker is blocked.

**Dashboard** failing means `httpd` did not start, which on a working image does not happen.

## Backups and Restore

The `main` volume is copied wholesale — `sdk.Backups.ofVolumes('main')` — so a backup is the event log, and a restored instance starts with its dashboard history intact. The proxy has no identity and nothing to re-establish: it registers with the broker afresh on every start.

## Limitations and Differences

1. **No configuration.** Capacity, broker, STUN servers, relay pattern and the summary interval all stay at upstream's defaults; there is no action to change them.
2. **Statistics come from the log, not from the proxy.** The dashboard adds up the hourly summaries the proxy writes, so it lags real time by up to an hour, shows nothing for the first hour, and starts from zero on a fresh install.
3. **The dashboard's history is only as old as the log.** Deleting `snowflake.log` resets it.

---

## Quick Reference for AI Consumers

```yaml
package_id: snowflake
image: snowflake # built from ./Dockerfile on thetorproject/snowflake-proxy
architectures:
  - x86_64
  - aarch64
subcontainers:
  - snowflake # proxy + dashboard httpd + daily broker download
volumes:
  main: /data # snowflake.log, network/broker-daily.csv
file_models: []
startos_managed_env_vars: []
dependencies: []
interfaces:
  ui: { type: ui, port: 80 }
  proxy-udp: { type: api, port: 30000, port_range: 250 }
actions: []
tasks: []
health_checks:
  - proxy # displayed "Snowflake Proxy"
  - dashboard # displayed "Dashboard"
```
