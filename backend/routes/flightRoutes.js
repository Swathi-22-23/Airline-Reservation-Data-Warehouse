const express = require('express');
const {
  getFlights,
  getFlightById,
  createFlight,
} = require('../controllers/flightController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getFlights);
router.get('/:id', getFlightById);
router.post('/', requireAuth, createFlight);

module.exports = router;
