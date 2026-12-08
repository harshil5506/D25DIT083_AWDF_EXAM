const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DOCTORS = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Shah',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false,
  },
];

async function seedDoctors() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding');

  for (const doc of DOCTORS) {
    await Doctor.findOneAndUpdate({ name: doc.name }, doc, {
      upsert: true,
      new: true,
      runValidators: true,
    });
  }

  console.log(`Seeded ${DOCTORS.length} doctors (including 1 unavailable).`);
  await mongoose.disconnect();
}

seedDoctors().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
