import fs from 'node:fs';
import path from 'node:path';
import { handleMessage } from './messages.js';
import { sendText, sendMediaMessage, uploadMedia, downloadMedia } from '../services/meta/metaClient.js';
import { sendGroupText, sendGroupMedia, approveJoinRequests, groupApiEnabled, getGroupInfo } from '../services/meta/groupClient.js';
import { moderationDecision, shouldWarnForAction, warnUser, groupRules, aiModerationCheck } from '../services/moderation/guardianService.js';
import { getGroupSettings } from '../services/moderation/moderationService.js';
import { getUser } from '../services/registration/registrationService.js';
import { getActiveBrandImage, activateBrandImage } from '../services/branding/brandingService.js';
import { defaults } from '../../config/defaults.js';
import { recordWelcome, welcomeMessages } from '../services/welcome/welcomeService.js';
import { recordJoin, recordLeave, syncGroupInfo, groupStats } from '../services/community/groupStatsService.js';

function groupIdOf(message,value){return message?.group_id||message?.groupId||message?.context?.group_id||value?.group_id||value?.groupId||null;}
function mediaTypeOf(message){return ['image','video','audio','document','sticker'].includes(message?.type)?message.type:null;}
function messageTextOf(message){if(message?.type==='text')return message.text?.body||'';return message?.[message?.type]?.caption||'';}
function mentionsOf(message){return message?.context?.mentioned_participants||message?.mentions||message?.context?.mentions||[];}
function isViewOnce(message){const m=message?.[message?.type];return Boolean(m?.view_once||m?.viewOnce||message?.view_once||message?.viewOnce);}
function adminIdsFrom(value,message){const admins=value?.admins||value?.group?.admins||message?.admins||[];return admins.map(x=>typeof x==='string'?x:x.wa_id||x.id||x.user).filter(Boolean);}
function participantId(x){return typeof x==='string'?x:x?.wa_id||x?.id||x?.user||x?.phone||null;}
function participantName(x){return typeof x==='object'?(x.name||x.display_name||x.profile?.name||null):null;}

let cachedBrandMediaId=null;
async function brandMediaId(){
  const active=getActiveBrandImage();
  if(active.mediaId)return active.mediaId;
  if(cachedBrandMediaId)return cachedBrandMediaId;
  const file=path.resolve(active.path);
  if(!fs.existsSync(file))throw new Error('BRANDING_IMAGE_UNAVAILABLE');
  const uploaded=await uploadMedia(fs.readFileSync(file),'image/png','thanxie-brand.png');
  cachedBrandMediaId=uploaded.id;
  activateBrandImage({mediaId:uploaded.id,updatedBy:'system-default'});
  return uploaded.id;
}

async function sendBranded({to,groupId,text,mentions=[],replyTo=null}){
  try{
    const mediaId=await brandMediaId();
    if(groupId)return sendMediaMessage(groupId,{type:'image',mediaId,caption:text,group:true,mentions,replyTo});
    return sendMediaMessage(to,{type:'image',mediaId,caption:text,group:false,mentions,replyTo});
  }catch(error){
    console.error({message:'BRANDING_IMAGE_UNAVAILABLE',error:error.message});
    if(groupId && groupApiEnabled())return sendGroupText(groupId,text,mentions);
    return sendText(to,text,{mentions,replyTo});
  }
}

async function sendOutput({to,groupId,response}){
  if(!response?.handled)return;
  await sendBranded({to,groupId,text:response.text||'THANXIE AI',mentions:response.mentions||[]});
  if(response.mediaOutput){
    const uploaded=await uploadMedia(response.mediaOutput.buffer,response.mediaOutput.mimeType,'thanxie-output');
    if(groupId && groupApiEnabled())await sendGroupMedia(groupId,{type:response.mediaOutput.type,mediaId:uploaded.id,caption:response.mediaOutput.caption||null});
    else await sendMediaMessage(to,{type:response.mediaOutput.type,mediaId:uploaded.id,caption:response.mediaOutput.caption||null});
  }
}

