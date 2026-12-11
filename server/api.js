import express from 'express'
import session from 'express-session'
import { secret } from './config.js'
import { validateListing, publish, edit, remove } from './donations.js'
import bcrypt from 'bcryptjs'
import { User, Donation } from './models.js'

export const api = express.Router()
api.use(express.json({ limit: '16kb' }))
api.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET' && !req.is('application/json') && req.headers['content-length'] !== '0')
    return fail(res, 'Send JSON data.', 415)
  next()
})
api.use(session({
  secret,
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', maxAge: 86400000 }
}))

function fail(res, message, code = 400) {
  return res.status(code).json({ error: message })
}

api.get('/me', (req, res) => res.json(req.session.user || null))
api.post('/logout', (req, res) => req.session.destroy(() => res.json(null)))

api.post('/auth/:mode', async (req, res) => {
  const { name, email, password, role } = req.body || {}
  if (typeof email !== 'string' || typeof password !== 'string' ||
      password.length < 8 || Buffer.byteLength(password) > 72)
    return fail(res, 'Use an email and a password of 8 to 72 bytes.')
  if (!['login','register'].includes(req.params.mode)) return fail(res, 'Unsupported operation.', 404)
  if (req.params.mode === 'register' && (typeof name !== 'string' || !['Donor','NGO'].includes(role)))
    return fail(res, 'Select an account type and add a name.')
  let user
  if (req.params.mode === 'register') {
    user = await User.create({ name, email, role, passwordHash: await bcrypt.hash(password, 10) })
  } else {
    user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
    if (!user || !await bcrypt.compare(password, user.passwordHash))
      return fail(res, 'Incorrect email or password.', 401)
  }
  req.session.user = { id: user.id, name: user.name, role: user.role }
  res.json(req.session.user)
})

api.use((req, res, next) => {
  if (!req.session.user) return fail(res, 'Please sign in again.', 401)
  req.user = req.session.user
  next()
})

api.get('/donations', async (req, res) => {
  const { id, role } = req.user
  const now = new Date()
  const query = role === 'Donor' ? { donor: id } : {
    $or: [{ ngo: id }, { status: 'Available', deadline: { $gt: now } }]
  }
  const items = await Donation.find(query).populate('donor ngo', 'name').sort('deadline').lean()
  for (const item of items) {
    if (item.deadline <= now && ['Available', 'Reserved'].includes(item.status))
      item.status = 'Expired'
    // Only a current reservation reveals the donor's pickup details to an NGO.
    if (role === 'NGO' && item.status !== 'Reserved') {
      delete item.address
      delete item.contact
    }
  }
  res.json(items)
})

function donorOnly(req, res, next) {
  if (req.user.role !== 'Donor') return fail(res, 'Donor access required.', 403)
  next()
}

api.post('/donations', donorOnly, validateListing, publish)
api.put('/donations/:id', donorOnly, validateListing, edit)
api.delete('/donations/:id', donorOnly, remove)

api.patch('/donations/:id/:action', async (req, res) => {
  const { role, id } = req.user
  const actions = {
    reserve: ['NGO', { status: 'Available' }, { status: 'Reserved', ngo: id }],
    release: ['NGO', { status: 'Reserved', ngo: id }, { status: 'Available', ngo: null }],
    collect: ['Donor', { status: 'Reserved', donor: id }, { status: 'Collected', collectedAt: new Date() }],
    withdraw: ['Donor', { status: 'Available', donor: id }, { status: 'Withdrawn' }]
  }
  const action = actions[req.params.action]
  if (!Array.isArray(action) || role !== action[0]) return fail(res, 'Action not permitted.', 403)
  // One atomic database operation prevents two NGOs reserving the same food.
  const item = await Donation.findOneAndUpdate({
    _id: req.params.id, deadline: { $gt: new Date() }, ...action[1]
  }, { $set: action[2] })
  if (!item) return fail(res, 'Listing changed or expired. Refresh and try again.', 409)
  res.json({ ok: true })
})

api.use((err, req, res, next) => {
  if (err.code === 11000) return fail(res, 'Email already registered. Try signing in.', 409)
  if (['ValidationError', 'CastError', 'SyntaxError'].includes(err.name))
    return fail(res, 'Check that all fields are complete and valid.')
  if (err.status === 413) return fail(res, 'Request too large.', 413)
  console.error(req.method, req.path, err.name)
  fail(res, 'Server error. Check your MongoDB connection.', 500)
})
