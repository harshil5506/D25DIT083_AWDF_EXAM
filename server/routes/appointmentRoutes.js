const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function toUtcMidnight(dateInput) {
  const isoDay = new Date(dateInput).toISOString().slice(0, 10);
  return new Date(`${isoDay}T00:00:00.000Z`);
}

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.body;
    const utcDate = toUtcMidnight(date);

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: !doctor
          ? 'Selected doctor does not exist.'
          : 'Selected doctor is currently unavailable.',
      });
    }

    const patientSameDay = await Appointment.findOne({
      patientId: req.user.id,
      date: utcDate,
      status: { $ne: 'cancelled' },
    });
    if (patientSameDay) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active appointment booked on this date.',
      });
    }

    const existing = await Appointment.findOne({
      doctorId,
      date: utcDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    // Always compute fee on the server, ignoring any client-supplied fee
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: utcDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: utcDate.toISOString().slice(0, 10),
      timeSlot,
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
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization')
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

router.get('/queue', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('name').lean();
    const myDoctors = await Doctor.find({
      $or: [{ userId: req.user.id }, ...(user?.name ? [{ name: user.name }] : [])],
    })
      .select('_id')
      .lean();
    const doctorIds = myDoctors.map((d) => d._id);

    if (doctorIds.length === 0) {
      return res.status(200).json({ success: true, appointments: [] });
    }

    const appointments = await Appointment.find({ doctorId: { $in: doctorIds } })
      .sort({ date: 1, timeSlot: 1, createdAt: -1 })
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

router.patch('/:id/status', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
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

    if (req.user.role === 'doctor') {
      const user = await User.findById(req.user.id).select('name').lean();
      const myDoctors = await Doctor.find({
        $or: [{ userId: req.user.id }, ...(user?.name ? [{ name: user.name }] : [])],
      })
        .select('_id')
        .lean();
      const ownsDoctor = myDoctors.some(
        (d) => d._id.toString() === appointment.doctorId.toString()
      );
      if (!ownsDoctor) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only update your own patients.',
        });
      }
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    const requestedStatus = req.body?.status;

    if (!expectedNext || (requestedStatus && requestedStatus !== expectedNext)) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid transition from "${appointment.status}". Next allowed status is "${expectedNext}".`
          : `Cannot advance status from "${appointment.status}".`,
      });
    }

    appointment.status = expectedNext;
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
