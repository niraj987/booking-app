import pandas as pd
import random
from datetime import datetime, timedelta
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

CITIES = [
    "Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Ahmedabad", "Pune", "Goa", "Jaipur", 
    "Lucknow", "Kochi", "Guwahati", "Thiruvananthapuram", "Bhubaneswar", "Kozhikode", "Indore", "Coimbatore", 
    "Nagpur", "Patna", "Visakhapatnam", "Bhopal", "Surat", "Ludhiana", "Agra", "Varanasi", "Amritsar", 
    "Srinagar", "Port Blair", "Ranchi", "Chandigarh", "Dehradun", "Udaipur", "Mangalore", "Trichy", 
    "Madurai", "Vadodara", "Raipur", "Jodhpur", "Gwalior", "Nashik", "Aurangabad", "Vijayawada", "Tirupati", 
    "Hampi", "Mysore", "Shimla", "Manali", "Darjeeling", "Gangtok", "Jaisalmer", "Rishikesh", "Haridwar"
]

def generate_dates(start_date, end_date):
    dates = []
    curr = start_date
    while curr <= end_date:
        dates.append(curr.strftime("%Y-%m-%d"))
        curr += timedelta(days=1)
    return dates

def random_time():
    hour = random.randint(0, 23)
    minute = random.choice([0, 15, 30, 45])
    return f"{hour:02d}:{minute:02d}"

def generate_flights(dates):
    airlines = ["IndiGo", "Air India", "Vistara", "SpiceJet", "Akasa Air", "Go First"]
    data = []
    for date in dates:
        for _ in range(50): # 50 flights per day
            source = random.choice(CITIES)
            dest = random.choice([c for c in CITIES if c != source])
            base_price = random.randint(3000, 15000)
            duration_mins = random.randint(60, 240)
            data.append({
                "id": f"FL{random.randint(1000, 9999)}",
                "airline": random.choice(airlines),
                "source": source,
                "destination": dest,
                "date": date,
                "time": random_time(),
                "duration": f"{duration_mins // 60}h {duration_mins % 60}m",
                "price": base_price + (1000 if pd.to_datetime(date).weekday() >= 5 else 0),
                "stops": random.choice(["Non-stop", "1 Stop"]),
                "cancellation_policy": random.choice(["Free Cancel", "Partial Refund"]),
                "baggage": "15kg",
                "terminal": f"T{random.randint(1, 3)}"
            })
    return pd.DataFrame(data)

def generate_buses(dates):
    operators = ["Zingbus", "VRL Travels", "IntrCity", "Neeta Travels", "Orange Travels", "SRS Travels"]
    types = ["AC Sleeper", "Non-AC Seater", "Volvo AC", "AC Semi-Sleeper"]
    data = []
    for date in dates:
        for _ in range(100): # 100 buses per day
            source = random.choice(CITIES)
            dest = random.choice([c for c in CITIES if c != source])
            base_price = random.randint(500, 3000)
            duration_hours = random.randint(5, 20)
            data.append({
                "id": f"BS{random.randint(1000, 9999)}",
                "name": random.choice(operators),
                "type": random.choice(types),
                "source": source,
                "destination": dest,
                "date": date,
                "departure_time": random_time(),
                "duration": f"{duration_hours}h 30m",
                "price": base_price,
                "amenities": "WiFi, Water Bottle, Blanket",
                "rating": round(random.uniform(3.0, 5.0), 1),
                "boarding_points": "Main Stand",
                "seats_left": random.randint(1, 30)
            })
    return pd.DataFrame(data)

def generate_trains(dates):
    names = ["Rajdhani Express", "Shatabdi Express", "Vande Bharat", "Duronto Express", "Garib Rath", "Sampark Kranti"]
    data = []
    for date in dates:
        for _ in range(50):
            source = random.choice(CITIES)
            dest = random.choice([c for c in CITIES if c != source])
            base_price = random.randint(300, 4000)
            duration_hours = random.randint(4, 30)
            is_wl = random.choice([True, False])
            
            data.append({
                "id": f"{random.randint(10000, 99999)}",
                "name": random.choice(names),
                "source": source,
                "destination": dest,
                "date": date,
                "departure_time": random_time(),
                "duration": f"{duration_hours}h 15m",
                "price": base_price,
                "status": f"Waitlist {random.randint(1, 100)}" if is_wl else "Available"
            })
    return pd.DataFrame(data)

if __name__ == "__main__":
    start = datetime(2026, 2, 25)
    end = datetime(2026, 3, 25)
    dates = generate_dates(start, end)
    
    print("Generating Flights...")
    df_flights = generate_flights(dates)
    df_flights.to_csv(os.path.join(BASE_DIR, 'flights.csv'), index=False)
    
    print("Generating Buses...")
    df_buses = generate_buses(dates)
    df_buses.to_csv(os.path.join(BASE_DIR, 'buses.csv'), index=False)
    
    print("Generating Trains...")
    df_trains = generate_trains(dates)
    df_trains.to_csv(os.path.join(BASE_DIR, 'trains.csv'), index=False)
    
    print("Done generating 1-month datasets!")
