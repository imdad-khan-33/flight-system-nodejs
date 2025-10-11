import fs from 'fs';
import inquirer from 'inquirer';

const DATA_FILE = 'reservations.txt';



// Generate random flight number using Math.random()
function generateRandomFlight() {
    const letter1 = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
    const letter2 = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
    const randomNumber = Math.floor(Math.random() * 900) + 100; // 100–999
    return letter1 + letter2 + randomNumber;
}




// Generate random seat number using Math.random()
function generateRandomSeat() {
    const randomRow = Math.floor(Math.random() * 30) + 1; // 1-30
    const randomLetterCode = Math.floor(Math.random() * 6); // 0-5
    const randomLetter = String.fromCharCode(65 + randomLetterCode); // A-F (ASCII 65 = A)
    return randomRow + randomLetter;
}

// Ensure data file exists
function initializeFile() {
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, '', 'utf8');
    }
}

// Read all reservations from file
function readReservations() {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8').trim();
        if (!data) return [];
        
        return data.split('\n').map(line => {
            const [id, passengerName, flightNumber, date, seatNumber, status] = line.split('|');
            return { id: parseInt(id), passengerName, flightNumber, date, seatNumber, status };
        });
    } catch (error) {
        console.error('Error reading file:', error.message);
        return [];
    }
}

// Write all reservations to file
function writeReservations(reservations) {
    try {
        const data = reservations.map(r => 
            `${r.id}|${r.passengerName}|${r.flightNumber}|${r.date}|${r.seatNumber}|${r.status}`
        ).join('\n');
        fs.writeFileSync(DATA_FILE, data, 'utf8');
    } catch (error) {
        console.error('Error writing to file:', error.message);
    }
}

// Get next available ID
function getNextId(reservations) {
    if (reservations.length === 0) return 1;
    return Math.max(...reservations.map(r => r.id)) + 1;
}



// Validate date format (YYYY-MM-DD)
function isValidDate(dateString) {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) return false;
    
    const date = new Date(dateString);
    const [year, month, day] = dateString.split('-').map(Number);
    
    // Check if date is valid and matches input
    if (date.getFullYear() !== year || 
        date.getMonth() + 1 !== month || 
        date.getDate() !== day) {
        return false;
    }
    
    // Check if date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date >= today;
}

// Check for duplicate seat on same flight and date
function isDuplicateSeat(reservations, flightNumber, date, seatNumber, excludeId = null) {
    return reservations.some(r => 
        r.id !== excludeId &&
        r.flightNumber === flightNumber && 
        r.date === date && 
        r.seatNumber === seatNumber &&
        r.status !== 'Cancelled'
    );
}

// Display main menu
async function displayMenu() {
    const answer = await inquirer.prompt([
        {
            type: 'list',
            name: 'option',
            message: 'Flight Reservation Manager - Select an option:',
            choices: [
                { name: '✈️  Create new reservation', value: '1' },
                { name: '📋 View all reservations', value: '2' },
                { name: '✏️  Update a reservation', value: '3' },
                { name: '❌ Cancel a reservation', value: '4' },
                { name: '🚪 Exit', value: '5' }
            ]
        }
    ]);
    return answer.option;
}

