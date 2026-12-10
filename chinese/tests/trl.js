const {chromium}=require('playwright');const dir=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/claude-0/s/785931419795/scratchpad/zh/'+(process.argv[3]||'a')+'.wav%noloop']});
const ctx=await b.newContext({viewport:{width:375,height:812},permissions:['microphone'],serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('dialog',d=>d.accept());const errs=[];pg.on('pageerror',e=>errs.push(e.message));
const W=ms=>new Promise(r=>setTimeout(r,ms));let n=0;
await ctx.route('https://api.groq.com/**',async r=>{const u=r.request().url();if(u.includes('transcriptions')){await W(+process.env.SD||700);n++;return r.fulfill({json:{text:'xin chào các bạn hôm nay chúng ta họp',language:'vietnamese',duration:2,segments:[{start:0,end:2,avg_logprob:-0.2,no_speech_prob:0.01,compression_ratio:1.2}]}});}
  if(u.includes('models'))return r.fulfill({json:{data:[]}});const bd=JSON.parse(r.request().postData()||'{}');if(process.env.RL)return r.fulfill({status:429,headers:{'retry-after':'7'},json:{error:{message:'Rate limit reached tokens per minute (TPM)'}}});if(bd.stream){await W(180);const ev=t=>'data: '+JSON.stringify({choices:[{delta:{content:t}}]})+'\n\n';return r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:ev('大家好')+ev('今天开会')+ev('\nDàjiā hǎo')+'data: [DONE]\n\n'});}await W(500);r.fulfill({json:{choices:[{message:{content:'大家好今天我们开会'}}]}});});
await ctx.route('https://api.anthropic.com/**',async r=>{const body=JSON.parse(r.request().postData());
  if(!body.stream){await W(1500);return r.fulfill({json:{content:[{type:'text',text:'大家好\nDàjiā hǎo'}],stop_reason:'end_turn'}});}
  await W(450);const ev=(t,d)=>'event: '+t+'\ndata: '+JSON.stringify(d)+'\n\n';
  // fulfil cannot stream gradually, so the first token time = 450ms here; real stream sends the rest over ~1s
  r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:ev('message_start',{type:'message_start'})+ev('content_block_delta',{type:'content_block_delta',delta:{type:'text_delta',text:'大家好'}})+ev('content_block_delta',{type:'content_block_delta',delta:{type:'text_delta',text:'\nDàjiā hǎo'}})+ev('message_delta',{type:'message_delta',delta:{stop_reason:'end_turn'}})+ev('message_stop',{type:'message_stop'})});});
await pg.addInitScript(()=>{localStorage.setItem('bstc.key.groq','gsk_test');localStorage.setItem('bstc.key.claude','sk-ant-test');
  window.__T=[];new MutationObserver(()=>{document.querySelectorAll('.ln').forEach(e=>{const id=e.id;let r=__T.find(x=>x.id===id);if(!r){r={id,a:performance.now()};__T.push(r);}if(!r.o&&e.querySelector('.o'))r.o=performance.now();if(!r.t&&e.querySelector('.t'))r.t=performance.now();});}).observe(document,{subtree:true,childList:true});});
await pg.goto('http://localhost:8790/'+dir+'/index.html');await pg.waitForTimeout(800);
await pg.click('#newS').catch(()=>{});await pg.waitForTimeout(300);await pg.click('#go');const t0=Date.now();await pg.waitForTimeout(21000);
const T=await pg.evaluate(()=>__T);console.log(dir,'stt calls',n,T.map(r=>'seen '+Math.round(r.a)+' text +'+Math.round(r.o-r.a)+' tr +'+Math.round(r.t-r.a)).join(' | '));
const tx=await pg.evaluate(()=>[...document.querySelectorAll('.ln')].map(e=>e.innerText.replace(/\n/g,' / ')));console.log(tx.slice(0,2));
console.log('errs',errs);await b.close();})();
