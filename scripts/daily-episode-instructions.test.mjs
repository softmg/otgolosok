import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const root = new URL('../', import.meta.url);
const source = fs.readFileSync(new URL('.bb/workflows/daily-episode.js', root),'utf8');
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
const chains = Object.fromEntries(['light','worker','visual','architect','reviewer'].map(role=>[role,[
 {provider:'codex',model:'gpt-6-luna',reasoningLevel:'medium',family:'gpt'},
 {provider:'acp-antigravity',model:'gemini-4-hydrogen',reasoningLevel:'medium',family:'gemini'},
]]));
async function run(config = {}) {
 const calls=[], counts=new Map();
 const agent=async(prompt,options)=>{
  const label=options.label, count=(counts.get(label)||0)+1;counts.set(label,count);
  calls.push({prompt,...options});
  if(config.respond) {
   const custom=config.respond(label,count,prompt);
   if(custom !== undefined) return custom;
  }
  if(label==='preflight:oauth-and-infra' || label==='preflight:retry-worker') return {infraOk:true,summary:'fixture'};
  if(label.startsWith('preflight:verify-disk')) return {verified:true,infraOk:true,slotFree:true,alreadyBuilt:config.alreadyBuilt||false,alreadyPublished:false,reason:'fixture'};
  if(label==='plan:select-candidate') return {ok:true,hasProposal:true,planType:config.type||'normal',placeId:'osm:node:1',placeName:'fixture',walkShareUrl:'https://otgolosok.online/walk?share=fixture',codeBug:{},summary:'fixture'};
  if(label==='architect:episode-brief') return {readyToProduce:true,planType:config.type||'normal',placeName:'fixture',assetsAlreadyReady:false,scriptAlreadyReady:false,candidateUnfit:false,codeBug:{},summary:'fixture'};
  if(label==='assets:researcher') return {ok:true,sourcesCount:3,summary:'fixture'};
  if(label==='assets:media-hunter') return {ok:true,distinctPlacePhotos:3,commonsRequestsUsed:1,summary:'fixture'};
  if(label==='assets:scriptwriter') return {ok:true,scriptPresent:true,summary:'fixture'};
  if(label==='assets:verify-disk') return {verified:true,visualMaterialOk:true,scriptPresent:true,pregateOk:true,reason:'fixture'};
  if(label.startsWith('early:attempt-')) return {ok:true,codeBug:{},candidateUnfit:false,summary:'fixture'};
  if(label.startsWith('early:cross-family-review-')) return {verified:true,earlyOk:true,scriptsClean:true,failedStages:[],blockingFindings:[],reason:'fixture'};
  if(label.startsWith('phase2:')) return {ok:true,measuredOk:true,promoReviewReady:true,audioQcOk:true,blockClass:'none',codeBug:{},summary:'fixture'};
  if(label==='final-gate:independent-verify') return {approved:config.approved??true,issues:[],summary:'fixture'};
  if(label==='publish:youtube-scheduled' || label==='publish:architect-repair') return {ok:true,videoId:'fixture',privacyStatus:'private',publishAt:'2026-11-27T17:30:00Z',summary:'fixture'};
  if(label==='publish:verify-readback') return {verified:config.readback??true,videoId:'fixture',summary:'fixture'};
  throw Error(`Unexpected mock stage ${label}`);
 };
 const result=await new AsyncFunction('args','agent','parallel','phase','log',source.replace('export const meta','const meta'))(
  {date:'2026-11-27',modelChains:chains,...config.args},agent,async tasks=>Promise.all(tasks.map(task=>task())),()=>{},()=>{});
 return {calls,result};
}
const noPublish = calls => assert.ok(!calls.some(c=>c.label.startsWith('publish:')));
const digest = value => createHash('sha256').update(value).digest('hex');
const compactError = 'Error running remote compact task: unexpected status 413 Payload Too Large: Request body larger than the 10 MB proxy limit.';
async function roleHarness(chain = chains.worker, respond = () => ({ok:true})) {
 const calls=[];
 const helpers=await new AsyncFunction('args','agent','log',
  source.slice(0,source.indexOf('phase("Preflight & Infra Gate")')).replace('export const meta','const meta')+
  'return {meta,classifyError,runRole,modelAudit};')(
  {date:'2026-11-27',modelChains:{worker:chain}},async(prompt,options)=>{
   calls.push({prompt,...options});return respond(calls.length);
  },()=>{});
 return {...helpers,calls};
}
const recoveryMarker = 'Предыдущая сессия переполнила remote compact';

