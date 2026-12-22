import http from "http"; import fs from "fs"; import crypto from "crypto";
const fx=JSON.parse(fs.readFileSync("/tmp/claude-0/fixture.json")); const SID=fx.assignment.student_id, TID="11111111-1111-1111-1111-111111111111";
const db={profiles:[{id:SID,role:"student",username:"z",display_name:"ZiChen",created_at:""},{id:TID,role:"tutor",username:null,display_name:"William",created_at:""}],
 students:[{id:SID,year_group:"Year 5",interests:[],subjects:[],goals:[],points:0}],
 lessons:[{...fx.lesson,status:"scheduled",starts_at:new Date(Date.now()-6e4).toISOString(),ends_at:new Date(Date.now()+36e5).toISOString()}],
 assignments:[fx.assignment],assignment_keys:[{assignment_id:fx.assignment.id,answers:fx.answers}],visuals:fx.visuals,visual_links:fx.links,lesson_notes:[{lesson_id:fx.lesson.id,notes:fx.notes}],
 live_sessions:[],live_responses:[],live_answer_log:[],live_presence:[],live_notes:[],live_marks:[]};
const PK={live_responses:["session_id","question_key"],live_presence:["session_id"],live_notes:["session_id","question_key"],live_marks:["session_id","question_id"],session_notes:["session_id"],question_notes:["assignment_id","question_id"]};
const now=()=>new Date().toISOString(); let n=0;
const who=r=>{try{return JSON.parse(Buffer.from((r.headers.authorization||"").split(".")[1],"base64url")).sub}catch{return null}};
const lit=v=>v==="true"?true:v==="false"?false:v==="null"?null:v;
const val=(row,c)=>row[c];
function test(row,c,e){let not=false;if(e.startsWith("not.")){not=true;e=e.slice(4)}const i=e.indexOf("."),op=e.slice(0,i),v=e.slice(i+1);const x=val(row,c)??null;let r;
 if(op==="eq")r=String(x)===v;else if(op==="neq")r=String(x)!==v;else if(op==="is")r=x===lit(v);else if(op==="gte")r=String(x)>=v;else if(op==="in")r=v.slice(1,-1).split(",").map(s=>s.replace(/"/g,"")).includes(String(x));else r=true;return not?!r:r}
http.createServer((q,s)=>{let b="";q.on("data",d=>b+=d);q.on("end",()=>{
 const H={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","access-control-expose-headers":"*","content-type":"application/json"};
 const send=(c,j)=>{s.writeHead(c,H);s.end(j===undefined?"":JSON.stringify(j))};
 if(q.method==="OPTIONS")return send(200);
 const u=new URL(q.url,"http://x"),body=b?JSON.parse(b):null,me=who(q);
 if(u.pathname==="/db")return send(200,db);
 if(u.pathname.startsWith("/auth"))return send(200,{id:me,aud:"authenticated"});
 let m=u.pathname.match(/^\/rest\/v1\/rpc\/(.+)/);
 if(m){const p=body||{};
  if(m[1]==="live_ping"){const L=db.live_sessions.findLast(x=>x.student_id===me&&x.status==="live"&&!x.practice);if(L){db.live_presence=db.live_presence.filter(x=>x.session_id!==L.id);db.live_presence.push({session_id:L.id,page:p.p_page,question_key:p.p_key,tool:p.p_tool,seen_at:now()})}return send(200,null)}
  if(m[1]==="live_choose"){const L=db.live_sessions.find(x=>x.id===p.p_session);if(!L||L.stage!=="choice"||!L.choices.some(c=>c.q===p.p_q&&c.v===p.p_v))return send(400,{message:"closed"});const Q=fx.assignment.questions.find(x=>x.id===p.p_q);Object.assign(L,{stage:"question",question_id:p.p_q,variant:p.p_v,hints_shown:0,visual:null,game:null,explain:false,question_started_at:now(),updated_at:now(),pen:!!Q.pen});return send(200,null)}
  if(m[1]==="live_answer"){const k=db.assignment_keys[0].answers[p.p_key];const t=x=>x.trim().toLowerCase();const ok=p.p_final?(k==null?null:t(k)===t(p.p_answer)):null;
   let r=db.live_responses.find(x=>x.session_id===p.p_session&&x.question_key===p.p_key);if(!r){r={session_id:p.p_session,question_key:p.p_key,answer:null,correct:null,ms:null,submitted_at:null};db.live_responses.push(r)}
   r.draft=p.p_answer;r.updated_at=now();if(p.p_final){Object.assign(r,{answer:p.p_answer,correct:ok,ms:p.p_ms,submitted_at:now()});db.live_answer_log.push({id:++n,session_id:p.p_session,question_key:p.p_key,answer:p.p_answer,correct:ok,ms:p.p_ms,at:now()})}return send(200,null)}
  return send(200,m[1]==="topic_stats"?[]:null)}
 m=u.pathname.match(/^\/rest\/v1\/(.+)/); if(!m)return send(404,{});
 const T=m[1];db[T]??=[];const f=[...u.searchParams].filter(([k])=>!["select","order","limit","on_conflict","columns","offset"].includes(k));
 const hit=x=>f.every(([c,e])=>test(x,c,e));const single=(q.headers.accept||"").includes("pgrst.object");
 const out=(rows)=>single?(rows.length===1?send(200,rows[0]):send(406,{code:"PGRST116",details:"0 rows",message:""})):send(200,rows);
 if(q.method==="GET"){let r=db[T].filter(hit);if(T==="live_presence"&&me!==TID)r=[];const o=u.searchParams.get("order");if(o){const [c,d]=o.split(",")[0].split(".");r=[...r].sort((a,b)=>(a[c]>b[c]?1:-1)*(d==="desc"?-1:1))}const l=u.searchParams.get("limit");if(l)r=r.slice(0,+l);return out(r)}
 if(q.method==="PATCH"){if(T==="live_sessions"&&me!==TID)return send(200,[]);const r=db[T].filter(hit);r.forEach(x=>Object.assign(x,body,{updated_at:now()}));return out(r)}
 if(q.method==="POST"){const rows=(Array.isArray(body)?body:[body]).map(x=>{const t=now();const d=T==="live_sessions"?{id:crypto.randomUUID(),variant:"core",hints_shown:0,question_started_at:t,timer_visible:true,status:"live",created_at:t,updated_at:t,ended_at:null,general_notes:"",visual:null,game:null,pen:false,layout:null,undone_at:null,stage:"question",choices:null,explain:false}:T==="live_answer_log"?{id:++n,at:t}:{};
   const pk=PK[T];const old=pk&&db[T].find(y=>pk.every(k=>y[k]===x[k]));if(old){Object.assign(old,x);return old}const y={...d,...x};db[T].push(y);return y});return single?send(201,rows[0]):send(201,rows)}
 send(200,[])})}).listen(5400);
