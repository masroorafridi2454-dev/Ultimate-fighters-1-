// Friendly 1v1 by invite code: direct WebRTC link, Firestore only introduces the two phones.
// The host phone runs the match; the guest sends controls and draws what the host reports.
(()=>{
const el=(tag,css,txt)=>{const e=document.createElement(tag);e.style.cssText=css||'';if(txt)e.textContent=txt;return e};
const B='font:600 16px system-ui,sans-serif;border:0;border-radius:10px;padding:10px 16px;background:#e8b423;color:#111;margin:5px';
const open=el('button',B+';position:fixed;top:6px;left:50%;transform:translateX(-50%);margin:0;display:none','⚔ PLAY WITH FRIEND');
const box=el('div','position:fixed;inset:0;display:none;background:#000d;color:#fff;font:16px system-ui,sans-serif;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:10px');
const msg=el('div','margin:8px;max-width:90%'),make=el('button',B,'Create room'),input=el('input','font:20px system-ui;padding:8px;width:9em;text-align:center;text-transform:uppercase'),join=el('button',B,'Join'),share=el('button',B,'Share invite'),close=el('button',B+';background:#fff','Close');
input.placeholder='CODE';input.maxLength=6;box.append(msg,make,input,join,share,close);document.body.append(open,box);
let pc,ch,host=false,room,unsub,hold,remote={},snd=[],before,guestWho,ready=false,heard=0;
const say=s=>msg.textContent=s;
const show=()=>{box.style.display='flex';share.style.display='none';make.style.display=join.style.display=input.style.display='';say('Both players use the fighter selected on their menu.')};
function leave(note){if(unsub)unsub();unsub=null;if(host&&room)room.delete().catch(()=>{});room=null;const p=pc;pc=ch=null;if(p)p.close();
 if(kind=='online'){restore();kind='versus';mode='menu';shots=[];touches.clear();stickX=stickY=0}if(note){show();say(note)}else box.style.display='none'}
open.onclick=show;close.onclick=()=>leave();
setInterval(()=>open.style.display=mode=='menu'&&box.style.display=='none'?'block':'none',200);
function restore(){if(!before)return;const s=JSON.parse(before);for(const k of['coins','wins','losses','m','w','xp','got','stats'])if(k in s)save[k]=s[k];before=null;store()}
async function peer(){if(!firebase.auth().currentUser)await firebase.auth().signInAnonymously();
 const p=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
 p.onconnectionstatechange=()=>{if(p==pc&&['failed','disconnected','closed'].includes(p.connectionState))setTimeout(()=>{if(p==pc&&p.connectionState!='connected')leave('Connection lost. Some mobile networks block direct links; try Wi-Fi.')},6000)};return p}
const gathered=p=>new Promise(r=>{if(p.iceGatheringState=='complete')return r();p.addEventListener('icegatheringstatechange',()=>p.iceGatheringState=='complete'&&r());setTimeout(r,4000)});
function wire(c){ch=c;c.onopen=()=>{heard=Date.now();if(host)say('Friend connected…');else c.send(JSON.stringify({who:names[save.me]}))};
 c.onclose=()=>{if(ch==c)leave('Your friend left the match.')};
 c.onmessage=e=>{heard=Date.now();let d;try{d=JSON.parse(e.data)}catch(x){return}
  if(host){if(d.who&&names.includes(d.who)){guestWho=d.who;start()}else if(d.i){const q=remote.presses||[];remote=d.i;remote.presses=q.concat(d.i.presses||[]).slice(-4)}}else if(d.a)apply_(d)}}
make.onclick=async()=>{try{leave();show();say('Creating room…');host=true;pc=await peer();wire(pc.createDataChannel('g'));
 await pc.setLocalDescription(await pc.createOffer());await gathered(pc);
 const abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',code=[...crypto.getRandomValues(new Uint8Array(6))].map(n=>abc[n%32]).join('');
 room=firebase.firestore().collection('rooms').doc(code);
 await room.set({host:firebase.auth().currentUser.uid,offer:pc.localDescription.sdp,created:Date.now()});
 say('Room code: '+code+'  ·  waiting for your friend');make.style.display=join.style.display=input.style.display='none';share.style.display='';
 const link=location.origin+location.pathname+'?room='+code;
 share.onclick=()=>navigator.share?navigator.share({title:'Fight me',text:'Room '+code,url:link}).catch(()=>{}):navigator.clipboard.writeText(link).then(()=>say('Link copied. Code: '+code));
 unsub=room.onSnapshot(d=>{const v=d.data();if(v&&v.answer&&pc&&!pc.currentRemoteDescription)pc.setRemoteDescription({type:'answer',sdp:v.answer})})
}catch(e){leave('Could not create the room ('+(e.code||e.message)+'). Check that the new Firebase rules are published.')}};
join.onclick=async()=>{const code=input.value.trim().toUpperCase();if(code.length!=6)return say('Enter the 6-character code.');
 try{leave();show();say('Joining…');host=false;const r=firebase.firestore().collection('rooms').doc(code);pc=await peer();const v=(await r.get()).data();
 if(!v||v.answer||Date.now()-v.created>36e5)return leave('That room does not exist or is already taken.');
 pc.ondatachannel=e=>wire(e.channel);await pc.setRemoteDescription({type:'offer',sdp:v.offer});
 await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);await r.update({answer:pc.localDescription.sdp});say('Connecting…')
}catch(e){leave('Could not join ('+(e.code||e.message)+').')}};
// both fighters start equal: no upgrades in friend matches
function start(){before??=JSON.stringify(save);kind='online';newMatch();lvl=1;p1=fighter(names[save.me],420,1);p2=fighter(guestWho,860,-1);for(const f of[p1,p2])f.max=f.hp;remote={};hold={m:'',n:0,used:false};box.style.display='none'}
// same stick rules as the local player
function controls(r,me,foe){let press=(r.presses||[]).shift()||'';if(press=='aw'){awaken(me);press=''}
 const dir=Math.sign(r.x||0),up=r.y<0,down=r.y>0,fw=dir*(foe.x>=me.x?1:-1),at=up?(fw>0?'uf':fw<0?'ub':'u'):down?(fw>0?'df':fw<0?'db':'d'):fw>0?'f':fw<0?'b':'n';
 const move=up?(at=='ub'?'flip':'jump'):(at=='db'||at=='df')?'roll':'';
 if(['light','kick','heavy','trick'].includes(press))hold.used=true;
 if(move){if(hold.m!=move&&!hold.used)hold={m:move,n:0,used:false};if(!hold.used&&++hold.n==8){press=move;hold.used=true}}
 else{if(hold.m=='jump'&&!hold.used&&!down)press='jump';if(!up&&!down)hold={m:'',n:0,used:false}}
 return{dir:at,x:move=='jump'&&fw==0?0:dir,down,block:r.block,charge:r.charge,press}}
const think0=think,tick0=tick,tone0=tone,awaken0=awaken,pause0=pause;
think=(me,o)=>kind=='online'?controls(remote,me,o):think0(me,o);
tone=(...a)=>{if(kind=='online'&&host&&snd.length<6)snd.push(a);tone0(...a)};
awaken=f=>{if(kind=='online'&&!host){if(f.aw>=100)ready=true}else awaken0(f)};
pause=()=>{if(kind!='online')return pause0();if(confirm('Leave the match?'))leave()};
tick=()=>{if(kind!='online')return tick0();if(host){tick0();if(mode=='over')restore()}};
const pack=f=>{const o={...f};delete o.sm;delete o.at;delete o.sk;return o};
setInterval(()=>{if(kind!='online')return;
 if(Date.now()-heard>8000)return leave('Lost contact with your friend.');
 if(!ch||ch.readyState!='open')return;
 if(host){if(ch.bufferedAmount>60000)return;ch.send(JSON.stringify({a:pack(p1),b:pack(p2),s:shots.map(s=>({...s,f:s.f==p1?0:1})),timer,stage,mode,cine,spark,shake,flash,pops,fx:fx.slice(-50),snd}));snd=[]}
 else{const v=[...touches.values()],presses=[];if(press){presses.push(press);press=''}if(ready){presses.push('aw');ready=false}
  ch.send(JSON.stringify({i:{x:Math.max(-1,Math.min(1,stickX+(keys.d?1:0)-(keys.a?1:0))),y:keys.w?-1:keys.s?1:stickY,block:keys.o||v.includes('block'),charge:keys.u||v.includes('power'),presses}}))}},33);
function apply_(d){if(kind!='online'){before??=JSON.stringify(save);kind='online';newMatch();p1=fighter(d.b.who,860,-1);p2=fighter(d.a.who,420,1);box.style.display='none'}
 // the guest's own fighter is always p1, so the left health bar and buttons are theirs
 if(p1.who!=d.b.who)p1=fighter(d.b.who,860,-1);if(p2.who!=d.a.who)p2=fighter(d.a.who,420,1);
 Object.assign(p1,d.b,{px:d.b.x,py:d.b.y});Object.assign(p2,d.a,{px:d.a.x,py:d.a.y});shots=d.s.map(s=>({...s,f:s.f?p1:p2}));({timer,stage,cine,spark,shake,flash,pops,fx}=d);for(const a of d.snd)tone0(...a);
 if(d.mode=='over'){const a=p1.hp/p1.max,b=p2.hp/p2.max;p1.result=a>b?'VICTORY':a<b?'DEFEAT':'DRAW';touches.clear()}mode=d.mode}
const down0=c.onpointerdown;
c.onpointerdown=e=>{if(kind=='online'&&mode=='over'){const p=pos(e);if(inside(p,[440,400,400,80]))leave();else if(host&&inside(p,[440,300,400,80])){restore();start()}return}down0(e)};
// quick match: one open seat in lobby/quick; leaderboard counts quick-match wins
let quick=false,counted=false;
const fs=()=>firebase.firestore(),me=()=>firebase.auth().currentUser;
const fast=el('button',B,'⚡ Quick match'),top10=el('button',B,'🏆 Leaderboard');box.insertBefore(fast,make);box.insertBefore(top10,close);
fast.onclick=async()=>{try{leave();show();say('Looking for an opponent…');if(!me())await firebase.auth().signInAnonymously();const seat=fs().collection('lobby').doc('quick');
 const found=await fs().runTransaction(async tx=>{const d=await tx.get(seat),v=d.exists&&d.data();if(v&&v.host!=me().uid&&Date.now()-v.t<9e4){tx.delete(seat);return v.code}return null});
 quick=true;if(found){input.value=found;await join.onclick();return}
 await make.onclick();if(!room)return;await seat.set({code:room.id,host:me().uid,t:Date.now()});say('Waiting for an opponent… keep this screen open.')
}catch(e){leave('Quick match failed ('+(e.code||e.message)+'). Publish the new Firebase rules.')}};
for(const b of[make,join])b.addEventListener('click',()=>quick=false);
async function record(){const ref=fs().collection('board').doc(me().uid),d=await ref.get(),wins=(d.exists?d.data().wins:0)+1;await ref.set({name:(save.profile?.name||'Fighter').slice(0,14),wins,t:Date.now()})}
setInterval(()=>{if(kind!='online')return;if(mode=='fight')counted=false;else if(mode=='over'&&quick&&!counted){counted=true;if(p1.result=='VICTORY')record().catch(()=>{})}},300);
top10.onclick=async()=>{try{say('Loading…');const q=await fs().collection('board').orderBy('wins','desc').limit(10).get();
 msg.style.whiteSpace='pre-line';say(q.docs.length?'Quick match wins\n'+q.docs.map((d,i)=>(i+1)+'.  '+String(d.data().name).slice(0,14)+'  —  '+d.data().wins).join('\n'):'No quick match wins yet.')}catch(e){say('Leaderboard unavailable ('+(e.code||e.message)+').')}};
const code=new URLSearchParams(location.search).get('room');if(code){show();input.value=code;say('Invited to room '+code+'. Tap Join.')}
})();
