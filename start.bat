@echo off
echo Starting Travel Buddy Backend Server...
start cmd /k "cd backend && python app.py"

echo Starting Travel Buddy Frontend Server...
start cmd /k "cd frontend && python -m http.server 8080"

echo Servers started!
echo Frontend will be available at http://127.0.0.1:8080
echo Backend API is running on http://127.0.0.1:5000
