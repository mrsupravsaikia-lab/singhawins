import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, setDoc, getDoc, onSnapshot, collection, query, orderBy, limit, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig={apiKey:"PASTE_YOUR_API_KEY",authDomain:"PASTE_YOUR_PROJECT.firebaseapp.com",projectId:"PASTE_YOUR_PROJECT_ID",storageBucket:"PASTE_YOUR_PROJECT.appspot.com",messagingSenderId:"PASTE_YOUR_SENDER_ID",appId:"PASTE_YOUR_APP_ID"};
const $=id=>document.getElementById(id);
let db,auth,playerId=localStorage.getItem("swPlayerId")||crypto.randomUUID(),nickname="",colour="",size="",score=0,joined=false,gameOpen=true,admin=false;
function status(s){$("status").textContent=s}
function round(){return Math.floor(Date.now()/60000)}
function resultFor(r){let x=(r*9301+49297)%233280;return Math.floor(x/233280*10)}
function resultColour(n){return n===0||n===5?"VIOLET":n%2===0?"RED":"GREEN"}
function refreshClock(){let r=round(),left=60-Math.floor(Date.now()/1000%60);$("roundNo").textContent=r;$("timer").textContent="00:"+String(left).padStart(2,"0");let n=resultFor(r-1);$("lastResult").textContent=n;$("lastColour").textContent=`${resultColour(n)} · ${n>=5?"BIG":"SMALL"}`}
function choose(type,value){if(!joined){status("Join the game first.");return}if(type==="colour"){colour=value;document.querySelectorAll(".colour").forEach(b=>b.classList.toggle("selected",b.dataset.colour===value))}else{size=value;document.querySelectorAll(".size").forEach(b=>b.classList.toggle("selected",b.dataset.size===value))}$("selection").textContent=`Your free guess: ${colour||"—"} + ${size||"—"}`;$("submitGuess").disabled=!(colour&&size&&gameOpen)}
document.querySelectorAll(".colour").forEach(b=>b.onclick=()=>choose("colour",b.dataset.colour));document.querySelectorAll(".size").forEach(b=>b.onclick=()=>choose("size",b.dataset.size));
async function start(){nickname=$("nickname").value.trim().slice(0,18);if(!nickname)return status("Enter a nickname.");if(firebaseConfig.apiKey.startsWith("PASTE_"))return status("Firebase setup is required. Follow README.md.");try{const app=initializeApp(firebaseConfig);db=getFirestore(app);auth=getAuth(app);await setDoc(doc(db,"players",playerId),{nickname,score:0,updatedAt:serverTimestamp()},{merge:true});joined=true;localStorage.setItem("swPlayerId",playerId);status("Connected to shared game.");onSnapshot(doc(db,"settings","game"),s=>{gameOpen=s.exists()?s.data().open!==false:true;$("gameState").textContent=gameOpen?"Game status: OPEN":"Game status: PAUSED BY ADMIN";$("submitGuess").disabled=!(colour&&size&&gameOpen)});listenPlayers();}catch(e){status("Connection failed. Check Firebase setup and rules.");console.error(e)}}
$("joinBtn").onclick=start;
$("submitGuess").onclick=async()=>{if(!joined||!gameOpen||!colour||!size)return;try{await setDoc(doc(db,"guesses",`${round()}_${playerId}`),{playerId,nickname,round:round(),colour,size,createdAt:serverTimestamp()});$("submitGuess").disabled=true;status("Your free guess is saved for this round.")}catch(e){status("Could not save guess. Check connection.")}};
function listenPlayers(){onSnapshot(query(collection(db,"players"),orderBy("score","desc"),limit(40)),s=>{let ul=$("players");ul.innerHTML="";if(s.empty){ul.textContent="No players yet";return}s.forEach(d=>{let p=d.data(),li=document.createElement("li");li.textContent=`${p.nickname||"Player"} · ${p.score||0} pts`;ul.append(li)})})}
onAuthStateChanged(getAuth(initializeApp(firebaseConfig)),user=>{admin=!!user&&user.email===ADMIN_EMAIL;$("adminStatus").textContent=admin?`Signed in as ${user.email}`:"Not signed in as admin."; $("adminControls").hidden=!admin;$("adminLogout").hidden=!user});
const ADMIN_EMAIL="REPLACE_WITH_YOUR_ADMIN_EMAIL";
$("adminLogin").onclick=async()=>{try{await signInWithEmailAndPassword(auth,$("adminEmail").value.trim(),$("adminPassword").value);$("adminStatus").textContent="Signed in. Admin controls enabled."}catch(e){$("adminStatus").textContent="Sign-in failed. Check admin account details."}};
$("adminLogout").onclick=()=>signOut(auth);
async function setGameOpen(open){if(!admin)return;try{await setDoc(doc(db,"settings","game"),{open,updatedAt:serverTimestamp()},{merge:true});$("adminStatus").textContent=open?"Game resumed.":"Game paused."}catch(e){$("adminStatus").textContent="Could not update game status. Check rules."}}
$("pauseGame").onclick=()=>setGameOpen(false);$("resumeGame").onclick=()=>setGameOpen(true);
setInterval(refreshClock,1000);refreshClock();
