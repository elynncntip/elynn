//---------------------[ PLUGIN: MENFESS / UNBANMENFESS ] -----------------------\\

import type { PluginDef } from '../../src/pluginTypes.ts'
import {
  unbanPrivateMenfessUser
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
  command: 'unbanmenfess',
  aliases: ['unbanfess'],
  description: toBoldSans('cabut blokir nomor dari sistem menfess'),
  emoji: '✅',
  isPrivate: true,
  isOwner: true,
  cooldown: 2_000,

  async run(ctx) {
    const tutorial = () => sendTutorial(ctx, {
      title: 'TUTORIAL UNBAN MENFESS',
      description: 'pulihkan akses menfess untuk nomor yang pernah diblokir',
      format: `${ctx.prefix}${ctx.cmd || 'unbanmenfess'} <nomor>`,
      example: `${ctx.prefix}${ctx.cmd || 'unbanmenfess'} 6281234567890`,
      notes: [
        'command ini hanya dapat digunakan owner melalui private chat',
        'target wajib ditulis menggunakan nomor whatsapp'
      ]
    })

    try {
      if (!cleanText(ctx.text) || isHelpRequest(ctx)) return tutorial()
      if (await rejectIfCoolingDown(ctx, 'private:unban', 2_000)) return

      const { target, targetNumber } = await resolveNumberTarget(ctx)
      if (!target || !targetNumber) return tutorial()
      unbanPrivateMenfessUser(target)

      await sendButton(
        ctx,
        ctx.jid,
        'UNBAN MENFESS',
        [
          `╭─[ ✅ ${toSmallCaps('AKSES DIPULIHKAN')} ]`,
          `│ ⬡ ${toSmallCaps('target')}: \`${targetNumber}\``,
          `│ ⬡ ${toSmallCaps('status')}: ${toSmallCaps('dapat memakai fitur menfess kembali')}`,
          '╰─⬣'
        ].join('\n'),
        (button) => button.addReply(toBoldSans('tutorial'), `${ctx.prefix}${ctx.cmd || 'unbanmenfess'} help`),
        ctx.msg
      )
    } catch (error: any) {
      return ctx.reply(
        ctx.sock,
        ctx.jid,
        `${errorText('gagal membuka blokir target.')}\n\`\`\`\n${error?.message || error}\n\`\`\``,
        ctx.msg
      )
    }
  }
})

export default plugin
