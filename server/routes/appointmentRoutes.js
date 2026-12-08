const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;
    const normalizedDate = new Date(date).toISOString().slice(0, 10);

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable.',
      });
    }

    const existing = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = `MS-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      100 + Math.random() * 900
    )}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }
    return next(err);
  }
});

router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ createdAt: -1 })
      .lean();

    const formatted = appointments.map((appt) => ({
      ...appt,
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

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.isValidObjectId(id) ? { _id: id } : { appointmentNo: id };
    const appointment = await Appointment.findOne(query);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}".`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.isValidObjectId(id) ? { _id: id } : { appointmentNo: id };
    const appointment = await Appointment.findOne(query);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const nextStatus = NEXT_STATUS[appointment.status];
    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Cannot advance status from "${appointment.status}".`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
