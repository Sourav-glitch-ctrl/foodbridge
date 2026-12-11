import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

// Generate a private local configuration once, without overwriting user settings.
if (!existsSync('.env')) {
  const template = readFileSync('.env.example', 'utf8')
  writeFileSync('.env', template.replace('SESSION_SECRET=', 'SESSION_SECRET=' + randomBytes(32).toString('hex')),
    { flag: 'wx', mode: 0o600 })
}
process.loadEnvFile()
export const mongoUrl = process.env.MONGO_URI
export const secret = process.env.SESSION_SECRET
if (!mongoUrl || !secret || secret.length < 32) throw Error('Set MONGO_URI and a long random SESSION_SECRET in .env')
