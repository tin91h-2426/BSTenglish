const {chromium}=require('playwright');const dir=process.argv[2];
(async()=>{const b=await chromium.launch({...(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost'}}:{}),args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/claude-0/s/785931419795/scratchpad/zh/'+(process.argv[3]||'a')+'.wav%noloop']});
const ctx=await b.newContext({ignoreHTTPSErrors:true,viewport:{width:375,height:812},permissions:['microphone'],serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('dialog',d=>d.accept());const errs=[];pg.on('pageerror',e=>errs.push(e.message));
const W=ms=>new Promise(r=>setTimeout(r,ms));let n=0;
await ctx.route('https://api.anthropic.com/**',async r=>{const body=JSON.parse(r.request().postData());
  if(!body.stream){await W(1500);return r.fulfill({json:{content:[{type:'text',text:'大家好\nDàjiā hǎo'}],stop_reason:'end_turn'}});}
  await W(450);const ev=(t,d)=>'event: '+t+'\ndata: '+JSON.stringify(d)+'\n\n';
  // fulfil cannot stream gradually, so the first token time = 450ms here; real stream sends the rest over ~1s
  r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:ev('message_start',{type:'message_start'})+ev('content_block_delta',{type:'content_block_delta',delta:{type:'text_delta',text:'大家好'}})+ev('content_block_delta',{type:'content_block_delta',delta:{type:'text_delta',text:'\nDàjiā hǎo'}})+ev('message_delta',{type:'message_delta',delta:{stop_reason:'end_turn'}})+ev('message_stop',{type:'message_stop'})});});
await pg.addInitScript(K=>{localStorage.setItem('bstc.key.groq',K);localStorage.setItem('bstc.key.claude','sk-ant-test');
  window.__T=[];new MutationObserver(()=>{document.querySelectorAll('.ln').forEach(e=>{const id=e.id;let r=__T.find(x=>x.id===id);if(!r){r={id,a:performance.now()};__T.push(r);}if(!r.o&&e.querySelector('.o'))r.o=performance.now();if(!r.t&&e.querySelector('.t'))r.t=performance.now();});}).observe(document,{subtree:true,childList:true});},process.env.GROQ_KEY||'gsk_test');
await pg.goto('http://localhost:8790/'+dir+'/index.html');await pg.waitForTimeout(800);
await pg.click('#newS').catch(()=>{});await pg.waitForTimeout(300);await pg.click('#go');const t0=Date.now();await pg.waitForTimeout(+process.env.T||63000);
const T=await pg.evaluate(()=>__T);console.log(dir,'stt calls',n,T.map(r=>'seen '+Math.round(r.a)+' text +'+Math.round(r.o-r.a)+' tr +'+Math.round(r.t-r.a)).join(' | '));
const tx=await pg.evaluate(()=>[...document.querySelectorAll('.ln')].map(e=>e.innerText.replace(/\n/g,' / ')));console.log(tx.join('\n'));const ls=tx.map(x=>{const m=/⏱ ([\d,]+)/.exec(x);return m?+m[1].replace(',','.'):null;});const ok=ls.filter(x=>x!=null);console.log('lines',tx.length,'done',ok.length,'avg',(ok.reduce((a,b)=>a+b,0)/ok.length).toFixed(2),'max',Math.max(...ok),'claude',tx.filter(x=>/Claude/.test(x)).length);
console.log('errs',errs);await b.close();})();
