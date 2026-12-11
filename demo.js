import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User, Donation, mongoUrl } from './server/models.js'

await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 5000 })
try {
  const passwordHash = await bcrypt.hash('Bridge123', 10)
  const email = 'donor@example.test'
  if (await User.exists({ email: { $in: [email, 'ngo@example.test'] } })) {
    console.log('Demo email already in use. No records changed.')
  } else {
    const donor = await User.create({ name: 'Sunrise Kitchen', role: 'Donor', email, passwordHash })
    await User.create({ name: 'Community Table', role: 'NGO', email:'ngo@example.test', passwordHash })
    for (const [food, type, portions, area, hours, notes] of [
      ['Vegetable pulao','Vegetarian',24,'Vashi, Navi Mumbai',2,'Packed in individual boxes. Contains dairy.'],
      ['Bananas and apples','Vegan',36,'Nerul, Navi Mumbai',5,'Whole fruit in two crates. Please bring bags.'],
      ['Bread rolls','Vegetarian',18,'Belapur, Navi Mumbai',7,'Sealed packets. Contains wheat and milk.']
    ]) {
      await Donation.create({ donor: donor.id, food, type, portions, area, notes,
        address:'Demo pickup point, Gate 2', contact: email, deadline:new Date(Date.now()+hours*3600000) })
    }
    console.log('Demo ready. Sign in as donor@example.test or ngo@example.test with Bridge123')
  }
} finally { await mongoose.disconnect() }
