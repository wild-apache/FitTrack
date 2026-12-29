import { useEffect, useMemo, useState, type FormEvent } from "react";
import { exercises, groups, type Exercise } from "./exercises";

type User = { id:string; username:string; displayName:string };
type Workout = {
  id:string; title:string; session_type:string; started_at:string; completed_at:string|null;
  duration_seconds:number; muscle_groups_json:string; soreness:number|null; energy:number|null;
  notes:string; status:string;
};
type SetEntry = { reps:number; weightKg:number };
type LogExercise = { exercise:Exercise; sets:SetEntry[] };

async function api<T>(path:string, options:RequestInit = {}):Promise<T> {
  const response = await fetch("/api/" + path, {
    ...options,
    credentials:"same-origin",
    headers:{ "content-type":"application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({})) as T & {error?:string; detail?:string};
  if (!response.ok) throw new Error(data.detail ? `${data.error || "Request failed"} (${data.detail})` : data.error || "Request failed. Please try again.");
  return data;
}

function formatDate(date:string) {
  return new Date(date).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
}
function timeAgo(date:string) {
  const days = Math.floor((Date.now()-new Date(date).getTime())/86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return days + " days ago";
}
function muscleGroups(workout:Workout):string[] {
  try { return JSON.parse(workout.muscle_groups_json || "[]") as string[]; } catch { return []; }
}
function recommendation(workouts:Workout[]) {
  const candidates = ["Chest","Back","Quadriceps","Glutes","Shoulders","Core","Hamstrings","Biceps","Triceps"];
  const lastTrained = new Map<string,number>();
  workouts.filter(w => w.status === "completed").forEach(w => {
    muscleGroups(w).forEach(g => {
      const stamp = new Date(w.completed_at || w.started_at).getTime();
      lastTrained.set(g,Math.max(lastTrained.get(g) || 0,stamp));
    });
  });
  const now = Date.now();
  const available = candidates.filter(g => !lastTrained.has(g) || now-lastTrained.get(g)! > 48*60*60*1000);
  const sorted = [...available].sort((a,b) => (lastTrained.get(a)||0)-(lastTrained.get(b)||0));
  if (sorted.length < 2) return {title:"Recovery & mobility",groups:["Mobility","Cardio"],reason:"Your recent training history suggests giving your muscles more recovery time today.",rest:true};
  const selected = sorted.slice(0,3);
  return {title:workouts.length ? "Strength · " + selected.join(" + ") : "Beginner full body",groups:workouts.length ? selected : ["Chest","Back","Quadriceps","Core"],reason:workouts.length ? "These areas have had the longest time since their last logged session, while recently trained areas are held back." : "A gentle introduction covering the major movement patterns. Start light and focus on technique.",rest:false};
}

function Movement({kind}:{kind:Exercise["kind"]}) {
  const label:Record<Exercise["kind"],string>={squat:"Lower-body pattern",push:"Pressing pattern",pull:"Pulling pattern",raise:"Controlled raise",plank:"Core stability",curl:"Elbow flexion",hinge:"Hip hinge",stretch:"Mobility position",walk:"Low-impact cardio"};
  return <div className={"movement movement-"+kind} aria-label={label[kind]+" illustration"}>
    <svg viewBox="0 0 160 112" role="img" aria-hidden="true">
      <path className="floor" d="M12 96H148" />
      <g className="figure">
        <circle className="head" cx="78" cy="20" r="8"/>
        <path className="torso" d="M78 30 L78 60"/>
        <path className="limb arm-a" d="M78 38 L55 51 L43 43"/>
        <path className="limb arm-b" d="M78 38 L101 51 L113 43"/>
        <path className="limb leg-a" d="M78 60 L62 79 L57 94"/>
        <path className="limb leg-b" d="M78 60 L96 79 L101 94"/>
        <circle className="joint" cx="78" cy="38" r="2.5"/>
        <circle className="joint" cx="78" cy="60" r="2.5"/>
      </g>
    </svg>
    <span className="motion-label">FORM POSITION · "+label[kind].toUpperCase()+"</span>
  </div>;
}

function Login({onLogin}:{onLogin:(u:User)=>void}) {
  const [username,setUsername]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const result=await api<{user:User}>("auth/login",{method:"POST",body:JSON.stringify({username,password})});
      onLogin(result.user);
    } catch(err) { setError(err instanceof Error ? err.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }
  return <main className="login-shell">
    <div className="login-brand"><div className="brand-mark">F</div><span>FITTRACK</span></div>
    <section className="login-card">
      <p className="eyebrow">YOUR TRAINING, REIMAGINED</p>
      <h1>Small steps.<br/><em>Stronger days.</em></h1>
      <p className="muted">A personal space to train consistently, recover well, and see your progress.</p>
      <form onSubmit={submit} className="login-form">
        <label>Username<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter your username" required/></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required/></label>
        {error && <p className="error">{error}</p>}
        <button className="primary-btn full" disabled={busy}>{busy?"Signing in…":"Sign in"} <span>↗</span></button>
      </form>
      <div className="login-foot"><span className="status-dot"/> Private group workspace</div>
    </section>
    <p className="login-caption">BUILD THE HABIT. TRUST THE PROCESS.</p>
  </main>;
}

function App() {
  const [user,setUser]=useState<User|null>(null);
  const [loading,setLoading]=useState(true);
  const [workouts,setWorkouts]=useState<Workout[]>([]);
  const [tab,setTab]=useState("Overview");
  const [selected,setSelected]=useState<Exercise|null>(null);
  const [session,setSession]=useState<LogExercise[]>([]);
  const [sessionStart,setSessionStart]=useState<number|null>(null);
  const [soreness,setSoreness]=useState(2);
  const [energy,setEnergy]=useState(7);
  const [notes,setNotes]=useState("");
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");
  const [filter,setFilter]=useState("All");
  const [search,setSearch]=useState("");
  const [timer,setTimer]=useState(0);
  const [timerOn,setTimerOn]=useState(false);

  async function loadWorkouts() {
    const data=await api<{workouts:Workout[]}>("workouts");
    setWorkouts(data.workouts);
  }
  useEffect(()=>{ api<{user:User}>("auth/me").then(r=>setUser(r.user)).catch(()=>setUser(null)).finally(()=>setLoading(false)); },[]);
  useEffect(()=>{ if(user) loadWorkouts().catch(err=>setNotice(err.message)); },[user]);
  useEffect(()=>{ if(!timerOn)return; const id=window.setInterval(()=>setTimer(t=>t+1),1000); return ()=>window.clearInterval(id); },[timerOn]);

  const today=recommendation(workouts);
  const completed=workouts.filter(w=>w.status==="completed");
  const thisWeek=completed.filter(w=>Date.now()-new Date(w.started_at).getTime()<7*86400000).length;
  const recent=completed[0];
  const minutes=completed.reduce((sum,w)=>sum+Math.round((w.duration_seconds||0)/60),0);
  const filtered=useMemo(()=>exercises.filter(e=>(filter==="All"||e.group===filter)&&(e.name.toLowerCase().includes(search.toLowerCase())||e.group.toLowerCase().includes(search.toLowerCase()))),[filter,search]);

  function startWorkout() {
    const picks=exercises.filter(e=>today.groups.includes(e.group)).slice(0,4);
    const starter=picks.length ? picks : exercises.filter(e=>["Mobility","Cardio"].includes(e.group)).slice(0,3);
    setSession(starter.map(exercise=>({exercise,sets:Array.from({length:exercise.sets},()=>({reps:parseInt(exercise.reps,10)||10,weightKg:0}))})));
    setSessionStart(Date.now()); setSoreness(2); setEnergy(7); setNotes(""); setTab("Workout");
  }
  function addExercise(exercise:Exercise) {
    setSession(prev=>prev.some(x=>x.exercise.id===exercise.id)?prev:[...prev,{exercise,sets:Array.from({length:exercise.sets},()=>({reps:parseInt(exercise.reps,10)||10,weightKg:0}))}]);
    setSelected(null); setTab("Workout");
  }
  function updateSet(exerciseId:string,index:number,key:keyof SetEntry,value:number) {
    setSession(prev=>prev.map(item=>item.exercise.id===exerciseId?{...item,sets:item.sets.map((s,i)=>i===index?{...s,[key]:value}:s)}:item));
  }
  async function finishWorkout() {
    if(!session.length)return;
    setSaving(true); setNotice("");
    try {
      const elapsed=sessionStart?Math.round((Date.now()-sessionStart)/1000):0;
      await api("workouts",{method:"POST",body:JSON.stringify({
        title:today.title,sessionType:"strength",startedAt:new Date(sessionStart||Date.now()).toISOString(),
        durationSeconds:elapsed,muscleGroups:[...new Set(session.flatMap(x=>[x.exercise.group,...x.exercise.secondary]))],
        soreness,energy,notes,status:"completed",
        exercises:session.map(x=>({key:x.exercise.id,name:x.exercise.name,muscleGroup:x.exercise.group,sets:x.sets}))
      })});
      await loadWorkouts(); setSession([]); setSessionStart(null); setTab("Overview"); setNotice("Workout saved. Nice work showing up.");
    } catch(err) { setNotice(err instanceof Error?err.message:"Could not save workout."); }
    finally { setSaving(false); }
  }
  async function logout() {
    await api("auth/logout",{method:"POST"}).catch(()=>undefined);
    setUser(null);setWorkouts([]);setTab("Overview");
  }

  if(loading)return <div className="loading-screen"><div className="brand-mark">F</div><span>Getting your training space ready…</span></div>;
  if(!user)return <Login onLogin={setUser}/>;

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="side-brand"><div className="brand-mark">F</div><span>FITTRACK</span></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{[{name:"Overview",icon:"⌂"},{name:"Today's workout",icon:"◉"},{name:"Exercise library",icon:"▦"},{name:"Workout history",icon:"◷"}].map(item=><button key={item.name} className={"nav-item "+(tab===item.name?"active":"")} onClick={()=>setTab(item.name)}><span>{item.icon}</span>{item.name}</button>)}</nav>
      <div className="sidebar-bottom"><div className="profile-mini"><div className="avatar">{user.displayName.slice(0,1).toUpperCase()}</div><div><strong>{user.displayName}</strong><small>Member account</small></div></div><button className="logout-btn" onClick={logout}>↗ <span>Sign out</span></button></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><span className="crumb">FITNESS /</span> <strong>{tab}</strong></div><div className="top-right"><span className="today-date">{new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</span><div className="avatar small">{user.displayName.slice(0,1).toUpperCase()}</div></div></header>
      {notice&&<button className="notice" onClick={()=>setNotice("")}>{notice} <span>×</span></button>}
      {tab==="Overview"&&<div className="page">
        <div className="welcome-row"><div><p className="eyebrow">YOUR PERSONAL TRAINING SPACE</p><h1>Good to see you, {user.displayName}.</h1><p className="muted">Consistency beats intensity. Let's make today count.</p></div><div className="week-chip"><span className="status-dot"/> YOUR WEEK AT A GLANCE</div></div>
        <section className="hero-workout">
          <div className="hero-copy"><p className="eyebrow light">TODAY'S RECOMMENDATION</p><h2>{today.title}</h2><p>{today.reason}</p><div className="tag-row">{today.groups.map(g=><span className="tag" key={g}>{g}</span>)}</div><button className="light-btn" onClick={startWorkout}>{today.rest?"Start recovery session":"Start today's workout"} <span>↗</span></button></div>
          <div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-number">01<span>/ DAY</span></div><div className="hero-art-caption">MOVE WITH<br/>INTENTION</div></div>
        </section>
        <div className="section-heading"><div><p className="eyebrow">YOUR MOMENTUM</p><h2>Progress, not pressure.</h2></div><button className="text-btn" onClick={()=>setTab("Workout history")}>View history ↗</button></div>
        <section className="stats-grid">
          <article className="stat-card"><span className="stat-icon">◷</span><p>WORKOUTS THIS WEEK</p><strong>{thisWeek}<small> / 7 days</small></strong><div className="mini-track"><i style={{width:Math.min(100,thisWeek/5*100)+"%"}}/></div></article>
          <article className="stat-card"><span className="stat-icon">↗</span><p>SESSIONS COMPLETED</p><strong>{completed.length.toString().padStart(2,"0")}</strong><span className="stat-note">Across your training journey</span></article>
          <article className="stat-card"><span className="stat-icon">◴</span><p>TIME INVESTED</p><strong>{minutes}<small> min</small></strong><span className="stat-note">Total recorded training time</span></article>
          <article className="stat-card"><span className="stat-icon">✳</span><p>LAST SESSION</p><strong className="last-session">{recent?timeAgo(recent.started_at):"—"}</strong><span className="stat-note">{recent?.title||"Your first session is waiting"}</span></article>
        </section>
        <section className="bottom-grid"><article className="panel"><div className="panel-head"><div><p className="eyebrow">TRAINING HISTORY</p><h3>Recent sessions</h3></div><button className="text-btn" onClick={()=>setTab("Workout history")}>See all ↗</button></div>{completed.length?completed.slice(0,4).map(w=><div className="history-row" key={w.id}><div className="history-mark">✓</div><div className="history-info"><strong>{w.title}</strong><small>{muscleGroups(w).slice(0,3).join(" · ")}</small></div><span className="history-date">{formatDate(w.started_at)}</span></div>):<div className="empty-state"><span>◌</span><strong>Your story starts here.</strong><p>Complete a workout and your recent sessions will appear here.</p></div>}</article>
        <article className="panel recovery-panel"><p className="eyebrow">SMART TRAINING</p><h3>Train. Recover. Repeat.</h3><p className="muted">Your daily suggestion checks the muscle groups you've logged recently and avoids scheduling them again too soon.</p><div className="recovery-line"><span>Training history</span><strong>{completed.length} sessions</strong></div><div className="recovery-line"><span>Recommendation</span><strong>{today.rest?"Recovery":"Adaptive"}</strong></div><button className="outline-btn" onClick={()=>setTab("Today's workout")}>Explore today's plan ↗</button></article></section>
      </div>}
      {tab==="Today's workout"&&<div className="page"><div className="page-intro"><p className="eyebrow">ADAPTIVE PLAN</p><h1>Today's workout</h1><p className="muted">Built from your training history. Adjust it to how you feel today.</p></div><div className="plan-card"><div><span className="plan-label">RECOMMENDED FOR YOU</span><h2>{today.title}</h2><p>{today.reason}</p><div className="tag-row">{today.groups.map(g=><span className="tag pale" key={g}>{g}</span>)}</div></div><button className="primary-btn" onClick={startWorkout}>Start session ↗</button></div><div className="section-heading"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>What you've trained</h2></div></div>{completed.slice(0,6).map(w=><div className="history-row history-wide" key={w.id}><div className="history-mark">✓</div><div className="history-info"><strong>{w.title}</strong><small>{muscleGroups(w).join(" · ")}</small></div><span className="history-date">{timeAgo(w.started_at)}</span></div>)}</div>}
      {tab==="Exercise library"&&<div className="page"><div className="page-intro"><p className="eyebrow">LEARN THE MOVEMENT</p><h1>Exercise library</h1><p className="muted">Clear cues, beginner-friendly movements, and lightweight visual guides.</p></div><div className="library-tools"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search exercises or muscle groups…"/><div className="filter-row"><button className={filter==="All"?"filter active-filter":"filter"} onClick={()=>setFilter("All")}>All</button>{groups.map(g=><button key={g} className={filter===g?"filter active-filter":"filter"} onClick={()=>setFilter(g)}>{g}</button>)}</div></div><div className="exercise-grid">{filtered.map(ex=><button className="exercise-card" key={ex.id} onClick={()=>setSelected(ex)}><Movement kind={ex.kind}/><div className="exercise-card-copy"><span className="exercise-group">{ex.group} · {ex.level}</span><strong>{ex.name}</strong><small>{ex.equipment}</small><span className="card-arrow">↗</span></div></button>)}</div>{selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="exercise-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)}>×</button><Movement kind={selected.kind}/><p className="eyebrow">{selected.group} · {selected.level}</p><h2>{selected.name}</h2><p className="muted">{selected.description}</p><h4>How to perform</h4><ol>{selected.cues.map(c=><li key={c}>{c}</li>)}</ol><p className="exercise-meta">Equipment: {selected.equipment} · Suggested: {selected.sets} sets × {selected.reps}</p><button className="primary-btn full" onClick={()=>addExercise(selected)}>Add to workout ↗</button></div></div>}</div>}
      {tab==="Workout"&&<div className="page"><div className="page-intro"><p className="eyebrow">SESSION IN PROGRESS</p><h1>Make each rep count.</h1><p className="muted">Record what you actually complete. You can adjust sets and weights as you go.</p></div><div className="session-toolbar"><span className="session-live"><i/> SESSION ACTIVE</span><span>{sessionStart?Math.floor((Date.now()-sessionStart)/60000):0} min elapsed</span><button className="timer-btn" onClick={()=>{setTimer(0);setTimerOn(!timerOn)}}>{timerOn?"Pause rest":"Start rest timer"} · {Math.floor(timer/60).toString().padStart(2,"0")}:{(timer%60).toString().padStart(2,"0")}</button></div>{session.map((item,index)=><article className="session-exercise" key={item.exercise.id}><div className="session-exercise-head"><div><span className="exercise-group">EXERCISE {String(index+1).padStart(2,"0")} · {item.exercise.group}</span><h3>{item.exercise.name}</h3></div><button className="remove-btn" onClick={()=>setSession(prev=>prev.filter(x=>x.exercise.id!==item.exercise.id))}>Remove</button></div><Movement kind={item.exercise.kind}/><div className="set-header"><span>SET</span><span>REPS</span><span>WEIGHT (KG)</span><span/></div>{item.sets.map((s,i)=><div className="set-row" key={i}><b>{i+1}</b><input type="number" min="0" value={s.reps} onChange={e=>updateSet(item.exercise.id,i,"reps",Number(e.target.value))}/><input type="number" min="0" step="0.5" value={s.weightKg} onChange={e=>updateSet(item.exercise.id,i,"weightKg",Number(e.target.value))}/><button onClick={()=>setSession(prev=>prev.map(x=>x.exercise.id===item.exercise.id?{...x,sets:x.sets.filter((_,j)=>j!==i)}:x))}>×</button></div>)}<button className="add-set" onClick={()=>setSession(prev=>prev.map(x=>x.exercise.id===item.exercise.id?{...x,sets:[...x.sets,{reps:10,weightKg:0}]}:x))}>+ Add set</button></article>)}<button className="add-exercise-btn" onClick={()=>setTab("Exercise library")}>+ Add another exercise</button><section className="feedback-card"><p className="eyebrow">QUICK CHECK-IN</p><h3>How are you feeling?</h3><label>Soreness <strong>{soreness}/10</strong><input type="range" min="0" max="10" value={soreness} onChange={e=>setSoreness(Number(e.target.value))}/></label><label>Energy <strong>{energy}/10</strong><input type="range" min="1" max="10" value={energy} onChange={e=>setEnergy(Number(e.target.value))}/></label><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Any notes about today's session? (optional)"/></section><button className="primary-btn full finish-btn" disabled={saving||!session.length} onClick={finishWorkout}>{saving?"Saving session…":"Complete and save workout ✓"}</button></div>}
      {tab==="Workout history"&&<div className="page"><div className="page-intro"><p className="eyebrow">YOUR CONSISTENCY</p><h1>Workout history</h1><p className="muted">Every session is a step forward. Your records stay private to your account.</p></div><div className="history-summary"><div><strong>{completed.length}</strong><span>Sessions</span></div><div><strong>{minutes}</strong><span>Minutes trained</span></div><div><strong>{thisWeek}</strong><span>This week</span></div></div><div className="panel history-panel"><div className="panel-head"><h3>All sessions</h3><span className="history-date">{completed.length} recorded</span></div>{completed.length?completed.map(w=><div className="history-row" key={w.id}><div className="history-mark">✓</div><div className="history-info"><strong>{w.title}</strong><small>{muscleGroups(w).join(" · ")||"Workout"} · {Math.round(w.duration_seconds/60)} min</small></div><span className="history-date">{formatDate(w.started_at)}</span></div>):<div className="empty-state"><span>◷</span><strong>No workouts yet</strong><p>Complete your first session to start building your history.</p><button className="text-btn" onClick={()=>setTab("Overview")}>Back to overview ↗</button></div>}</div></div>}
      <footer className="app-footer">FITTRACK <span>·</span> BUILT FOR CONSISTENCY <span className="footer-right">Move well. Recover well.</span></footer>
    </main>
    <nav className="mobile-nav">{[{name:"Overview",icon:"⌂"},{name:"Today's workout",icon:"◉"},{name:"Exercise library",icon:"▦"},{name:"Workout history",icon:"◷"}].map(item=><button key={item.name} className={tab===item.name?"mobile-active":""} onClick={()=>setTab(item.name)}><span>{item.icon}</span>{item.name==="Today's workout"?"Today":item.name==="Workout history"?"History":item.name==="Exercise library"?"Exercises":"Home"}</button>)}</nav>
  </div>;
}

export default App;
