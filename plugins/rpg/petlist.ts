//---------------------[ PLUGIN: RPG / PETLIST ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Carousel, Button } from '../../lib/rich.js'
import { rpgMedia } from '../../settings/settings-rpg.js'
const IMAGES:any={slime:rpgMedia.petSlimeImage,fox:rpgMedia.petFoxImage,gryphon:rpgMedia.petGryphonImage}
const plugin:PluginDef={command:'petlist',aliases:['pets'],description:'𝗺𝗲𝗻𝗮𝗺𝗽𝗶𝗹𝗸𝗮𝗻 𝗸𝗼𝗹𝗲𝗸𝘀𝗶 𝗽𝗲𝘁 𝗱𝗮𝗹𝗮𝗺 𝗸𝗮𝗿𝘁𝘂',emoji:'🐶',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const jid=await ctx.normalizeLid(ctx.sender),u=await ctx.getUser(jid),pets=(u.pets||[]).slice(0,10);if(!pets.length)return ctx.reply(ctx.sock,ctx.jid,`> 🐾 ʙᴇʟᴜᴍ ᴘᴜɴʏᴀ ᴘᴇᴛ. ɢᴜɴᴀᴋᴀɴ \`${ctx.prefix}tame\`.`,ctx.msg);const carousel=new Carousel(ctx.sock);carousel.setBody(`🐾 ᴘᴇᴛ ᴄᴏʟʟᴇᴄᴛɪᴏɴ · ${pets.length} ᴘᴇᴛ`).setFooter('ɢᴇꜱᴇʀ ᴜɴᴛᴜᴋ ᴍᴇᴍɪʟɪʜ ᴘᴇᴛ');for(const p of pets){const card=new Button(ctx.sock);card.setTitle(`${p.name}${u.activePet===p.id?' · 𝗔𝗖𝗧𝗜𝗩𝗘':''}`).setBody(`${p.rarity} · ʟᴠ.${p.level||1}\nᴘᴏᴡᴇʀ ${p.power||0} · ʜᴜɴɢᴇʀ ${p.hunger??100}%\nɪᴅ ${p.id}`).setFooter(p.evolved?'ᴇᴠᴏʟᴠᴇᴅ':'ʙᴀꜱᴇ').setImage(IMAGES[p.species]||IMAGES.slime).addReply('✨ 𝗦𝘂𝗺𝗺𝗼𝗻',`${ctx.prefix}summonpet ${p.id}`).addReply('🍖 𝗙𝗲𝗲𝗱',`${ctx.prefix}feedpet ${p.id}`);carousel.addCard(await card.toCard())}await carousel.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
