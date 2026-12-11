import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { api } from './server/api.js'
import { mongoUrl, Donation } from './server/models.js'

test('Donation lifecycle, privacy and concurrent reservations', async t => {
  const dbName = 'foodbridge_test_' + randomUUID().replaceAll('-', '')
  await mongoose.connect(mongoUrl, { dbName, serverSelectionTimeoutMS: 5000 })
  const server = express().use('/api', api).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(async () => {
    server.close()
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  })

  function client() {
    let cookie = ''
    return async (path, method = 'GET', body) => {
      const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
        method, headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      })
      if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
      return { code: res.status, data: await res.json() }
    }
  }

  const donor = client(), a = client(), b = client()
  assert.equal((await donor('donations')).code, 401)
  for (const [call, name, role] of [[donor,'kitchen','Donor'],[a,'one','NGO'],[b,'two','NGO']]) {
    const result = await call('auth/register','POST',{ name, role, email:name+'@example.test', password:'Password123' })
    assert.equal(result.code, 200)
  }
  const food = { food:'Fruit', portions:20, type:'Vegan', area:'Vashi', address:'Gate 1',
    contact:'Test', notes:'Whole apples', deadline:new Date(Date.now()+3600000) }
  assert.equal((await a('donations','POST',food)).code,403)
  assert.equal((await donor('donations','POST',{ ...food, deadline:new Date(0) })).code,400)
  const { data } = await donor('donations','POST',food)
  const path = 'donations/' + data.id + '/'
  const publicItem = (await a('donations')).data[0]
  assert.equal(publicItem.address, undefined)
  assert.equal(publicItem.contact, undefined)
  const results = await Promise.all([a,b].map(call => call(path+'reserve','PATCH')))
  assert.deepEqual(results.map(r=>r.code).sort(), [200,409])
  const [winner,other] = results[0].code === 200 ? [a,b] : [b,a]
  assert.equal((await winner('donations')).data[0].address,'Gate 1')
  assert.equal((await other(path+'release','PATCH')).code,409)
  assert.equal((await winner(path+'release','PATCH')).code,200)
  assert.equal((await other(path+'reserve','PATCH')).code,200)
  assert.equal((await other(path+'collect','PATCH')).code,403)
  assert.equal((await donor(path+'collect','PATCH')).code,200)
  assert.equal((await other('donations')).data[0].status,'Collected')
  const second = await donor('donations','POST',food)
  await Donation.findByIdAndUpdate(second.data.id, { deadline:new Date(0) })
  assert.equal((await a('donations/'+second.data.id+'/reserve','PATCH')).code,409)
})
