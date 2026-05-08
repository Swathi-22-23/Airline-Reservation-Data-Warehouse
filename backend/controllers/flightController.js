const mongoose = require('mongoose');
const Flight = require('../models/Flight');

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getFlights(req, res, next) {
  try {
    const { origin, destination, status, minDelay, maxDelay, flightNumber } = req.query;
    const filter = {};

    if (flightNumber) {
      filter.flightNumber = new RegExp(escapeRegex(flightNumber), 'i');
    }
    if (origin) {
      filter.origin = new RegExp(escapeRegex(origin), 'i');
    }
    if (destination) {
      filter.destination = new RegExp(escapeRegex(destination), 'i');
    }
    if (status) {
      filter.status = status;
    }
    if (minDelay !== undefined || maxDelay !== undefined) {
      filter.delay = {};
      if (minDelay !== undefined && minDelay !== '') {
        filter.delay.$gte = Number(minDelay);
      }
      if (maxDelay !== undefined && maxDelay !== '') {
        filter.delay.$lte = Number(maxDelay);
      }
    }

    const flights = await Flight.find(filter).sort({ departureTime: 1 }).lean();
    res.json(flights);
  } catch (err) {
    next(err);
  }
}

async function getFlightById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid flight id' });
    }
    const flight = await Flight.findById(id).lean();
    if (!flight) {
      return res.status(404).json({ message: 'Flight not found' });
    }
    res.json(flight);
  } catch (err) {
    next(err);
  }
}

async function createFlight(req, res, next) {
  try {
    const {
      flightNumber,
      origin,
      destination,
      departureTime,
      arrivalTime,
      delay,
      status,
      airline,
      aircraft,
    } = req.body;

    if (!flightNumber || !origin || !destination || !departureTime || !arrivalTime) {
      return res.status(400).json({
        message:
          'flightNumber, origin, destination, departureTime, and arrivalTime are required',
      });
    }

    const flight = await Flight.create({
      flightNumber: String(flightNumber).trim(),
      origin: String(origin).trim(),
      destination: String(destination).trim(),
      departureTime: new Date(departureTime),
      arrivalTime: new Date(arrivalTime),
      delay: delay != null ? Number(delay) : 0,
      status: status || 'scheduled',
      airline: airline ? String(airline).trim() : undefined,
      aircraft: aircraft ? String(aircraft).trim() : undefined,
    });

    res.status(201).json(flight);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Flight number already exists' });
    }
    next(err);
  }
}

module.exports = { getFlights, getFlightById, createFlight };
