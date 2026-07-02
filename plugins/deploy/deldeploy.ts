//---------------------[ PLUGIN: DEPLOY / DELDEPLOY ] -----------------------\\
import type { PluginDef,PluginCtx } from '../../src/pluginTypes.ts'
import { getDeployment,deleteDeployment } from '../../database/deployTracker.js'
import { deleteRemoteDeployment } from '../../lib/deployService.js'
const plugin:PluginDef={command:'deldeploy',description:'Hapus project dari provider dan tracker',emoji:'🗑️',category:'deploy',isOwner:true,async run(ctx:PluginCtx){const q=ctx.text.trim();if(!q)return ctx.reply(ctx.sock,ctx.jid,`> Format: \`${ctx.prefix}deldeploy <id_atau_nama>\``,ctx.msg);const record=getDeployment(q);if(!record)throw new Error('Project tidak ditemukan');await deleteRemoteDeployment(record);deleteDeployment(q);await ctx.reply(ctx.sock,ctx.jid,`> ✅ Project *${record.projectName}* dihapus dari ${record.provider}.`,ctx.msg)}}
export default plugin