async function processModeration({message,groupId,name}){
  if(!groupId)return false;
  const decision=moderationDecision({groupId,text:messageTextOf(message),mediaType:mediaTypeOf(message),mentions:mentionsOf(message),isViewOnce:isViewOnce(message)});
  if(!decision.actions.length)return false;
  for(const action of decision.actions){
    if(!shouldWarnForAction(action))continue;
    const count=warnUser({groupId,userId:message.from,reason:action,messageId:message.id||null});
    const userTag=`@${name||message.from}`;
    const reason=action==='link'?'Links are not allowed in this group.':action==='badword'?'Bad, abusive, hateful, sexual or prohibited language is not allowed.':`This content is restricted by the ${action} protection rule.`;
    const text=`╭─── 🛡️ THANXIE MODERATION ───╮\n\n${userTag}\n⚠️ ${reason}\n\nWarning #${count}\n\n📜 GROUP RULES\n${groupRules(groupId)}\n\nPlease follow the rules.\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
    await sendBranded({to:message.from,groupId,text,mentions:[message.from]});
  }
  return true;
}

function joinRequestIds(value){
  const candidates=value?.join_requests||value?.requested_participants||value?.participants||[];
  return candidates.map(x=>typeof x==='string'?x:x?.join_request_id||x?.id||x?.request_id).filter(Boolean);
}

async function refreshGroup(groupId){
  if(!groupId||!groupApiEnabled())return null;
  try{const info=await getGroupInfo(groupId);const stats=syncGroupInfo(groupId,info);return {info,stats};}catch(error){console.error({message:'GROUP_INFO_SYNC_FAILED',error:error.message});return null;}
}

async function processParticipantEvent(change){
  const value=change?.value||{};
  const field=change?.field||'';
  if(field!=='group_participants_update' && !value?.participants && !value?.added_participants && !value?.removed_participants && !value?.join_requests)return [];
  const groupId=value.group_id||value.groupId||value.group?.id;
  if(!groupId)return [];
  const type=value.event||value.type||value.group_request_type||value.GROUP_REQUEST_TYPE||'';
  const admins=value.admins||value.group?.admins||[];
  const results=[];

  if(type.includes('join_request') || value.join_requests){
    const settings=getGroupSettings(groupId);
    if(settings.autoapprove && groupApiEnabled() && process.env.META_GROUP_JOIN_APPROVAL_ENABLED==='true'){
      const ids=joinRequestIds(value);
      if(ids.length){try{await approveJoinRequests(groupId,ids);}catch(error){console.error({message:'AUTOAPPROVE_FAILED',error:error.message});}}
    }
  }

  const added=value.added_participants||value.addedParticipants||((type.includes('join')||type==='group_participant_added')?value.participants:[])||[];
  const removed=value.removed_participants||value.removedParticipants||((type.includes('leave')||type.includes('remove')||type==='group_participant_removed')?value.participants:[])||[];
  const snapshot=await refreshGroup(groupId);
  const info=snapshot?.info||null;
  const count=snapshot?.stats?.total_members||info?.total_participant_count||null;
  const apiAdmins=(info?.participants||[]).filter(p=>p.is_admin||p.admin);
  const resolvedAdmins=apiAdmins.length?apiAdmins:admins;

  for(const p of added){
    const userId=participantId(p);if(!userId)continue;
    const displayName=participantName(p);
    const msgs=welcomeMessages({groupId,userId,displayName,admins:resolvedAdmins,description:info?.description||null,totalMembers:count});
    for(const text of msgs){await sendBranded({to:groupId,groupId,text,mentions:[userId,...adminIdsFrom({admins},{} )]});}
    const stats=recordJoin(groupId,userId,count);
    const statText=`╭─── 📊 THANXIE GROUP STATS ───╮\n\n👋 New member: @${displayName||userId}\n👥 Total members: ${stats.total_members}\n📈 Joined: ${stats.joined_count}\n📉 Left: ${stats.left_count}\n\nUse .help to see all commands.\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
    await sendBranded({to:groupId,groupId,text:statText,mentions:[userId]});
    recordWelcome(groupId,userId);results.push({groupId,userId,type:'join'});
  }
  for(const p of removed){
    const userId=participantId(p);if(!userId)continue;
    const stats=recordLeave(groupId,userId,count);
    const farewell=`╭─── THANXIE AI • FAREWELL ───╮\n\n👋 Goodbye @${participantName(p)||userId}!\n\nWe appreciate the time you spent with the community.\nWe wish you well on your next journey. ❤️\n\n📊 MEMBERSHIP UPDATE\n👥 Members remaining: ${stats.total_members}\n📉 Total members left: ${stats.left_count}\n📈 Total joined: ${stats.joined_count}\n\nSee you later! 👋\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯`;
    await sendBranded({to:groupId,groupId,text:farewell,mentions:[userId]});results.push({groupId,userId,type:'leave'});
  }
  return results;
}

export async function processWebhook(payload){
  const results=[];
  for(const entry of payload?.entry||[]){
    for(const change of entry.changes||[]){
      const value=change.value||{};
      try{results.push(...await processParticipantEvent(change));}catch(error){console.error({message:'PARTICIPANT_EVENT_FAILED',error:error.message});}
      for(const message of value.messages||[]){
        const contact=(value.contacts||[]).find(c=>c.wa_id===message.from);
        const text=messageTextOf(message);const groupId=groupIdOf(message,value);const admins=adminIdsFrom(value,message);const isAdmin=admins.includes(message.from)||message.from===defaults.ownerWhatsAppId;
        let media=null;
        if(mediaTypeOf(message)){const obj=message[message.type];if(obj?.id){try{const downloaded=await downloadMedia(obj.id);media={mediaId:obj.id,buffer:downloaded.buffer,contentType:downloaded.contentType,type:message.type,viewOnce:isViewOnce(message)};}catch(error){console.error({message:'MEDIA_DOWNLOAD_FAILED',error:error.message});}}}
        if(groupId){ const aiMod=await aiModerationCheck({text, imageBuffer:media?.type==='image'?media.buffer:null, imageMime:media?.contentType||'image/jpeg'}); if(aiMod.flagged){ const count=warnUser({groupId,userId:message.from,reason:'ai-moderation',messageId:message.id||null}); const textCard=`╭─── 🛡️ THANXIE SAFETY ───╮\n\n@${contact?.profile?.name||message.from}\n⚠️ This content was flagged by the configured safety filter.\n\nWarning #${count}\n\n📜 GROUP RULES\n${groupRules(groupId)}\n╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯`; await sendBranded({to:message.from,groupId,text:textCard,mentions:[message.from]}); continue; } }
        const moderated=await processModeration({message,groupId,name:contact?.profile?.name});if(moderated)continue;
        const response=await handleMessage({from:message.from,name:contact?.profile?.name,text,groupId,media,isAdmin});
        if(response?.handled){await sendOutput({to:message.from,groupId,response});results.push({to:groupId||message.from,ok:true});}
      }
    }
  }
  return results;
}
