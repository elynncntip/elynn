//---------------------[ PLUGIN: MENFESS / MENFESSSETTING ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  setPrivateMenfessEnabled
} from '../../database/menfess.js'
import {
  baseDef,
  cleanText,
  errorText,
  isHelpRequest,
  rejectIfCoolingDown,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'menfesssetting',
  aliases: ['setfess'],
  description: toBoldSans('aktifkan atau nonaktifkan sistem menfess global'),
  emoji: '⚙️',
  isPrivate: true,
  isOwner: true,
  cooldown: 2_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL SETTING MENFESS',
      description: 'aktifkan atau nonaktifkan seluruh sistem menfess',
      format: `${ctx.prefix}${ctx.cmd || 'menfesssetting'} on/off`,
      example: `${ctx.prefix}${ctx.cmd || 'menfesssetting'} on`,
      notes: [
        'command ini hanya dapat digunakan owner melalui private chat',
        'status berlaku global untuk seluruh pengguna'
      ]
    })

    try {
      if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:setting', 2_000)) return

      const option = String(ctx.args[0] || '').toLowerCase()
      if (!['on', 'off'].includes(option)) return tutorial()

      const enabled = setPrivateMenfessEnabled(option === 'on')
      await sendButton(
        ctx,
        ctx.jid,
        'PENGATURAN MENFESS',
        [
          `╭─[ ⚙️ ${toSmallCaps('MENFESS SETTING')} ]`,
          `│ ⬡ ${toSmallCaps('cakupan')}: ${toSmallCaps('global')}`,
          `│ ⬡ ${toSmallCaps('status')}: ${enabled ? toSmallCaps('aktif') : toSmallCaps('nonaktif')}`,
          '╰─⬣'
        ].join('\n'),
        (button) => {
          button.addReply(
            enabled ? toBoldSans('nonaktifkan') : toBoldSans('aktifkan'),
            `${ctx.prefix}${ctx.cmd || 'menfesssetting'} ${enabled ? 'off' : 'on'}`
          )
          button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'menfesssetting'} help`)
        },
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal mengubah pengaturan menfess.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
