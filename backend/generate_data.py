import csv
import random
import uuid

# Indian Cities List
CITIES = [
    "Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Pune", 
    "Ahmedabad", "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", 
    "Bhopal", "Visakhapatnam", "Patna", "Vadodara", "Ghaziabad", "Ludhiana", 
    "Agra", "Nashik", "Faridabad", "Meerut", "Rajkot", "Varanasi", "Srinagar", 
    "Aurangabad", "Dhanbad", "Amritsar", "Navi Mumbai", "Allahabad", "Ranchi", 
    "Howrah", "Coimbatore", "Jabalpur", "Gwalior", "Vijayawada", "Jodhpur", 
    "Madurai", "Raipur", "Kota", "Guwahati", "Chandigarh", "Solapur", "Mysore", 
    "Gurgaon", "Aligarh", "Jalandhar", "Bhubaneswar", "Salem", "Thiruvananthapuram",
    "Kochi", "Goa", "Shimla", "Manali", "Darjeeling", "Gangtok", "Haridwar", "Rishikesh"
]

BUS_OPERATORS = ["RedBus Travels", "VRL Travels", "SRS Travels", "Orange Tours", "Kallada Services", "Neeta Travels", "IntrCity SmartBus", "Zingbus", "NueGo", "Chartered Bus"]
BUS_TYPES = ["AC Sleeper", "Non-AC Sleeper", "AC Seater", "Volvo Multi-Axle", "AC Semi-Sleeper"]

AIRLINES = ["IndiGo", "Air India", "Vistara", "SpiceJet", "Akasa Air", "AirAsia India"]
FLIGHT_DURATIONS = ["1h 30m", "2h", "2h 15m", "1h 45m", "3h", "2h 45m"]

TRAIN_NAMES = ["Rajdhani Express", "Shatabdi Express", "Vande Bharat Express", "Duronto Express", "Garib Rath Express", "Tejas Express", "Sampark Kranti", "Jan Shatabdi", "Humsafar Express"]
TRAIN_STATUSES = ["Available", "Waitlist 10", "Waitlist 45", "Waitlist 150", "Waitlist 50", "Waitlist 5", "RAC 20", "RAC 50"]

HOTEL_BRANDS = ["Taj", "Oberoi", "ITC", "Marriott", "Radisson", "Novotel", "Lemon Tree", "Oyo", "FabHotels", "Treebo"]
HOTEL_SUFFIX = ["Resort", "Palace", "Inn", "Premium", "Grand", "Boutique", "Suites"]

def generate_pairs(count):
    pairs = []
    for _ in range(count):
        src = random.choice(CITIES)
        dest = random.choice(CITIES)
        while src == dest:
            dest = random.choice(CITIES)
        pairs.append((src, dest))
    return pairs

def generate_buses(count):
    pairs = generate_pairs(count)
    with open('buses.csv', 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['id', 'name', 'source', 'destination', 'departure_time', 'duration', 'type', 'boarding_points', 'seats_left', 'price', 'rating', 'amenities'])
        for i, (src, dest) in enumerate(pairs):
            op = random.choice(BUS_OPERATORS)
            dep = f"{random.randint(0,23):02d}:{random.choice(['00', '15', '30', '45'])}"
            dur = f"{random.randint(4, 18)}h"
            btype = random.choice(BUS_TYPES)
            seats = random.randint(1, 40)
            price = random.randint(500, 3000)
            rating = round(random.uniform(3.0, 5.0), 1)
            writer.writerow([f"b{i}", op, src, dest, dep, dur, btype, "Main Bus Stand", seats, price, rating, "WiFi, AC, Water"])

def generate_flights(count):
    pairs = generate_pairs(count)
    with open('flights.csv', 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['flight_id', 'airline', 'source', 'destination', 'departure_time', 'duration', 'price'])
        for i, (src, dest) in enumerate(pairs):
            airline = random.choice(AIRLINES)
            dep = f"{random.randint(0,23):02d}:{random.choice(['00', '15', '30', '45'])}"
            dur = random.choice(FLIGHT_DURATIONS)
            price = random.randint(2500, 15000)
            writer.writerow([f"f{i}", airline, src, dest, dep, dur, price])

def generate_trains(count):
    pairs = generate_pairs(count)
    with open('trains.csv', 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['id', 'name', 'source', 'destination', 'departure_time', 'duration', 'status', 'price'])
        for i, (src, dest) in enumerate(pairs):
            name = random.choice(TRAIN_NAMES)
            dep = f"{random.randint(0,23):02d}:{random.choice(['00', '15', '30', '45'])}"
            dur = f"{random.randint(4, 48)}h"
            status = random.choice(TRAIN_STATUSES)
            price = random.randint(300, 4500)
            writer.writerow([f"t{i}", name, src, dest, dep, dur, status, price])

def generate_hotels(count):
    with open('hotels.csv', 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['id', 'name', 'location', 'price_per_night', 'rating'])
        for i in range(count):
            loc = random.choice(CITIES)
            name = f"{random.choice(HOTEL_BRANDS)} {random.choice(HOTEL_SUFFIX)} {loc}"
            price = random.randint(1000, 20000)
            rating = round(random.uniform(3.0, 5.0), 1)
            writer.writerow([f"h{i}", name, loc, price, rating])

print("Generating Buses...")
generate_buses(1500)
print("Generating Flights...")
generate_flights(1500)
print("Generating Trains...")
generate_trains(1200)
print("Generating Hotels...")
generate_hotels(1500)
print("Done!")
