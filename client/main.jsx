import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Sprout, MapPin, Clock, Plus, Search, LogOut, RefreshCw, Soup, HandHeart, CircleCheck, X } from 'lucide-react'
import './style.css'

import api from './api'

function Brand() {
  return <div className="brand"><Sprout size={32}/>FoodBridge</div>
}

function Auth({ onLogin }) {
  const [register, toggle] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const data = Object.fromEntries(new FormData(e.target))
      onLogin(await api('auth/' + (register ? 'register' : 'login'), 'POST', data))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <main className="welcome">
    <section className="intro">
      <Brand/>
      <div><small>COMMUNITY FOOD SHARING</small>
        <h1>Good food.<br/><em>Second chances.</em></h1>
        <p>Share surplus food with local NGOs or find a donation for your community.</p>
      </div>
      <div className="steps"><Soup/> List food <span>→</span><HandHeart/> Reserve <span>→</span><CircleCheck/> Collect</div>
    </section>
    <form onSubmit={submit}>
      <h2>{register ? 'Create an account' : 'Welcome back'}</h2>
      <p>{register ? 'Choose how you want to participate.' : 'Sign in to your FoodBridge account.'}</p>
      {register && <>
        <label>Account type<select name="role"><option>Donor</option><option>NGO</option></select></label>
        <label>Organisation or display name<input name="name" required maxLength="70"/></label>
      </>}
      <label>Email<input name="email" type="email" required maxLength="150" placeholder="you@example.org"/></label>
      <label>Password<input name="password" type="password" minLength="8" required placeholder="At least 8 characters"/></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="plain" onClick={() => { toggle(!register); setError('') }}>
        {register ? 'Already registered? Sign in' : 'New here? Create account'}
      </button>
    </form>
  </main>
}

const types = ['Vegetarian', 'Vegan', 'Non-vegetarian']
function DonationForm({ close, save, busy, error, item }) {
  const [warning, warn] = useState('')
  const date = new Date(item?.deadline || Date.now())
  const local = new Date(date - date.getTimezoneOffset()*60000).toISOString().slice(0,16)
  function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.target))
    data.deadline = new Date(data.deadline).toISOString()
    if (new Date(data.deadline) <= new Date()) return warn('Choose a future pickup deadline.')
    if (Object.values(data).some(value => !value.trim())) return warn('Complete all fields.')
    warn('')
    save(item ? 'donations/' + item._id : 'donations', item ? 'PUT' : 'POST', data)
  }
  return <form className="listing" onSubmit={submit}>
    <div className="row"><h2>{item ? 'Edit donation' : 'List surplus food'}</h2><button type="button" className="plain" onClick={close} aria-label="Close"><X/></button></div>
    <div className="fields">
      <label>Food name<input name="food" defaultValue={item?.food} required maxLength="80" placeholder="Vegetable pulao"/></label>
      <label>Food type<select name="type" defaultValue={item?.type}>{types.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>Portions<input name="portions" defaultValue={item?.portions} required type="number" min="1" max="10000"/></label>
      <label>Pickup deadline (local time)<input name="deadline" defaultValue={item ? local : undefined} required type="datetime-local"/></label>
      <label>Area and city (public)<input name="area" defaultValue={item?.area} required maxLength="80" placeholder="Vashi, Navi Mumbai"/></label>
      <label>Pickup contact<input name="contact" defaultValue={item?.contact} required maxLength="80" placeholder="Phone or email"/></label>
    </div>
    <label>Exact pickup address<input name="address" defaultValue={item?.address} required maxLength="200"/></label>
    <p>Only the reserving NGO can see the address and contact while the reservation is active.</p>
    <label>Food details (public)<textarea name="notes" defaultValue={item?.notes} required maxLength="350" placeholder="Preparation time, storage, packaging and known allergens"/></label>
    {error && <p role="alert">{error}</p>}
    {warning && <p role="alert">{warning}</p>}
    <button disabled={busy}>{item ? 'Save changes' : 'Publish donation'}</button>
  </form>
}

