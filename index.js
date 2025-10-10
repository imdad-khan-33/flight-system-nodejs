import fs from 'fs';
import inquirer from 'inquirer';
import InputPrompt from '@inquirer/input';

// Register the input prompt
inquirer.registerPrompt('input', InputPrompt);

const FILE_PATH = 'reservations.txt';


// 🔹 Load & Save Reservations
// ===============================
function loadReservations() {
  if (!fs.existsSync(FILE_PATH)) 
    return [];
  const data = fs.readFileSync(FILE_PATH, 'utf8').trim();
  if (!data) return [];
  return data.split('\n')
     .map(line => {
    const [id, passengerName, flightNumber, date, seatNumber, status] = line.split('|');
    return { id: parseInt(id), passengerName, flightNumber, date, seatNumber, status };
  });
}

function saveReservations() {
  const data = reservations
    .map(r => `${r.id}|${r.passengerName}|${r.flightNumber}|${r.date}|${r.seatNumber}|${r.status}`)
    .join('\n');
  fs.writeFileSync(FILE_PATH, data, 'utf8');
}

let reservations = loadReservations();



// 🔹 Generate Random Flights & Seats
// ===============================
function generateRandomFlights() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const flights = new Set();
  while (flights.size < 3) {
    const code = letters[Math.floor(Math.random() * 26)] + Math.floor(100 + Math.random() * 900);
    flights.add(code);
  }
  return [...flights];
}

function generateRandomSeats() {
  const letters = "ABCDEF";
  const seats = new Set();
  while (seats.size < 3) {
    const seat = `${Math.floor(1 + Math.random() * 30)}${letters[Math.floor(Math.random() * 6)]}`;
    seats.add(seat);
  }
  return [...seats];
}



//  Validate Date
// ===============================
function isValidDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const inputDate = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return inputDate >= today;
}


// 🔹 Main Menu
// ===============================
async function mainMenu() {
  console.log(`
=============================
   Flight Reservation Manager
=============================
`);

  const { option } = await inquirer.prompt({
    type: 'list',
    name: 'option',
    message: 'Select an option:',
    choices: [
      '1. Create new reservation',
      '2. View all reservations',
      '3. Update a reservation',
      '4. Cancel a reservation',
      '5. Exit'
    ]
  });

  switch (option[0]) {
    case '1': await createReservation(); break;
    case '2': await viewReservations(); break;
    case '3': await updateReservation(); break;
    case '4': await cancelReservation(); break;
    case '5': console.log(" Goodbye!"); process.exit(0);
  }
}


// 🔹 Create Reservation
// ===============================
async function createReservation() {
  const flightOptions = generateRandomFlights();
  const seatOptions = generateRandomSeats();

  const { passengerName } = await inquirer.prompt({
    type: 'input',
    name: 'passengerName',
    message: 'Enter passenger name:',
    validate: val => val.trim() !== '' || 'Name cannot be empty'
  });

  const { flightChoice } = await inquirer.prompt({
    type: 'list',
    name: 'flightChoice',
    message: 'Select Flight:',
    choices: flightOptions
  });

  const { date } = await inquirer.prompt({
    type: 'input',
    name: 'date',
    message: 'Enter flight date (YYYY-MM-DD):',
    validate: val => isValidDate(val) || 'Invalid or past date! Enter a valid future date.'
  });

  const { seatChoice } = await inquirer.prompt({
    type: 'list',
    name: 'seatChoice',
    message: 'Select Seat:',
    choices: [...seatOptions, 'Enter manually']
  });

  let seatNumber = seatChoice;
  if (seatChoice === 'Enter manually') {
    const { manualSeat } = await inquirer.prompt({
      type: 'input',
      name: 'manualSeat',
      message: 'Enter seat number (e.g., 12A):',
      validate: val => val.trim() !== '' || 'Seat number cannot be empty'
    });
    seatNumber = manualSeat.trim().toUpperCase();
  }

  // ✅ Check duplicate seat in same flight
  const duplicateSeat = reservations.find(r =>
    r.flightNumber === flightChoice &&
    r.seatNumber.toLowerCase() === seatNumber.toLowerCase()
  );

  if (duplicateSeat) {
    console.log("\n⚠️  This seat is already booked on this flight! Please choose another seat.\n");
    return await createReservation(); 
  }

  const id = reservations.length > 0 ? reservations[reservations.length - 1].id + 1 : 1;
  const newRes = {
    id,
    passengerName,
    flightNumber: flightChoice,
    date,
    seatNumber,
    status: "Confirmed"
  };

  reservations.push(newRes);
  saveReservations();
  console.log(`\n Reservation created successfully with ID: ${id}`);
  console.log(` Flight: ${flightChoice} | Seat: ${seatNumber} | Date: ${date}\n`);
  await mainMenu();
}


