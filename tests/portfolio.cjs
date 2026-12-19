// Serve both app directories at 127.0.0.1:8250. All data and remote endpoints are synthetic.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
(async()=>{
 const browser=process.env.WEBKIT?await webkit.launch():await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
 const files=new Map(),errors=[];
 let priv=true,count=0;
 async function app(name){
   const ctx=await browser.newContext({locale:'fa-IR',timezoneId:'Asia/Tehran',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const page=await ctx.newPage();
   page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   // Chromium routes synthetic requests at the network layer. Offline WebKit
   // uses the same handler on the page side, before the service worker.
   function response(url,method,body){
     if(url.endsWith('/mock/private'))return {json:{private:priv,full_name:'mock/private'}};
     if(!url.includes('/contents/amlak-cost-v2-'))return {status:404,json:{}};
     const f=files.get(url);
     if(method==='PUT'){
       assert.ok(priv);const b=JSON.parse(body);assert.equal(b.sha,f?.sha);
       const env=JSON.parse(Buffer.from(b.content,'base64').toString());
       assert.deepEqual(Object.keys(env),['v','iv','data']);
       const x={sha:'rev'+(++count),content:b.content};files.set(url,x);
       return {json:{content:{sha:x.sha}}};
     }
     return f?{json:f}:{status:404,json:{}};
   }
   if(process.env.WEBKIT){
     await page.exposeFunction('mockRepo',response);
     await page.addInitScript(()=>{
       const send=window.fetch.bind(window);
       window.fetch=async(u,o)=>{
         if(typeof u!=='string'||!u.startsWith('https://api.github.com/repos/mock/private'))return send(u,o);
         const {status,json}=await window.mockRepo(u,o.method,o.body||'');
         return new Response(JSON.stringify(json),{status:status||200,headers:{'Content-Type':'application/json'}});
       };
     });
   }
   await ctx.route(/^https:/,r=>{
     const req=r.request(),url=req.url();
     if(!url.startsWith('https://api.github.com/repos/mock/private'))return r.abort();
     return r.fulfill(response(url,req.method(),req.postData()));
   });
   await page.goto('http://127.0.0.1:8250/'+name+'-APP/');
   return page;
 }
 console.log("Mobile engine", browser.browserType().name());
 const a=await app('Amlak'),s=await app('Sarmaye');
 await a.waitForFunction(()=>!!document.querySelector('#hdate').textContent);
 await s.waitForFunction(()=>ST.schemaVersion===2);
 const code=await a.evaluate(async()=>{
   NOW_OVERRIDE={y:1405,m:8,d:26};
   const dt=d=>({y:1405,m:8,d});
   ST=def();ST.properties=[{id:'p',myShare:40,collector:'me',partner:'private-person',name:'plot',address:'private-address',value:1200000000,valueDate:dt(25),purchase:{date:dt(1),value:1000000000,source:'buy'}}];
   ST.tenants=[{id:'t',name:'private-tenant'}];
   ST.contracts=[{id:'c',propertyId:'p',tenantId:'t',status:'active',periods:[{sy:1405,sm:7,sd:5,dur:12,rent:1000000}],moves:[],deposit:0}];
   await sv();go('props');openProp('p');$('p_type').value='garden';AssetForm.change();
   if(!$('p_build').hidden||$('p_land').hidden)throw Error('conditional land form');
   $('p_extra').value='۲۰';$('p_alias').value='test garden';await saveProp('p');
   if(ST.properties[0].builtArea!==20)throw Error('land save');
   openGhSheet();$('gh-owner').value='mock';$('gh-repo').value='private';$('gh-token').value='fake';
   await saveGh();if(!ghOn())throw Error('connection form did not save');
   closeSheet();go('props');ghSchedule=()=>Suite.schedule();
   await Suite.pair();
   if(!Suite.current()?.sent)throw Error($('book-connect').textContent);
   return $('book-copy').value;
 });
 assert.match(code,/^C1-/);
 await s.evaluate(async code=>{
   ghCfg=()=>({owner:'mock',repo:'private',token:'fake'});ghSchedule=()=>{};today=()=>({y:1405,m:9,d:12});
   ST.tx=[];ST.accounts=[{id:'a',bank:'private-bank',initBalance:10000000}];await sv();
   openBridgeStatus('amlak');document.getElementById('book-key').value=code;await Suite.pair();
   const l=Suite.current();if(l?.data?.props[0].name!=='test garden')throw Error(document.getElementById('book-connect').textContent);
   if(JSON.stringify(l.data).includes('private-'))throw Error('catalog privacy');
   cls('bridgem');openQuick();qaTp('expense');qaCatPick('e1');
   const el=id=>document.getElementById('qa-'+id);
   el('acc').value='a';el('amt').value='2000000';el('pid').value='p';el('mode').value='ratio';el('kind').value='cap';
   el('dsc').value='private-description';await qaSave();
   if(ST.tx[0]?.home?.mode!=='ratio'||ST.tx[0].a!==2000000)throw Error('quick cost');
   openQuick();qaTp('income');qaCatPick('s2');el('acc').value='a';el('amt').value='1000000';el('pid').value='p';await qaSave();
   if(!ST.tx[1]?.home?.id)throw Error('quick rent');
   if(!await Suite.sync(true))throw Error(Suite.panel());
 },code);
 assert.equal(files.size,2);
 await a.evaluate(async()=>{
   if(!await Suite.sync(true))throw Error(Suite.panel());
   if(JSON.stringify(Suite.current().data).includes('private-'))throw Error('flow privacy');
   const p=ST.properties[0],v=Portfolio.period(p,'buy');
   if(v.capex!==800000||v.partner!==1200000||ST.bridge.length!==1||v.costOk)throw Error('allocation or pending receipt '+JSON.stringify(v));
   await bridgeResolve(ST.bridge[0].id,'c');await Suite.sync(true);await Suite.sync(true);
   if(ST.payments.length!==1||ST.bridge.length||Portfolio.period(p).rent!==400000)throw Error('duplicate rent');
   p.alias='new name';ST.properties.push({id:'q',name:'new',myShare:100,collector:'me',type:'farm'});await sv();await Suite.sync(true);
 });
 await s.evaluate(async()=>{
   await Suite.sync(true);
   const d=Suite.current().data;
   if(d.props.length!==2||d.props[0].name!=='new name'||d.ack[0][1]!=='matched'||ST.amlakOutbox.length)throw Error('new property or acknowledgement');
   edTx(ST.tx[0].id);const el=id=>document.getElementById('t-'+id);
   el('mode').value='custom';el('mine').value='۵۰۰۰۰۰';el('kind').value='op';
   await finishSaveTx(2000000,'e1','change',12,8,1405,'a');
   ST.tx[1].a++;await sv();await Suite.sync(true);
 });
 await a.evaluate(async()=>{
   await Suite.sync(true);const v=Portfolio.period(ST.properties[0]);
   if(v.opex!==500000||v.capex||v.costOk||ST.payments[0].amount!==1000000||ST.bridge.length)throw Error('edit reconciliation');
 });
 await s.evaluate(async()=>{
   await Suite.sync(true);if(Suite.current().data.ack[0][1]!=='conflict')throw Error('conflict missing');
   ST.tx=[];await sv();await Suite.sync(true);
 });
 await a.evaluate(async()=>{
   await Suite.sync(true);
   if(Portfolio.period(ST.properties[0]).opex||ST.payments.length!==1)throw Error('delete reconciliation');
 });
 await s.evaluate(async()=>{
   openQuick();qaTp('deposit');
   const el=id=>document.getElementById(id);
   el('qa-acc').value='a';el('qa-amt').value='900000';el('qa-pid').value='p';
   await qaSave();
   if(ST.tx[0]?.home?.kind!=='deposit'||depositLiability()!==900000)throw Error('deposit liability');
   ST.smsQueue=[{id:'q',hash:'h',raw:'private-message',sender:'BANK',p:{keys:[],a:250000,tp:'expense',d:{y:1405,m:8,d:10}}}];
   smsqIdx=0;openSmsQueue();smsqSetTp('expense');el('smsq-cat').value='e1';el('smsq-acc').value='a';
   el('smsq-pid').value='p';el('smsq-mode').value='ratio';await smsqSave();
   if(ST.smsQueue.length||ST.tx[1]?.home?.mode!=='ratio'||!ST.tx[1].src)throw Error('SMS cost');
   if(!await Suite.sync(true))throw Error('SMS and deposit upload failed '+Suite.panel());
 });
 await a.evaluate(async()=>{
   await Suite.sync(true);
   if(JSON.stringify(Suite.current().data).includes('private-message'))throw Error('SMS leak');
   const b=ST.bridge.find(b=>b.kind==='deposit');if(!b)throw Error('missing deposit '+JSON.stringify(Suite.current().data));
   await bridgeResolve(b.id,'c');await Suite.sync(true);
   const v=Portfolio.period(ST.properties[0]);
   if(v.opex!==100000||v.rent!==400000||depStatus().deposits!==900000)throw Error('deposit or SMS cost');
   ST.properties[1].mode='sold';ST.properties[1].excludeWealth=true;await sv();await Suite.sync(true);
 });
 await s.evaluate(async()=>{
   await Suite.sync(true);openQuick();
   if(document.querySelector('#qa-pid option[value="q"]'))throw Error('archived property offered');
 });
 const key=[...files.keys()].find(k=>k.includes('v2-flows-')),good=files.get(key);
 files.delete(key);
 assert.equal(await a.evaluate(()=>Suite.sync(true)),false);
 files.set(key,{...good,content:Buffer.from('{"v":1,"iv":"a","data":"a"}').toString('base64')});
 assert.equal(await a.evaluate(()=>Suite.sync(true)),false);
 assert.equal(await a.evaluate(()=>Portfolio.period(ST.properties[0]).opex),100000);
 files.set(key,good);
 assert.ok(await a.evaluate(()=>Suite.sync(true)));
 console.log('SMS privacy, deposit separation, sold archive, missing and corrupt file recovery passed');
 // A restored local book needs an explicit decision before it can publish.
 const checkpoint=count;
 await a.evaluate(()=>Suite.onRestore());
 assert.equal(await a.evaluate(()=>Suite.sync()),false);
 assert.equal(count,checkpoint);
 await a.evaluate(()=>Suite.resume());
 assert.equal(await a.evaluate(()=>Suite.sync()),true);
 assert.equal(count,checkpoint,'unchanged report must not generate another commit');
 console.log('Restored book paused; identical report does not write');
 const prev=count;priv=false;
 assert.equal(await s.evaluate(()=>Suite.sync(true)),false);assert.equal(await a.evaluate(()=>Suite.sync(true)),false);
 assert.equal(count,prev);assert.deepEqual(errors,[]);
 console.log('Portfolio round trip passed: privacy, alias, new property, 40%, custom share, edit/delete, idempotent rent, mismatch, public block');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
