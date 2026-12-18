// From repo root: python3 -m http.server 8250 --bind 127.0.0.1
// With Playwright and Chromium installed: node tests/regression.cjs
// A fresh context, no production accounts, no external traffic.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=process.env.TEST_PATH||'/';
assert.match(root,/^\/[a-zA-Z0-9_/-]*$/);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'fa-IR',timezoneId:'Asia/Tehran'});
 await ctx.route(/^https:/,r=>r.abort());
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('dialog',d=>d.dismiss());
 await p.goto('http://127.0.0.1:8250'+root);
 await p.waitForFunction(()=>!!document.querySelector('#hdate').textContent);
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const release=await p.evaluate(()=>APP_VERSION);
 assert.match(release,/^v[0-9]+[.][0-9]+[.][0-9]+$/);
 assert.ok((await p.evaluate(()=>caches.keys())).includes('amlak-'+release.replaceAll('.','-')));
 console.log('release and offline cache match',release);
 const passed=await p.evaluate(async()=>{
  initFirebase=async()=>false;
  const results=[];
  function check(name,flag){if(!flag)throw Error(name);results.push(name);}
  const now=NOW_OVERRIDE={y:1405,m:8,d:26},date={...now,d:5},M=1000000;
  function reset(){
    ST=def();closeSheet();
    ST.properties=[{id:'P',name:'ملک نمونه',myShare:50,collector:'me',partner:'شریک نمونه'}];
    ST.tenants=[{id:'T',name:'آزمایشی'}];
    ST.contracts=[{id:'C',propertyId:'P',tenantId:'T',periods:[{sy:1405,sm:7,sd:5,dur:12,rent:10*M}],status:'active',deposit:500*M,depReceived:{y:1405,m:7,d:5}}];
    return ST.contracts[0];
  }
  function pay(amount=10*M,target=null,day=date){return addPayment({contractId:'C',date:day,amount,target});}
  let c=reset();
  // For each day, compare the live label and balances with the committed allocation.
  c.periods[0].sd=1;
  const idx=charges(c)[0].idx;
  let cases=0;
  for(let d=1;d<=30;d++)for(const amount of [6*M,10*M])for(const alert of [false,true]){
    NOW_OVERRIDE={...now,d};ST.payments=[];
    const before=JSON.stringify(ST);
    openPay(c.id,alert?idx:null);
    if(val('y_t')!==(alert?String(idx):''))throw Error('wrong initial month');
    $('y_amt').value=String(amount);$('y_amt').dispatchEvent(new Event('input'));
    if(before!==JSON.stringify(ST))throw Error('preview mutated state');
    const month=alert||d<=16?idx:idx+1;
    const label=fmtM(month-1),hint=$('y_impact').textContent;
    if(!$('y_submit').textContent.includes(label)||!hint.includes(label+' '+nf(10*M-amount)))throw Error('month or balance '+d+' '+hint);
    const p=pay(amount,val('y_t'),today()),g=ledger(c);
    if(g.cover[p.id][0]!==month||g.overdue!==(month===idx?10*M-amount:10*M)||g.advance!==(month===idx?0:amount))throw Error('posted balance '+d);
    if(g.advance&&(!hint.includes('پیش‌پرداخت '+nf(g.advance))||!hint.includes('کل معوق '+nf(g.overdue))))throw Error('advance preview');
    cases++;
  }
  check('rent preview and posted allocation across 120 combinations',cases===120);
  NOW_OVERRIDE=now;ST.payments=[];openPay(c.id);
  $('y_date_d').value='۵';$('y_date_d').dispatchEvent(new Event('input'));
  check('editing date recalculates automatic rent month',$('y_submit').textContent.includes('آبان'));
  $('y_t').value=String(idx+1);$('y_t').dispatchEvent(new Event('change'));
  check('manual advance still available',$('y_submit').textContent.includes('آذر')&&$('y_impact').textContent.includes('پیش‌پرداخت'));
  NOW_OVERRIDE={...now,m:9};pay(4*M,idx);openPay(c.id,idx);
  check('multiple overdue months and prior partial payment',toLn(val('y_amt'))===16*M&&$('y_impact').textContent.includes('۲ ماه')&&ST.payments.length===1);
  NOW_OVERRIDE=now;c=reset();
  await dbSet('state',JSON.parse(JSON.stringify(ST)));
  await loadState();
  const saved=await dbGet('state_before_112');
  check('v1.11 preserved',saved.primary.contracts[0].moves===undefined&&needsReview(ST.contracts[0]));
  c=ST.contracts[0];
  check('rent period and due date',smsText(c.id).includes('آبان ۱۴۰۵')&&smsText(c.id).includes('۵ آذر'));
  check('Nowruz',fmtM(1406*12-1)==='اسفند ۱۴۰۵');
  pay(10*M,tIdx(now)+1);
  const a=ledger(c);
  check('earmarked advance',a.advance===10*M&&a.overdue===10*M&&a.net===0);
  check('reminder',reminders()[0].amount===10*M&&!rentRoll(now).includes('تسویه'));
  c=reset();pay(10*M,null,addDays(now,1));
  check('future cash',!ledger(c).totalPaid&&!collectedCash('P',1405)&&!cashShares(1405).length);
  c=reset();const first=pay(4*M);
  const out=[],old=CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText=function(t,...args){out.push(t);return old.call(this,t,...args)};
  canvasShare=async()=>{};
  await _shareReceipt(first.id);const one=out.join('|');out.length=0;pay(6*M);await _shareReceipt(first.id);
  check('receipt frozen',one.includes('۶٬۰۰۰٬۰۰۰ بدهکار')&&one===out.join('|')&&one.includes('آبان ۱۴۰۵'));
  CanvasRenderingContext2D.prototype.fillText=old;
  check('fully paid',ledger(c).balance===0&&aging(c).a===0);
  openProp('P');$('p_share').value='70';$('p_col').value='partner';await saveProp('P');
  check('share retained',partnerBalances(1405)[0]?.net===-5*M);
  pay(10*M,null,now);
  check('effective date',partnerBalances(1405)[0]?.net===2*M);
  pay(10*M,null,date);
  check('backdated payment',partnerBalances(1405)[0]?.net===-3*M);
  c=reset();openRenew('C');$('r_dep').value=700*M;await saveRenew('C');
  check('renewal is not cash',depositTotal(c).held===500*M&&c.deposit===700*M);
  check('legacy review',needsReview(c));
  await confirmMoves(c.id);check('confirm legacy',!needsReview(c));
  ST.bridge=[{id:'bank1',kind:'deposit',dir:'out',a:100*M,date:now}];
  await bridgeResolve('bank1','C');
  check('partial refund',depStatus().deposits===400*M);
  await bridgeResolve('bank1','C');check('bank idempotence',depStatus().deposits===400*M);
  let threw=false;try{recordDeposit(c,'out',401*M,now,'me');}catch{threw=true;}
  check('over-refund blocked',threw&&depositTotal(c).held===400*M);
  openDeposit(c.id);$('d_amount').value=30*M;$('d_holder').value='partner';await saveMove(c.id,'');
  check('separate holder',depositTotal(c).held===430*M&&depStatus().deposits===400*M);
  check('owner only deposit by property',JSON.stringify(depStatus().byProperty)===JSON.stringify([{pid:'P',amount:400*M}]));
  ST.contracts.push({...c,id:'second',moves:[{date:now,dir:'in',amount:12*M,holder:'me'}]});
  check('sum contracts once',depStatus().byProperty.length===1&&depStatus().byProperty[0].amount===412*M);
  ST.contracts.pop();
  check('private status',!JSON.stringify(depStatus()).includes('نمونه'));
  c=reset();
  ST.contracts=[];openContract('P');$('c_tname').value='نمونه';$('c_dep').value=500*M;$('c_depok').checked=true;$('c_holder').value='partner';
  await saveContract('P','');
  check('new lease held by partner',ST.contracts.length===1&&depositTotal(ST.contracts[0]).partner===500*M&&!depStatus().deposits);
  c=reset();openContract('P','C');$('c_rent').value='0';await saveContract('P','C');
  check('deposit-only lease',!c.periods[0].rent&&!smsText('C'));
  c=reset();openEnd('C');await saveEnd('C');openStatement('C');
  check('ended with arrears',reminders().length===1&&bridgeCandidates(10*M).length===1&&$('sheet').innerText.includes('ثبت پرداخت'));
  const paid=pay();check('post-termination payment',!ledger(c).overdue);
  ST.bridge=[{id:'txn',kind:'rent',a:10*M,date}];
  await bridgeResolve('txn','C');
  check('manual match pending',ST.payments.length===1&&ST.bridge.length===1&&$('sheet').innerText.includes('اتصال به ثبت'));
  await bridgeResolve('txn','C',paid.id);
  check('manual match linked',paid.bankId==='txn'&&ST.payments.length===1&&!ST.bridge.length);
  ST.bridge=[{id:'txn2',kind:'rent',a:10*M,date}];await bridgeResolve('txn2','C','new');
  check('distinct transfer',ST.payments.length===2);
  c=reset();const q={id:'Q',contractId:'C',kind:'rent',status:'pending',amount:10*M,due:addDays(now,3)};
  ST.cheques.push(q);await chqAct('Q','cleared');await chqAct('Q','cleared');
  check('cheque clearing date',ST.payments.length===1&&cmpD(ST.payments[0].date,now)===0);
  setChequeStatus('Q','bounced',now);
  check('bounce visible',!ST.payments.length&&vCheques().includes('برگشتی')&&vToday().includes('چک برگشتی'));
  const ics=buildICS();
  check('one alarm per event',ics.text.split('BEGIN:VALARM').length-1===ics.count);
  c=reset();await sv();const orig=dbSet;dbSet=async()=>{throw Error('offline test');};
  pay();await sv();dbSet=orig;await loadState();
  check('storage fallback wins',ST.payments.length===1);
  await sv();check('storage recovered',!localStorage.getItem('amlak_state')&&(await dbGet('state')).payments.length===1);
  const cfg={owner:'test',repo:'test',token:uid(),pass:uid()+'-test'};
  localStorage.setItem(GH_KEY,JSON.stringify(cfg));await loadGh();
  check('credentials migrated',!localStorage.getItem(GH_KEY)&&ghCfg().pass===cfg.pass&&!(await dbGet('githubEnvelope')).key.extractable);
  const real=ghFetch;let priv=false,body,sha=null;
  ghFetch=async(path,opt)=>{
    if(!path)return {ok:true,json:async()=>({private:priv,full_name:'test/test'})};
    if(opt.method==='PUT'){body=JSON.parse(new TextDecoder().decode(s2b(JSON.parse(opt.body).content)));sha='remote1';return {ok:true,json:async()=>({content:{sha}})};}
    return sha?{ok:true,json:async()=>({sha})}:{ok:false,status:404};
  };
  check('public repo blocked',!await ghBackup(true)&&!body);
  priv=true;
  check('encrypted backup',await ghBackup(true)&&body.amlakEnc===1&&!JSON.stringify(body).includes('نمونه'));
  check('restore round trip',validated(await ghDec(body,cfg.pass)).payments.length===1);
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await ghKey(cfg.pass,salt,'encrypt',50000),new TextEncoder().encode(JSON.stringify(saved.primary)));
  const legacy=await ghDec({amlakEnc:1,salt:b2s(salt),iv:b2s(iv),data:b2s(cipher)},cfg.pass);
  check('old encrypted backup',depositTotal(validated(legacy).contracts[0]).held===500*M);
  let denied=false;try{await ghDec(body,'invalid');}catch{denied=true;}
  check('bad password',denied);
  sha='other';check('GitHub conflict',!await ghBackup(true)&&sha==='other');
  ghFetch=real;ghSession={};await dbSet('githubEnvelope',null);
  fbReady=true;fbAuth={currentUser:{uid:'fake'}};
  let remote=null;
  fbDb={collection:()=>({doc:()=>({})}),runTransaction:fn=>fn({get:async()=>({exists:!!remote,data:()=>remote}),set:(k,v)=>{remote=v;}})};
  await cloudWrite({data:'1'},true);await cloudWrite({data:'2'},true);
  check('Firebase accepted revision',remote.data==='2');
  remote.version='foreign';denied=false;try{await cloudWrite({data:'3'},true);}catch{denied=true;}
  check('Firebase conflict',denied&&remote.data==='2');
  fbReady=false;fbAuth=null;fbDb=null;
  denied=false;try{validated({...ST,bookVersion:99});}catch{denied=true;}
  check('future schema rejected',denied);
  const external={...ST,seq:ST.seq+1,revision:'other-tab'};
  await dbSet('state',external);
  denied=false;try{await currentBook();}catch{denied=true;}
  check('stale tab stopped',denied);
  await loadState();
  ST.bridge=[{id:'b',kind:'rent',date:now,a:7*M}];await sv();
  const storageSet=Storage.prototype.setItem;
  dbSet=async()=>{throw Error('test');};Storage.prototype.setItem=()=>{throw Error('test');};
  await bridgeResolve('b','C');
  dbSet=orig;Storage.prototype.setItem=storageSet;
  check('failed save keeps inbox',writeBlocked&&ST.bridge.length===1&&ST.payments.length===1&&!ST.bridgeDone.b);
  return results;
 });
 console.log(passed.length,'assertions passed',passed);
 await ctx.setOffline(true);await p.reload();
 await p.waitForFunction(()=>!!document.querySelector('#hdate').textContent);
 assert.deepEqual(await p.evaluate(()=>[APP_VERSION,ST.payments.length,ST.bridge.length]),[release,1,1]);
 assert.deepEqual(errors,[]);console.log('offline reload passed');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
