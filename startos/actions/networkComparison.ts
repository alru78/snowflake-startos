import { i18n } from '../i18n'
import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

export const networkComparison = sdk.Action.withoutInput(
  // id
  'network-comparison',

  // metadata: the name and text follow the current state
  async ({ effects }) => {
    const state = await storeJson
      .read((s) => s.networkComparison)
      .const(effects)
    const on = state === 'on'

    return {
      name: on
        ? i18n('Disable network comparison')
        : i18n('Enable network comparison'),
      description: on
        ? i18n(
            'The dashboard compares this proxy with the whole Snowflake network, from public statistics downloaded once a day. Run this action to stop the downloads and hide the comparison.',
          )
        : i18n(
            "Show this proxy's share of all Snowflake connections on the dashboard, compared with an average proxy. Off until you turn it on.",
          ),
      warning: on
        ? null
        : i18n(
            "Once a day, this service downloads the Snowflake broker's public statistics page from snowflake-broker.torproject.net. The request is the same for everyone and contains nothing about this proxy, but the Tor Project sees this server's IP address. Nothing is sent from this server.",
          ),
      allowedStatuses: 'any',
      group: null,
      visibility: 'enabled',
    }
  },

  // the execution function
  async ({ effects }) => {
    const state = await storeJson
      .read((s) => s.networkComparison)
      .const(effects)

    await storeJson.merge(effects, {
      networkComparison: state === 'on' ? 'off' : 'on',
    })
  },
)
