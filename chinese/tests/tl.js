const {chromium}=require('playwright');const wavn=process.argv[2]||'a',MODE=process.env.MODE||'ok';
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=/tmp/claude-0/s/785931419795/scratchpad/zh/'+wavn+'.wav%noloop']});
const ctx=await b.newContext({viewport:{width:375,height:812},permissions:['microphone'],serviceWorkers:'block'});const pg=await ctx.newPage();pg.on('dialog',d=>d.accept());const errs=[];pg.on('pageerror',e=>errs.push(e.message));
const W=ms=>new Promise(r=>setTimeout(r,ms));let wm={},gem=0,stt=0,audio=0,starts=0,ends=0,setup=null;
await ctx.route('https://api.groq.com/**',async r=>{const u=r.request().url();if(u.includes('transcriptions')){const pd=r.request().postData()||'';const mm=(pd.match(/whisper-large-v3(-turbo)?/)||[''])[0];wm[mm]=(wm[mm]||0)+1;if(MODE==='rate')return r.fulfill({status:429,headers:{'retry-after':'20'},json:{error:{message:'Rate limit reached for model on requests per minute (RPM)'}}});await W(700);stt++;return r.fulfill({json:{text:'xin chào các bạn',language:'vietnamese',duration:2,segments:[{start:0,end:2,avg_logprob:-0.2,no_speech_prob:0.01,compression_ratio:1.2}]}});}
  const bd=JSON.parse(r.request().postData()||'{}');if(bd.stream){await W(180);const ev=t=>'data: '+JSON.stringify({choices:[{delta:{content:t}}]})+'\n\n';return r.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:ev('大家好')+ev('今天开会')+ev('\nDàjiā hǎo')+'data: [DONE]\n\n'});}await W(400);r.fulfill({json:{choices:[{message:{content:'大家好\nDàjiā hǎo'}}]}});});
await ctx.route(/generateContent/,async r=>{gem++;await W(600);r.fulfill({json:{candidates:[{content:{parts:[{text:JSON.stringify({lang:'vi',text:'xin chào gemini'})}]}}]}});});
await ctx.routeWebSocket(/generativelanguage/,ws=>{
  ws.onMessage(async m=>{const d=JSON.parse(m);
    if(d.setup){setup=d.setup;if(MODE==='audio'&&!/native-audio/.test(d.setup.model))return ws.close({code:1011,reason:''});if(MODE==='badkey'||MODE==='rate')return ws.close({code:1007,reason:'API key not valid. Please pass a valid API key.'});return ws.send(JSON.stringify({setupComplete:{}}));}
    const ri=d.realtimeInput||{};if(ri.audio)audio++;if(ri.activityStart)starts++;
    if(ri.activityEnd){ends++;if(MODE==='silent')return;if(MODE==='audio'){ws.send(JSON.stringify({serverContent:{inputTranscription:{text:'xin chào các bạn'}}}));await W(300);ws.send(JSON.stringify({serverContent:{outputTranscription:{text:'大家好，'},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm',data:'AAAA'}}]}}}));await W(200);ws.send(JSON.stringify({serverContent:{outputTranscription:{text:'今天开会'}}}));ws.send(JSON.stringify({serverContent:{turnComplete:true}}));return;}await W(350);ws.send(JSON.stringify({serverContent:{modelTurn:{parts:[{text:'大家好，今天'}]}}}));await W(250);
      ws.send(JSON.stringify({serverContent:{modelTurn:{parts:[{text:'我们开会\nDàjiā hǎo\n>> xin chào các bạn hôm nay họp'}]}}}));ws.send(JSON.stringify({serverContent:{turnComplete:true}}));}});});
await pg.addInitScript(()=>{localStorage.setItem('bstc.key.groq','gsk_test');if(!window.NOGEM)localStorage.setItem('bstc.key.gemini','AIza_test');
  window.__T=[];new MutationObserver(()=>{document.querySelectorAll('.ln').forEach(e=>{const id=e.id;let r=__T.find(x=>x.id===id);if(!r){r={id,a:performance.now()};__T.push(r);}if(!r.t&&e.querySelector('.t'))r.t=performance.now();});}).observe(document,{subtree:true,childList:true});});
await pg.goto('http://localhost:8790/chinese/index.html');await pg.waitForTimeout(800);
await pg.click('#newS');await pg.waitForTimeout(300);await pg.click('#go');await pg.waitForTimeout(19000);
const st=await pg.textContent('#statT');const T=await pg.evaluate(()=>__T);
console.log(MODE,wavn,'setup model',setup&&setup.model,'starts',starts,'ends',ends,'audio msgs',audio,'stt',stt,'whisper',JSON.stringify(wm),'gemREST',gem,'| status:',st);
console.log(T.map(r=>'seen '+Math.round(r.a)+' tr +'+Math.round(r.t-r.a)).join(' | '));
console.log(await pg.evaluate(()=>[...document.querySelectorAll('.ln')].slice(0,2).map(e=>e.innerText.replace(/\n/g,' / '))));
await pg.screenshot({path:'live-'+MODE+'.png'});console.log('errs',errs);await b.close();})();
