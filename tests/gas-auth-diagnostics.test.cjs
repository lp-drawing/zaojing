const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
function env({status=200,body='{"valid":true}',fetchError=false,lockErrorAt=0,sheetError=false}={}){
 const logs=[],rows=[],cache=new Map(),props=new Map([['DB_ID','db']]);let locks=0;
 const ctx=vm.createContext({console:{log:s=>logs.push(JSON.parse(s)),warn:()=>{}},
 Utilities:{DigestAlgorithm:{SHA_256:0},Charset:{UTF_8:0},computeDigest:(_,s)=>crypto.createHash('sha256').update(s).digest(),base64EncodeWebSafe:b=>b.toString('base64url'),getUuid:()=>crypto.randomUUID()},
 LockService:{getScriptLock:()=>({waitLock:()=>{if(++locks===lockErrorAt)throw Error('secret');},releaseLock:()=>{}})},
 CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),getProperties:()=>Object.fromEntries(props),setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},
 UrlFetchApp:{fetch:()=>{if(fetchError)throw Error('secret username=student&pin=123456');return {getResponseCode:()=>status,getContentText:()=>body};}},
 SpreadsheetApp:{openById:()=>({getSheetByName:()=>({appendRow:r=>{if(sheetError)throw Error('secret');rows.push(r);}})})}});
 vm.runInContext(fs.readFileSync('gas/Auth.gs','utf8'),ctx);
 const login=()=>ctx.login('student','123456','ABCD12345678',{nav:'reload',previous:'SERVER_EXPIRY_SAVE',previousRef:'0123456789AB',task:'practice'});
 return {login,ctx,logs,rows,cache,props};
}
for(const [config,code] of [[{},'OK'],[{body:'{"valid":false}'},'OTP_REJECTED'],[{status:429},'OTP_HTTP_ERROR'],[{body:'not json'},'OTP_BAD_RESPONSE'],[{fetchError:true},'OTP_FETCH_ERROR'],[{lockErrorAt:1},'ATTEMPT_LOCK_ERROR'],[{lockErrorAt:2},'SESSION_LOCK_ERROR'],[{sheetError:true},'OK']]){
 const x=env(config),r=x.login();assert.equal(r.diagnosticCode,code);assert.equal(r.ok,code==='OK');assert.equal(x.logs[0].code,'START');assert.equal(x.logs.at(-1).ref,'ABCD12345678');assert.equal(x.logs.at(-1).code,code);assert(!JSON.stringify(x.logs).includes('student'));assert(!JSON.stringify(x.logs).includes('123456"'));if(r.token)assert(!JSON.stringify(x.logs).includes(r.token));if(!config.sheetError)assert.equal(x.rows[0][3],code);
}
{
 const x=env();x.cache.set('authTotal','200');assert.equal(x.login().diagnosticCode,'RATE_GLOBAL');
 const y=env();for(let i=0;i<8;i++)assert(y.login().ok);assert.equal(y.login().diagnosticCode,'RATE_ACCOUNT');
 const z=env();const r=z.login(),k=[...z.props.keys()].find(k=>k.startsWith('session:'));assert.equal(z.ctx.requireSession_(r.token).username,'student');z.props.delete(k);assert.throws(()=>z.ctx.requireSession_(r.token,'ABCD12345678'),/SESSION_EXPIRED/);assert.equal(z.logs.at(-1).code,'MISSING');assert.equal(z.logs.at(-1).ref,'ABCD12345678');
}
for(const f of ['Database.gs','Drafts.gs'])new vm.Script(fs.readFileSync('gas/'+f,'utf8'));
new vm.Script(fs.readFileSync('gas/Client.html','utf8').replace(/^<script>\s*/,'').replace(/<\/script>\s*$/,''));
console.log('GAS authentication diagnostic tests passed');
