require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Flight = require('../models/Flight');
const Booking = require('../models/Booking');

const dataDir = path.join(__dirname, '..', '..', 'data', 'warehouse');

function readJson(fileName) {
  const filePath = path.join(dataDir, fileName);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Data file not found: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function deterministicDelay(flightId) {
  return (flightId * 17 + 3) % 61;
}

function departureForFlight(f) {
  const h = 6 + (f.flight_id % 12);
  const m = (f.flight_id * 7) % 60;
  return new Date(Date.UTC(2024, 0, 1 + (f.flight_id % 28), h, m, 0));
}

function arrivalFor(departure, flightId) {
  const hours = 3 + (flightId % 4);
  return new Date(departure.getTime() + hours * 60 * 60 * 1000);
}

async function seed() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is missing in backend/.env');
    process.exit(1);
  }

  await mongoose.connect(uri);

  await Booking.deleteMany({});
  await Flight.deleteMany({});

  const dimFlight = readJson('dim_flight.json');
  const dimCustomer = readJson('dim_customer.json');
  const factReservations = readJson('fact_reservations.json');

  const customerById = new Map(dimCustomer.map((c) => [c.customer_id, c]));

  const flightDocs = dimFlight.map((f) => {
    const delay = deterministicDelay(f.flight_id);
    const departureTime = departureForFlight(f);
    const arrivalTime = arrivalFor(departureTime, f.flight_id);
    const status = delay > 15 ? 'delayed' : 'on-time';
    return {
      flightNumber: `SW${String(f.flight_id).padStart(3, '0')}`,
      origin: f.source,
      destination: f.destination,
      departureTime,
      arrivalTime,
      delay,
      status,
      route: f.route,
      airline: f.airline,
      aircraft: f.aircraft,
      legacyFlightId: f.flight_id,
    };
  });

  const insertedFlights = await Flight.insertMany(flightDocs);
  const mongoIdByLegacy = new Map(insertedFlights.map((doc) => [doc.legacyFlightId, doc._id]));

  const bookingDocs = factReservations.map((r) => {
    const cust = customerById.get(r.customer_id);
    const flightMongoId = mongoIdByLegacy.get(r.flight_id);
    if (!flightMongoId) {
      throw new Error(`Missing flight for legacy flight_id ${r.flight_id}`);
    }
    return {
      passengerName: cust ? cust.name : `Customer ${r.customer_id}`,
      flightId: flightMongoId,
      price: r.revenue,
      bookingDate: new Date(`${r.booking_date}T12:00:00.000Z`),
      seatClass: r.seat_class,
      frequentFlyer: cust ? Boolean(cust.frequent_flyer) : false,
      ageGroup: cust ? cust.age_group : 'Unknown',
      legacyCustomerId: r.customer_id,
      legacyReservationId: r.reservation_id,
    };
  });

  await Booking.insertMany(bookingDocs);

  console.log(`Seeded ${insertedFlights.length} flights and ${bookingDocs.length} bookings.`);
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
