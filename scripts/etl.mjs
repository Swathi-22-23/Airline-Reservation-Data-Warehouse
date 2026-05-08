/**
 * ETL Script - Extract, Transform, Load
 * 
 * This script processes raw CSV data from /data/raw and transforms it
 * into a star schema data warehouse structure in /data/warehouse
 * 
 * Usage: node scripts/etl.mjs
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Paths
const RAW_DATA_DIR = join(projectRoot, 'data', 'raw');
const WAREHOUSE_DIR = join(projectRoot, 'data', 'warehouse');

/**
 * Parse CSV string into array of objects
 */
function parseCSV(csvString) {
  const lines = csvString.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const obj = {};
    headers.forEach((header, index) => {
      let value = values[index];
      // Convert boolean strings
      if (value === 'true') value = true;
      else if (value === 'false') value = false;
      // Convert numeric strings
      else if (!isNaN(value) && value !== '') value = Number(value);
      obj[header] = value;
    });
    return obj;
  });
}

/**
 * Get age group from age
 */
function getAgeGroup(age) {
  if (age <= 20) return '0-20';
  if (age <= 30) return '21-30';
  if (age <= 40) return '31-40';
  if (age <= 50) return '41-50';
  if (age <= 60) return '51-60';
  return '60+';
}

/**
 * Parse date and extract time dimension attributes
 */
function parseDateDimension(dateString, dateId) {
  const date = new Date(dateString);
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  return {
    date_id: dateId,
    full_date: dateString,
    day: date.getDate(),
    month: date.getMonth() + 1,
    month_name: monthNames[date.getMonth()],
    quarter: Math.floor(date.getMonth() / 3) + 1,
    year: date.getFullYear()
  };
}

/**
 * Main ETL process
 */
function runETL() {
  console.log('=== Starting ETL Process ===\n');
  
  // Ensure warehouse directory exists
  if (!existsSync(WAREHOUSE_DIR)) {
    mkdirSync(WAREHOUSE_DIR, { recursive: true });
    console.log('Created warehouse directory:', WAREHOUSE_DIR);
  }

  // 1. EXTRACT - Read raw CSV files
  console.log('1. EXTRACTING raw data...');
  
  const customersRaw = readFileSync(join(RAW_DATA_DIR, 'customers.csv'), 'utf-8');
  const flightsRaw = readFileSync(join(RAW_DATA_DIR, 'flights.csv'), 'utf-8');
  const bookingsRaw = readFileSync(join(RAW_DATA_DIR, 'bookings.csv'), 'utf-8');
  
  const customers = parseCSV(customersRaw);
  const flights = parseCSV(flightsRaw);
  const bookings = parseCSV(bookingsRaw);
  
  console.log(`   - Loaded ${customers.length} customers`);
  console.log(`   - Loaded ${flights.length} flights`);
  console.log(`   - Loaded ${bookings.length} bookings`);

  // 2. TRANSFORM - Create dimension and fact tables
  console.log('\n2. TRANSFORMING data into star schema...');

  // Dim_Customer - Add age group
  const dimCustomer = customers.map(c => ({
    customer_id: c.customer_id,
    name: c.name,
    age: c.age,
    gender: c.gender,
    frequent_flyer: c.frequent_flyer,
    age_group: getAgeGroup(c.age)
  }));
  console.log(`   - Created Dim_Customer with ${dimCustomer.length} records`);

  // Dim_Flight - Add computed route
  const dimFlight = flights.map(f => ({
    flight_id: f.flight_id,
    airline: f.airline,
    source: f.source,
    destination: f.destination,
    aircraft: f.aircraft,
    route: `${f.source} - ${f.destination}`
  }));
  console.log(`   - Created Dim_Flight with ${dimFlight.length} records`);

  // Dim_Time - Extract unique dates and create time dimension
  const uniqueDates = [...new Set(bookings.map(b => b.booking_date))].sort();
  const dimTime = uniqueDates.map((date, index) => parseDateDimension(date, index + 1));
  console.log(`   - Created Dim_Time with ${dimTime.length} records`);

  // Create date lookup for fact table
  const dateLookup = {};
  dimTime.forEach(d => {
    dateLookup[d.full_date] = d.date_id;
  });

  // Fact_Reservations - Transform bookings into fact table
  const factReservations = bookings.map(b => ({
    reservation_id: b.booking_id,
    customer_id: b.customer_id,
    flight_id: b.flight_id,
    date_id: dateLookup[b.booking_date],
    booking_date: b.booking_date,
    revenue: b.revenue,
    seat_class: b.seat_class
  }));
  console.log(`   - Created Fact_Reservations with ${factReservations.length} records`);

  // 3. LOAD - Write JSON files to warehouse
  console.log('\n3. LOADING data into warehouse...');

  writeFileSync(
    join(WAREHOUSE_DIR, 'dim_customer.json'),
    JSON.stringify(dimCustomer, null, 2)
  );
  console.log('   - Saved dim_customer.json');

  writeFileSync(
    join(WAREHOUSE_DIR, 'dim_flight.json'),
    JSON.stringify(dimFlight, null, 2)
  );
  console.log('   - Saved dim_flight.json');

  writeFileSync(
    join(WAREHOUSE_DIR, 'dim_time.json'),
    JSON.stringify(dimTime, null, 2)
  );
  console.log('   - Saved dim_time.json');

  writeFileSync(
    join(WAREHOUSE_DIR, 'fact_reservations.json'),
    JSON.stringify(factReservations, null, 2)
  );
  console.log('   - Saved fact_reservations.json');

  // Summary statistics
  console.log('\n=== ETL Process Complete ===');
  console.log('\nData Warehouse Summary:');
  console.log(`  - Total Revenue: $${factReservations.reduce((sum, r) => sum + r.revenue, 0).toLocaleString()}`);
  console.log(`  - Total Bookings: ${factReservations.length}`);
  console.log(`  - Unique Customers: ${dimCustomer.length}`);
  console.log(`  - Unique Routes: ${dimFlight.length}`);
  console.log(`  - Date Range: ${dimTime[0]?.full_date} to ${dimTime[dimTime.length - 1]?.full_date}`);
  
  // Seat class breakdown
  const seatClassBreakdown = factReservations.reduce((acc, r) => {
    acc[r.seat_class] = (acc[r.seat_class] || 0) + 1;
    return acc;
  }, {});
  console.log('\nSeat Class Distribution:');
  Object.entries(seatClassBreakdown).forEach(([cls, count]) => {
    console.log(`  - ${cls}: ${count} bookings (${((count / factReservations.length) * 100).toFixed(1)}%)`);
  });
}

// Run the ETL process
runETL();
