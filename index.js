const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const FILE_PATH = 'reservations.txt';


function loadReservations() {
  if (!fs.existsSync(FILE_PATH)) return [];
  const data = fs.readFileSync(FILE_PATH, 'utf8').trim();
  if (!data) return [];
  return data.split('\n').map(line => {
    const [id, passengerName, flightNumber, date, seatNumber, status] = line.split('|');
    return { id: parseInt(id), passengerName, flightNumber, date, seatNumber, status };
  });
}

//  Save reservations
function saveReservations() {
  const data = reservations
    .map(r => `${r.id}|${r.passengerName}|${r.flightNumber}|${r.date}|${r.seatNumber}|${r.status}`)
    .join('\n');
  fs.writeFileSync(FILE_PATH, data, 'utf8');
}

let reservations = loadReservations();

//  Generate random flight options
function generateRandomFlights() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let flights = [];
  while (flights.length < 3) {
    const code =
      letters[Math.floor(Math.random() * letters.length)] +
      letters[Math.floor(Math.random() * letters.length)] +
      Math.floor(100 + Math.random() * 900);
    if (!flights.includes(code)) flights.push(code);
  }
  return flights;
}

//  Generate random seat options
function generateRandomSeats() {
  const letters = "ABCDEF";
  let seats = [];
  while (seats.length < 3) {
    const row = Math.floor(1 + Math.random() * 30);
    const letter = letters[Math.floor(Math.random() * letters.length)];
    const seat = `${row}${letter}`;
    if (!seats.includes(seat)) seats.push(seat);
  }
  return seats;
}

//  Validate date (YYYY-MM-DD and not in the past)
function isValidDate(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const inputDate = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return inputDate >= today;
}

//  Main Menu
function mainMenu() {
  console.log(`
=============================
   Flight Reservation Manager
=============================
1. Create new reservation
2. View all reservations
3. Update a reservation
4. Cancel a reservation
5. Exit
=============================
  `);

  rl.question("Select an option (1-5): ", (option) => {
    switch (option.trim()) {
      case '1':
        createReservation();
        break;
      case '2':
        viewReservations();
        break;
      case '3':
        updateReservation();
        break;
      case '4':
        cancelReservation();
        break;
      case '5':
        console.log("👋 Goodbye!");
        rl.close();
        break;
      default:
        console.log("❌ Invalid option. Please enter a number between 1 and 5.");
        mainMenu();
    }
  });
}

//  1. Create Reservation
function createReservation() {
  const flightOptions = generateRandomFlights();
  const seatOptions = generateRandomSeats();

  rl.question('Enter passenger name: ', (passengerNameInput) => {
    const passengerName = passengerNameInput.trim();

    //  Flight selection menu
    console.log("\nSelect a Flight Number:");
    flightOptions.forEach((f, i) => console.log(`${i + 1}. ${f}`));

    rl.question("Choose flight (1-3): ", (flightChoice) => {
      const flightIndex = parseInt(flightChoice.trim()) - 1;
      const flightNumber = flightOptions[flightIndex];
      if (!flightNumber) {
        console.log("❌ Invalid flight selection!");
        return mainMenu();
      }

      rl.question('Enter flight date (YYYY-MM-DD): ', (dateInput) => {
        const date = dateInput.trim();
        if (!isValidDate(date)) {
          console.log(" Invalid or past date! Please use a valid future date in YYYY-MM-DD format.");
          return mainMenu();
        }

        console.log("\n💺 Seat Selection:");
        seatOptions.forEach((s, i) => console.log(`${i + 1}. ${s}`));
        console.log("4. Enter manually");

        function askSeat() {
          rl.question("Choose seat (1-4): ", (seatChoice) => {
            let seatNumber;
            if (seatChoice.trim() === '4') {
              rl.question("Enter custom seat number (e.g., 12A): ", (manualSeat) => {
                seatNumber = manualSeat.trim();
                checkSeat(seatNumber);
              });
            } else {
              const seatIndex = parseInt(seatChoice.trim()) - 1;
              seatNumber = seatOptions[seatIndex];
              if (!seatNumber) {
                console.log("❌ Invalid seat selection!");
                return askSeat();
              }
              checkSeat(seatNumber);
            }
          });
        }

        // 🔍 Duplicate check (same flight only)
        function checkSeat(seatNumber) {
          const duplicateSeat = reservations.find(r =>
            r.flightNumber === flightNumber &&
            r.seatNumber.toLowerCase() === seatNumber.toLowerCase()
          );

          if (duplicateSeat) {
            console.log("\n⚠️  This seat is already booked on this flight! Please choose another seat.\n");
            return askSeat();
          }

          const id = reservations.length > 0
            ? reservations[reservations.length - 1].id + 1
            : 1;

          const newReservation = {
            id,
            passengerName,
            flightNumber,
            date,
            seatNumber,
            status: "Confirmed"
          };

          reservations.push(newReservation);
          saveReservations();
          console.log(`\n✅ Reservation created successfully with ID: ${id}`);
          console.log(`✈️  Flight: ${flightNumber} | Seat: ${seatNumber} | Date: ${date}`);
          mainMenu();
        }

        askSeat();
      });
    });
  });
}

