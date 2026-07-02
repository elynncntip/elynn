import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'

const plugin: PluginDef = {
  command: 'automessagedemo',
  description: 'listener demo lama yang sudah dinonaktifkan',
  category: 'tools',
  hidden: true,
  isOwner: true,

  async run(ctx: PluginCtx) {
    await ctx.reply(
      ctx.sock,
      ctx.jid,
      'Listener demo auto-react sticker sudah dinonaktifkan. Gunakan .autoreactstc untuk mengatur fitur resmi.',
      ctx.msg
    )
  }
}

export default plugin
