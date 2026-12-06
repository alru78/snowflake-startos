import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  metricsPort,
  proxyUdpPortCount,
  proxyUdpStartPort,
  uiPort,
} from './utils'

const portRange = `${proxyUdpStartPort}:${proxyUdpStartPort + proxyUdpPortCount - 1}`

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Snowflake!'))

  const snowflake = sdk.SubContainer.of(
    effects,
    { imageId: 'snowflake' },
    sdk.Mounts.of().mountVolume({
      volumeId: 'main',
      subpath: null,
      mountpoint: '/data',
      readonly: false,
    }),
    'snowflake',
  )

  return sdk.Daemons.of(effects)
    .addOneshot('chown', {
      subcontainer: snowflake,
      exec: { command: ['chown', '-R', 'snowflake:snowflake', '/data'] },
      requires: [],
    })
    .addDaemon('proxy', {
      subcontainer: snowflake,
      exec: {
        user: 'snowflake',
        command: [
          'snowflake-proxy',
          '-log',
          '/data/snowflake.log',
          '-metrics',
          '-metrics-address',
          '127.0.0.1',
          '-ephemeral-ports-range',
          portRange,
        ],
      },
      ready: {
        display: i18n('Snowflake Proxy'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, metricsPort, {
            successMessage: i18n('The proxy is running'),
            errorMessage: i18n('The proxy is not running'),
          }),
      },
      requires: ['chown'],
    })
    .addDaemon('dashboard', {
      subcontainer: snowflake,
      exec: {
        command: [
          'busybox-extras',
          'httpd',
          '-f',
          '-p',
          String(uiPort),
          '-h',
          '/www',
          '-u',
          'snowflake',
        ],
        // the dashboard's Ports in use gauge counts UDP sockets bound in this range
        env: { PORT_RANGE: portRange },
      },
      ready: {
        display: i18n('Dashboard'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('The dashboard is ready'),
            errorMessage: i18n('The dashboard is not ready'),
          }),
      },
      requires: [],
    })
    .addDaemon('network', {
      // once a day, the broker's public metrics page → /data/network/broker-daily.csv
      subcontainer: snowflake,
      exec: {
        user: 'snowflake',
        command: ['/usr/local/bin/network-stats.sh'],
      },
      ready: {
        display: null,
        fn: () => ({ result: 'success', message: null }),
      },
      requires: ['chown'],
    })
})