test('resumeRunId preserves the complete eight-call baseline and literal dispatch',async()=>{
 const baseline=[
  ['preflight:oauth-and-infra','0e1a05d461d131217e6907d8a75ff35367944563595102540ba561c1d0e9c894'],
  ['preflight:verify-disk','57f6e47e0b7fd2a90cbe527de9d59d303ed45dd577a6ed9cfbd0804892b329b8'],
  ['plan:select-candidate','a4e55106ef4472cc0636db9b10b4e025be4b2ae1d3d16d433e421d60d3168853'],
  ['architect:episode-brief','cbaf3e17ad6d4d93a8c485147c52ff8d7245747ef51d65abc65d1ed7dc24900a'],
  ['assets:media-hunter','33b48d2ba6366b478f30d8d8a809bff3273e0e344115aad60d6861c0fb666c9d'],
  ['assets:researcher','f32ca352421c55b3b42a6bf0a0f30c868c1f818eead4b1b82a06fde654a3c075'],
  ['assets:scriptwriter','f71215d6d87a518cecaefdaf365326435c9373ffa422c1121eaffddd783e9393'],
  ['assets:verify-disk','4d599d922e6c9cd414a3fe704d192261ca20a48aa5d949a8dc7ec2cb5cb8d71e'],
 ];
 const first=await run({approved:false});
 assert.deepEqual(first.calls.slice(0,8).map(call=>[call.label,digest(JSON.stringify(call))]),baseline);
 const visual=await run({approved:false,args:{earlyStartRole:'visual'}});
 assert.deepEqual(visual.calls.slice(0,8),first.calls.slice(0,8));
 for(const [start,end,hash] of [
  ['const COMMON_RULES','const ERROR_RULES','122b2d8a9d539015d460b6a06a1306661ad7f4a6b1b87c96e505c33e509cc821'],
  ['async function invokeLiteralAgent','async function runRole','554e1c9de0c17f4c362391d7ca64e52fce6ed9f98c04cbb7bb371ad81118d0cb'],
 ]) assert.equal(digest(source.slice(source.indexOf(start),source.indexOf(end))),hash,start);
});

test('only the exact remote compact payload failure permits payload fallback',async()=>{
 const {classifyError}=await roleHarness();
 for(const message of [compactError,compactError.toUpperCase(),
  'Error running remote compact task: payload too large',
  'Error running remote compact task: request entity too large',
  'Error running remote compact task: HTTP 413']) {
  for(const error of [message,new Error(message),{status:413,message}]) {
   assert.deepEqual(classifyError(error),{errorClass:'fallback_compact_payload',allowFallback:true},message);
  }
 }
 for(const message of ['HTTP 413','payload too large','request entity too large','context length exceeded','prompt too long',
  'Error running compact task: HTTP 413','remote compact: HTTP 413',
  'Error running remote compact task: context length exceeded',
  'Error running remote compact task: prompt too long']) {
  assert.deepEqual(classifyError(new Error(message)),{errorClass:'non_fallback_payload',allowFallback:false},message);
 }
 assert.deepEqual(classifyError({status:413,message:'request rejected'}),{errorClass:'non_fallback_payload',allowFallback:false});
 assert.equal(classifyError(new Error('Error running remote compact task: unknown failure')).allowFallback,false);
 assert.equal(classifyError(new Error(`schema validation: ${compactError}`)).errorClass,'non_fallback_schema');
});

test('ordinary payload errors stop after one call',async()=>{
 for(const message of ['HTTP 413','payload too large','request entity too large','context length exceeded','prompt too long']) {
  const helper=await roleHarness(chains.worker,()=>{throw new Error(message);});
  await assert.rejects(helper.runRole('worker','fixture','original'),{message});
  assert.equal(helper.calls.length,1);
  assert.equal(helper.modelAudit[0].errorClass,'non_fallback_payload');
 }
});