// 🔹 View Reservations
// ===============================
async function viewReservations() {
  if (reservations.length === 0) {
    console.log("\nNo reservations found.\n");
  } else {
    console.log("\nID  Passenger Name   Flight   Date         Seat   Status");
    console.log("----------------------------------------------------------");
    reservations.forEach(r => {
      console.log(`${r.id}   ${r.passengerName.padEnd(15)} ${r.flightNumber.padEnd(8)} ${r.date.padEnd(12)} ${r.seatNumber.padEnd(6)} ${r.status}`);
    });
  }
  await mainMenu();
}


// 🔹 Update Reservation
// ===============================
async function updateReservation() {
  const { idStr } = await inquirer.prompt({
    type: 'input',
    name: 'idStr',
    message: 'Enter Reservation ID to update:'
  });

  const id = +idStr;
  const index = reservations.findIndex(r => r.id === id);
  if (index === -1) {
    console.log(` Reservation with ID ${id} not found.`);
    return await mainMenu();
  }

  const r = reservations[index];
  const flightOptions = generateRandomFlights();
  const seatOptions = generateRandomSeats();

  const { passengerName } = await inquirer.prompt({
    type: 'input',
    name: 'passengerName',
    message: `Passenger name (${r.passengerName}):`
  });

  const { flightChoice } = await inquirer.prompt({
    type: 'list',
    name: 'flightChoice',
    message: 'Select Flight:',
    choices: [...flightOptions, r.flightNumber]
  });

  const { date } = await inquirer.prompt({
    type: 'input',
    name: 'date',
    message: `Enter flight date (YYYY-MM-DD):`,
    validate: val => isValidDate(val) || 'Invalid date format.'
  });

  const { seatChoice } = await inquirer.prompt({
    type: 'list',
    name: 'seatChoice',
    message: 'Select Seat:',
    choices: [...seatOptions, 'Enter manually']
  });

  let seatNumber = seatChoice;
  if (seatChoice === 'Enter manually') {
    const { manualSeat } = await inquirer.prompt({
      type: 'input',
      name: 'manualSeat',
      message: 'Enter custom seat number'
    });
    seatNumber = manualSeat.trim().toUpperCase();
  }

  const duplicateSeat = reservations.find(x =>
    x.id !== r.id &&
    x.flightNumber === flightChoice &&
    x.seatNumber.toLowerCase() === seatNumber.toLowerCase()
  );

  if (duplicateSeat) {
    console.log("\n⚠️  This seat is already booked on this flight! Please choose another.\n");
    return await updateReservation();
  }

  r.passengerName = passengerName || r.passengerName;
  r.flightNumber = flightChoice;
  r.date = date;
  r.seatNumber = seatNumber;
  saveReservations();

  console.log("\n Reservation updated successfully!\n");
  await mainMenu();
}


// 🔹 Cancel Reservation
// ===============================
async function cancelReservation() {
  const { idStr } = await inquirer.prompt({
    type: 'input',
    name: 'idStr',
    message: 'Enter Reservation ID to cancel:'
  });

  const id = +idStr;
  const r = reservations.find(r => r.id === id);
  if (!r) {
    console.log(` Reservation with ID ${id} not found.`);
    return await mainMenu();
  }

  r.status = "Cancelled";
  saveReservations();
  console.log("✅ Reservation cancelled successfully.\n");
  await mainMenu();
}



console.log("🎫 Welcome to Flight Reservation Manager!");
mainMenu();

 
