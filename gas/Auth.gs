const SESSION_TTL_ = 7200000;
function hash_(s){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8)).replace(/=+$/,'');}
function locked_(fn){const l=LockService.getScriptLock();l.waitLock(15000);try{return fn();}finally{l.releaseLock();}}
// R4.4 diagnostic logging: fixed codes only; never include credentials, token, API URL, raw error or student work.
function diagRef_(v){return typeof v==='string'&&/^[A-Z0-9]{12}$/.test(v)?v:'';}
function diagChoice_(v,choices){return choices.includes(v)?v:'UNKNOWN';}
function diagLog_(event,code,ref,details,sheet){
 const row={version:'R5.2',time:new Date().toISOString(),event,code,ref:diagRef_(ref),...(details||{})};
 try{console.log(JSON.stringify(row));}catch(_){}
 // Execution / Cloud Logging only: never touch a spreadsheet in login.

}
function diagFailure_(event,e,ref,started,task){
 const msg=e&&typeof e.message==='string'?e.message:'';
 const known=['SESSION_SERVICE_ERROR','SESSION_EXPIRED','DATABASE_NOT_CONFIGURED','INVALID_DATA','PAYLOAD_TOO_LARGE','INVALID_DRAFT','DRAFT_SCHEMA','STORAGE_NOT_CONFIGURED','STORAGE_POINTER','STORAGE_INTEGRITY','STORAGE_SCHEMA','ROSTER_NOT_CONFIGURED','ROSTER_DUPLICATE','CLASS_SCHEMA','DUPLICATE_INDEX','MIGRATION_NOT_READY'];
 const code=known.includes(msg)?msg:/lock.*(timeout|timed out|wait)|timed out.*lock/i.test(msg)?'LOCK_TIMEOUT':'SERVICE_ERROR';
 diagLog_(event,code,ref,{elapsedMs:Date.now()-started,task:diagChoice_(task,['observe','practice','geometry','motifs','color'])},true);
}
function login(username,pin,diagnosticId,context){
 const started=Date.now(),ref=diagRef_(diagnosticId)||Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase();
 const ctx=context&&typeof context==='object'?context:{};
 const details={nav:diagChoice_(ctx.nav,['navigate','reload','back_forward','prerender']),previous:diagChoice_(ctx.previous,['NONE','LOCAL_EXPIRY_SAVE','SERVER_EXPIRY_SAVE','LOCAL_EXPIRY_SUBMIT','SERVER_EXPIRY_SUBMIT','LOGIN_RPC_FAILED','LOGIN_REJECTED','WORKSPACE']),previousRef:diagRef_(ctx.previousRef),task:diagChoice_(ctx.task,['observe','practice','geometry','motifs','color'])};
 let stage='INPUT',lockStarted=0;
 function finish(code,result,write=true){diagLog_('LOGIN',code,ref,{...details,elapsedMs:Date.now()-started},write);return {...result,diagnosticId:ref,diagnosticCode:code};}
 function fail(code,message,write=true){return finish(code,{ok:false,message},write);}
 diagLog_('LOGIN','START',ref,details,false);
 const u=typeof username==='string'?username.trim():'',p=typeof pin==='string'?pin.trim():'';
 if(!/^[A-Za-z0-9@._+\-]{1,128}$/.test(u)||!/^\d{1,16}$/.test(p))return fail('INPUT_FORMAT','請輸入帳戶及 OTP PIN。',false);
 let allowed;
 try{
  stage='ATTEMPT_LOCK';lockStarted=Date.now();
  allowed=locked_(()=>{details.lockMs=Date.now()-lockStarted;stage='ATTEMPT_CACHE';const c=CacheService.getScriptCache(),k='attempt:'+hash_(u.toLowerCase()),n=Number(c.get(k)||0),g=Number(c.get('authTotal')||0);if(n>=8)return 'RATE_ACCOUNT';if(g>=200)return 'RATE_GLOBAL';c.put(k,String(n+1),300);c.put('authTotal',String(g+1),60);return 'OK';});
 }catch(_){if(stage==='ATTEMPT_LOCK')details.lockMs=Date.now()-lockStarted;return fail(stage+'_ERROR','登入服務暫時無法使用，請稍後再試。');}
 if(allowed!=='OK')return fail(allowed,'登入嘗試過多，請稍後再試。');
 let res;
 try{res=UrlFetchApp.fetch('https://api.liping.edu.hk/otp/api/validate?u='+encodeURIComponent(u)+'&p='+encodeURIComponent(p),{method:'get',muteHttpExceptions:true,followRedirects:false,validateHttpsCertificates:true});details.httpStatus=res.getResponseCode();}catch(_){return fail('OTP_FETCH_ERROR','學校驗證服務暫時無法使用。');}
 if(details.httpStatus!==200)return fail('OTP_HTTP_ERROR','學校驗證服務暫時無法使用。');
 let body;try{body=JSON.parse(res.getContentText());}catch(_){return fail('OTP_BAD_RESPONSE','學校驗證服務暫時無法使用。');}
 if(!body||typeof body!=='object'||typeof body.valid!=='boolean')return fail('OTP_BAD_RESPONSE','學校驗證服務暫時無法使用。');
 if(body.valid!==true)return fail('OTP_REJECTED','帳戶或 OTP PIN 無效。');
 try{
  stage='SESSION_WRITE';
  // A unique token has its own property; no global sheet or lock for session creation.
  const props=PropertiesService.getScriptProperties(),now=Date.now(),token=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,''),expires=now+SESSION_TTL_;
  props.setProperty('session:'+hash_(token),JSON.stringify({username:u,expires,diagnosticId:ref}));
  return finish('OK',{ok:true,token,username:u,expires});
 }catch(_){return fail(stage+'_ERROR','登入服務暫時無法使用，請稍後再試。');}
}
function requireSession_(token,ref){
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/i.test(token)){diagLog_('SESSION','INVALID_TOKEN',ref,{},false);throw new Error('SESSION_EXPIRED');}
 const props=PropertiesService.getScriptProperties(),k='session:'+hash_(token);
 let s,code='MISSING';try{const raw=props.getProperty(k);if(raw){try{s=JSON.parse(raw);code='INVALID_RECORD';}catch(_){code='INVALID_RECORD';}}}catch(_){diagLog_('SESSION','READ_ERROR',ref,{},false);throw Error('SESSION_SERVICE_ERROR');}
 if(!s||typeof s.username!=='string'||!Number.isFinite(s.expires)||Date.now()>=s.expires){
  if(s&&typeof s.username==='string'&&Number.isFinite(s.expires)&&Date.now()>=s.expires)code='EXPIRED';
  diagLog_('SESSION',code,(s&&s.diagnosticId)||ref,{},false);try{props.deleteProperty(k);}catch(_){}throw new Error('SESSION_EXPIRED');
 }
 return s;
}
function logout(token){if(typeof token==='string'&&/^[a-f0-9]{64}$/i.test(token))PropertiesService.getScriptProperties().deleteProperty('session:'+hash_(token));return {ok:true};}

// Run as private time-driven maintenance (not a student RPC).
function cleanupSessions51_(){const p=PropertiesService.getScriptProperties(),all=p.getProperties(),now=Date.now();for(const k of Object.keys(all))if(k.startsWith('session:')){try{if(JSON.parse(all[k]).expires<=now)p.deleteProperty(k);}catch(_){p.deleteProperty(k);}}}
