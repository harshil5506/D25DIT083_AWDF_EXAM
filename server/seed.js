const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');
const Appointment = require('./models/Appointment');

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
  {
    name: 'Dr. Vikram Desai',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
  },
];

function utcMidnightOffset(daysFromToday) {
  const d = new Date(Date.now() + daysFromToday * 86400000);
  const isoDay = d.toISOString().slice(0, 10);
  return new Date(`${isoDay}T00:00:00.000Z`);
}

async function seedDatabase() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medislot';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding');

  // 1. Seed Users (patients, doctor, pending doctor request, admin)
  const hashedPassword = await bcrypt.hash('password123', 10);
  const usersToSeed = [
    {
      name: 'Aarav Sharma',
      email: 'patient@medislot.in',
      password: hashedPassword,
      phone: '9876543210',
      role: 'patient',
      doctorStatus: 'none',
    },
    {
      name: 'Priya Nair',
      email: 'priya@medislot.in',
      password: hashedPassword,
      phone: '9876543212',
      role: 'patient',
      doctorStatus: 'none',
    },
    {
      name: 'Dr. Ananya Mehta',
      email: 'doctor@medislot.in',
      password: hashedPassword,
      phone: '9876543211',
      role: 'doctor',
      doctorStatus: 'approved',
    },
    {
      name: 'Dr. Neha Joshi',
      email: 'neha@medislot.in',
      password: hashedPassword,
      phone: '9876543214',
      role: 'patient',
      doctorStatus: 'pending',
    },
    {
      name: 'Clinic Admin',
      email: 'admin@medislot.in',
      password: hashedPassword,
      phone: '9876543213',
      role: 'admin',
      doctorStatus: 'none',
    },
  ];

  const userDocs = {};
  for (const u of usersToSeed) {
    const saved = await User.findOneAndUpdate({ email: u.email }, u, {
      upsert: true,
      new: true,
      runValidators: true,
    });
    userDocs[u.email] = saved;
  }

  // 2. Seed Doctors (link Dr. Ananya Mehta to her User account)
  const doctorDocs = {};
  for (const doc of DOCTORS) {
    const payload =
      doc.name === 'Dr. Ananya Mehta'
        ? { ...doc, userId: userDocs['doctor@medislot.in']._id }
        : doc;
    const saved = await Doctor.findOneAndUpdate({ name: doc.name }, payload, {
      upsert: true,
      new: true,
      runValidators: true,
    });
    doctorDocs[doc.name] = saved;
  }

  // 3. Seed Sample Appointments covering all 5 statuses & both visit types
  const sampleAppointments = [
    {
      appointmentNo: 'MS-DEMO-1001',
      patientId: userDocs['patient@medislot.in']._id,
      doctorId: doctorDocs['Dr. Ananya Mehta']._id,
      date: utcMidnightOffset(1),
      timeSlot: '09:00',
      visitType: 'in-person',
      fee: 800,
      status: 'booked',
    },
    {
      appointmentNo: 'MS-DEMO-1002',
      patientId: userDocs['patient@medislot.in']._id,
      doctorId: doctorDocs['Dr. Rohan Patel']._id,
      date: utcMidnightOffset(1),
      timeSlot: '09:30',
      visitType: 'video',
      fee: 400, // 80% of 500
      status: 'checked-in',
    },
    {
      appointmentNo: 'MS-DEMO-1003',
      patientId: userDocs['patient@medislot.in']._id,
      doctorId: doctorDocs['Dr. Vikram Desai']._id,
      date: utcMidnightOffset(0),
      timeSlot: '10:00',
      visitType: 'in-person',
      fee: 600,
      status: 'in-consultation',
    },
    {
      appointmentNo: 'MS-DEMO-1004',
      patientId: userDocs['patient@medislot.in']._id,
      doctorId: doctorDocs['Dr. Ananya Mehta']._id,
      date: utcMidnightOffset(-1),
      timeSlot: '10:30',
      visitType: 'video',
      fee: 640, // 80% of 800
      status: 'completed',
    },
    {
      appointmentNo: 'MS-DEMO-1005',
      patientId: userDocs['patient@medislot.in']._id,
      doctorId: doctorDocs['Dr. Rohan Patel']._id,
      date: utcMidnightOffset(2),
      timeSlot: '11:00',
      visitType: 'in-person',
      fee: 500,
      status: 'cancelled',
    },
    {
      appointmentNo: 'MS-DEMO-1006',
      patientId: userDocs['priya@medislot.in']._id,
      doctorId: doctorDocs['Dr. Ananya Mehta']._id,
      date: utcMidnightOffset(1),
      timeSlot: '11:30',
      visitType: 'video',
      fee: 640,
      status: 'booked',
    },
  ];

  await Appointment.deleteMany({ appointmentNo: { $regex: '^MS-DEMO-' } });
  for (const appt of sampleAppointments) {
    await Appointment.findOneAndUpdate(
      { appointmentNo: appt.appointmentNo },
      appt,
      { upsert: true, new: true, runValidators: true }
    );
  }

  console.log('\n=== MediSlot Seed Complete ===');
  console.log(`Doctors seeded: ${DOCTORS.length} (including 1 unavailable: Dr. Kavita Shah)`);
  console.log(`Appointments seeded: ${sampleAppointments.length} (all 5 statuses + in-person & video)`);
  console.log('\nDemo Credentials (password for all: password123):');
  console.log('  Patient 1 : patient@medislot.in  (Aarav Sharma)');
  console.log('  Patient 2 : priya@medislot.in    (Priya Nair)');
  console.log('  Doctor    : doctor@medislot.in   (Dr. Ananya Mehta)');
  console.log('  Pending Dr: neha@medislot.in     (Dr. Neha Joshi - pending admin approval)');
  console.log('  Admin     : admin@medislot.in    (Clinic Admin)\n');

  await mongoose.disconnect();
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
