import { db, now } from '../../database/db.js';
import { groupRules } from '../moderation/guardianService.js';

export function recordWelcome(groupId,userId){db.prepare('INSERT OR IGNORE INTO welcome_events(group_id,user_whatsapp_id,created_at) VALUES(?,?,?)').run(groupId,userId,now());}
export function welcomeMessages({groupId,userId,displayName,admins=[],description=null,totalMembers=null}){
  const mention=`@${displayName||userId}`;
  const adminNames=admins.map(a=>typeof a==='string'?`@${a}`:`@${a.name||a.wa_id||a.id}`).join(' ') || '👑 Group admins';
  const descriptionLine=description?`\n\n📝 GROUP DESCRIPTION\n${description}`:'';
  const countLine=totalMembers!=null?`\n👥 Members now: ${totalMembers}`:'';
  return [
    `╭─── ❤️ THANXIE AI • WELCOME ───╮\n\n👋 Welcome ${mention}!\n\n🤖 You have joined the THANXIE AI community.${countLine}${descriptionLine}\n\n📜 GROUP RULES\n${groupRules(groupId)}\n\nPlease read the rules and keep the community respectful.\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯`,
    `╭─── 👑 THANXIE AI • INTRODUCTION ───╮\n\n${mention} has joined the community! 🎉\n\n👑 ADMINS\n${adminNames}\n\nPlease introduce yourself:\n• Name / nickname\n• Where you're from (optional)\n• What you enjoy\n• What you hope to get from the community\n\n❤️ Welcome to the THANXIE family!${countLine}\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯`
  ];
}
