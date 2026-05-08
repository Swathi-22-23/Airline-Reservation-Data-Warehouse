const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    passengerName: { type: String, required: true, trim: true },
    flightId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Flight',
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    bookingDate: { type: Date, required: true },
    seatClass: { type: String, trim: true },
    frequentFlyer: { type: Boolean, default: false },
    ageGroup: { type: String, trim: true },
    legacyCustomerId: { type: Number },
    legacyReservationId: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
