# Travel Booking App

A comprehensive travel booking application that allows users to easily book flights, trains, buses, and hotels. It includes features for tracking booking history, wallet management, and resolving support tickets.

## Features
- **Flights, Trains, Buses, and Hotels Bookings:** Complete booking flows for various modes of travel.
- **User Authentication:** Login and registration functionality.
- **Wallet System:** Add and deduct funds from a digital wallet.
- **Booking History:** View past bookings and cancellations.
- **Support System:** Automated resolution for stuck payments and missing bookings.

## Technologies Used
- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python (Flask)
- **Database:** CSV files pandas integration 

### How to Run Locally

We have provided a convenient `start.bat` script to launch both the backend and frontend simultaneously.

1. Double-click on `start.bat` in the root folder.
2. The frontend will be available at `http://127.0.0.1:8080`.
3. The backend API will run on `http://127.0.0.1:5000`.

Alternatively, to run manually:

**Backend**
1. Navigate to the `backend` directory.
2. Install requirements: `pip install -r requirements.txt`
3. Run the Flask server: `python app.py`

**Frontend**
1. Navigate to the `frontend` directory.
2. Run a local HTTP server: `python -m http.server 8080`
3. Open `http://127.0.0.1:8080/` in your browser.
