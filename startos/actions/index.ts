import { sdk } from '../sdk'
import { networkComparison } from './networkComparison'

export const actions = sdk.Actions.of().addAction(networkComparison)
