const {chromium}=require("playwright");const fs=require("fs");const fx=JSON.parse(fs.readFileSync("/tmp/claude-0/fixture.json"));
const SID=fx.assignment.student_id,TID="11111111-1111-1111-1111-111111111111",B="http://localhost:5199/portal";
const tok=id=>{const e=o=>Buffer.from(JSON.stringify(o)).toString("base64url");return e({alg:"HS256",typ:"JWT"})+"."+e({sub:id,exp:4e9,role:"authenticated"})+".x"};
const sess=id=>JSON.stringify({access_token:tok(id),refresh_token:"r",token_type:"bearer",expires_in:9e8,expires_at:4e9,user:{id,aud:"authenticated",email:"a@b.c"}});
let fails=0;const ok=(c,m)=>{console.log((c?"PASS ":"FAIL ")+m);if(!c)fails++};
const db=async()=>(await fetch("http://localhost:5400/db")).json();
(async()=>{const br=await chromium.launch();
 const mk=async(id,vp)=>{const c=await br.newContext({viewport:vp,locale:"en-GB"});await c.addInitScript(v=>localStorage.setItem("wp-tutoring-auth",v),sess(id));const p=await c.newPage();p.on("pageerror",e=>{ok(false,"page error "+e.message)});return p};
 const t=await mk(TID,{width:1440,height:1000}),z=await mk(SID,{width:1180,height:820});
 const see=async(p,txt,m)=>{try{await p.getByText(txt).filter({visible:true}).first().waitFor({timeout:9000});ok(true,m)}catch{ok(false,m);await p.screenshot({path:"fail.png",fullPage:true})}};
 await z.goto(B);await see(z,"Hi ZiChen!","ZiChen's dashboard opens");
 ok(await z.getByText("William is here").count()===0,"nothing about a lesson before it starts");
 await t.goto(`${B}/tutor/${SID}/live/${fx.assignment.id}`);await t.getByRole("button",{name:/Start live lesson/}).click();
 await see(z,"Your lesson has started","lesson appears on his dashboard without a press");
 ok(await z.getByText("What are you much better at").count()===0,"no question shows until pushed");
 ok(!(await z.getByRole("heading",{name:"Lessons"}).isVisible()),"rest of dashboard folded away");
 await z.screenshot({path:"z1-ready.png"});
 await see(t,"ZiChen is here. Nothing is on his screen yet.","console says he's here, screen clear");await t.screenshot({path:"t1-ready.png"});
 const next=t.getByRole("region",{name:"Next"});
 await next.getByRole("button",{name:/^Core/}).click();await see(z,"What are you much better at","warm-up appears by itself");
 await next.getByRole("button",{name:/^Core/}).click();await see(z,"Build a factor tree for 12","Q2 appears");
 await see(t,"ZiChen is looking at the question","console sees him on the question");
 // scroll past / go elsewhere
 await z.getByText("Show the rest of my dashboard").click();await z.setViewportSize({width:1180,height:380});await z.evaluate(()=>scrollTo(0,1e6));
 await see(t,"He's on his dashboard, below the lesson","console sees him scrolled below the lesson");
 await next.getByRole("button",{name:/^Core/}).click();await z.waitForTimeout(4500);
 ok(await z.evaluate(()=>{const r=document.querySelector('[aria-label="Live lesson"]').getBoundingClientRect();return r.top>-5&&r.top<300}),"new question scrolls into view");await z.setViewportSize({width:1180,height:820});
 await see(z,"build a factor tree for 48","Q3 appears");
 // other page
 await z.getByRole("link",{name:/See what's coming/}).first().click();await see(z,"William is here for your lesson","bar on other pages");
 await see(t,/He's on preview/,"console sees which page he's on");
 await see(t,"Next: he picks one of two","Next offers the pair");await z.waitForTimeout(3000);
 await next.getByRole("button",{name:"Let him choose"}).click();await see(z,"You choose. Which one?","choice pulls him back from the other page");await z.waitForTimeout(500);
 await see(t,"ZiChen is choosing between two questions","console sees him choosing");await z.screenshot({path:"z2-choice.png"});await t.screenshot({path:"t2-choice.png"});
 await z.getByRole("button",{name:/Hockey teams/}).click();await see(z,"28 players split","his pick opens");
 await see(t,"Q5/17 · Core","console follows his pick");ok((await db()).live_sessions[0].pen===true,"pen label follows pick");
 await z.locator('[aria-label="Live lesson"] input').first().fill("7");await see(t,/ZiChen is typing/,"console sees typing live");await z.getByRole("button",{name:"Send answer"}).click();
 await see(z,"Your turn to teach","explain card after sending");await z.screenshot({path:"z3-explain.png"});await see(t,"has sent an answer","console sees the answer");await t.screenshot({path:"t3-answer.png"});
 ok((await db()).live_answer_log[0].correct===true,"answer marked right");
 // drag game to top under a question
 await t.getByLabel("Game",{exact:true}).selectOption("letter-leap");await see(z,"Game time: Letter Leap","game under the question");
 const rows=t.getByRole("region",{name:"His screen order"}).locator("li");await rows.filter({hasText:"Game"}).dragTo(rows.first());await t.waitForTimeout(600);
 ok((await db()).live_sessions[0].layout?.[0]==="game","drag puts the game at the top");await z.waitForTimeout(3500);
 ok(await z.evaluate(()=>document.querySelector("iframe").getBoundingClientRect().top<document.querySelector('[aria-label="Live lesson"] form').getBoundingClientRect().top),"his page shows the game first");
 // planned game
 await next.getByRole("button",{name:/Prime Time/}).click();await see(z,"Game time: Prime Time","round game takes the screen");await z.waitForTimeout(1200);
 ok(await z.getByText("28 players split").count()===0,"only the game is showing");
 await see(t,/ZiChen is playing Prime Time/,"console follows the game");
 await t.getByRole("button",{name:/Ask him to explain/}).click();await see(z,"Stop for a moment and tell William","explain works during a game");await z.screenshot({path:"z4-game.png"});await t.screenshot({path:"t4-game.png"});
 await next.getByRole("button",{name:/^Core/}).click();await see(z,"a flying animal","next goes to Round 2, skipping the unpicked question");ok(await z.locator("iframe").count()===0,"game comes off");
 await t.getByRole("button",{name:"Clear his screen"}).click();await see(z,"Things will appear here","clear screen");
 ok(/Q7/.test(await next.innerText()),"after clearing, Next moves on");
 // rest of the plan
 const seen=[];for(let i=0;i<12;i++){const x=(await next.innerText()).split("\n")[0];seen.push(x);const b=next.getByRole("button",{name:/^Core|Let him choose|on his screen$/}).first();if(/last/.test(x))break;await b.click();await t.waitForTimeout(400);
  const s=(await db()).live_sessions[0];if(s.stage==="choice"){await z.getByText("You choose. Which one?").waitFor({timeout:9000});const n=z.locator('[aria-label="Live lesson"] .grid button').first();await n.waitFor({timeout:8000});await n.click();await t.getByText(/Q\d+\/17 · Core/).waitFor({timeout:9000})}}
 console.log(seen);ok(seen.length===12&&/last/.test(seen.at(-1)),"plan runs to the end");
 await t.getByRole("button",{name:"End lesson"}).click();await see(z,"Lesson complete!","finish screen");await z.getByRole("button",{name:"Back to my dashboard"}).click();ok(await z.getByText("Hi ZiChen!").isVisible()&&await z.getByText("Lesson complete!").count()===0,"back to dashboard");
 // practice run via view-as, phone width
 await t.goto(`${B}/tutor/${SID}/live/${fx.assignment.id}`);await t.getByLabel("Practice run").check();await t.getByRole("button",{name:"Start practice run"}).click();
 const v=await mk(TID,{width:390,height:844});await v.goto(`${B}/tutor/${SID}/as/live`);await see(v,"Your lesson has started","practice run in View as, old link redirects");
 ok(await z.getByText("William is here").count()===0,"practice never reaches ZiChen");
 await t.getByRole("button",{name:/Offer him any two/}).click();await t.getByRole("region",{name:"Offer a choice of two"}).getByRole("button",{name:"Let him choose"}).click();await see(v,"You choose. Which one?","any two can be offered");await v.waitForTimeout(400);await v.screenshot({path:"v-phone.png"});
 ok(await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"no sideways scroll on a phone");
 await v.locator('[aria-label="Live lesson"] .grid button').last().click();await see(v,"Build a factor tree for 12","practice pick opens");
 console.log("fails",fails);await br.close()})().catch(e=>{console.error(e);process.exit(1)});
