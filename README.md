# Personal Expense Tracker

A web-based expense tracking application with user authentication and spending visualization.

## Setup Instructions

1. **Install Python dependencies:**
```bash
   pip install -r requirements.txt
```

2. **Start the backend server:**
```bash
   uvicorn main:app --reload
```
   Backend will run at `http://localhost:8000`

3. **Open the application:**
   - Open `login.html` in your browser to start
   - Register a new account or login

## Features
- User registration and login
- Add expenses with categories
- Real-time pie chart visualization
- Budget tracking and alerts
- Reset all data option

## Main Files
- `login.html` - Login page
- `register.html` - Registration page
- `index.html` - Main dashboard
- `main.py` - FastAPI backend
- `database.py` - Database setup
- `view_database.py` - Database viewer tool (optional)

## API Endpoints
- `POST /register` - Register new user
- `POST /login` - User login
- `POST /expenses` - Add expense
- `GET /summary/{user_id}` - Get spending summary
- `DELETE /expenses/reset/{user_id}` - Clear user's expenses