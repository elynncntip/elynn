//---------------------[ PLUGIN: MENFESS / MENFESSPRIV ] -----------------------\\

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
  command: 'menfesspriv',
  aliases: ['dmanon'],
  description: toBoldSans('kirim pesan anonim ke nomor tujuan lewat private chat'),
  emoji: '📨',
  isPrivate: true,
  cooldown: 15_000,

  async run(ctx) {
    return executePrivateMenfessSend(ctx, {
      commandName: ctx.cmd || 'menfesspriv',
      cooldown: 15_000,
      createPrivateMenfess,
      isPrivateMenfessEnabled,
      isPrivateMenfessBanned
    })
  }
})

export default plugin
