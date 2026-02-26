from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd
import os
import uuid
import datetime

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

BUSES_FILE = os.path.join(BASE_DIR, 'buses.csv')
BOOKINGS_FILE = os.path.join(BASE_DIR, 'bookings.csv')

USERS_FILE = os.path.join(BASE_DIR, 'users.csv')
FLIGHTS_FILE = os.path.join(BASE_DIR, 'flights.csv')
HOTELS_FILE = os.path.join(BASE_DIR, 'hotels.csv')
FOODS_FILE = os.path.join(BASE_DIR, 'foods.csv')
TRAINS_FILE = os.path.join(BASE_DIR, 'trains.csv')
SUPPORT_FILE = os.path.join(BASE_DIR, 'support_tickets.csv')

def read_csv(file_path):
    if not os.path.exists(file_path):
        return []
    try:
        df = pd.read_csv(file_path)
        df = df.fillna('') # Fix NaN issues for JSON serialization
        return df.to_dict(orient='records')
    except Exception as e:
        print(f"Error reading {file_path}: {e}")
        return []

def write_csv(file_path, data):
    df = pd.DataFrame(data)
    df.to_csv(file_path, index=False)

# --- Bus Endpoints ---
@app.route('/api/buses', methods=['GET'])
def get_buses():
    buses = read_csv(BUSES_FILE)
    source = request.args.get('source')
    destination = request.args.get('destination')
    date = request.args.get('date')
    
    if source and source.lower() != 'all':
        buses = [b for b in buses if str(b.get('source', '')).lower() == source.lower()]
    if destination and destination.lower() != 'all':
        buses = [b for b in buses if str(b.get('destination', '')).lower() == destination.lower()]
    if date:
        buses = [b for b in buses if str(b.get('date', '')) == str(date)]
        
    return jsonify(buses)

@app.route('/api/seats/<bus_id>', methods=['GET'])
def get_seats(bus_id):
    bookings = read_csv(BOOKINGS_FILE)
    # Filter only bus type bookings or robust check
    booked_seats = [
        b['seat_id'] for b in bookings 
        if str(b.get('bus_id', '')) == str(bus_id) and b.get('type', 'bus') == 'bus'
    ]
    return jsonify({'booked_seats': booked_seats})

@app.route('/api/book/bus', methods=['POST'])
def book_ticket():
    data = request.json
    bus_id = data.get('bus_id')
    seat_id = data.get('seat_id')
    user_name = data.get('user_name')
    price = data.get('price', 0)

    if not bus_id or not seat_id or not user_name:
        return jsonify({'error': 'Missing required fields'}), 400

    bookings = read_csv(BOOKINGS_FILE)
    
    # Check duplicate seat
    for booking in bookings:
        if str(booking.get('bus_id')) == str(bus_id) and str(booking.get('seat_id')) == str(seat_id) and booking.get('type', 'bus') == 'bus':
            return jsonify({'error': 'Seat already booked'}), 409

    new_booking = {
        'booking_id': str(uuid.uuid4()),
        'user_name': user_name,
        'type': 'bus',
        'bus_id': bus_id,         # Specific to bus
        'seat_id': seat_id,       # Specific to bus
        'price': price,
        'date': datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        'details': f"Seat {seat_id}"
    }
    
    bookings.append(new_booking)
    write_csv(BOOKINGS_FILE, bookings)
    
    return jsonify({'message': 'Booking successful!', 'booking': new_booking})

# --- Auth Endpoints ---
@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password') 

    if not username or not email or not password:
        return jsonify({'error': 'Missing fields'}), 400

    users = read_csv(USERS_FILE)
    for user in users:
        if user['email'] == email:
            return jsonify({'error': 'Email already exists'}), 409

    new_user = {
        'user_id': str(uuid.uuid4()),
        'username': username,
        'email': email,
        'password': password,
        'wallet_balance': 10000.0  # Giving users 10K starting balance
    }
    users.append(new_user)
    write_csv(USERS_FILE, users)
    return jsonify({'message': 'Registration successful!'})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    users = read_csv(USERS_FILE)
    for user in users:
        if user['email'] == email and str(user['password']) == str(password):
            return jsonify({'message': 'Login successful', 'username': user['username'], 'user_id': user['user_id']})
    
    return jsonify({'error': 'Invalid credentials'}), 401

