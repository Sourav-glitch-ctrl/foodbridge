import express from 'express'
import mongoose from 'mongoose'
import { mongoUrl, User } from './models.js'
import { api } from './api.js'

try {
  await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 5000 })
  await User.init()
} catch {
  console.error('Start MongoDB Server or check MONGO_URI, then retry.')
  process.exit(1)
}

const app = express()
app.use('/api', api, (req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))
if (process.argv.includes('--production')) {
  app.use(express.static('client/dist'))
} else {
  const { createServer } = await import('vite')
  const vite = await createServer({ root: 'client', server: { middlewareMode: true } })
  app.use(vite.middlewares)
}
app.listen(3000, '127.0.0.1', () => console.log('Open http://127.0.0.1:3000'))
