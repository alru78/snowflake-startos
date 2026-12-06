export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Snowflake!': 0,
  'Snowflake Proxy': 1,
  'The proxy is running': 2,
  'The proxy is not running': 3,
  Dashboard: 4,
  'The dashboard is ready': 5,
  'The dashboard is not ready': 6,

  // interfaces.ts
  'NAT type, bandwidth and connections relayed by this proxy': 7,
  'Proxy Relay Ports': 8,
  'UDP port range used for WebRTC/ICE peer connections with Snowflake clients. Forward this range on your router to get an open NAT type.': 9,

  // actions/networkComparison.ts
  'Enable network comparison': 10,
  'Disable network comparison': 11,
  'The dashboard compares this proxy with the whole Snowflake network, from public statistics downloaded once a day. Run this action to stop the downloads and hide the comparison.': 12,
  "Show this proxy's share of all Snowflake connections on the dashboard, compared with an average proxy. Off until you turn it on.": 13,
  "Once a day, this service downloads the Snowflake broker's public statistics page from snowflake-broker.torproject.net. The request is the same for everyone and contains nothing about this proxy, but the Tor Project sees this server's IP address. Nothing is sent from this server.": 14,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
