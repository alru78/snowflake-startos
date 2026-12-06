import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/**
 * Package settings. `networkComparison` is opt-in and has three states: `unset` until the
 * user has chosen once (the dashboard shows a placeholder that explains the option), then
 * `on` or `off` (off hides the tile).
 */
const shape = z.looseObject({
  networkComparison: z.enum(['unset', 'on', 'off']).catch('unset'),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: '/store.json' },
  shape,
)
