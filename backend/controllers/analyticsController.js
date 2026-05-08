const Flight = require('../models/Flight');
const Booking = require('../models/Booking');

function utcDayStart(isoDateString) {
  const d = new Date(`${isoDateString}T00:00:00.000Z`);
  return d;
}

function utcDayEnd(isoDateString) {
  const d = new Date(`${isoDateString}T23:59:59.999Z`);
  return d;
}

async function getFilteredBookings(query) {
  const { startDate, endDate, route, search } = query;
  const match = {};

  if (startDate || endDate) {
    match.bookingDate = {};
    if (startDate) {
      match.bookingDate.$gte = utcDayStart(startDate);
    }
    if (endDate) {
      match.bookingDate.$lte = utcDayEnd(endDate);
    }
  }

  let bookings = await Booking.find(match).populate('flightId').lean();

  if (route) {
    bookings = bookings.filter(
      (b) => b.flightId && (b.flightId.route === route || `${b.flightId.origin} - ${b.flightId.destination}` === route)
    );
  }

  if (search) {
    const q = String(search).toLowerCase();
    bookings = bookings.filter((b) => {
      const f = b.flightId;
      if (!f) return false;
      return (
        (b.passengerName && b.passengerName.toLowerCase().includes(q)) ||
        (f.route && f.route.toLowerCase().includes(q)) ||
        (f.origin && f.origin.toLowerCase().includes(q)) ||
        (f.destination && f.destination.toLowerCase().includes(q))
      );
    });
  }

  return bookings;
}

function getRevenueByMonth(bookings) {
  const monthlyData = new Map();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  bookings.forEach((r) => {
    const d = new Date(r.bookingDate);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const existing = monthlyData.get(key) || { revenue: 0, bookings: 0, year, month };
    existing.revenue += r.price;
    existing.bookings += 1;
    monthlyData.set(key, existing);
  });

  return Array.from(monthlyData.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, data]) => ({
      month: `${monthNames[data.month - 1]} ${data.year}`,
      year: data.year,
      revenue: data.revenue,
      bookings: data.bookings,
    }));
}

function getRoutePopularity(bookings) {
  const routeData = new Map();

  bookings.forEach((r) => {
    const flight = r.flightId;
    if (!flight) return;
    const rt = flight.route || `${flight.origin} - ${flight.destination}`;
    const existing = routeData.get(rt) || {
      source: flight.origin,
      destination: flight.destination,
      bookings: 0,
      revenue: 0,
    };
    existing.bookings += 1;
    existing.revenue += r.price;
    routeData.set(rt, existing);
  });

  return Array.from(routeData.entries())
    .map(([routeStr, data]) => ({
      route: routeStr,
      source: data.source,
      destination: data.destination,
      bookings: data.bookings,
      revenue: data.revenue,
    }))
    .sort((a, b) => b.bookings - a.bookings);
}

function getSeatClassDistribution(bookings) {
  const seatData = new Map();
  bookings.forEach((r) => {
    const sc = r.seatClass || 'unknown';
    const existing = seatData.get(sc) || { bookings: 0, revenue: 0 };
    existing.bookings += 1;
    existing.revenue += r.price;
    seatData.set(sc, existing);
  });
  const total = bookings.length;
  return Array.from(seatData.entries())
    .map(([seat_class, { bookings, revenue }]) => ({
      seat_class,
      bookings,
      revenue,
      percentage: total ? Math.round((bookings / total) * 100) : 0,
    }))
    .sort((a, b) => b.bookings - a.bookings);
}

function getCustomerSegmentation(bookings) {
  const segments = {
    'Frequent Flyer': { customerIds: new Set(), bookings: 0, revenue: 0 },
    Regular: { customerIds: new Set(), bookings: 0, revenue: 0 },
  };

  bookings.forEach((r) => {
    const segment = r.frequentFlyer ? 'Frequent Flyer' : 'Regular';
    if (r.legacyCustomerId != null) {
      segments[segment].customerIds.add(r.legacyCustomerId);
    } else {
      segments[segment].customerIds.add(r.passengerName);
    }
    segments[segment].bookings += 1;
    segments[segment].revenue += r.price;
  });

  return Object.entries(segments).map(([segment, data]) => ({
    segment,
    customers: data.customerIds.size,
    bookings: data.bookings,
    revenue: data.revenue,
    avg_revenue: data.bookings > 0 ? Math.round(data.revenue / data.bookings) : 0,
  }));
}