test('compact recovery prefers another family and keeps one bounded disk-first warning',async()=>{
 const secondCodex={provider:'codex',model:'gpt-6.1-sol',reasoningLevel:'high',family:'gpt'};
 const chain=[chains.worker[0],secondCodex,chains.worker[1]];
 const helper=await roleHarness(chain,count=>{
  if(count===1) throw new Error(compactError);
  if(count===2) throw new Error('503 Service Unavailable');
  return {ok:true};
 });
 const result=await helper.runRole('worker','fixture','original',{phase:'fixture',schema:{type:'object'}});
 assert.deepEqual(helper.calls.map(call=>call.model),['gpt-6-luna','gemini-4-hydrogen','gpt-6.1-sol']);
 assert.equal(result.value.ok,true);
 assert.equal(helper.calls[0].prompt,'original');
 for(const call of helper.calls.slice(1)) {
  assert.ok(call.prompt.startsWith('original\n'));
  assert.equal(call.prompt.split(recoveryMarker).length-1,1);
  for(const text of ['диске','receipts','PROV-01','9 000 000']) assert.ok(call.prompt.includes(text),text);
  assert.ok(!call.prompt.includes(compactError));
 }
 assert.equal(helper.calls[1].prompt,helper.calls[2].prompt);
 for(const call of helper.calls) {
  assert.equal(call.label,'fixture');
  assert.equal(call.phase,'fixture');
  assert.deepEqual(call.schema,{type:'object'});
 }
 assert.deepEqual(helper.modelAudit.map(row=>[row.errorClass,row.fallbacks]),[
  ['fallback_compact_payload',0],['fallback_transport',1],[null,2],
 ]);
 const sameFamily=await roleHarness(chain.slice(0,2),count=>{if(count===1)throw new Error(compactError);return {ok:true};});
 await sameFamily.runRole('worker','fixture','original');
 assert.deepEqual(sameFamily.calls.map(call=>call.model),['gpt-6-luna','gpt-6.1-sol']);
 const exhausted=await roleHarness(chain,()=>{throw new Error(compactError);});
 await assert.rejects(exhausted.runRole('worker','fixture','original'),{message:compactError});
 assert.deepEqual(exhausted.calls.map(call=>call.model),['gpt-6-luna','gemini-4-hydrogen','gpt-6.1-sol']);
});

test('compact recovery does not enable retries for a later ordinary payload error',async()=>{
 const chain=[chains.worker[0],{provider:'codex',model:'gpt-6.1-sol',reasoningLevel:'high',family:'gpt'},chains.worker[1]];
 const helper=await roleHarness(chain,count=>{throw new Error(count===1?compactError:'HTTP 413');});
 await assert.rejects(helper.runRole('worker','fixture','original'),{message:'HTTP 413'});
 assert.deepEqual(helper.calls.map(call=>call.model),['gpt-6-luna','gemini-4-hydrogen']);
 assert.deepEqual(helper.modelAudit.map(row=>row.errorClass),['fallback_compact_payload','non_fallback_payload']);
});

test('quota and transport retries without compact preserve the original prompt',async()=>{
 for(const message of ['429 quota reached','503 Service Unavailable']) {
  const helper=await roleHarness(chains.worker,count=>{if(count===1)throw new Error(message);return {ok:true};});
  await helper.runRole('worker','fixture','original');
  assert.deepEqual(helper.calls.map(call=>call.prompt),['original','original']);
 }
});

test('a compact failure in the real early step recovers with an independent reviewer',async()=>{
 const {calls,result}=await run({approved:false,respond:(label,count)=>{
  if(label==='early:attempt-1-worker'&&count===1)throw new Error(compactError);
 }});
 assert.equal(result.stage,'final-gate');noPublish(calls);
 const attempts=calls.filter(call=>call.label==='early:attempt-1-worker');
 assert.deepEqual(attempts.map(call=>call.provider),['codex','acp-antigravity']);
 assert.ok(attempts[1].prompt.includes(recoveryMarker));
 for(const call of calls.filter(call=>call.label!=='early:attempt-1-worker')) {
  assert.ok(!call.prompt.includes(recoveryMarker),call.label);
 }
 assert.equal(calls.find(call=>call.label==='early:cross-family-review-1').provider,'codex');
 assert.ok(result.modelAudit.some(row=>row.step==='early:attempt-1-worker'&&row.errorClass==='fallback_compact_payload'));
});

test('earlyStartRole is optional, nullable, closed, and accepts only worker or visual strings',async()=>{
 const {meta}=await roleHarness();
 const require=createRequire(import.meta.resolve('eslint'));
 const Ajv=require('ajv');
 const validate=new Ajv({nullable:true}).compile(meta.inputSchema);
 for(const extra of [{},{earlyStartRole:null},{earlyStartRole:'worker'},{earlyStartRole:'visual'}]) {
  assert.equal(validate({date:'2026-11-27',modelChains:chains,...extra}),true,JSON.stringify(validate.errors));
 }
 for(const extra of [{earlyStartRole:'architect'},{earlyStartRole:''},{earlyStartRole:1},{unknown:true}]) {
  assert.equal(validate({date:'2026-11-27',modelChains:chains,...extra}),false);
 }
 assert.deepEqual(meta.inputSchema.required,['date','modelChains']);
 assert.equal(meta.inputSchema.additionalProperties,false);
});

