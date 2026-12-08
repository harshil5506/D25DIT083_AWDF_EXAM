const appointmentEvents = require('../events/appointmentEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    console.log(
      `[REMINDER] start ${new Date().toISOString()} | ${appointmentNo} | ${doctorName} | ${date} ${timeSlot}`
    );

    await delay(2000);

    console.log(
      `[REMINDER] done ${new Date().toISOString()} | ${appointmentNo} | SMS sent`
    );
  } catch (err) {
    console.error(`[REMINDER] error ${new Date().toISOString()} | ${err.message}`);
  }
});