# --- Flight Endpoints ---
@app.route('/api/flights', methods=['GET'])
def get_flights():
    flights = read_csv(FLIGHTS_FILE)
    source = request.args.get('source')
    destination = request.args.get('destination')
    date = request.args.get('date')
    
    if source and source.lower() != 'all':
        flights = [f for f in flights if str(f.get('source', '')).lower() == source.lower()]
    if destination and destination.lower() != 'all':
        flights = [f for f in flights if str(f.get('destination', '')).lower() == destination.lower()]
    if date:
        flights = [f for f in flights if str(f.get('date', '')) == str(date)]
        
    return jsonify(flights)

@app.route('/api/book/flight', methods=['POST'])
def book_flight():
    data = request.json
    user_name = data.get('user_name')
    flight_id = data.get('flight_id')
    price = data.get('price')
    details = data.get('details') # e.g. "Delhi to Mumbai"

    bookings = read_csv(BOOKINGS_FILE)
    new_booking = {
        'booking_id': str(uuid.uuid4()),
        'user_name': user_name,
        'type': 'flight',
        'item_id': flight_id, # Generic item id
        'price': price,
        'date': datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        'details': details
    }
    bookings.append(new_booking)
    write_csv(BOOKINGS_FILE, bookings)
    return jsonify({'message': 'Flight booked successfully!'})

# --- Trains & PNR Endpoints ---
@app.route('/api/trains', methods=['GET'])
def get_trains():
    trains = read_csv(TRAINS_FILE)
    source = request.args.get('source')
    destination = request.args.get('destination')
    date = request.args.get('date')
    
    if source and source.lower() != 'all':
        trains = [t for t in trains if str(t.get('source', '')).lower() == source.lower()]
    if destination and destination.lower() != 'all':
        trains = [t for t in trains if str(t.get('destination', '')).lower() == destination.lower()]
    if date:
        trains = [t for t in trains if str(t.get('date', '')) == str(date)]
        
    return jsonify(trains)

@app.route('/api/book/train', methods=['POST'])
def book_train():
    data = request.json
    user_name = data.get('user_name')
    train_id = data.get('train_id')
    price = data.get('price')
    details = data.get('details') 
    free_cancellation = data.get('free_cancellation', False)
    
    # Generate a dummy 10-digit PNR
    import random
    pnr = "".join([str(random.randint(0, 9)) for _ in range(10)])

    bookings = read_csv(BOOKINGS_FILE)
    new_booking = {
        'booking_id': str(uuid.uuid4()),
        'user_name': user_name,
        'type': 'train',
        'item_id': train_id,
        'price': price,
        'date': datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        'details': f"{details} | PNR: {pnr} | Free Cancel: {'Yes' if free_cancellation else 'No'}",
        'pnr': pnr
    }
    bookings.append(new_booking)
    write_csv(BOOKINGS_FILE, bookings)
    return jsonify({'message': 'Train booked successfully!', 'pnr': pnr})

@app.route('/api/pnr/<pnr_number>', methods=['GET'])
def get_pnr_status(pnr_number):
    # Mock AI Prediction logic
    import random
    probability = random.randint(20, 98)
    status = "Confirmed" if probability > 85 else f"Waitlisted (WL-{random.randint(1, 150)})"
    return jsonify({
        'pnr': pnr_number,
        'status': status,
        'confirmation_probability': probability,
        'message': f'AI predicts a {probability}% chance of confirmation.'
    })

# --- Hotel Endpoints ---
@app.route('/api/hotels', methods=['GET'])
def get_hotels():
    return jsonify(read_csv(HOTELS_FILE))

