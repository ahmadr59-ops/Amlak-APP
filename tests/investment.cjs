// Start a server on 127.0.0.1:8250 with Amlak-APP and Sarmaye-APP folders.
// TEST_AMLAK_DIR and TEST_SARMAYE_DIR override folder names. Never uses personal accounts.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
 const errors=[];
 let file=null,priv=true,count=0;
 const newApp=async(dir)=>{
   assert.match(dir,/^[a-zA-Z0-9_-]+$/);
   const ctx=await browser.newContext({locale:'fa-IR',timezoneId:'Asia/Tehran',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
   const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await ctx.route(/^https:/,async r=>{
     const url=r.request().url();
     if(!url.startsWith('https://api.github.com/repos/mock/private'))return r.abort();
     if(url.endsWith('/mock/private'))return r.fulfill({json:{private:priv,full_name:'mock/private'}});
     if(!url.includes('/contents/amlak-cost-'))return r.abort();
     if(r.request().method()==='PUT'){
       assert.ok(priv);
       const b=r.request().postDataJSON();assert.equal(b.sha,file?.sha);
       file={sha:'rev'+(++count),content:b.content};return r.fulfill({json:{content:{sha:file.sha}}});
     }
     return file?r.fulfill({json:file}):r.fulfill({status:404,json:{}});
   });
   await p.goto('http://127.0.0.1:8250/'+dir+'/');
   return p;
 };
 const a=await newApp(process.env.TEST_AMLAK_DIR||'Amlak-APP');
 const s=await newApp(process.env.TEST_SARMAYE_DIR||'Sarmaye-APP');
 await a.waitForFunction(()=>!!document.querySelector('#hdate').textContent);
 await s.waitForFunction(()=>ST.schemaVersion===2);
 await a.evaluate(async()=>{
   NOW_OVERRIDE={y:1405,m:8,d:26};
   const dt=d=>({y:1405,m:8,d});
   ST=def();ST.properties=[{id:'p',myShare:50,collector:'me',partner:'test',name:'واحد نمونه',area:100,value:1200000000,valueDate:dt(25),purchase:{date:dt(1),value:1000000000,fees:0,source:'buy',usd:100000,gold:10000000}}];
   ST.tenants=[{id:'t',name:'test'}];
   ST.contracts=[{id:'c',propertyId:'p',tenantId:'t',status:'active',periods:[{sy:1405,sm:7,sd:5,dur:12,rent:20000000}],moves:[],deposit:200000000}];
   recordDeposit(ST.contracts[0],'in',200000000,dt(1),'me');
   addPayment({contractId:'c',amount:20000000,date:dt(5)});
   await sv();go('reports');Portfolio.show('p');
 });
 const checks=await a.evaluate(async()=>{
   const p=ST.properties[0],ok=[];
   const check=(name,b)=>{if(!b)throw Error(name);ok.push(name);};
   openProp('');
   check('purchase date not guessed',!val('p_bdate_d')&&!val('p_bdate_y')&&!val('p_bdate_m')&&!$('p_val'));
   $('p_name').value='نمونه دوم';$('p_area').value='۹۵٫۵';$('p_buy').value='790000000';$('p_fees').value='10000000';
   await saveProp('');
   check('incomplete date rejected',ST.properties.length===1);
   $('p_bdate_d').value='2';$('p_bdate_m').value='8';$('p_bdate_y').value='۱۴۰۵';await saveProp('');
   const fresh=ST.properties.at(-1);
   check('new property needs appraisal',fresh.id!=='p'&&fresh.area===95.5&&!fresh.valueDate&&propertySummary().covered===1&&propertySummary().count===2);
   Portfolio.historyForm(fresh.id);
   check('separate appraisal',!$('p_buy')&&!val('ap_value')&&!!$('ap_date_d'));
   $('ap_value').value='۹۰۰٬۰۰۰٬۰۰۰';await Portfolio.savePrice(fresh.id,-1);
   check('purchase fees and current value',Portfolio.period(fresh).base===800000000&&propertySummary().covered===2);
   check('round trip',validated(JSON.parse(JSON.stringify(ST))).properties[1].prices.length===1);
   const beforePrices=JSON.stringify(fresh.prices);
   openProp(fresh.id);$('p_buy').value='800000000';Portfolio.preview();
   check('buy per metre', $('buy-meter').parentElement.clientHeight>20&&$('buy-meter').textContent===nf(800000000/95.5)+' تومان');
   await saveProp(fresh.id);
   check('purchase edit preserves valuation',fresh.value===900000000&&JSON.stringify(fresh.prices)===beforePrices&&fresh.purchase.value===800000000);
   Portfolio.historyForm(fresh.id);$('ap_value').value='950000000';Portfolio.preview();
   check('valuation per metre',$('ap-meter').parentElement.clientHeight>20&&$('ap-meter').textContent===nf(950000000/95.5)+' تومان');
   const original=window.confirm;window.confirm=()=>false;
   await Portfolio.savePrice(fresh.id,-1);
   check('same-day correction cancelled',fresh.value===900000000);
   window.confirm=original;await Portfolio.savePrice(fresh.id,-1);
   check('same-day single row',fresh.value===950000000&&fresh.prices.length===1&&fresh.purchase.value===800000000);
   check('age shown',Portfolio.valueLabel({...fresh,valueDate:addDays(today(),-100)}).includes('۱۰۰ روز پیش'));
   check('unconfirmed expenses',Portfolio.period(p).roi===null);
   check('purchase growth',Portfolio.period(p).growth===20);
   check('date fallback forbidden',Portfolio.convert(Portfolio.timeline(p)[0],'usd')===null);
   Portfolio.historyForm('p',0);
   $('ap_usd').value='150000';$('ap_gold').value='15000000';await Portfolio.savePrice('p',0);
   check('currency',Portfolio.convert(p.prices[0],'usd')===8000);
   check('gold',Portfolio.convert(p.prices[0],'gold')===80);
   Portfolio.historyForm('p');$('ap_date_d').value='20';$('ap_value').value='1100000000';await Portfolio.savePrice('p',-1);
   check('historical insert',p.value===1200000000&&p.prices.length===2&&p.valueDate.d===25);
   Portfolio.historyForm('p');$('ap_date_d').value='27';$('ap_value').value='1999999999';await Portfolio.savePrice('p',-1);
   check('future rejected',p.value===1200000000&&p.prices.length===2);
   p.history=[{owner:{myShare:40}},{from:{y:1405,m:8,d:24},owner:{myShare:50}}];
   check('ownership change',Portfolio.period(p,'buy').changed);
   delete p.history;
   const test={meta:{symbol:'USD_IRR_FREE',unit:'toman',currency:'IRT',interval:'1d'},data:[{t_tehran:'2026-10-12',close:250000,low:230000,high:260000},{t_tehran:'2026-10-13',close:250000,low:230000,high:260000,quality:['bad']}]};
   check('history quality',Object.keys(Portfolio.parseArchive('usd',test)).length===1);
   let failed=false;try{Portfolio.parseArchive('gold',test);}catch{failed=true;}
   check('asset mismatch',failed);
   check('reject stale quote',!Portfolio.parseBoard({v:1,rates:{USD:{toman:123}}}).usd);
   const before=ST.contracts;
   ST.contracts=[-3,1,30,31,60,61,90,91].map((n,i)=>{
     const last=addDays(today(),n),start=tIdx(last)-1;
     return {id:'x'+i,status:n<0?'ended':'active',periods:[{sy:Math.floor(start/12),sm:start%12,sd:last.d,dur:1,rent:0}],moves:[{id:'d',date:today(),holder:'me',amount:100,dir:'in'},{id:'e',date:today(),holder:'partner',amount:300,dir:'in'}]};
   });
   check('30/60/90 boundaries',Portfolio.duePlan().buckets.join()==='100,200,200,200');
   ST.contracts=before;openDeposit('c');check('collapsed deposit form',!$('d_amount').closest('details').open);
   Portfolio.show('p','buy');
   check('mobile width',$('sheet').scrollWidth<=$('sheet').clientWidth+1);
   return ok;
 });
 console.log('investment',checks);
 await a.evaluate(async()=>{ghCfg=()=>({owner:'mock',repo:'private',token:'fake'});await Portfolio.pair('p');});
 assert.equal(count,0);
 const code=await a.locator('#pair-token').inputValue({timeout:3000});
 await s.evaluate(async code=>{
   ghCfg=()=>({owner:'mock',repo:'private',token:'fake'});
   ghSchedule=()=>{};
   ST.tx=[{id:'z',tp:'expense',cat:'e1',a:2000000,y:1405,m:8,day:7,dsc:'do not disclose',nature:'operating'}];await sv();
   openTxDetails('z');await BuildingCosts.edit();
   document.getElementById('bc-name').value='unit';document.getElementById('bc-code').value=code;await BuildingCosts.add();
   await BuildingCosts.apply();
 },code);
 for(let i=0;i<80&&!file;i++)await s.waitForTimeout(100);
 assert.ok(file);assert.deepEqual(Object.keys(JSON.parse(Buffer.from(file.content,'base64').toString())),['v','iv','data']);
 await a.evaluate(async()=>{Portfolio.show('p','buy');await Portfolio.sync('p');await Portfolio.confirmPeriod('p','buy');});
 let result=await a.evaluate(()=>Portfolio.period(ST.properties[0],'buy'));
 assert.equal(result.opex,2000000);assert.equal(result.rent,10000000);assert.equal(result.total,108000000);
 assert.ok(Math.abs(result.roi-21.6)<1e-8);assert.equal(result.dollars,null);
 const days=await a.evaluate(()=>[5,7].map(d=>jToG(1405,8,d).toISOString().slice(0,10)));
 await a.route('**/history/USD_IRR_FREE.json',r=>r.fulfill({json:{
   meta:{symbol:'USD_IRR_FREE',unit:'toman',currency:'IRT',interval:'1d'},
   data:days.map(t_tehran=>({t_tehran,close:100000,low:90000,high:110000,quality:[]}))
 }}));
 await a.evaluate(()=>Portfolio.update('p'));
 result=await a.evaluate(()=>Portfolio.period(ST.properties[0],'buy'));
 assert.ok(Math.abs(result.dollars+18.4)<1e-8);
 assert.equal(result.dollarGain,-920);assert.ok(Math.abs(result.goldChange+20)<1e-8);
 await a.evaluate(async()=>{window.prompt=()=>'۲۰۰٬۰۰۰';await Portfolio.editRate('p','buy',1405,8,7);});
 assert.ok(Math.abs(await a.evaluate(()=>Portfolio.period(ST.properties[0],'buy').dollars)+18.2)<1e-8);
 assert.equal(await a.evaluate(()=>Object.hasOwn(ST.properties[0],'summaryCheck')),false);
 assert.equal(await a.evaluate(()=>document.querySelector('#portfolio').dataset.mode),'buy');
 await s.evaluate(async()=>{ST.tx[0].a=3000000;ST.tx[0].building.kind='cap';await sv();await BuildingCosts.flush(true);});
 await a.evaluate(()=>Portfolio.sync('p'));
 result=await a.evaluate(()=>Portfolio.period(ST.properties[0],'buy'));
 assert.equal(result.capex,3000000);assert.equal(result.opex,0);assert.equal(result.roi,null);
 await s.evaluate(async()=>{ST.tx=[];await sv();await BuildingCosts.flush(true);});
 await a.evaluate(()=>Portfolio.sync('p'));
 assert.equal(await a.evaluate(()=>Portfolio.period(ST.properties[0],'buy').capex),0);
 const old=count;priv=false;await s.evaluate(()=>BuildingCosts.flush(true));assert.equal(old,count);
 await a.evaluate(()=>Portfolio.sync('p'));
 assert.ok(!await a.evaluate(()=>Portfolio.period(ST.properties[0],'buy').costOk));
 assert.deepEqual(errors,[]);
 console.log('encrypted transfer, profit IRT +21.6% / USD -18.4%, edits, deletion, stale protection, public repo guard passed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
