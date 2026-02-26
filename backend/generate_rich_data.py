import pandas as pd
import random
import datetime

# --- CONFIGURATION ---
NUM_FLIGHTS = 800
NUM_BUSES = 800
NUM_HOTELS = 600

CITIES = [
    "Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Pune", "Goa", "Jaipur", 
    "Lucknow", "Kochi", "Guwahati", "Thiruvananthapuram", "Bhubaneswar", "Kozhikode", "Indore", "Coimbatore", 
    "Nagpur", "Patna", "Visakhapatnam", "Bhopal", "Surat", "Ludhiana", "Agra", "Varanasi", "Amritsar", 
    "Srinagar", "Port Blair", "Ranchi", "Chandigarh", "Dehradun", "Udaipur", "Mangalore", "Trichy", 
    "Madurai", "Vadodara", "Raipur", "Jodhpur", "Gwalior", "Nashik", "Aurangabad", "Vijayawada", "Tirupati", 
    "Hampi", "Mysore", "Shimla", "Manali", "Darjeeling", "Gangtok", "Jaisalmer", "Rishikesh", "Haridwar"
]

AIRLINES = ["IndiGo", "Air India", "Vistara", "SpiceJet", "Akasa Air", "AirAsia India", "Alliance Air", "Star Air"]
BUS_OPERATORS = [
    "VRL Travels", "SRS Travels", "Orange Tours", "Neeta Travels", "Shivneri", "ZingBus", "IntrCity SmartBus", 
    "KSRTC Airavat", "MSRTC Shivshahi", "RSRTC Volo", "HRTC Himsuta", "Parveen Travels", "KPN Travels", 
    "Morning Star", "Hans Travels", "Verma Travels", "Charted Bus", "NueGo Electric", "GreenLine", "Purple Metrolink"
]
HOTEL_CHAINS = [
    "Taj", "Oberoi", "ITC", "Marriott", "Hyatt", "Radisson Blu", "Novotel", "Lemon Tree", "Ginger", "Treebo", 
    "Oyo Townhouse", "FabHotels", "Sarovar Portico", "Fortune", "The Park", "Lalit", "Le Meridien", "Westin"
]

BUS_AMENITIES_LIST = ["Wifi", "Charging Point", "Water Bottle", "Blanket", "Reading Light", "CCTV", "Emergency Exit", "Pillow"]
FLIGHT_ADDONS = ["Free Meal", "Priority Check-in", "Extra Legroom", "Lounge Access"]
HOTEL_AMENITIES_LIST = ["Free Wifi", "Swimming Pool", "Gym", "Breakfast Included", "Spa", "Bar", "Parking", "Restaurant"]

# --- GENERATORS ---

def generate_time():
    hour = random.randint(0, 23)
    minute = random.choice([0, 15, 30, 45])
    return f"{hour:02d}:{minute:02d}"

def generate_duration(is_flight=False):
    if is_flight:
        h = random.randint(1, 4)
        m = random.choice([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
    else:
        h = random.randint(4, 12)
        m = random.choice([0, 30])
    return f"{h}h {m}m"

def get_amenities(source_list, count=3):
    return ", ".join(random.sample(source_list, k=random.randint(2, count)))

# --- FLIGHTS ---
flights = []
for _ in range(NUM_FLIGHTS):
    src = random.choice(CITIES)
    dest = random.choice([c for c in CITIES if c != src])
    airline = random.choice(AIRLINES)
    price = random.randint(2500, 15000)
    
    if "Air India" in airline or "Vistara" in airline: price += 1000
    
    stops = random.choice(["Non-stop", "Non-stop", "Non-stop", "1 Stop"])
    baggage = "15kg Check-in, 7kg Cabin"
    cancellation = random.choice(["Refundable", "Non-Refundable", "Partially Refundable"])
    
    flight = {
        "id": f"{airline[:2].upper()}-{random.randint(100, 999)}",
        "airline": airline,
        "source": src,
        "destination": dest,
        "price": price,
        "time": generate_time(),
        "duration": generate_duration(is_flight=True),
        "stops": stops,
        "baggage": baggage,
        "cancellation_policy": cancellation,
        "terminal": f"T{random.randint(1,3)}",
        "amenities": get_amenities(FLIGHT_ADDONS, 2) if random.random() > 0.5 else "Standard" 
    }
    flights.append(flight)

# --- BUSES ---
buses = []
for i in range(NUM_BUSES):
    src = random.choice(CITIES)
    dest = random.choice([c for c in CITIES if c != src])
    op = random.choice(BUS_OPERATORS)
    b_type = random.choice(["AC Sleeper", "Volvo AC", "Non-AC Sleeper", "AC Seater", "Multi-Axle Volvo", "Mercedes Benz", "Electric AC"])
    price = random.randint(400, 3000)
    
    rating = round(random.uniform(3.0, 5.0), 1)
    seats_left = random.randint(1, 20)
    
    boarding = f"{src} Bus Stand, {src} Bypass"
    dropping = f"{dest} Bus Stand, {dest} City Center"
    
    bus = {
        "id": i + 1,
        "name": op,
        "source": src,
        "destination": dest,
        "price": price,
        "departure_time": generate_time(),
        "type": b_type,
        "rating": rating,
        "seats_left": seats_left,
        "duration": generate_duration(),
        "amenities": get_amenities(BUS_AMENITIES_LIST, 5),
        "boarding_points": boarding,
        "dropping_points": dropping
    }
    buses.append(bus)

# --- HOTELS ---
hotels = []
hotel_images = [
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500&q=80",
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=500&q=80",
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=500&q=80",
    "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=500&q=80",
    "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=500&q=80",
    "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=500&q=80",
    "https://images.unsplash.com/photo-1496417263034-38ec4f0d6b21?w=500&q=80",
    "https://images.unsplash.com/photo-1560662105-57f8ad6ae2d1?w=500&q=80",
    "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=500&q=80",
    "https://images.unsplash.com/photo-1625244724120-1fd1d34d00f6?w=500&q=80"
]

for i in range(NUM_HOTELS):
    loc = random.choice(CITIES)
    chain = random.choice(HOTEL_CHAINS)
    name = f"{chain} {random.choice(['Grand', 'Palace', 'Residency', 'Suites', 'Inn', 'Plaza', 'Regency', 'Towers'])}"
    rating = round(random.uniform(3.5, 5.0), 1)
    price = random.randint(1500, 25000)
    
    if "Taj" in chain or "Oberoi" in chain: price = random.randint(10000, 40000)
    elif "Oyo" in chain or "Treebo" in chain: price = random.randint(1000, 3000)
    
    hotel = {
        "id": f"H{i+1}",
        "name": name,
        "location": f"{loc}, India",
        "price_per_night": price,
        "rating": rating,
        "image_url": random.choice(hotel_images),
        "amenities": get_amenities(HOTEL_AMENITIES_LIST, 5),
        "reviews_count": random.randint(50, 2000),
        "cancellation_policy": "Free Cancellation until 24h before check-in" if random.random() > 0.3 else "Non-Refundable"
    }
    hotels.append(hotel)

# --- SAVE ---
pd.DataFrame(flights).to_csv('flights.csv', index=False)
print(f"Generated {len(flights)} flights with rich details.")

pd.DataFrame(buses).to_csv('buses.csv', index=False)
print(f"Generated {len(buses)} buses with rich details.")

pd.DataFrame(hotels).to_csv('hotels.csv', index=False)
print(f"Generated {len(hotels)} hotels with rich details.")