// ✅ 2. View All Reservations
function viewReservations() {
  if (reservations.length === 0) {
    console.log("No reservations found.");
  } else {
    console.log("\nID  Passenger Name   Flight   Date         Seat   Status");
    console.log("----------------------------------------------------------");
    reservations.forEach(r => {
      console.log(`${r.id}   ${r.passengerName.padEnd(15)} ${r.flightNumber.padEnd(8)} ${r.date.padEnd(12)} ${r.seatNumber.padEnd(6)} ${r.status}`);
    });
  }
  mainMenu();
}

// ✅ 3. Update Reservation
function updateReservation() {
  rl.question("Enter Reservation ID to update: ", (idInput) => {
    const id = parseInt(idInput.trim());
    const index = reservations.findIndex(r => r.id === id);
    if (index === -1) {
      console.log(`❌ Reservation with ID ${id} not found.`);
      return mainMenu();
    }

    const r = reservations[index];
    const flightOptions = generateRandomFlights();
    const seatOptions = generateRandomSeats();

    rl.question(`Passenger name (${r.passengerName}): `, (passengerNameInput) => {
      const passengerName = passengerNameInput.trim() || r.passengerName;

      console.log("\nSelect a Flight Number:");
      flightOptions.forEach((f, i) => console.log(`${i + 1}. ${f}`));

      rl.question("Choose flight (1-3): ", (flightChoice) => {
        const flightIndex = parseInt(flightChoice.trim()) - 1;
        const flightNumber = flightOptions[flightIndex] || r.flightNumber;

        rl.question(`Date (${r.date}): `, (dateInput) => {
          const date = dateInput.trim() || r.date;
          if (!isValidDate(date)) {
            console.log("❌ Invalid date! Please enter a valid future date.");
            return mainMenu();
          }

          console.log("\n💺 Seat Selection:");
          seatOptions.forEach((s, i) => console.log(`${i + 1}. ${s}`));
          console.log("4. Enter manually");

          function askNewSeat() {
            rl.question("Choose seat (1-4): ", (seatChoice) => {
              let seatNumber;
              if (seatChoice.trim() === '4') {
                rl.question("Enter custom seat number (e.g., 12A): ", (manualSeat) => {
                  seatNumber = manualSeat.trim();
                  checkSeat(seatNumber);
                });
              } else {
                const seatIndex = parseInt(seatChoice.trim()) - 1;
                seatNumber = seatOptions[seatIndex];
                if (!seatNumber) {
                  console.log("❌ Invalid seat selection!");
                  return askNewSeat();
                }
                checkSeat(seatNumber);
              }
            });
          }

          function checkSeat(seatNumber) {
            const duplicateSeat = reservations.find(x =>
              x.id !== r.id &&
              x.flightNumber === flightNumber &&
              x.seatNumber.toLowerCase() === seatNumber.toLowerCase()
            );

            if (duplicateSeat) {
              console.log("\n⚠️  This seat is already booked on this flight! Please choose another.\n");
              return askNewSeat();
            }

            r.passengerName = passengerName;
            r.flightNumber = flightNumber;
            r.date = date;
            r.seatNumber = seatNumber;

            saveReservations();
            console.log("\n✅ Reservation updated successfully.");
            console.log(`✈️  New Flight: ${flightNumber} | Seat: ${seatNumber}`);
            mainMenu();
          }

          askNewSeat();
        });
      });
    });
  });
}

// ✅ 4. Cancel Reservation
function cancelReservation() {
  rl.question("Enter Reservation ID to cancel: ", (idInput) => {
    const id = parseInt(idInput.trim());
    const r = reservations.find(r => r.id === id);
    if (!r) {
      console.log(`❌ Reservation with ID ${id} not found.`);
      return mainMenu();
    }

    r.status = "Cancelled";
    saveReservations();
    console.log("✅ Reservation cancelled successfully.");
    mainMenu();
  });
}

// ✅ Start App
console.log("🎫 Welcome to Flight Reservation Manager!");
mainMenu();
