const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, DOCTORS_CACHE_KEY } = require('../config/cache');

const router = express.Router();

router.use(authGuard, authorize('admin'));

router.get('/doctor-requests', async (req, res, next) => {
  try {
    const requests = await User.find({ doctorStatus: { $in: ['pending', 'approved', 'rejected'] } })
      .select('name email role doctorStatus createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      requests,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/doctor-requests/:id/approve', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.role = 'doctor';
    user.doctorStatus = 'approved';
    await user.save();

    // Ensure a Doctor profile exists and is linked to this userId
    await Doctor.findOneAndUpdate(
      { $or: [{ userId: user._id }, { name: user.name }] },
      {
        $setOnInsert: {
          name: user.name,
          specialization: 'General Medicine',
          consultationFee: 500,
          isAvailable: true,
        },
        $set: { userId: user._id },
      },
      { upsert: true, new: true, runValidators: true }
    );
    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        doctorStatus: user.doctorStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/doctor-requests/:id/reject', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.role = 'patient';
    user.doctorStatus = 'rejected';
    await user.save();

    return res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        doctorStatus: user.doctorStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/appointments', async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .sort({ date: -1, timeSlot: 1, createdAt: -1 })
      .populate('patientId', 'name email')
      .populate('doctorId', 'name specialization')
      .lean();

    const formatted = appointments.map((appt) => ({
      ...appt,
      patientName: appt.patientId?.name || 'Patient',
      doctorName: appt.doctorId?.name || 'Doctor',
    }));

    return res.status(200).json({
      success: true,
      appointments: formatted,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