test('earlyStartRole selects the first role without changing the attempt budget or reviewer independence',async()=>{
 for(const earlyStartRole of [undefined,null,'worker','visual']) {
  const args={maxEarlyAttempts:1,modelChains:{...chains,visual:[chains.visual[1],chains.visual[0]]}};
  if(earlyStartRole!==undefined)args.earlyStartRole=earlyStartRole;
  const {calls,result}=await run({approved:false,args});
  const early=calls.filter(call=>call.label.startsWith('early:attempt-'));
  assert.equal(early.length,1);
  assert.equal(early[0].label,`early:attempt-1-${earlyStartRole==='visual'?'visual':'worker'}`);
  assert.notEqual(calls.find(call=>call.label==='early:cross-family-review-1').provider,early[0].provider);
  assert.equal(result.stage,'final-gate');noPublish(calls);
 }
 for(const [failedStages,nextRole] of [[['raw-photo','composed-frame'],'visual'],[['text'],'architect']]) {
  const {calls}=await run({approved:false,args:{earlyStartRole:'visual'},respond:label=>label==='early:cross-family-review-1'?
   {verified:false,earlyOk:false,scriptsClean:true,failedStages,blockingFindings:['fixture'],reason:'fixture'}:undefined});
  assert.deepEqual(calls.filter(call=>call.label.startsWith('early:attempt-')).map(call=>call.label),[
   'early:attempt-1-visual',`early:attempt-2-${nextRole}`,
  ]);
 }
});

