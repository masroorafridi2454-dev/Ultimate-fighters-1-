// Guest and Google sign-in with cloud saves. The game keeps working if Firebase is unreachable.
(()=>{
const bar=document.createElement('div');
bar.style.cssText='position:fixed;bottom:calc(2px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);display:flex;gap:8px;align-items:center;white-space:nowrap;font:13px system-ui,sans-serif;color:#fff;background:#000a;padding:3px 8px;border-radius:14px';
const label=document.createElement('span'),btn=document.createElement('button');
btn.style.cssText='font:inherit;border:0;border-radius:10px;padding:3px 10px;background:#fff;color:#111';btn.hidden=true;
bar.append(label,btn);document.body.append(bar);
setInterval(()=>bar.style.display=mode=='menu'?'flex':'none',200);
const say=s=>label.textContent=s;
if(typeof firebase=='undefined'){say('Offline: progress saved on this phone');return}
firebase.initializeApp({apiKey:"AIzaSyDAWQhLleE9Z_KZWY0BHOuoFZK8Tn4tiww",authDomain:"project-ascension-64370.firebaseapp.com",projectId:"project-ascension-64370",storageBucket:"project-ascension-64370.firebasestorage.app",messagingSenderId:"427284164824",appId:"1:427284164824:web:cb0c9a827e6204c2a3a7ad"});
const auth=firebase.auth(),db=firebase.firestore();
const local=()=>{try{localStorage.setItem('pa',JSON.stringify(save))}catch(e){}};
const played=s=>(s.wins||0)+(s.losses||0);
function take(data){for(const k of Object.keys(save))delete save[k];Object.assign(save,data);layout()}
let timer=0,busy=false,again=false;
async function sync(){const u=auth.currentUser;if(!u)return;if(busy){again=true;return}busy=true;
 try{const ref=db.collection('users').doc(u.uid);
  const out=await db.runTransaction(async tx=>{const d=await tx.get(ref),cloud=d.exists?d.data():null;
   const mine=JSON.parse(JSON.stringify(save)),same=mine.uid===u.uid,other=mine.uid&&!same&&!mine.wasGuest;
   let pick=null; // cloud data to adopt, or null to upload this phone's data
   if(cloud){const theirs=JSON.parse(cloud.json);
    if(other)pick=theirs;                                   // another account: never mix
    else if(same&&cloud.rev===mine.base){if(!mine.dirty)return null}
    else if(same&&!mine.dirty)pick=theirs;                  // newer in the cloud
    else if(played(theirs)>=played(mine))pick=theirs}       // both changed: more progress wins
   if(pick)return{data:pick,rev:cloud.rev};
   const rev=cloud?cloud.rev+1:1,data=other?{}:mine;
   for(const k of['uid','base','dirty','wasGuest'])delete data[k];
   tx.set(ref,{rev,json:JSON.stringify(data),updated:firebase.firestore.FieldValue.serverTimestamp()});
   return{rev,sent:JSON.stringify(save)}});
  if(out){if(out.data){const fighting=mode=='fight'||mode=='paused';if(fighting){again=true;return}take(out.data)}
   save.uid=u.uid;save.base=out.rev;save.wasGuest=u.isAnonymous;save.dirty=!!out.sent&&JSON.stringify({...save,uid:0,base:0,dirty:0,wasGuest:0})!==JSON.stringify({...JSON.parse(out.sent),uid:0,base:0,dirty:0,wasGuest:0});local()}
  status('saved')}
 catch(e){status('not synced');console.warn(e.code||e.message)}
 finally{busy=false;if(again){again=false;later()}}}
const later=()=>{clearTimeout(timer);timer=setTimeout(sync,2500)};
cloudPush=later;
function status(s){const u=auth.currentUser;if(!u){say('Playing offline');btn.hidden=true;return}
 say((u.isAnonymous?'Guest':u.displayName||'Google')+(s?' · '+(s=='saved'?'cloud saved':'waiting for internet'):''));
 btn.hidden=false;btn.textContent=u.isAnonymous?'Continue with Google':'Sign out'}
// Android app: Google sign-in happens in Chrome, which hands a Google ID token back
let ready;const signedIn=new Promise(r=>ready=r);auth.onAuthStateChanged(u=>u&&ready());
window.googleReturn=async token=>{const cred=firebase.auth.GoogleAuthProvider.credential(token);
 try{await Promise.race([signedIn,new Promise(r=>setTimeout(r,5000))]);const u=auth.currentUser;
  if(u&&u.isAnonymous){try{await u.linkWithCredential(cred)}catch(e){if(e.code!='auth/credential-already-in-use')throw e;await auth.signInWithCredential(cred)}}else await auth.signInWithCredential(cred);
  save.dirty=true;status();sync()}catch(e){say('Sign-in failed: '+(e.code||'').replace('auth/',''))}};
btn.onclick=async()=>{const u=auth.currentUser,g=new firebase.auth.GoogleAuthProvider();
 if(window.App&&(!u||u.isAnonymous)){App.google();return}
 if(u&&!u.isAnonymous){await sync();await auth.signOut();return}
 try{u?await u.linkWithPopup(g):await auth.signInWithPopup(g)}
 catch(e){if(e.code=='auth/credential-already-in-use')await auth.signInWithCredential(e.credential);else{say('Sign-in failed: '+(e.code||'').replace('auth/',''));return}}
 save.dirty=true;status();sync()};
auth.onAuthStateChanged(u=>{if(u){status();sync()}else auth.signInAnonymously().catch(()=>say('Offline: progress saved on this phone'))});
addEventListener('online',sync);
})();
