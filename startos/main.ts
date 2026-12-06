import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  metricsPort,
  proxyUdpPortCount,
  proxyUdpStartPort,
  uiPort,
} from './utils'

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting Snowflake!'))

  // Daemons.dynamic: turning the network comparison on or off starts or stops only its
  // fetcher; the proxy and the dashboard keep running.
  return sdk.Daemons.dynamic(effects, async ({ effects }) => {
    const compare =
      (await storeJson.read((s) => s.networkComparison).const(effects)) === 'on'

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

    let daemons = sdk.Daemons.of(effects)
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
            `${proxyUdpStartPort}:${proxyUdpStartPort + proxyUdpPortCount - 1}`,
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
          // the dashboard's Port capacity gauge counts the proxy's UDP sockets in this range
          env: {
            PORT_RANGE: `${proxyUdpStartPort}:${proxyUdpStartPort + proxyUdpPortCount - 1}`,
          },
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

    if (compare) {
      // Opt-in: once a day, the broker's public metrics page → /data/network/broker-daily.csv
      // Its own subcontainer: daemons sharing one restart together when the set changes,
      // so joining the proxy's container would restart the proxy on every toggle.
      daemons = daemons.addDaemon('network', {
        subcontainer: sdk.SubContainer.of(
          effects,
          { imageId: 'snowflake' },
          sdk.Mounts.of().mountVolume({
            volumeId: 'main',
            subpath: null,
            mountpoint: '/data',
            readonly: false,
          }),
          'network',
        ),
        exec: {
          user: 'snowflake',
          command: ['/usr/local/bin/network-stats.sh'],
        },
        ready: {
          display: null,
          fn: () => ({ result: 'success', message: null }),
        },
        requires: ['chown'],
      }) as unknown as typeof daemons
    }
    return daemons
  })
})
