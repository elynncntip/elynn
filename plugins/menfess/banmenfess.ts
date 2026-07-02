//---------------------[ PLUGIN: MENFESS / BANMENFESS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  banPrivateMenfessUser
} from '../../database/menfess.js'
import {
  baseDef,
  cleanText,
  errorText,
  isHelpRequest,
  rejectIfCoolingDown,
  resolveNumberTarget,
  sendButton,
  sendTutorial,
  toBoldSans,
  toSmallCaps
} from './_shared.ts'

const plugin: PluginDef = baseDef({
  command: 'banmenfess',
  aliases: ['banfess'],
  description: toBoldSans('blokir nomor dari sistem menfess global'),
  emoji: '🚫',
  isPrivate: true,
  isOwner: true,
  cooldown: 2_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL BAN MENFESS',
      description: 'blokir nomor agar tidak dapat mengirim atau membalas menfess',
      format: `${ctx.prefix}${ctx.cmd || 'banmenfess'} <nomor>`,
      example: `${ctx.prefix}${ctx.cmd || 'banmenfess'} 6281234567890`,
      notes: [
        'command ini hanya dapat digunakan owner melalui private chat',
        'target wajib ditulis menggunakan nomor whatsapp'
      ]
    })

    try {
      if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:ban', 2_000)) return

      const { target, targetNumber } = await resolveNumberTarget(ctx)
      if (!target || !targetNumber) return tutorial()
      banPrivateMenfessUser(target)

      await sendButton(
        ctx,
        ctx.jid,
        'BLOKIR MENFESS',
        [
          `╭─[ 🚫 ${toSmallCaps('AKSES DIBLOKIR')} ]`,
          `│ ⬡ ${toSmallCaps('target')}: \`${targetNumber}\``,
          `│ ⬡ ${toSmallCaps('status')}: ${toSmallCaps('tidak dapat memakai fitur menfess')}`,
          '╰─⬣'
        ].join('\n'),
        (button) => {
          button.addReply(toBoldSans('cabut blokir'), `${ctx.prefix}unbanmenfess ${targetNumber}`)
          button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'banmenfess'} help`)
        },
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal memblokir target.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
