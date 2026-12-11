import mongoose from 'mongoose'

export { mongoUrl } from './config.js'
const text = maxLength => ({ type: String, required: true, trim: true, maxLength })
const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' }

export const User = mongoose.model('User', new mongoose.Schema({
  name: text(70),
  email: { ...text(150), unique: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  passwordHash: { ...text(100), select: false },
  role: { type: String, enum: ['Donor', 'NGO'], required: true }
}))

export const Donation = mongoose.model('Donation', new mongoose.Schema({
  food: text(80),
  type: { type: String, enum: ['Vegetarian', 'Non-vegetarian', 'Vegan'], required: true },
  portions: { type: Number, required: true, min: 1, max: 10000, validate: Number.isInteger },
  area: text(80),
  address: text(200),
  contact: text(80),
  notes: text(350),
  deadline: { type: Date, required: true },
  donor: { ...userRef, required: true },
  ngo: userRef,
  status: { type: String, enum: ['Available', 'Reserved', 'Collected', 'Withdrawn'], default: 'Available' },
  collectedAt: Date
}, { timestamps: true }))