@app.route('/api/book/hotel', methods=['POST'])
def book_hotel():
    data = request.json
    user_name = data.get('user_name')
    hotel_id = data.get('hotel_id')
    price = data.get('price')
    details = data.get('details') # e.g. "Taj Mahal Palace"

    bookings = read_csv(BOOKINGS_FILE)
    new_booking = {
        'booking_id': str(uuid.uuid4()),
        'user_name': user_name,
        'type': 'hotel',
        'item_id': hotel_id,
        'price': price,
        'date': datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        'details': details
    }
    bookings.append(new_booking)
    write_csv(BOOKINGS_FILE, bookings)
    return jsonify({'message': 'Hotel booked successfully!'})

# --- Wallet Endpoints ---
@app.route('/api/wallet/<username>', methods=['GET'])
def get_wallet(username):
    users = read_csv(USERS_FILE)
    for user in users:
        if str(user.get('username')).strip().lower() == str(username).strip().lower():
            balance = user.get('wallet_balance')
            if not balance and balance != 0: 
                 balance = 10000.0 # Retroactively grant 10K to legacy test accounts
            return jsonify({'wallet_balance': float(balance)})
            
    # If not found, create new user for OTP bypass logins
    import uuid
    new_user = {
        'user_id': str(uuid.uuid4()),
        'username': username,
        'email': f"{username}@test.com",
        'password': 'password',
        'wallet_balance': 10000.0
    }
    users.append(new_user)
    write_csv(USERS_FILE, users)
    return jsonify({'wallet_balance': 10000.0})

@app.route('/api/wallet/add', methods=['POST'])
def add_wallet_money():
    data = request.json
    username = data.get('username')
    amount = float(data.get('amount', 0))
    
    users = read_csv(USERS_FILE)
    success = False
    for user in users:
        if str(user.get('username')).strip().lower() == str(username).strip().lower():
            current_balance = float(user.get('wallet_balance', 0) if user.get('wallet_balance') else 0)
            user['wallet_balance'] = current_balance + amount
            success = True
            break
            
    if success:
        write_csv(USERS_FILE, users)
        return jsonify({'message': f'Successfully added. New balance updated.', 'amount_added': amount})
    return jsonify({'error': 'User not found'}), 404

@app.route('/api/wallet/deduct', methods=['POST'])
def deduct_wallet_money():
    data = request.json
    username = data.get('username')
    amount = float(data.get('amount', 0))
    
    users = read_csv(USERS_FILE)
    success = False
    for user in users:
        if str(user.get('username')).strip().lower() == str(username).strip().lower():
            current_balance = float(user.get('wallet_balance', 0) if user.get('wallet_balance') else 0)
            if current_balance >= amount:
                user['wallet_balance'] = current_balance - amount
                success = True
            else:
                return jsonify({'error': 'Insufficient wallet balance'}), 400
            break
            
    if success:
        write_csv(USERS_FILE, users)
        return jsonify({'message': f'Payment successful via Wallet.'})
    return jsonify({'error': 'User not found'}), 404

# --- Food Endpoints ---
@app.route('/api/foods', methods=['GET'])
def get_foods():
    return jsonify(read_csv(FOODS_FILE))

@app.route('/api/book/food', methods=['POST'])
def book_food():
    data = request.json
    user_name = data.get('user_name')
    food_id = data.get('food_id')
    price = data.get('price')
    details = data.get('details') # e.g. "Pizza from Domino's"

    bookings = read_csv(BOOKINGS_FILE)
    new_booking = {
        'booking_id': str(uuid.uuid4()),
        'user_name': user_name,
        'type': 'food',
        'item_id': food_id,
        'price': price,
        'date': datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        'details': details
    }
    bookings.append(new_booking)
    write_csv(BOOKINGS_FILE, bookings)
    return jsonify({'message': 'Food ordered successfully!'})

