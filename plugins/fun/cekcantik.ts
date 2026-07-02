//---------------------[ PLUGIN: FUN / CEKCANTIK ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import { createFunCheckRunner } from '../../lib/funCheck.js'

const dataSource = new URL('../../database/data/cekcantik.json', import.meta.url)

const plugin: PluginDef = {
  command: 'cekcantik',
  aliases: ['cantik', 'cekcantikku'],
  description: '𝗖𝗲𝗸 𝗽𝗲𝗿𝘀𝗲𝗻𝘁𝗮𝘀𝗲 𝗸𝗲𝗰𝗮𝗻𝘁𝗶𝗸𝗮𝗻 𝗹𝘂 𝗮𝘁𝗮𝘂 𝗺𝗲𝗺𝗯𝗲𝗿 𝘆𝗮𝗻𝗴 𝗱𝗶𝘁𝗮𝗴',
  emoji: '✨',
  category: 'fun',
  isGroup: true,
  cooldown: 2,
  run: createFunCheckRunner(dataSource)
}

export default plugin