function Card({ item, donor, change, busy, edit }) {
  const actions = donor ? { Available: ['withdraw', 'Withdraw'], Reserved: ['collect', 'Confirm collection'] }
    : { Available: ['reserve', 'Reserve donation'], Reserved: ['release', 'Release reservation'] }
  const action = actions[item.status]
  return <article>
    <div className="row"><small>{item.type}</small><span className={'badge ' + item.status}>{item.status}</span></div>
    <h2>{item.food}</h2>
    <strong>{item.portions} portions · {item.donor.name}</strong>
    <p>{item.notes}</p>
    <div className="detail"><MapPin/>{item.area}</div>
    <div className="detail"><Clock/>Pickup by {new Date(item.deadline).toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' })}</div>
    {donor && item.ngo && <p>NGO · {item.ngo.name}</p>}
    {item.address && <div className="pickup">{item.address}<br/>{item.contact}</div>}
    {donor && item.status === 'Available' && <button disabled={busy} onClick={() => edit(item)}>Edit donation</button>}
    {donor && item.status === 'Withdrawn' && <button disabled={busy} className="outline" onClick={() => {
      if (confirm('Permanently delete this withdrawn listing?')) change('donations/' + item._id, 'DELETE')
    }}>Delete listing</button>}
    {action && <button className={['release','withdraw'].includes(action[0]) ? 'outline' : ''}
      disabled={busy} onClick={() => {
        if (confirm(action[1] + ' for ' + item.food + '?')) change('donations/' + item._id + '/' + action[0], 'PATCH')
      }}>{action[1]}</button>}
  </article>
}

function Dashboard({ user, logout }) {
  const donor = user.role === 'Donor'
  const [items, setItems] = useState([])
  const tabs = ['Available','Reserved','History']
  function currentTab() {
    const route = window.location.hash.slice(2)
    return tabs.find(t => t.toLowerCase() === route) || 'Available'
  }
  const [tab, selectTab] = useState(currentTab)
  function setTab(value) {
    window.location.hash = '/' + value.toLowerCase()
    selectTab(value)
  }
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    function navigate() { selectTab(currentTab()); setAdding(false) }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    try { setItems(await api('donations')) }
    catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 30000)
    return () => clearInterval(timer)
  }, [])

  async function change(path, method, data) {
    setBusy(true)
    setError('')
    try {
      await api(path, method, data)
      setAdding(false)
      setQuery('')
      setType('')
      const next = { reserve:'Reserved', collect:'History', withdraw:'History' }
      setTab(method === 'DELETE' ? 'History' : next[path.split('/').pop()] || 'Available')
      await refresh()
    } catch (err) { setError(err.message); await refresh() }
    finally { setBusy(false) }
  }
  const visible = items.filter(i =>
    (tab === 'History' ? ['Collected','Expired','Withdrawn'].includes(i.status) : i.status === tab) &&
    (!type || i.type === type) &&
    [i.food, i.area, i.donor.name].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const collected = items.filter(i => i.status === 'Collected')
  const stats = [
    ['Open listings', items.filter(i => i.status === 'Available').length],
    ['Reserved', items.filter(i => i.status === 'Reserved').length],
    ['Pickups completed', collected.length],
    ['Portions collected', collected.reduce((sum, i) => sum + i.portions, 0)]
  ]
  return <main>
    <header className="row"><Brand/><div>{user.name} · {user.role}</div>
      <button className="plain" onClick={() => api('logout','POST').then(logout).catch(e => setError(e.message))}><LogOut/> Sign out</button>
    </header>
    <div className="row heading"><h1>{donor ? 'My donations' : 'Find food'}</h1>
      {donor && !adding && <button onClick={() => { setEditing(null); setAdding(true); setError('') }}><Plus/> New donation</button>}
    </div>
    {adding ? <DonationForm item={editing} close={() => { setAdding(false); setError('') }} save={change} busy={busy} error={error}/> : <>
      <div className="stats">{stats.map(([title,count]) => <div key={title}>{title}<strong>{count}</strong></div>)}</div>
      <nav>{tabs.map(t => <button key={t} aria-pressed={t===tab} onClick={() => setTab(t)}>{t}</button>)}
        <button className="plain" aria-label="Refresh" onClick={() => {setError(''); refresh()}}><RefreshCw/></button>
      </nav>
      <div className="tools">
        <div><Search/><input aria-label="Search" type="search" placeholder="Search food, area or donor" value={query} onChange={e => setQuery(e.target.value)}/></div>
        <select aria-label="Food type" value={type} onChange={e => setType(e.target.value)}>
          <option value="">All food types</option>{types.map(t => <option key={t}>{t}</option>)}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      <section className="grid">{visible.map(item => <Card edit={i => { setEditing(i); setAdding(true); setError(''); window.scrollTo(0,0) }} key={item._id} item={item} donor={donor} change={change} busy={busy}/>)}</section>
      {loading && <p role="status">Loading donations…</p>}
      {!loading && !error && !visible.length && <div className="empty"><Soup size={40}/><h2>No listings here</h2>
        {query || type ? 'Try clearing your filters.' : donor && tab === 'Available' ? 'Use New donation to share your first listing.' : 'Check another tab or refresh later.'}</div>}
      <p>Listings are self-reported. FoodBridge does not verify organisations or food quality.</p>
    </>}
  </main>
}

function App() {
  const [user, setUser] = useState(null)
  useEffect(() => { api('me').then(setUser).catch(() => setUser(null)) }, [])
  return user ? <Dashboard user={user} logout={() => { window.location.hash=''; setUser(null) }}/> : <Auth onLogin={setUser}/>
}
createRoot(document.getElementById('root')).render(<App/>)
