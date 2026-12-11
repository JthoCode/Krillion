import { TIERS, matchAnswer, etDate, ROUND_MS, PREVIEW_MS } from './rules.mjs';
import { dailyPuzzle } from './daily-bank.mjs';
const KEY='ok:static:state';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
const write=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}}
const clone=x=>JSON.parse(JSON.stringify(x));
function state(run){const p=run.puzzle;return {date:run.date,dayNumber:p.dayNumber,sample:false,source:p.source,resetsAt:resetAt(run.date),prompts:p.prompts.map(({id,text})=>({id,text})),runId:run.runId,mode:run.mode,round:run.nextRound,roundStart:run.roundStart,pausedAt:run.pausedAt||null,serverNow:Date.now(),completed:!!run.completed,results:clone(run.results),score:run.results.reduce((s,r)=>s+r.score,0)};}
function resetAt(date){const [y,m,d]=date.split('-').map(Number);const n=new Date(Date.UTC(y,m-1,d+1,12));const day=n.toISOString().slice(0,10);const probe=new Date(day+'T04:00:00Z');return etDate(probe.getTime())===day?probe.getTime():Date.parse(day+'T05:00:00Z');}
function getRun(id){const db=read();return db.runs?.[id]||null;}
function saveRun(run){const db=read();db.runs??={};db.runs[run.runId]=run;db.activeDaily=run.mode==='daily'?run.runId:db.activeDaily;write(db);}
function getActiveDaily(date){const db=read(),run=db.runs?.[db.activeDaily];return run?.date===date&&run.mode==='daily'?run:null;}
export async function localApi(path,data){
 const [route,query='']=path.split('?');const params=new URLSearchParams(query);const date=etDate();
 if(route==='today'){const p=dailyPuzzle(date);return {date,dayNumber:p.dayNumber,sample:false,source:p.source,resetsAt:resetAt(date),prompts:p.prompts.map(({id,text})=>({id,text}))};}
 if(route==='start'){
  const mode=data?.practice?'practice':'daily';let run=mode==='daily'?getActiveDaily(date):null;
  if(!run){const puzzle=dailyPuzzle(date,mode==='practice');run={runId:crypto.randomUUID(),date,mode,puzzle,nextRound:0,roundStart:Date.now()+PREVIEW_MS,pausedAt:null,completed:false,results:[]};saveRun(run);}
  return state(run);
 }
 if(route==='state'){const run=getRun(params.get('run'));if(!run)throw new Error('Dive not found in this browser.');return state(run);}
 if(route==='next'){
  const run=getRun(data?.runId);if(!run)throw new Error('Dive not found in this browser.');if(run.pausedAt)throw new Error('Close the menu to resume your dive.');
  if(!run.completed&&run.roundStart===null)run.roundStart=Date.now()+PREVIEW_MS;saveRun(run);return state(run);
 }
 if(route==='pause'){
  const run=getRun(data?.runId);if(!run)throw new Error('Dive not found in this browser.');
  if(data.paused===true&&!run.completed&&run.roundStart!==null&&!run.pausedAt)run.pausedAt=Date.now();
  else if(data.paused===false&&run.pausedAt){run.roundStart+=Date.now()-run.pausedAt;run.pausedAt=null;}
  saveRun(run);return state(run);
 }
 if(route==='answer'){
  const run=getRun(data?.runId);if(!run)throw new Error('Dive not found in this browser.');
  if(run.pausedAt)throw new Error('Close the menu to resume your dive.');
  if(run.completed||run.roundStart===null||data.round!==run.nextRound)return {state:state(run),alreadyScored:true};
  const prompt=run.puzzle.prompts[run.nextRound],raw=typeof data.answer==='string'?data.answer.trim().slice(0,256):'',late=Date.now()>run.roundStart+ROUND_MS;
  const timely=!late||(data.timeout===true&&Date.now()<=run.roundStart+ROUND_MS+1500),match=raw&&timely?matchAnswer(raw,prompt.answers):null;
  if(!match&&raw&&!late&&!data.timeout)return {rejected:true,message:`“${raw}”: no echo. try again`};
  if(match?.correction&&data.confirm!==true&&!late&&!data.timeout&&data.previewCorrection!==false)return {correction:match.answer,original:raw};
  const result={round:run.nextRound,rawAnswer:raw||null,answer:match?.answer||null,tier:match?.tier||null,score:match?TIERS[match.tier].score:0,quip:match?.quip||null,promptText:prompt.text};
  run.results.push(result);run.nextRound++;run.roundStart=null;run.completed=run.nextRound===7;saveRun(run);
  return {result,state:state(run)};
 }
 if(route==='review'){
  const run=getRun(params.get('run'));if(!run?.completed)throw new Error('Finish your dive before opening the answer sheet.');
  return {prompts:run.puzzle.prompts.map(p=>({...p,answers:p.answers.map(a=>({...a,score:TIERS[a.tier].score})).sort((a,b)=>b.score-a.score||a.answer.localeCompare(b.answer))})),population:0,betterThan:null,dist:[]};
 }
 if(route==='feedback'){const db=read();db.feedback??=[];db.feedback.push({date,kind:data?.kind==='suggestion'?'suggestion':'rating',text:String(data?.text||'').slice(0,1000),createdAt:Date.now()});write(db);return {ok:true,localOnly:true};}
 throw new Error('This feature is not available in static mode.');
}