test('early visual inspection keeps PROV-01 payload limits without weakening SAFE checks',async()=>{
 const {calls}=await run({approved:false});
 const prompt=calls.find(call=>call.label==='early:attempt-1-worker').prompt;
 for(const text of ['PROV-01','mobile-ui/frame-*.jpg','mobile-ui/sheet-*.jpg','9 000 000','10 000 000',
  'сериализованного','base64','несколько полных наборов','airouter-pool','shot-0','X ≤ 78%',
  'всех планах','episode-pregate.mjs','--phase early']) assert.ok(prompt.includes(text),text);
 assert.match(prompt,/размер[^.]*нельзя[^.]*не отправляй/);
});
for (const config of [{type:'normal'}, {type:'creative'}, {alreadyBuilt:true}, {type:'normal',respond:label=>label==='preflight:verify-disk'?{verified:false,reason:'retry'}:undefined}]) {
 test(`Final Gate rejection blocks publication: ${JSON.stringify({type:config.type,alreadyBuilt:config.alreadyBuilt,retry:!!config.respond})}`,async()=>{
  const {calls,result}=await run({...config,approved:false});
  assert.equal(result.status,'blocked');assert.equal(result.stage,'final-gate');noPublish(calls);
  for(const call of calls) {
   assert.ok(call.prompt.includes('docs/instructions/README.md'),call.label);
   assert.ok(call.prompt.includes('/assets/promo-review/editorial.md'),call.label);
   assert.ok(call.prompt.includes('providers-and-payloads.md'),call.label);
  }
  if(!config.alreadyBuilt) assert.ok(calls.some(c=>c.label==='assets:scriptwriter'));
 });
}
test('early failure routes visual correction and then reaches Final Gate',async()=>{
 const {calls,result}=await run({approved:false,respond:label=>label==='early:cross-family-review-1'?{verified:false,earlyOk:false,scriptsClean:true,failedStages:['composed-frame'],blockingFindings:['fixture'],reason:'fixture'}:undefined});
 assert.ok(calls.some(c=>c.label==='early:attempt-2-visual'));
 assert.equal(result.stage,'final-gate');noPublish(calls);
});
test('early attempt budget is finite and blocks rendering',async()=>{
 const {calls,result}=await run({respond:label=>label.startsWith('early:cross-family-review-')?{verified:false,earlyOk:false,scriptsClean:true,failedStages:['text'],blockingFindings:['fixture'],reason:'fixture'}:undefined});
 assert.equal(result.stage,'early-preproduction');assert.equal(result.status,'blocked');
 assert.equal(calls.filter(c=>c.label.startsWith('early:attempt-')).length,2);
 assert.ok(calls.some(c=>c.label==='early:attempt-2-architect'));
 assert.ok(!calls.some(c=>c.label.startsWith('phase2:')));noPublish(calls);
});
test('locked render audio repair runs architect once',async()=>{
 const {calls,result}=await run({approved:false,respond:label=>label==='phase2:locked-render-and-audit'?{ok:false,blockClass:'audio_defect',summary:'fixture'}:undefined});
 assert.equal(calls.filter(c=>c.label==='phase2:architect-triage').length,1);
 assert.equal(result.stage,'final-gate');noPublish(calls);
});
test('real code bug stops before assets; empty objects in happy scenarios do not',async()=>{
 const {calls,result}=await run({respond:label=>label==='architect:episode-brief'?{codeBug:{file:'scripts/fixture.mjs',symptom:'fixture',reproduction:'fixture'}}:undefined});
 assert.equal(result.blockClass,'code_bug');assert.equal(result.stage,'episode-architect');noPublish(calls);
 assert.ok(!calls.some(c=>c.label.startsWith('assets:')));
});
test('413 is never retried with an unchanged prompt',async()=>{
 let attempts=0;
 await assert.rejects(run({respond:label=>{if(label==='preflight:oauth-and-infra'){attempts++;throw Error('413 Payload Too Large');}}}),/413/);
 assert.equal(attempts,1);
});
test('transient transport failure uses a bounded alternative model',async()=>{
 const {calls,result}=await run({approved:false,alreadyBuilt:true,respond:(label,count)=>{if(label==='preflight:oauth-and-infra'&&count===1)throw Error('503 Service Unavailable');}});
 const attempts=calls.filter(c=>c.label==='preflight:oauth-and-infra');
 assert.equal(attempts.length,2);
 assert.equal(attempts[0].provider,'codex');
 assert.equal(attempts[1].provider,'acp-antigravity');
 assert.equal(attempts[1].model,'gemini-4-hydrogen');
 assert.equal(attempts[1].reasoningLevel,'medium');
 assert.equal(result.status,'blocked');
 assert.equal(result.stage,'final-gate');noPublish(calls);
});
test('provider warning banner corrupting JSON triggers quota fallback instead of schema abort',async()=>{
 const {calls,result}=await run({approved:false,alreadyBuilt:true,respond:(label,count)=>{if(label==='preflight:oauth-and-infra'&&count===1)throw Error('Structured output failed after 2 corrective turns: worker JSON response is corrupt: Unexpected token \'⚠\', "⚠ Third-pa"... is not valid JSON');}});
 assert.equal(calls.filter(c=>c.label==='preflight:oauth-and-infra').length,2);
 assert.equal(result.stage,'final-gate');noPublish(calls);
});
test('scheduled publication requires successful independent readback',async()=>{
 const {calls,result}=await run();
 assert.equal(result.status,'published');
 assert.ok(calls.find(c=>c.label==='publish:youtube-scheduled').prompt.includes('private + publishAt'));
 assert.ok(calls.find(c=>c.label==='publish:verify-readback').prompt.includes('privacyStatus'));
 const failed=await run({readback:false});assert.equal(failed.result.status,'blocked');assert.equal(failed.result.blockClass,'publish_blocker');
});
test('publishScheduled=false completes without publishing',async()=>{
 const {calls,result}=await run({args:{publishScheduled:false}});
 assert.equal(result.status,'approved');noPublish(calls);
});
test('all reached normal, creative and retry prompts resolve domains and rule anchors',async()=>{
 const scenarios = [
  {}, {type:'creative'}, {alreadyBuilt:true},
  {respond:label=>label==='early:cross-family-review-1'?{verified:false,earlyOk:false,scriptsClean:true,failedStages:['composed-frame'],blockingFindings:['fixture'],reason:'fixture'}:undefined},
  {respond:label=>label.startsWith('early:cross-family-review-')?{verified:false,earlyOk:false,scriptsClean:true,failedStages:['text'],blockingFindings:['fixture'],reason:'fixture'}:undefined},
  {respond:label=>label==='phase2:locked-render-and-audit'?{ok:false,blockClass:'audio_defect',summary:'fixture'}:undefined},
  {respond:label=>label==='preflight:verify-disk'?{verified:false,reason:'retry'}:undefined},
  {respond:label=>label==='publish:youtube-scheduled'?{ok:false,summary:'retry upload'}:undefined},
 ];
 const calls=(await Promise.all(scenarios.map(config=>run(config)))).flatMap(result=>result.calls);
 const registry=new Map();
 for (const base of [new URL('docs/instructions/',root),new URL('../otgolosok-shorts/assets/promo-review/',root)]) {
  for(const name of fs.readdirSync(base).filter(name=>name.endsWith('.md'))) {
   const body=fs.readFileSync(new URL(name,base),'utf8');
   for(const match of body.matchAll(/^## ([A-Z]+-\d+)$/gm)) registry.set(match[1],{name,body,url:new URL(name,base)});
  }
 }
 for(const call of calls) {
  assert.ok(call.prompt.includes('docs/instructions/README.md'),call.label);
  for(const domain of ['engineering.md','providers-and-payloads.md','orchestration.md','episode-state.md','verification.md','publication.md','operations.md','editorial.md','visual.md','audio.md','packaging.md']) assert.ok(call.prompt.includes(domain),`${call.label}: ${domain}`);
  for(const match of call.prompt.matchAll(/\b(?:ENG|PROV|ORCH|STATE|VERIFY|PUB|OPS|EDIT|VIS|PACK|AUDIO)-\d+\b/g)) assert.ok(registry.has(match[0]),`${call.label}: ${match[0]}`);
  const links = [...call.prompt.matchAll(/\[([A-Z]+-\d+)\]\(([^)]+)\)/g)];
  assert.ok(links.length > 0, `${call.label}: no canonical links`);
  for (const [, ruleId, target] of links) {
   const url = new URL(target, new URL('.bb/workflows/daily-episode.js', root));
   assert.equal(url.hash, `#${ruleId.toLowerCase()}`, `${call.label}: ${target}`);
   url.hash = '';
   const canonical = registry.get(ruleId);
   assert.ok(canonical, `${call.label}: ${ruleId}`);
   assert.equal(url.href, canonical.url.href, `${call.label}: noncanonical path ${target}`);
   const body = fs.readFileSync(url, 'utf8');
   assert.ok(body.split('\n').includes(`## ${ruleId}`), `${call.label}: missing heading ${target}`);
  }
 }
 const expected={'architect:episode-brief':'STATE-01','assets:researcher':'EDIT-01','assets:media-hunter':'VIS-01','assets:scriptwriter':'EDIT-04','early:attempt-1-worker':'STATE-03','early:cross-family-review-1':'VERIFY-01','phase2:locked-render-and-audit':'STATE-04','final-gate:independent-verify':'VERIFY-02','publish:youtube-scheduled':'PUB-01','publish:verify-readback':'PUB-02'};
 for(const [label,rule] of Object.entries(expected)) assert.ok(calls.find(call=>call.label===label)?.prompt.includes(rule),`${label}: ${rule}`);
});

test('real owner approval binds composed-frame to current inputs and never bypasses Final Gate', async t => {
 const {default:os} = await import('node:os');
 const {default:path} = await import('node:path');
 const {createOwnerPreproductionApproval,ownerPreproductionWaiver,recordOwnerWaiver} =
  await import('../../otgolosok-creative/scripts/owner-preproduction-approval.mjs');
 const project=fs.mkdtempSync(path.join(os.tmpdir(),'workflow-waiver-'));
 t.after(()=>fs.rmSync(project,{recursive:true,force:true}));
 const date='2026-11-27',work=path.join(project,`tomorrow-${date}`);
 fs.mkdirSync(work);fs.mkdirSync(path.join(project,'scripts'));
 fs.writeFileSync(path.join(project,'scripts/normal-visual-treatment.mjs'),'fixture');
 fs.writeFileSync(path.join(work,'script.json'),'fixture');
 fs.writeFileSync(path.join(work,'prepared.json'),JSON.stringify({storyPhotos:[{photo:{sha1:'fixture'}}]}));
 const review={scores:{composition:6},checks:[{code:'photos',status:'failed'}],corrections:['fixture']};
 const check=()=>ownerPreproductionWaiver({work,project,stage:'composed-frame',review});
 assert.equal(check(),null);
 createOwnerPreproductionApproval({runDir:work,date,instruction:'Synthetic test approval',project});
 const waiver=check();assert.ok(waiver);
 const receipt=recordOwnerWaiver({work,stage:'composed-frame',reviewKey:'fixture',review,waiver});
 assert.equal(JSON.parse(fs.readFileSync(receipt)).approval.approvalSha256,waiver.approvalSha256);
 assert.equal(ownerPreproductionWaiver({work,project,stage:'raw-photo',review}),null);
 for (const code of ['facts','rights','visualEvidence','derivativeBinding']) {
  assert.equal(ownerPreproductionWaiver({work,project,stage:'composed-frame',review:{...review,checks:[{code,status:'failed'}]}}),null,code);
 }
 const preparedFile=path.join(work,'prepared.json');
 const originalPrepared=fs.readFileSync(preparedFile);
 fs.writeFileSync(preparedFile,JSON.stringify({storyPhotos:[{photo:{sha1:'different-photo'}}]}));
 assert.equal(check(),null,'changed photos invalidate approval');
 fs.writeFileSync(preparedFile,originalPrepared);
 const treatmentFile=path.join(project,'scripts/normal-visual-treatment.mjs');
 fs.writeFileSync(treatmentFile,'changed treatment');
 assert.equal(check(),null,'changed treatment invalidates approval');
 fs.writeFileSync(treatmentFile,'fixture');
 assert.ok(check(),'restored current inputs match approval');
 const scenario=()=>run({approved:false,respond:label=>label.startsWith('early:cross-family-review-')?
  {verified:!!check(),earlyOk:!!check(),scriptsClean:true,failedStages:check()?[]:['composed-frame'],blockingFindings:check()?[]:['stale approval'],reason:'real input binding'}:undefined});
 const valid=await scenario();assert.equal(valid.result.stage,'final-gate');noPublish(valid.calls);
 fs.writeFileSync(path.join(work,'script.json'),'changed');
 assert.equal(check(),null);
 const stale=await scenario();assert.equal(stale.result.stage,'early-preproduction');noPublish(stale.calls);
});

test('explicit three-attempt budget is respected for creative editorial repairs',async()=>{
 const {calls,result}=await run({type:'creative',args:{maxEarlyAttempts:3},respond:label=>label.startsWith('early:cross-family-review-')?{verified:false,earlyOk:false,scriptsClean:true,failedStages:['text'],blockingFindings:['fixture'],reason:'fixture'}:undefined});
 assert.equal(result.stage,'early-preproduction');
 assert.equal(calls.filter(c=>c.label.startsWith('early:attempt-')).length,3);
 assert.ok(calls.some(c=>c.label==='early:attempt-3-architect'));noPublish(calls);
});

test('publication repair is bounded and still requires independent readback',async()=>{
 const {calls,result}=await run({respond:label=>label==='publish:youtube-scheduled'?{ok:false,summary:'upload receipt unavailable'}:undefined});
 assert.equal(result.status,'published');
 assert.equal(calls.filter(call=>call.label==='publish:architect-repair').length,1);
 assert.equal(calls.filter(call=>call.label==='publish:verify-readback').length,1);
});

test('scriptsClean failure blocks render even with passed early receipts',async()=>{
 const {calls,result}=await run({respond:label=>label.startsWith('early:cross-family-review-')?{verified:true,earlyOk:true,scriptsClean:false,failedStages:[],blockingFindings:['worker modified scripts'],reason:'dirty worker scripts'}:undefined});
 assert.equal(result.stage,'early-preproduction');
 assert.equal(result.blockClass,'code_bug');
 assert.ok(!calls.some(call=>call.label.startsWith('phase2:')));
 noPublish(calls);
});

// Mock проверяет переходы workflow, но не понимание моделью нормы VIS-02.
// Смысл «фото именно места» проверяется независимым сравнением канона и промптов с HEAD.
for (const [label, stage] of [['architect:episode-brief', 'episode-architect'], ['assets:media-hunter', 'parallel-assets']]) {
 test(`candidateUnfit from ${label} blocks subsequent production and publication`, async () => {
  const {calls,result}=await run({respond:current=>current===label ? {
   readyToProduce:true,planType:'normal',placeName:'fixture',assetsAlreadyReady:false,
   scriptAlreadyReady:false,candidateUnfit:true,ok:false,distinctPlacePhotos:1,
   commonsRequestsUsed:15,summary:'Only one place photo and two portraits',
  } : undefined});
  assert.equal(result.status,'blocked');
  assert.equal(result.stage,stage);
  assert.equal(result.blockClass,'candidate_unfit');
  noPublish(calls);
  assert.ok(!calls.some(c=>c.label.startsWith('early:') || c.label.startsWith('phase2:') || c.label.startsWith('final-gate:')));
  if(stage==='episode-architect') assert.ok(!calls.some(c=>c.label.startsWith('assets:')));
  else {
   assert.ok(!calls.some(c=>c.label==='assets:researcher' || c.label==='assets:scriptwriter' || c.label==='assets:verify-disk'), 'Media Gate candidateUnfit must stop before Researcher and Scriptwriter');
  }
  assert.ok(calls.find(c=>c.label===label).prompt.includes('visual.md#vis-02'));
  assert.ok(calls.find(c=>c.label===label).prompt.includes('photo-search.mjs'));
 });
}

test('candidateKey leaves Preflight and Plan Selection prompts identical for resumeRunId prefix caching and updates Episode Architect', async () => {
 const first = await run({args:{candidateKey:'osm:node:1'}, approved:false});
 const second = await run({args:{candidateKey:'osm:node:2'}, approved:false});
 const pre1 = first.calls.filter(c=>c.label.startsWith('preflight:') || c.label==='plan:select-candidate').map(c=>c.prompt);
 const pre2 = second.calls.filter(c=>c.label.startsWith('preflight:') || c.label==='plan:select-candidate').map(c=>c.prompt);
 assert.deepEqual(pre1, pre2, 'Preflight and Plan Selection prompts must not depend on candidateKey so resumeRunId caches Phases 1-2');
 const arch1 = first.calls.find(c=>c.label==='architect:episode-brief').prompt;
 const arch2 = second.calls.find(c=>c.label==='architect:episode-brief').prompt;
 assert.notEqual(arch1, arch2);
 assert.ok(arch2.includes('osm:node:2'));
});

test('plan:select-candidate runs before Episode Architect and blocks early if no proposal', async () => {
 const ok = await run({approved:false});
 const labels = ok.calls.map(c=>c.label);
 assert.ok(labels.indexOf('plan:select-candidate') > labels.indexOf('preflight:verify-disk'));
 assert.ok(labels.indexOf('plan:select-candidate') < labels.indexOf('architect:episode-brief'));
 assert.ok(ok.calls.find(c=>c.label==='plan:select-candidate').prompt.includes('--plan-only'));
 assert.ok(!ok.calls.find(c=>c.label==='architect:episode-brief').prompt.includes('запусти синхронно штатный локальный отбор'));

 const blocked = await run({respond:l=>l==='plan:select-candidate'?{ok:false,hasProposal:false,planType:'normal',codeBug:{},summary:'no eligible proposal'}:undefined});
 assert.equal(blocked.result.status,'blocked');
 assert.equal(blocked.result.stage,'plan-selection');
 assert.equal(blocked.result.blockClass,'candidate_unfit');
 assert.ok(!blocked.calls.some(c=>c.label==='architect:episode-brief'));
 noPublish(blocked.calls);
});

test('Media Hunter and Early Preproduction enforce Commons->PastVu API priority and SAFE framing pre-check', async () => {
 const res = await run({type:'normal', approved:false});
 const mediaPrompt = res.calls.find(c=>c.label==='assets:media-hunter').prompt;
 assert.ok(mediaPrompt.includes('Wikimedia Commons'));
 assert.ok(mediaPrompt.includes('--pastvu-cid'));
 assert.ok(mediaPrompt.includes('--save-cards'));
 assert.ok(mediaPrompt.includes('SAFE-КАДРИРОВАНИЕ'));
 const earlyPrompt = res.calls.find(c=>c.label==='early:attempt-1-worker').prompt;
 assert.ok(earlyPrompt.includes('mobile-ui/sheet-*.jpg'));
 assert.ok(earlyPrompt.includes('visual.md#vis-03'));
});

test('assets:verify-disk reads nested visual-material result fields and never demands workDir for normal', async () => {
 const normal = await run({type:'normal', approved:false});
 const normalVerify = normal.calls.find(c=>c.label==='assets:verify-disk').prompt;
 assert.ok(normalVerify.includes('result.score>=7'));
 assert.ok(normalVerify.includes('result.distinctSubjects>=3'));
 assert.ok(normalVerify.includes('не требуется по STATE-02'));
 const creative = await run({type:'creative', approved:false});
 const creativeVerify = creative.calls.find(c=>c.label==='assets:verify-disk').prompt;
 assert.ok(creativeVerify.includes('result.score>=7'));
 assert.ok(creativeVerify.includes('result.distinctSubjects>=3'));
 const archNormal = normal.calls.find(c=>c.label==='architect:episode-brief').prompt;
 assert.ok(archNormal.includes('episode-pregate.mjs'));
 assert.ok(archNormal.includes('НЕ сравнивай сырой sha256 файла'));
});
