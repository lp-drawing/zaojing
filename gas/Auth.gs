const SESSION_TTL_ = 7200000;
function hash_(s){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s,Utilities.Charset.UTF_8)).replace(/=+$/,'');}
function locked_(fn){const l=LockService.getScriptLock();l.waitLock(15000);try{return fn();}finally{l.releaseLock();}}
function login(username,pin){
 const u=typeof username==='string'?username.trim():'',p=typeof pin==='string'?pin.trim():'';
 if(!/^[A-Za-z0-9@._+\-]{1,128}$/.test(u)||!/^\d{1,16}$/.test(p))return {ok:false,message:'請輸入帳戶及 OTP PIN。'};
 const allowed=locked_(()=>{const c=CacheService.getScriptCache(),k='attempt:'+hash_(u.toLowerCase()),n=Number(c.get(k)||0),g=Number(c.get('authTotal')||0);if(n>=8||g>=200)return false;c.put(k,String(n+1),300);c.put('authTotal',String(g+1),60);return true;});
 if(!allowed)return {ok:false,message:'登入嘗試過多，請稍後再試。'};
 try{const res=UrlFetchApp.fetch('https://api.liping.edu.hk/otp/api/validate?u='+encodeURIComponent(u)+'&p='+encodeURIComponent(p),{method:'get',muteHttpExceptions:true,followRedirects:false,validateHttpsCertificates:true});if(res.getResponseCode()!==200)return {ok:false,message:'學校驗證服務暫時無法使用。'};if(JSON.parse(res.getContentText()).valid!==true)return {ok:false,message:'帳戶或 OTP PIN 無效。'};}catch(_){return {ok:false,message:'學校驗證服務暫時無法使用。'};}
 return locked_(()=>{const props=PropertiesService.getScriptProperties(),now=Date.now(),all=props.getProperties();Object.keys(all).filter(k=>k.startsWith('session:')).forEach(k=>{try{if(JSON.parse(all[k]).expires<=now)props.deleteProperty(k);}catch(_){props.deleteProperty(k);}});const token=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,''),expires=now+SESSION_TTL_;props.setProperty('session:'+hash_(token),JSON.stringify({username:u,expires}));return {ok:true,token,username:u,expires};});
}
function requireSession_(token){if(typeof token!=='string'||!/^[a-f0-9]{64}$/i.test(token))throw new Error('SESSION_EXPIRED');const props=PropertiesService.getScriptProperties(),k='session:'+hash_(token);let s;try{s=JSON.parse(props.getProperty(k)||'null');}catch(_){}if(!s||typeof s.username!=='string'||!Number.isFinite(s.expires)||Date.now()>=s.expires){props.deleteProperty(k);throw new Error('SESSION_EXPIRED');}return s;}
function logout(token){if(typeof token==='string'&&/^[a-f0-9]{64}$/i.test(token))locked_(()=>PropertiesService.getScriptProperties().deleteProperty('session:'+hash_(token)));return {ok:true};}
