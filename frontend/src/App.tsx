import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, BatteryCharging, Eye, EyeOff, Leaf, LockKeyhole, Mail, PawPrint, ShieldCheck, Zap } from 'lucide-react'
import World from './components/World'
import type { AnimalType } from './components/Animal'
import Hud from './components/Hud'
import { SimSocket, type State } from './lib/socket'

const api = (p: string, body?: any) => fetch(p, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(async r => { if (!r.ok) throw new Error(await r.text()); return r.json() })
const animals = [
  { id: 'cow', name: 'Cow', detail: 'Dairy cattle', emoji: '🐄' },
  { id: 'sheep', name: 'Sheep', detail: 'Wool sheep', emoji: '🐑' },
  { id: 'buffalo', name: 'Buffalo', detail: 'Water buffalo', emoji: '🐃' },
  { id: 'ox', name: 'Ox', detail: 'Working ox', emoji: '🐂' },
  { id: 'yak', name: 'Yak', detail: 'Highland yak', emoji: '🐂' },
] as const

function Login({ onLogin }: { onLogin: (name: string) => void }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [showPassword, setShowPassword] = useState(false), [error, setError] = useState('')
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (!email.trim() || !password.trim()) { setError('Enter your email and password to continue.'); return } onLogin(email.trim().split('@')[0] || 'Researcher') }
  return <main className="login-page">
    <section className="login-visual" aria-label="HAMSEDT research overview">
      <div className="login-brand"><div className="logo">H</div><div><b>HAMSEDT</b><small>ANIMAL MOTION · SOLAR ENERGY DIGITAL TWIN</small></div></div>
      <div className="login-story"><div className="eyebrow"><span className="live-dot"/> RESEARCH ENVIRONMENT · v1.0</div><h1>Where animal motion<br/>meets <span>clean energy.</span></h1><p>Explore a living digital twin. Follow animal movement and see hybrid energy generation respond in real time.</p>
        <div className="story-stats"><div><BatteryCharging/><span><b>Live energy</b><small>Battery state of charge</small></span></div><div><Activity/><span><b>Motion tracking</b><small>Simulation driven</small></span></div><div><ShieldCheck/><span><b>Research ready</b><small>One connected workspace</small></span></div></div>
      </div><div className="login-footnote"><span>HYBRID ANIMAL MOTION + SOLAR ENERGY</span><span>BUILT FOR DISCOVERY <ArrowRight size={13}/></span></div>
    </section>
    <section className="login-form-side"><div className="login-card"><div className="form-mark"><Leaf size={20}/></div><div className="eyebrow">WELCOME TO YOUR WORKSPACE</div><h2>Sign in</h2><p className="form-intro">Pick up where your research takes you.</p>
      <form onSubmit={submit}><label htmlFor="login-email">Email address</label><div className="input-wrap"><Mail size={17}/><input id="login-email" type="email" placeholder="you@research.org" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username"/></div>
        <label htmlFor="login-password">Password</label><div className="input-wrap"><LockKeyhole size={17}/><input id="login-password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password"/><button className="password-toggle" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
        {error && <div className="login-error">{error}</div>}<button className="sign-in-button" type="submit">Enter workspace <ArrowRight size={17}/></button></form>
      <div className="local-signin"><span/> Your research workspace is ready</div><div className="login-security"><ShieldCheck size={15}/> Private, secure research environment</div>
    </div><div className="form-copyright">HAMSEDT DIGITAL TWIN <span>·</span> RESEARCH SIMULATION</div></section>
  </main>
}

