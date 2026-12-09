import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { tutorialLessons, tutorialScene, tutorialMove, verifyTutorial } from '../practice/tutorialRules';
import Practice from '../practice/Practice';
import { rewardRequest } from '../store/RewardSummary';
import { supabase } from '../lib/supabaseClient';
import '../practice/practice.css';
import './tutorial.css';
const guidance=[
 {steps:['Find your Controller on the lower half of the board. The opponent is above you.','Click Draw card in the Duel Status panel.'],result:'You drew one card from your deck into your hand. The next phase is Energy.'},
 {steps:['Find your shard balance next to You.','Click Gain 2 shards in the Duel Status panel.'],result:'Your shards increased from 12 to 14. Main Phase is where you spend shards to play cards.'},
 {steps:['Click Fire Knight in YOUR HAND below the battlefield.','Click your first empty creature slot, marked 01.'],result:'Fire Knight entered the field for 3 shards. Its sword value is attack; its heart value is health. Most newly summoned creatures cannot attack immediately.'},
 {steps:['Click Spark Knight Blade in your hand.','In Choose ally unit, select Fire Knight.'],result:'The blade stays in the artifact row, attached to Fire Knight. Its attack rose from 3 to 5, and this artifact prevents counter-damage when it attacks.'},
 {steps:['Click Burning Blast in your hand.','In Choose enemy unit, select Fire Knight.'],result:'Burning Blast spent 2 shards and dealt 3 damage, leaving the enemy Knight at 1 health. This one-use spell goes to the graveyard; persistent spells stay in the spell row.'},
 {steps:['Click the ability button on your Flame Emperor, or click the Controller itself.','Choose Flame insight in its abilities dialog.'],result:'You spent 2 shards and drew one card. An activated ability can be used once per owner turn; read its cost and conditions before using it.'},
 {steps:['Click your Flame Dragon in the lower creature row.','Click the enemy Flame Guardian in the upper creature row.'],result:'The Dragon dealt 6 damage and took 1 counter-damage. The Guardian has 4 health left. Shield forces attackers to target it first. The next lesson uses a new scene with the defenders already cleared.'},
 {steps:['Click your Flame Dragon.','Click the enemy Flame Emperor with 4 health.'],result:'You defeated the last enemy Controller and won. In normal play, use End turn after combat; discard down to 7 cards if required, then the opponent takes a turn.'},
];
const SAVE='fatebound.tutorial.v1';
function savedProgress(){try{const data=JSON.parse(localStorage.getItem(SAVE));if(data){verifyTutorial(data);return data;}}catch{/* Invalid or incomplete saves restart safely. */}return null;}
export default function Tutorial(){
 const [collapsed,setCollapsed]=useState(false),[panelSide,setPanelSide]=useState('right');
 const [welcome,setWelcome]=useState(true),[attempt,setAttempt]=useState(0),[resolving,setResolving]=useState(false);
 const [completed,setCompleted]=useState(savedProgress),[index,setIndex]=useState(0),[game,setGame]=useState(()=>tutorialScene(0));
 const [done,setDone]=useState(false),[notice,setNotice]=useState(''),[version,setVersion]=useState(0),[claim,setClaim]=useState(null),[busy,setBusy]=useState(false);
 const records=useRef([]),actions=useRef([]),lock=useRef(false);
 const lesson=tutorialLessons[index];
 function start(){window.scrollTo(0,0);setCollapsed(false);setWelcome(false);setCompleted(null);setClaim(null);setIndex(0);setDone(false);setNotice('');setResolving(false);records.current=[];actions.current=[];lock.current=false;setGame(tutorialScene(0));setVersion(0);setAttempt(v=>v+1);}
 function retryLesson(){if(lock.current)return;actions.current=[];setDone(false);setNotice('');setGame(tutorialScene(index));setVersion(0);setAttempt(v=>v+1);}

 function act(action){
  if(lock.current||done||completed)return;lock.current=true;setNotice('');
  try{const next=tutorialMove(index,game,action);actions.current.push(action);setResolving(true);setGame(next);setVersion(v=>v+1);}
  catch{setNotice('Try the numbered instructions for this lesson. No move was made.');lock.current=false;}
 }
 function presented(next){lock.current=false;setResolving(false);setDone(!next.pendingChoice);}
 function next(){
  setCollapsed(false);
  records.current[index]=actions.current;actions.current=[];
  if(index===tutorialLessons.length-1){verifyTutorial(records.current);setCompleted(records.current);try{localStorage.setItem(SAVE,JSON.stringify(records.current));}catch{/* Still claimable this session. */}}
  else{const n=index+1;setIndex(n);setDone(false);setNotice('');setGame(tutorialScene(n));setVersion(0);}
 }
 async function openPack(){
  if(lock.current)return;lock.current=true;setBusy(true);setNotice('');
  try{const {data,error}=await supabase.auth.getSession();if(error)throw error;if(!data.session?.user||data.session.user.is_anonymous){setNotice('Sign in, then return here to claim your pack. Your completed tutorial is saved in this browser.');return;}
   setClaim(await rewardRequest({op:'tutorial',lessons:completed}));
  }catch{setNotice('Your reward is not confirmed yet. Retry safely; your account can receive it only once.');}finally{lock.current=false;setBusy(false);}
 }
 return <main className="tutorial-page tutorial-match" data-lesson={index}><header><Link to="/">Back to game</Link><span>FATEBOUND · LEARN TO PLAY</span></header>
 {welcome?<section className="lesson-welcome"><p className="eyebrow">INTERACTIVE TRAINING · NO ACCOUNT REQUIRED</p><h1>Learn to command the battlefield</h1><p>A guided simulation using the same board, cards, and controls as a real match. Take each action yourself, watch its effect, then continue at your own pace.</p><div className="lesson-basics"><article><h2>Your objective</h2><p>Defeat every enemy Controller while protecting yours. Creatures defend their Controllers.</p></article><article><h2>Read your cards</h2><p>Shards are the cost to play. The sword is attack; the heart is health. Use Inspect to read a card’s full effects.</p></article><article><h2>Your turn</h2><p>Draw a card, gain 2 shards, play cards in Main, then attack in Combat. Finish your turn and discard down to 7 cards if needed.</p></article></div><h2>What you will practice</h2><ol className="lesson-roadmap">{tutorialLessons.map(l=><li key={l.title}>{l.title}</li>)}</ol><p>Each lesson is a prepared scene with preset cards and resources. Training does not spend your account’s tokens or cards. Attacks become available on turn 3.</p><button className="primary" onClick={start}>Start interactive tutorial</button>{completed&&<button onClick={()=>setWelcome(false)}>View completed tutorial reward</button>}</section>:!completed?<><aside className={`lesson-guide lesson-floating ${panelSide} ${collapsed?'is-collapsed':''}`} aria-label="Tutorial instructions">
 <div className="lesson-floating-heading"><strong>Lesson {index+1} / {tutorialLessons.length}</strong><div><button aria-label={`Move tutorial panel to ${panelSide==='right'?'left':'right'}`} onClick={()=>setPanelSide(panelSide==='right'?'left':'right')}>Move</button><button aria-expanded={!collapsed} aria-controls="floating-lesson-content" onClick={()=>setCollapsed(!collapsed)}>{collapsed?'Expand':'Minimize'}</button></div></div>
 <h2>{lesson.title}</h2><progress aria-label="Tutorial progress" value={index+(done?1:0)} max={tutorialLessons.length}/>
 {!collapsed&&<div id="floating-lesson-content" className="lesson-floating-content">
 {resolving?<p className="lesson-hint" role="status">Watch the effect resolve…</p>:done?<p className="lesson-result" role="status"><strong>What happened: </strong>{guidance[index].result}</p>:<><ol className="lesson-steps">{guidance[index].steps.map(step=><li key={step}>{step}</li>)}</ol>{game.pendingChoice&&<p className="lesson-hint">{guidance[index].steps[1]}</p>}</>}
 <details key={index} className="lesson-reference"><summary>Why this matters & rules</summary><p>{lesson.text.replace('the highlighted empty slot','empty slot 01')}</p><p>Unused shards carry over. Attacks unlock on turn 3. Most creatures wait after being summoned; Haste skips that wait. Attack Shield creatures first, then other creatures, then Controllers. Stealth creatures can bypass this protection.</p><p>At the end of your turn, discard down to 7 cards if required. Defeat all enemy Controllers to win. These training scenes use preset resources.</p></details>
 {notice&&<p role="status">{notice}</p>}
 </div>}
 <div className="lesson-floating-actions">{done?<button className="primary" onClick={next}>{index===7?'Complete tutorial':'Next lesson'}</button>:collapsed?<p>{resolving?'Resolving effect…':'Expand for instructions'}</p>:<button disabled={resolving||!!game.pendingChoice} onClick={retryLesson}>Retry lesson</button>}</div>
 </aside>
 <Practice key={`${index}-${attempt}`} remote={{tutorial:true,game,version,element:'fire',enemy:'fire',busy:done,act,onPresented:presented,leave:()=>{window.location.href='/';}}}/></>:
 <section className="lesson-complete"><small>TUTORIAL COMPLETE</small><h1>Ready to claim dominion.</h1><p>You learned the turn phases, shards, creatures, spells, artifacts, abilities, and combat protection.</p><p>Your reward: one free five-card Starter Pack per account. Replaying does not grant extra packs. Your next AI win earns the normal 10-token win reward when signed in.</p>
 {!claim?<button className="primary" disabled={busy} onClick={openPack}>{busy?'Saving reward…':'Save free Starter Pack'}</button>:<><h2>{claim.alreadyClaimed?'Your tutorial reward is saved':'Your Starter Pack is waiting!'}</h2><p>Your pack is saved to your account, even if you leave this screen. Wallet: {claim.tokens} tokens.</p><Link className="primary" to="/store?tab=collection">Open saved packs</Link></>}

 <p role="status">{notice}</p><nav><Link to="/login">Sign in to claim</Link><Link to="/">Play a practice match</Link><Link to="/store?tab=collection">View collection & saved packs</Link></nav><button onClick={start}>Replay tutorial</button></section>}
 </main>;
}
