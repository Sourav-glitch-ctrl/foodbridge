import { Donation } from './models.js'

export function validateListing(req, res, next) {
  const { food, type, portions, area, address, contact, notes, deadline } = req.body || {}
  const strings = [food, type, area, address, contact, notes, deadline]
  if (!strings.every(v => typeof v === 'string' && v.trim()) ||
      !['number', 'string'].includes(typeof portions) ||
      !Number.isInteger(Number(portions)) || Number(portions) < 1 || Number(portions) > 10000)
    return res.status(400).json({ error: 'Complete all fields and enter 1–10,000 whole portions.' })
  if (!(new Date(deadline) > new Date()))
    return res.status(400).json({ error: 'Choose a future pickup deadline.' })
  req.listing = { food, type, portions, area, address, contact, notes, deadline }
  next()
}

export async function publish(req, res) {
  const item = await Donation.create({ ...req.listing, donor: req.user.id })
  res.status(201).json({ id: item.id })
}

// Editing is locked once another organisation has reserved the listing.
export async function edit(req, res) {
  const item = await Donation.findOneAndUpdate({
    _id: req.params.id, donor: req.user.id, status: 'Available', deadline: { $gt: new Date() }
  }, { $set: req.listing }, { runValidators: true })
  if (!item) return res.status(409).json({ error: 'Only your open listings can be edited.' })
  res.json({ id: item.id })
}

// Preserve completed pickup records for the statistics.
export async function remove(req, res) {
  const item = await Donation.findOneAndDelete({
    _id: req.params.id, donor: req.user.id, status: 'Withdrawn'
  })
  if (!item) return res.status(409).json({ error: 'Only your withdrawn listings can be deleted.' })
  res.json({ ok: true })
}