// Create new reservation
async function createReservation() {
    console.log('\n--- Create New Reservation ---\n');
    
    // Get passenger name
    const { passengerName } = await inquirer.prompt([
        {
            type: 'input',
            name: 'passengerName',
            message: 'Enter passenger name:',
            validate: (input) => {
                if (!input.trim()) {
                    return 'Passenger name cannot be empty.';
                }
                return true;
            }
        }
    ]);
    
    // Generate and display 3 random flight options
    const randomFlights = [];
    for (let i = 0; i < 3; i++) {
        let flight;
        do {
            flight = generateRandomFlight();
        } while (randomFlights.includes(flight));
        randomFlights.push(flight);
    }
    
    const { flightNumber } = await inquirer.prompt([
        {
            type: 'list',
            name: 'flightNumber',
            message: 'Select a flight:',
            choices: randomFlights.map(flight => ({
                name: `✈️  Flight ${flight}`,
                value: flight
            }))
        }
    ]);
    
    // Get and validate date
    const { date } = await inquirer.prompt([
        {
            type: 'input',
            name: 'date',
            message: 'Enter flight date (YYYY-MM-DD):',
            validate: (input) => {
                if (!isValidDate(input)) {
                    return 'Invalid date format or date is in the past. Please use YYYY-MM-DD format and ensure date is today or in the future.';
                }
                return true;
            }
        }
    ]);
    
    // Generate and display 3 random seat options
    const randomSeats = [];
    const reservations = readReservations();
    
    for (let i = 0; i < 3; i++) {
        let seat;
        let attempts = 0;
        do {
            seat = generateRandomSeat();
            attempts++;
            if (attempts > 50) break;
        } while (randomSeats.includes(seat) || isDuplicateSeat(reservations, flightNumber, date, seat));
        
        if (!randomSeats.includes(seat)) {
            randomSeats.push(seat);
        }
    }
    
    const { seatNumber } = await inquirer.prompt([
        {
            type: 'list',
            name: 'seatNumber',
            message: 'Select a seat:',
            choices: randomSeats.map(seat => ({
                name: `💺 Seat ${seat}`,
                value: seat
            }))
        }
    ]);
    
    // Create reservation
    const id = getNextId(reservations);
    const status = 'Confirmed';
    
    reservations.push({ id, passengerName, flightNumber, date, seatNumber, status });
    writeReservations(reservations);
    
    console.log(`\n✓ Reservation created successfully with ID: ${id}\n`);
}

// View all reservations
function viewReservations() {
    const reservations = readReservations();
    
    if (reservations.length === 0) {
        console.log('\n❌ No reservations found.\n');
        return;
    }
    
    console.log('\n--- All Reservations ---');
    console.log('ID'.padEnd(5) + 'Passenger Name'.padEnd(20) + 'Flight'.padEnd(10) + 'Date'.padEnd(15) + 'Seat'.padEnd(8) + 'Status');
    console.log('-'.repeat(75));
    
    reservations.forEach(r => {
        console.log(
            r.id.toString().padEnd(5) +
            r.passengerName.padEnd(20) +
            r.flightNumber.padEnd(10) +
            r.date.padEnd(15) +
            r.seatNumber.padEnd(8) +
            r.status
        );
    });
    console.log('');
}

