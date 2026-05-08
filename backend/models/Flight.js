const mongoose = require('mongoose');

const flightSchema = new mongoose.Schema(
  {
    flightNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    origin: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    departureTime: { type: Date, required: true },
    arrivalTime: { type: Date, required: true },
    delay: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['scheduled', 'on-time', 'delayed', 'cancelled', 'completed'],
      default: 'scheduled',
    },
    route: { type: String, trim: true },
    airline: { type: String, trim: true },
    aircraft: { type: String, trim: true },
    legacyFlightId: { type: Number },
  },
  { timestamps: true }
);

flightSchema.pre('save', function setRoute(next) {
  if (this.origin && this.destination) {
    this.route = `${this.origin} - ${this.destination}`;
  }
  next();
});

module.exports = mongoose.model('Flight', flightSchema);
