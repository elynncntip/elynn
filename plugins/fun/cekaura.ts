//---------------------[ PLUGIN: FUN / CEKAURA ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekaura.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekaura',
  aliases: ['aura', 'cekauramu'],
  description: '𝗖𝗲𝗸 𝘀𝗲𝗸𝘂𝗮𝘁 𝗮𝗽𝗮 𝗮𝘂𝗿𝗮 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '🔮',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
