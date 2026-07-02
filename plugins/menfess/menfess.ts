//---------------------[ PLUGIN: MENFESS / MENFESS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  createPrivateMenfess,
  isPrivateMenfessBanned,
  isPrivateMenfessEnabled
} from '../../database/menfess.js'
import {
  baseDef,
  executePrivateMenfessSend,
  toBoldSans
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'menfess',
  aliases: ['confess', 'curhat'],
  description: toBoldSans('kirim menfess anonim ke nomor tujuan lewat private chat'),
  emoji: '🕊️',
  isPrivate: true,
  cooldown: 15_000,

  async run(ctx) {
    return executePrivateMenfessSend(ctx, {
      commandName: ctx.cmd || 'menfess',
      cooldown: 15_000,
      createPrivateMenfess,
      isPrivateMenfessEnabled,
      isPrivateMenfessBanned
    })
  }
})

export default plugin