# --- Support / Issue Management Endpoints ---
@app.route('/api/support/report', methods=['POST'])
def report_issue():
    data = request.json
    username = data.get('username')
    issue_type = data.get('issue_type')  # 'missing_booking' or 'stuck_payment'
    details = data.get('details')
    
    if not username or not issue_type:
        return jsonify({'error': 'Missing required fields'}), 400
        
    tickets = read_csv(SUPPORT_FILE)
    ticket_id = f"TKT-{random.randint(10000, 99999)}"
    
    auto_response = "We have received your request."
    
    if issue_type == 'stuck_payment':
        # Auto-resolve simulation for presentation: refund wallet
        amount = float(details.get('amount', 0))
        if amount > 0:
            users = read_csv(USERS_FILE)
            for user in users:
                if str(user.get('username')).strip().lower() == str(username).strip().lower():
                    current_balance = float(user.get('wallet_balance', 0) if user.get('wallet_balance') else 0)
                    user['wallet_balance'] = current_balance + amount
                    write_csv(USERS_FILE, users)
                    auto_response = f"Payment stuck detected. We have automatically refunded ₹{amount} to your Travel Buddy Wallet."
                    break
        else:
             auto_response = "We are checking with our payment gateway. Please allow 24 hours for the status to update."
            
    elif issue_type == 'missing_booking':
        # Auto-resolve simulation
        auto_response = f"We found an anomaly in the booking sync. Our support team will manually push your booking to your dashboard within 2 hours. Ticket ID: {ticket_id}"

    new_ticket = {
        'ticket_id': ticket_id,
        'username': username,
        'issue_type': issue_type,
        'details': str(details),
        'status': 'Resolved' if 'refunded' in auto_response else 'Pending',
        'date': datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    tickets.append(new_ticket)
    write_csv(SUPPORT_FILE, tickets)
    
    return jsonify({
        'message': 'Issue reported successfully',
        'ticket_id': ticket_id,
        'auto_resolution': auto_response
    })

# --- Cancellation Endpoint ---
@app.route('/api/book/cancel/<booking_id>', methods=['DELETE', 'OPTIONS'])
def cancel_booking(booking_id):
    if request.method == 'OPTIONS':
        return '', 200
        
    bookings = read_csv(BOOKINGS_FILE)
    users = read_csv(USERS_FILE)
    
    booking_to_cancel = next((b for b in bookings if str(b.get('booking_id')) == str(booking_id)), None)
    
    if not booking_to_cancel:
        return jsonify({'error': 'Booking not found'}), 404
        
    price = float(booking_to_cancel.get('price', 0))
    user_name = str(booking_to_cancel.get('user_name')).strip().lower()
    
    # Remove booking
    bookings = [b for b in bookings if str(b.get('booking_id')) != str(booking_id)]
    write_csv(BOOKINGS_FILE, bookings)
    
    # Refund to wallet
    success = False
    for user in users:
        if str(user.get('username')).strip().lower() == user_name:
            current_balance = float(user.get('wallet_balance', 0) if user.get('wallet_balance') else 0)
            user['wallet_balance'] = current_balance + price
            success = True
            break
            
    if not success:
        new_user = {
            'user_id': str(uuid.uuid4()),
            'username': booking_to_cancel.get('user_name', user_name),
            'email': f"{user_name}@test.com",
            'password': 'password',
            'wallet_balance': 10000.0 + price
        }
        users.append(new_user)
        success = True
        
    if success:
        write_csv(USERS_FILE, users)
        
    return jsonify({'message': f'Booking cancelled. ₹{price} refunded to wallet.'})


# --- History Endpoint ---
@app.route('/api/history/<username>', methods=['GET'])
def get_history(username):
    bookings = read_csv(BOOKINGS_FILE)
    print(f"Fetching history for: {username}. Total bookings: {len(bookings)}")
    user_bookings = [b for b in bookings if str(b.get('user_name')).strip().lower() == str(username).strip().lower()]
    return jsonify(user_bookings)

if __name__ == '__main__':
    app.run(debug=False, port=5000)