export default function App() {
  const [signedIn, setSignedIn] = useState(false), [user, setUser] = useState('Researcher'), [selectedAnimal, setSelectedAnimal] = useState<AnimalType>('cow')
  const [state, setState] = useState<State | null>(null), [status, setStatus] = useState('Connecting…'), [running, setRunning] = useState(false), [mode, setMode] = useState('auto'), [speed, setSpeed] = useState(1), [activity, setActivity] = useState(.85), [cloud, setCloud] = useState(.18), [load, setLoad] = useState(2.5), [error, setError] = useState('')
  const socket = useRef<SimSocket | null>(null)
  useEffect(() => { if (!signedIn) return; const s = new SimSocket(); socket.current = s; s.onState = setState; s.onStatus = setStatus; s.connect(); return () => s.disconnect() }, [signedIn])
  const start = async () => { try { setError(''); await api('/api/v1/start', { mode, speed, seed: 42 }); socket.current?.send('start'); setRunning(true) } catch (e: any) { setError(e.message) } }
  const pause = async () => { await api('/api/v1/pause', {}); socket.current?.send('pause'); setRunning(false) }
  const resume = async () => { await api('/api/v1/resume', {}); socket.current?.send('resume'); setRunning(true) }
  const reset = async () => { await api('/api/v1/reset', {}); socket.current?.send('reset'); setRunning(false); setState(null) }
  const update = async (body: any) => { try { await api('/api/v1/control', body) } catch (e: any) { setError(e.message) } }
  if (!signedIn) return <Login onLogin={name => { setUser(name); setSignedIn(true) }}/> 
  return <main className="app">
    <header><div className="brand"><div className="logo">H</div><div><b>HAMSEDT</b><small>HYBRID ANIMAL MOTION · SOLAR ENERGY DIGITAL TWIN</small></div></div><div className="header-right"><div className="status"><span className={status === 'Connected' ? 'online' : 'offline'}/>{status}<span className="clock">SIM {((state?.time_s ?? 0)).toFixed(1)} s</span></div><button className="user-badge" onClick={() => setSignedIn(false)} title="Sign out"><span>{user.slice(0, 1).toUpperCase()}</span>{user} <span className="sign-out">Sign out</span></button></div></header>
    <section className="workspace"><div className="scene"><World state={state} animalType={selectedAnimal}/><div className="scene-label"><b>VIRTUAL RESEARCH LANDSCAPE</b><span>Procedural terrain · forest · agricultural plots · solar array</span></div></div>
      <aside className="panel"><div className="panel-title"><div><small>CONTROL CENTRE</small><h1>Simulation</h1></div><span className={running ? 'pill live' : 'pill'}>{running ? 'RUNNING' : 'STOPPED'}</span></div>
        <div className="animal-picker"><div className="picker-heading"><PawPrint size={15}/><span>SIMULATED ANIMAL</span></div><div className="animal-options">{animals.map(a => <button key={a.id} type="button" className={`animal-option ${selectedAnimal === a.id ? 'selected' : ''}`} onClick={() => setSelectedAnimal(a.id)} aria-pressed={selectedAnimal === a.id}><span className="animal-emoji">{a.emoji}</span><span className="animal-name">{a.name}</span></button>)}</div><div className="selected-animal-info"><span className="selected-dot"/> Showing <b>{animals.find(a => a.id === selectedAnimal)?.detail}</b> model</div></div>
        <div className="controls"><div className="button-row"><button className="primary" onClick={running ? pause : start}>{running ? 'Pause' : 'Start simulation'}</button><button onClick={resume} disabled={running}>Resume</button><button onClick={reset}>Reset</button></div>
          <label>Operation mode<select value={mode} onChange={e => { setMode(e.target.value); update({ mode: e.target.value }) }}><option value="auto">Automatic activity</option><option value="manual">Manual activity</option></select></label>
          <label>Simulation speed <b>{speed}×</b><input type="range" min=".25" max="10" step=".25" value={speed} onChange={e => { const v = Number(e.target.value); setSpeed(v); update({ speed: v }) }}/></label>
          <label>Animal activity <b>{Math.round(activity * 100)}%</b><input type="range" min="0" max="1" step=".05" value={activity} onChange={e => { const v = Number(e.target.value); setActivity(v); update({ activity: v }) }}/></label>
          <label>Cloud cover <b>{Math.round(cloud * 100)}%</b><input type="range" min="0" max="1" step=".05" value={cloud} onChange={e => { const v = Number(e.target.value); setCloud(v); update({ cloud_cover: v }) }}/></label>
          <label>Electrical load <b>{load.toFixed(1)} W</b><input type="range" min="0" max="15" step=".5" value={load} onChange={e => { const v = Number(e.target.value); setLoad(v); update({ load_power_w: v }) }}/></label></div>
        {error && <div className="error">{error}</div>}<div className="section-heading">LIVE PHYSICS OUTPUT</div><Hud state={state}/><div className="note">Physics values are calculated by the Python backend. Visual animation follows the returned simulation state. Model coefficients are provisional and require experimental calibration.</div></aside></section>
    <footer><span><Zap size={12}/> HAMSEDT v1.0 · Research simulation, not a physical measurement</span><span>Backend: Python / FastAPI · Renderer: Three.js</span></footer>
  </main>
}
