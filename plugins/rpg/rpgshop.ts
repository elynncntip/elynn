//---------------------[ PLUGIN: RPG / RPGSHOP ] -----------------------\\

import type { PluginDef, PluginCtx } from '../../src/pluginTypes.ts'
import { Carousel, Button } from '../../lib/rich.js'
import { rpgMedia } from '../../settings/settings-rpg.js'
const CATS=[{title:'𝗖𝗼𝗻𝘀𝘂𝗺𝗮𝗯𝗹𝗲',body:'ᴘᴏᴛɪᴏɴ, ᴇʟɪxɪʀ, ᴅᴀɴ ɪᴛᴇᴍ ᴘᴇᴍᴜʟɪʜᴀɴ.',img:rpgMedia.shopConsumableImage,cmd:'store consumable'},{title:'𝗘𝗾𝘂𝗶𝗽𝗺𝗲𝗻𝘁',body:'ꜱᴇɴᴊᴀᴛᴀ, ᴀʀᴍᴏʀ, ᴅᴀɴ ᴀᴋꜱᴇꜱᴏʀɪ.',img:rpgMedia.shopEquipmentImage,cmd:'store equipment'},{title:'𝗠𝗮𝗿𝗸𝗲𝘁 𝗣𝗹𝗮𝘆𝗲𝗿',body:'ᴀᴜᴄᴛɪᴏɴ ᴅᴀɴ ᴛʀᴀᴅᴇ ᴀɴᴛᴀʀ ᴘᴇᴍᴀɪɴ.',img:rpgMedia.shopMarketImage,cmd:'auction'}]
const plugin:PluginDef={command:'rpgshop',aliases:['shoprpg'],description:'𝗽𝘂𝘀𝗮𝘁 𝘁𝗼𝗸𝗼 𝗱𝗮𝗻 𝗽𝗲𝗿𝗱𝗮𝗴𝗮𝗻𝗴𝗮𝗻 𝗥𝗣𝗚',emoji:'🏪',category:'rpg',requiresRpgEnabled:true,async run(ctx:PluginCtx){const carousel=new Carousel(ctx.sock);carousel.setBody('🏪 ʀᴘɢ ᴍᴀʀᴋᴇᴛ ᴄᴇɴᴛᴇʀ').setFooter('ɢᴇꜱᴇʀ ᴋᴀᴛᴇɢᴏʀɪ ʟᴀʟᴜ ᴘɪʟɪʜ ᴀᴋꜱɪ');for(const c of CATS){const card=new Button(ctx.sock);card.setTitle(c.title).setBody(c.body).setFooter(ctx.config.botName).setImage(c.img).addReply('𝗕𝘂𝗸𝗮',`${ctx.prefix}${c.cmd}`);carousel.addCard(await card.toCard())}await carousel.send(ctx.jid,{quoted:ctx.msg})}}
export default plugin
