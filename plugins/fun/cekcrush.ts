//---------------------[ PLUGIN: FUN / CEKCRUSH ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekcrush.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekcrush',
  aliases: ['crush', 'cekgebetan'],
  description: '𝗖𝗲𝗸 𝗽𝗲𝗹𝘂𝗮𝗻𝗴 𝗰𝗿𝘂𝘀𝗵 𝗮𝘁𝗮𝘂 𝗴𝗲𝗯𝗲𝘁𝗮𝗻 𝘀𝘂𝗸𝗮 𝗯𝗮𝗹𝗶𝗸 𝘀𝗮𝗺𝗮 𝗹𝘂',
  emoji: '💌',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
