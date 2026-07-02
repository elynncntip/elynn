//---------------------[ PLUGIN: OWNER / GETLIBRARY ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { Button } from '../../lib/rich.js'
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

const plugin: PluginDef = {
  command: 'getlibrary', aliases: ['libraries', 'libinfo'], description: '𝗺𝗲𝗹𝗶𝗵𝗮𝘁 𝗱𝗲𝗽𝗲𝗻𝗱𝗲𝗻𝗰𝘆 𝗽𝗮𝗰𝗸𝗮𝗴𝗲.𝗷𝘀𝗼𝗻',
  emoji: '📚', category: 'owner', isOwner: true,
  async run(ctx: PluginCtx) {
    const { sock, jid, msg, args, reply, prefix } = ctx

    // Handle tap row: "lib:packagename"
    const rawText = args.join(' ').trim()
    if (rawText.startsWith('lib:')) {
      const pkgName = rawText.slice(4)
      const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies }
      const version = allDeps[pkgName]
      if (!version) {
        return await reply(sock, jid, `> ❌ ᴘᴀᴄᴋᴀɢᴇ \`${pkgName}\` ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ᴅɪ ᴘᴀᴄᴋᴀɢᴇ.ᴊꜱᴏɴ`, msg)
      }
      const type = pkg.dependencies?.[pkgName] ? 'dependency' : 'devDependency'
      const npmUrl = `https://www.npmjs.com/package/${pkgName}`
      return await reply(sock, jid,
        `📦 *${pkgName}*\n` +
        `╭─[ ✦ ɪɴꜰᴏ ]\n` +
        `│ ⬡ ᴠᴇʀꜱɪ : \`${version}\`\n` +
        `│ ⬡ ᴛɪᴘᴇ  : \`${type}\`\n` +
        `│ ⬡ ɴᴘᴍ   : ${npmUrl}\n` +
        `╰─⬣`, msg)
    }

    // Main list view
    const page = Math.max(1, Number.parseInt(args[0] || '1', 10) || 1)
    const pkg = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'))
    const rows = [
      ...Object.entries(pkg.dependencies || {}).map(([name, version]) => ({ name, version, type: 'dependency' })),
      ...Object.entries(pkg.devDependencies || {}).map(([name, version]) => ({ name, version, type: 'dev' }))
    ].sort((a, b) => a.name.localeCompare(b.name))

    const size = 18, total = Math.max(1, Math.ceil(rows.length / size)), current = Math.min(page, total)
    const slice = rows.slice((current - 1) * size, current * size)

    const btn = new Button(sock)
    btn.setTitle('📚 𝗣𝗥𝗢𝗝𝗘𝗖𝗧 𝗟𝗜𝗕𝗥𝗔𝗥𝗬')
      .setBody(`ᴘᴀᴄᴋᴀɢᴇ: *${pkg.name || '-'}* ᴠ${pkg.version || '-'}\nᴅᴇᴘᴇɴᴅᴇɴᴄʏ: ${rows.length} · ʜᴀʟᴀᴍᴀɴ ${current}/${total}`)
      .setFooter(ctx.config.botName)
      .addSelection('𝗗𝗮𝗳𝘁𝗮𝗿 𝗱𝗲𝗽𝗲𝗻𝗱𝗲𝗻𝗰𝘆')
      .makeSection('𝗣𝗔𝗖𝗞𝗔𝗚𝗘.𝗝𝗦𝗢𝗡', '𝗩𝗘𝗥𝗦𝗜')

    for (const row of slice) {
      btn.makeRow('', `📦 ${row.name}`, `${row.version} · ${row.type}`, `${prefix}libinfo lib:${row.name}`)
    }

    if (current > 1) btn.addReply('⬅️ 𝗦𝗲𝗯𝗲𝗹𝘂𝗺𝗻𝘆𝗮', `${prefix}getlibrary ${current - 1}`)
    if (current < total) btn.addReply('𝗕𝗲𝗿𝗶𝗸𝘂𝘁𝗻𝘆𝗮 ➡️', `${prefix}getlibrary ${current + 1}`)

    await btn.send(jid, { quoted: msg })
  }
}
export default plugin
