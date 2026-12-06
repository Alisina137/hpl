import {notificationFeed,pushEnabled,pushPayload,unseenKeys} from './mobile-notifications.mjs';
const parse=v=>{try{const a=JSON.parse(v);return Array.isArray(a)?a:[]}catch{return []}};
async function expoRequest(path,body,fetcher=fetch){const r=await fetcher('https://exp.host/--/api/v2/push/'+path,{method:'POST',headers:{Authorization:'Bearer '+process.env.HPL_EXPO_ACCESS_TOKEN,Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Expo push service unavailable');return r.json()}
export async function sendPush(token,locale,fetcher=fetch){const result=await expoRequest('send',[pushPayload(token,locale)],fetcher);return result.data?.[0]||null}
export async function pushCycle(db,{lockAccounts=async()=>{},now=Date.now(),fetcher=fetch}={}){
 if(!pushEnabled())return {accepted:0,failures:0,receiptFailures:0,invalidDevices:0};
 const stats={accepted:0,failures:0,receiptFailures:0,invalidDevices:0};
 // No sensitive record IDs, names or credentials in external push payloads.
 const devices=await db.prepare('SELECT d.*,u.id,u.role,u.module,u.locale FROM mobile_push_devices d JOIN sessions s ON s.token_hash=d.session_hash JOIN users u ON u.id=s.user_id WHERE s.expires_at>? AND u.active=1 AND u.must_change_password=0 ORDER BY d.checked_at ASC,d.push_token ASC LIMIT 50').all(now);
 for(const device of devices){
  try{
   if(device.ticket_id&&now-Number(device.ticket_at)>=15*60000){const receipt=(await expoRequest('getReceipts',{ids:[device.ticket_id]},fetcher)).data?.[device.ticket_id];if(receipt?.details?.error==='DeviceNotRegistered'){await db.prepare('DELETE FROM mobile_push_devices WHERE push_token=? AND session_hash=? AND ticket_id=?').run(device.push_token,device.session_hash,device.ticket_id);stats.invalidDevices++;continue}if(receipt?.status==='error')stats.receiptFailures++;if(!receipt&&now-Number(device.ticket_at)>24*3600000)stats.receiptFailures++;if(receipt||now-Number(device.ticket_at)>24*3600000)await db.prepare('UPDATE mobile_push_devices SET ticket_id=NULL,ticket_at=NULL WHERE push_token=? AND session_hash=? AND ticket_id=?').run(device.push_token,device.session_hash,device.ticket_id)}
   const claim=await db.transaction(async()=>{await lockAccounts();const current=await db.prepare('SELECT d.*,u.id,u.role,u.module,u.locale FROM mobile_push_devices d JOIN sessions s ON s.token_hash=d.session_hash JOIN users u ON u.id=s.user_id WHERE d.push_token=? AND d.session_hash=? AND s.expires_at>? AND u.active=1 AND u.must_change_password=0').get(device.push_token,device.session_hash,Date.now());if(!current||now-Number(current.checked_at)<60000)return null;
    const feed=await notificationFeed(db,current,now),seen=parse(current.seen_keys),newKeys=unseenKeys(feed.items,seen);
    // Keep a pending receipt until checked; otherwise claim keys before sending to prevent duplicate alerts.
    const canSend=!current.ticket_id&&newKeys.length>0;
    const next=canSend||!newKeys.length?[...new Set([...feed.items.map(n=>n.key),...seen])].slice(0,300):seen;
    await db.prepare('UPDATE mobile_push_devices SET seen_keys=?,checked_at=? WHERE push_token=? AND session_hash=?').run(JSON.stringify(next),now,current.push_token,current.session_hash);
    return canSend?current:null;
   });
   if(!claim)continue;
   const still=await db.prepare('SELECT d.push_token FROM mobile_push_devices d JOIN sessions s ON s.token_hash=d.session_hash JOIN users u ON u.id=s.user_id WHERE d.push_token=? AND d.session_hash=? AND s.expires_at>? AND u.active=1 AND u.must_change_password=0').get(claim.push_token,claim.session_hash,Date.now());if(!still)continue;
   const ticket=await sendPush(claim.push_token,claim.locale,fetcher);
   if(ticket?.details?.error==='DeviceNotRegistered'){await db.prepare('DELETE FROM mobile_push_devices WHERE push_token=? AND session_hash=?').run(claim.push_token,claim.session_hash);stats.invalidDevices++}
   else if(ticket?.status==='ok'&&typeof ticket.id==='string'){stats.accepted++;await db.prepare('UPDATE mobile_push_devices SET ticket_id=?,ticket_at=? WHERE push_token=? AND session_hash=?').run(ticket.id,now,claim.push_token,claim.session_hash)}else stats.failures++;
  }catch{stats.failures++;/* Rotate failed devices to avoid repeatedly starving other registrations. Never change seen keys or replay an uncertain send. */try{await db.prepare('UPDATE mobile_push_devices SET checked_at=? WHERE push_token=? AND session_hash=? AND checked_at<?').run(now,device.push_token,device.session_hash,now)}catch{} }
 }
 return stats;
}
export function startPushWorker(db,lockAccounts,monitoring){
 const state=monitoring?.push;if(state)state.enabled=pushEnabled();
 if(!pushEnabled())return;
 let task=null,stopped=false;
 const tick=()=>{
  if(stopped||task)return;
  if(state){state.running=true;state.lastStartedAt=Date.now()}
  task=pushCycle(db,{lockAccounts}).then(stats=>{if(state){state.cycles++;state.deviceFailures+=stats.failures;state.accepted+=stats.accepted;state.receiptFailures+=stats.receiptFailures;state.invalidDevices+=stats.invalidDevices}if(stats.failures||stats.receiptFailures||stats.invalidDevices)monitoring?.event('push_device_outcomes',{failures:stats.failures,receiptFailures:stats.receiptFailures,invalidDevices:stats.invalidDevices})}).catch(()=>{if(state){state.cycles++;state.failedCycles++}monitoring?.event('push_cycle_failed');console.warn('FieldOps push worker failed')}).finally(()=>{if(state){state.running=false;state.lastFinishedAt=Date.now()}task=null});
 };
 const timer=setInterval(tick,120000);timer.unref?.();
 return {stop(){stopped=true;clearInterval(timer);return task||Promise.resolve()}};
}