function getAgeGroupDistribution(bookings) {
  const ageData = new Map();
  bookings.forEach((r) => {
    const ag = r.ageGroup || 'Unknown';
    const existing = ageData.get(ag) || { bookings: 0, revenue: 0 };
    existing.bookings += 1;
    existing.revenue += r.price;
    ageData.set(ag, existing);
  });
  const sortOrder = ['0-20', '21-30', '31-40', '41-50', '51-60', '60+', 'Unknown'];
  return Array.from(ageData.entries())
    .map(([age_group, data]) => ({ age_group, ...data }))
    .sort((a, b) => sortOrder.indexOf(a.age_group) - sortOrder.indexOf(b.age_group));
}

function getKPISummary(bookings) {
  const totalRevenue = bookings.reduce((sum, r) => sum + r.price, 0);
  const totalBookings = bookings.length;
  const uniqueCustomers = new Set(
    bookings.map((r) => (r.legacyCustomerId != null ? r.legacyCustomerId : r.passengerName))
  ).size;
  const routePopularity = getRoutePopularity(bookings);
  const topRoute = routePopularity[0];
  const avgBookingValue = totalBookings > 0 ? Math.round(totalRevenue / totalBookings) : 0;

  return {
    totalRevenue,
    totalBookings,
    uniqueCustomers,
    avgBookingValue,
    topRoute: topRoute?.route || 'N/A',
    topRouteBookings: topRoute?.bookings || 0,
  };
}

async function getAllRoutes() {
  const flights = await Flight.find().select('route origin destination').lean();
  const routes = [
    ...new Set(flights.map((f) => f.route || `${f.origin} - ${f.destination}`)),
  ];
  return routes.sort();
}

async function getWarehouseSummary() {
  const [totalFlights, delayedFlights, delayAgg, revenueAgg] = await Promise.all([
    Flight.countDocuments(),
    Flight.countDocuments({ delay: { $gt: 0 } }),
    Flight.aggregate([{ $group: { _id: null, avg: { $avg: '$delay' } } }]),
    Booking.aggregate([{ $group: { _id: null, total: { $sum: '$price' } } }]),
  ]);

  const averageDelay =
    delayAgg.length && delayAgg[0].avg != null ? Math.round(delayAgg[0].avg * 10) / 10 : 0;
  const totalRevenue =
    revenueAgg.length && revenueAgg[0].total != null ? revenueAgg[0].total : 0;

  return {
    totalFlights,
    delayedFlights,
    averageDelay,
    totalRevenue,
  };
}

async function getAnalytics(req, res, next) {
  try {
    const { startDate, endDate, route, search } = req.query;
    const filteredData = await getFilteredBookings({ startDate, endDate, route, search });
    const summary = await getWarehouseSummary();

    const analytics = {
      totalFlights: summary.totalFlights,
      delayedFlights: summary.delayedFlights,
      averageDelay: summary.averageDelay,
      totalRevenue: summary.totalRevenue,
      summary,
      kpi: getKPISummary(filteredData),
      revenueByMonth: getRevenueByMonth(filteredData),
      routePopularity: getRoutePopularity(filteredData).slice(0, 10),
      seatClassDistribution: getSeatClassDistribution(filteredData),
      customerSegmentation: getCustomerSegmentation(filteredData),
      ageGroupDistribution: getAgeGroupDistribution(filteredData),
      routes: await getAllRoutes(),
      filters: {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        route: route || undefined,
        search: search || undefined,
        totalRecords: filteredData.length,
      },
    };

    res.json(analytics);
  } catch (err) {
    next(err);
  }
}

module.exports = { getAnalytics, getFilteredBookings };