// Update a reservation
async function updateReservation() {
    console.log('\n--- Update Reservation ---\n');
    
    const reservations = readReservations();
    if (reservations.length === 0) {
        console.log(' No reservations found.\n');
        return;
    }
    
    const { id } = await inquirer.prompt([
        {
            type: 'input',
            name: 'id',
            message: 'Enter reservation ID to update:',
            validate: (input) => {
                const id = parseInt(input);
                if (isNaN(id)) {
                    return 'Invalid ID. Please enter a numeric value.';
                }
                return true;
            }
        }
    ]);
    
    const reservationId = parseInt(id);
    const index = reservations.findIndex(r => r.id === reservationId);
    
    if (index === -1) {
        console.log(`\n Reservation with ID ${reservationId} not found.\n`);
        return;
    }
    
    const reservation = reservations[index];
    console.log('\nCurrent reservation details:');
    console.log(`Passenger: ${reservation.passengerName}`);
    console.log(`Flight: ${reservation.flightNumber}`);
    console.log(`Date: ${reservation.date}`);
    console.log(`Seat: ${reservation.seatNumber}`);
    console.log(`Status: ${reservation.status}\n`);
    
    // Update passenger name
    const { newName } = await inquirer.prompt([
        {
            type: 'input',
            name: 'newName',
            message: `Passenger name [${reservation.passengerName}]:`,
            default: reservation.passengerName
        }
    ]);
    
    if (newName.trim()) {
        reservation.passengerName = newName.trim();
    }
    
    // Update flight number with menu
    const { updateFlight } = await inquirer.prompt([
        {
            type: 'confirm',
            name: 'updateFlight',
            message: 'Do you want to change flight?',
            default: false
        }
    ]);
    
    if (updateFlight) {
        const randomFlights = [];
        for (let i = 0; i < 3; i++) {
            let flight;
            do {
                flight = generateRandomFlight();
            } while (randomFlights.includes(flight));
            randomFlights.push(flight);
        }
        
        const { flightNumber } = await inquirer.prompt([
            {
                type: 'list',
                name: 'flightNumber',
                message: 'Select new flight:',
                choices: randomFlights.map(flight => ({
                    name: `  Flight ${flight}`,
                    value: flight
                }))
            }
        ]);
        
        reservation.flightNumber = flightNumber;
    }
    
    // Update date
    const { newDate } = await inquirer.prompt([
        {
            type: 'input',
            name: 'newDate',
            message: `Flight date (YYYY-MM-DD) [${reservation.date}]:`,
            default: reservation.date,
            validate: (input) => {
                if (input === reservation.date) return true;
                if (!isValidDate(input)) {
                    return 'Invalid date format or date is in the past. Please use YYYY-MM-DD format.';
                }
                return true;
            }
        }
    ]);
    
    if (newDate.trim() && newDate !== reservation.date) {
        reservation.date = newDate;
    }
    
    // Update seat with menu
    const { updateSeat } = await inquirer.prompt([
        {
            type: 'confirm',
            name: 'updateSeat',
            message: 'Do you want to change seat?',
            default: false
        }
    ]);
    
    if (updateSeat) {
        const randomSeats = [];
        
        for (let i = 0; i < 3; i++) {
            let seat;
            let attempts = 0;
            do {
                seat = generateRandomSeat();
                attempts++;
                if (attempts > 50) break;
            } while (randomSeats.includes(seat) || isDuplicateSeat(reservations, reservation.flightNumber, reservation.date, seat, reservationId));
            
            if (!randomSeats.includes(seat)) {
                randomSeats.push(seat);
            }
        }
        
        const { seatNumber } = await inquirer.prompt([
            {
                type: 'list',
                name: 'seatNumber',
                message: 'Select new seat:',
                choices: randomSeats.map(seat => ({
                    name: `💺 Seat ${seat}`,
                    value: seat
                }))
            }
        ]);
        
        reservation.seatNumber = seatNumber;
    }
    
    // Update status
    const { status } = await inquirer.prompt([
        {
            type: 'list',
            name: 'status',
            message: 'Select status:',
            default: reservation.status,
            choices: [
                { name: ' Confirmed', value: 'Confirmed' },
                { name: ' Cancelled', value: 'Cancelled' }
            ]
        }
    ]);
    
    reservation.status = status;
    
    reservations[index] = reservation;
    writeReservations(reservations);
    
    console.log('\n Reservation updated successfully.\n');
}

// Cancel a reservation
// Cancel a reservation (Delete from file)
async function cancelReservation() {
    console.log('\n--- Delete Reservation ---\n');
    
    const reservations = readReservations();
    if (reservations.length === 0) {
        console.log(' No reservations found.\n');
        return;
    }
    
    const { id } = await inquirer.prompt([
        {
            type: 'input',
            name: 'id',
            message: 'Enter reservation ID to delete:',
            validate: (input) => {
                const id = parseInt(input);
                if (isNaN(id)) {
                    return 'Invalid ID. Please enter a numeric value.';
                }
                return true;
            }
        }
    ]);
    
    const reservationId = parseInt(id);
    const index = reservations.findIndex(r => r.id === reservationId);
    
    if (index === -1) {
        console.log(`\n Reservation with ID ${reservationId} not found.\n`);
        return;
    }

    // Confirm deletion
    const { confirmDelete } = await inquirer.prompt([
        {
            type: 'confirm',
            name: 'confirmDelete',
            message: `Are you sure you want to delete reservation ID ${reservationId}?`,
            default: false
        }
    ]);

    if (!confirmDelete) {
        console.log('\n Deletion cancelled.\n');
        return;
    }
    
    // Remove the reservation from array
    reservations.splice(index, 1);
    writeReservations(reservations);
    
    console.log('\n✓ Reservation deleted successfully from file.\n');
}


// Main application loop
async function main() {
    initializeFile();
    
    let running = true;
    
    while (running) {
        const choice = await displayMenu();
        
        switch (choice) {
            case '1':
                await createReservation();
                break;
            case '2':
                viewReservations();
                break;
            case '3':
                await updateReservation();
                break;
            case '4':
                await cancelReservation();
                break;
            case '5':
                console.log('\n Goodbye!\n');
                running = false;
                break;
        }
    }
}

// Run the application
main();