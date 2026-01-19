from fastapi import FastAPI, HTTPException,status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from typing import Optional
from ai_parser import get_parser
from ai_chatbot import get_chatbot
from datetime import datetime
import sqlite3
import hashlib
from database import init_db, get_db_connection


# Initialize FastAPI app
app = FastAPI(title="Personal Expense Tracker API")

# Configure CORS to allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for request validation
class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, description="Name must be at least 2 characters")
    email: str = Field(..., description="Valid email required")
    password: str = Field(..., min_length=8, description="Password must be at least 8 characters")
    budget: float = Field(..., gt=1000, description="Budget must be greater than 0")
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if '@' not in v or '.' not in v:
            raise ValueError('Invalid email format')
        return v.lower()
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
            raise ValueError('Password must contain both letters and numbers')
        return v

class UserLogin(BaseModel):
    email: str
    password: str

class ExpenseCreate(BaseModel):
    user_id: int = Field(..., description="User ID is required")
    amount: float = Field(..., gt=0, description="Amount must be a positive number")
    category: str = Field(..., min_length=1, description="Category is required")
    date: str = Field(..., description="Date in YYYY-MM-DD format")
    description: Optional[str] = Field(None, max_length=200)
    
    @field_validator('date')
    @classmethod
    def validate_date(cls, v):
        try:
            datetime.strptime(v, '%Y-%m-%d')
            return v
        except ValueError:
            raise ValueError('Date must be in YYYY-MM-DD format')
        
class AIParseRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Natural language expense description")

class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="User message")
    conversation_history: list = Field(default=[], description="Previous conversation messages")
    user_id: Optional[int] = Field(None, description="User ID for context")

# Helper function to hash passwords
def hash_password(password: str) -> str:
    """Hash password using SHA-256"""
    return hashlib.sha256(password.encode()).hexdigest()

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    init_db()
    create_admin_user()

def create_admin_user():
    """Create default admin user if it doesn't exist"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        admin_email = "admin@expensetracker.com"
        admin_password = "Admin@123"
        
        # Check if admin already exists
        cursor.execute('SELECT id FROM users WHERE email = ?', (admin_email,))
        if not cursor.fetchone():
            hashed_password = hash_password(admin_password)
            cursor.execute('''
                INSERT INTO users (name, email, password, budget, is_admin)
                VALUES (?, ?, ?, ?, ?)
            ''', ("Admin", admin_email, hashed_password, 999999.0, 1))
            conn.commit()
            print(f"✓ Admin user created - Email: {admin_email}, Password: {admin_password}")
        
        conn.close()
    except Exception as e:
        print(f"Error creating admin user: {str(e)}")

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Personal Expense Tracker API", "status": "running"}

# API Endpoint: User Registration (POST)
@app.post("/register",status_code=status.HTTP_201_CREATED)
async def register_user(user: UserRegister):
    """Register a new user"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if email already exists
        cursor.execute('SELECT id FROM users WHERE email = ?', (user.email,))
        if cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=400, detail="Email already registered")
        
        # Hash password and insert user
        hashed_password = hash_password(user.password)
        cursor.execute('''
            INSERT INTO users (name, email, password, budget)
            VALUES (?, ?, ?, ?)
        ''', (user.name, user.email, hashed_password, user.budget))
        
        conn.commit()
        user_id = cursor.lastrowid
        conn.close()
        
        return {
            "success": True,
            "message": "User registered successfully",
            "user_id": user_id
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error registering user: {str(e)}")

# API Endpoint: User Login (POST)
@app.post("/login")
async def login_user(credentials: UserLogin):
    """Login user and return user data"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Hash the provided password
        hashed_password = hash_password(credentials.password)
        
        # Check credentials - now including is_admin field
        cursor.execute('''
            SELECT id, name, email, budget, is_admin 
            FROM users 
            WHERE email = ? AND password = ?
        ''', (credentials.email.lower(), hashed_password))
        
        user = cursor.fetchone()
        conn.close()
        
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")
        
        return {
            "success": True,
            "user_id": user['id'],
            "name": user['name'],
            "email": user['email'],
            "budget": user['budget'],
            "is_admin": bool(user['is_admin'])
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error logging in: {str(e)}")

@app.post("/api/parse-expense")
async def parse_expense(request: AIParseRequest):
    """Parse natural language expense description using AI"""
    try:
        print(f"🔥 Received parse request: {request.text}")
        parser = get_parser()
        print("✅ Parser initialized")
        
        result = parser.parse_expense(request.text)
        print(f"📤 Parse result: {result}")
        
        if not result["success"]:
            print(f"❌ Parse failed: {result.get('error')}")
            raise HTTPException(status_code=400, detail=result["error"])
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Exception in parse_expense: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"AI parsing error: {str(e)}")

@app.post("/api/chat")
async def chat_with_adviser(request: AIChatRequest):
    """Chat with Neo, the AI finance adviser"""
    try:
        print(f"💬 Received chat message: {request.message}")
        chatbot = get_chatbot()
        
        # Get user data if user_id is provided
        user_data = None
        if request.user_id:
            try:
                conn = get_db_connection()
                cursor = conn.cursor()
                
                # Get user budget
                cursor.execute('SELECT budget FROM users WHERE id = ?', (request.user_id,))
                user = cursor.fetchone()
                
                if user:
                    user_data = {'budget': user['budget']}
                    
                    # Get spending summary
                    cursor.execute('''
                        SELECT 
                            SUM(amount) as total_spent,
                            COUNT(*) as transaction_count
                        FROM expenses
                        WHERE user_id = ?
                    ''', (request.user_id,))
                    
                    summary = cursor.fetchone()
                    if summary:
                        user_data['total_spent'] = float(summary['total_spent'] or 0)
                        user_data['transaction_count'] = summary['transaction_count']
                    
                    # Get top category
                    cursor.execute('''
                        SELECT category, SUM(amount) as total
                        FROM expenses
                        WHERE user_id = ?
                        GROUP BY category
                        ORDER BY total DESC
                        LIMIT 1
                    ''', (request.user_id,))
                    
                    top_cat = cursor.fetchone()
                    if top_cat:
                        user_data['top_category'] = top_cat['category']
                
                conn.close()
            except Exception as e:
                print(f"Warning: Could not fetch user data: {str(e)}")
        
        # Check for special commands
        message_lower = request.message.lower().strip()
        
        if any(word in message_lower for word in ['analyze', 'analysis', 'spending', 'report']):
            # User wants spending analysis
            if request.user_id:
                conn = get_db_connection()
                cursor = conn.cursor()
                cursor.execute('''
                    SELECT category, amount, date, description
                    FROM expenses
                    WHERE user_id = ?
                    ORDER BY date DESC
                ''', (request.user_id,))
                expenses = cursor.fetchall()
                conn.close()
                
                budget = user_data.get('budget', 20000) if user_data else 20000
                response = chatbot.analyze_spending([dict(e) for e in expenses], budget)
            else:
                response = "I'd love to analyze your spending! Please make sure you're logged in so I can access your expense data. 📊"
        
        elif any(word in message_lower for word in ['budget tip', 'save money', 'savings']):
            # User wants budget tips
            if user_data and 'budget' in user_data and 'total_spent' in user_data:
                response = chatbot.get_budget_tips(user_data['budget'], user_data['total_spent'])
            else:
                response = chatbot.get_conversation_response(request.message, request.conversation_history, user_data)
        
        else:
            # Normal conversation
            response = chatbot.get_conversation_response(request.message, request.conversation_history, user_data)
        
        print(f"✅ Generated response: {response[:100]}...")
        
        return {
            "success": True,
            "response": response
        }
        
    except Exception as e:
        print(f"❌ Error in chat: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")
    

# API Endpoint: Add Expense (POST)
@app.post("/expenses")
async def add_expense(expense: ExpenseCreate):
    """Add a new expense to the database"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Verify user exists
        cursor.execute('SELECT id FROM users WHERE id = ?', (expense.user_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="User not found")
        
        cursor.execute('''
            INSERT INTO expenses (user_id, amount, category, date, description)
            VALUES (?, ?, ?, ?, ?)
        ''', (expense.user_id, expense.amount, expense.category, expense.date, expense.description))
        
        conn.commit()
        expense_id = cursor.lastrowid
        conn.close()
        
        return {
            "success": True,
            "message": "Expense added successfully",
            "id": expense_id
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error adding expense: {str(e)}")

# ============================================
# NEW ENDPOINT: Get All Expenses by User
# ============================================
@app.get("/expenses/{user_id}")
async def get_expenses(user_id: int):
    """Get all expenses for a specific user"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, user_id, amount, category, date, description
            FROM expenses
            WHERE user_id = ?
            ORDER BY date DESC
        ''', (user_id,))
        
        expenses = cursor.fetchall()
        conn.close()
        
        return [dict(expense) for expense in expenses]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching expenses: {str(e)}")

# ============================================
# UPDATED ENDPOINT: Get Summary by User (with transaction_count)
# ============================================
@app.get("/summary/{user_id}")
async def get_summary(user_id: int):
    """Get spending summary for a specific user grouped by category"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get total spending by category for this user
        cursor.execute('''
            SELECT category, SUM(amount) as total
            FROM expenses
            WHERE user_id = ?
            GROUP BY category
        ''', (user_id,))
        
        results = cursor.fetchall()
        
        # Build category dictionary
        categories = {}
        total_spent = 0
        
        for row in results:
            categories[row['category']] = float(row['total'])
            total_spent += float(row['total'])
        
        # Get transaction count
        cursor.execute('''
            SELECT COUNT(*) as count
            FROM expenses
            WHERE user_id = ?
        ''', (user_id,))
        
        transaction_count = cursor.fetchone()['count']
        
        conn.close()
        
        return {
            "categories": categories,
            "total": total_spent,
            "transaction_count": transaction_count
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching summary: {str(e)}")

@app.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: int):
    """Delete a specific expense"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if expense exists
        cursor.execute('SELECT id FROM expenses WHERE id = ?', (expense_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="Expense not found")
        
        # Delete the expense
        cursor.execute('DELETE FROM expenses WHERE id = ?', (expense_id,))
        
        conn.commit()
        conn.close()
        
        return {
            "success": True,
            "message": "Expense deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting expense: {str(e)}")
# API Endpoint: Get All Users (Admin Only)
@app.get("/admin/users")
async def get_all_users():
    """Get all registered users with their statistics"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get all users with their expense totals
        cursor.execute('''
            SELECT 
                u.id, 
                u.name, 
                u.email, 
                u.budget,
                COALESCE(SUM(e.amount), 0) as total_spent,
                COUNT(e.id) as expense_count
            FROM users u
            LEFT JOIN expenses e ON u.id = e.user_id
            WHERE u.is_admin = 0
            GROUP BY u.id, u.name, u.email, u.budget
            ORDER BY u.id DESC
        ''')
        
        users = cursor.fetchall()
        conn.close()
        
        return {
            "success": True,
            "users": [dict(user) for user in users]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching users: {str(e)}")

# API Endpoint: Get Admin Statistics
@app.get("/admin/stats")
async def get_admin_stats():
    """Get overall statistics for admin dashboard"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Total users (excluding admin)
        cursor.execute('SELECT COUNT(*) as count FROM users WHERE is_admin = 0')
        total_users = cursor.fetchone()['count']
        
        # Total spending
        cursor.execute('SELECT COALESCE(SUM(amount), 0) as total FROM expenses')
        total_spending = cursor.fetchone()['total']
        
        # Total expenses
        cursor.execute('SELECT COUNT(*) as count FROM expenses')
        total_expenses = cursor.fetchone()['count']
        
        # Average spending per user
        avg_spending = total_spending / total_users if total_users > 0 else 0
        
        # Category breakdown
        cursor.execute('''
            SELECT category, SUM(amount) as total
            FROM expenses
            GROUP BY category
            ORDER BY total DESC
        ''')
        categories = cursor.fetchall()
        
        # Recent activities (last 10 expenses)
        cursor.execute('''
            SELECT 
                e.id, e.amount, e.category, e.date, e.description,
                u.name as user_name
            FROM expenses e
            JOIN users u ON e.user_id = u.id
            ORDER BY e.id DESC
            LIMIT 10
        ''')
        recent_expenses = cursor.fetchall()
        
        # Recent registrations (last 5 users)
        cursor.execute('''
            SELECT id, name, email
            FROM users
            WHERE is_admin = 0
            ORDER BY id DESC
            LIMIT 5
        ''')
        recent_users = cursor.fetchall()
        
        conn.close()
        
        return {
            "success": True,
            "total_users": total_users,
            "total_spending": float(total_spending),
            "total_expenses": total_expenses,
            "avg_spending": float(avg_spending),
            "categories": [dict(cat) for cat in categories],
            "recent_expenses": [dict(exp) for exp in recent_expenses],
            "recent_users": [dict(user) for user in recent_users]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching admin stats: {str(e)}")

# API Endpoint: Delete User (Admin Only)
@app.delete("/admin/users/{user_id}")
async def delete_user(user_id: int):
    """Delete a user and all their expenses"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if user exists and is not admin
        cursor.execute('SELECT is_admin FROM users WHERE id = ?', (user_id,))
        user = cursor.fetchone()
        
        if not user:
            conn.close()
            raise HTTPException(status_code=404, detail="User not found")
        
        if user['is_admin']:
            conn.close()
            raise HTTPException(status_code=403, detail="Cannot delete admin user")
        
        # Delete user's expenses first
        cursor.execute('DELETE FROM expenses WHERE user_id = ?', (user_id,))
        
        # Delete user
        cursor.execute('DELETE FROM users WHERE id = ?', (user_id,))
        
        conn.commit()
        conn.close()
        
        return {
            "success": True,
            "message": "User and their expenses deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting user: {str(e)}")
    
# ============================================
# ADD THESE TWO ENDPOINTS TO YOUR main.py FILE
# Place them after your existing endpoints, before the health check
# ============================================

from pydantic import BaseModel

# Add this Pydantic model near the top with your other models
class BudgetUpdate(BaseModel):
    budget: float = Field(..., gt=1000, description="Budget must be greater than 1000")

# ============================================
# ENDPOINT 1: Update User Budget
# ============================================
@app.put("/users/{user_id}/budget")
async def update_budget(user_id: int, budget_data: BudgetUpdate):
    """Update user's monthly budget"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if user exists
        cursor.execute('SELECT id FROM users WHERE id = ?', (user_id,))
        if not cursor.fetchone():
            conn.close()
            raise HTTPException(status_code=404, detail="User not found")
        
        # Update budget
        cursor.execute('''
            UPDATE users 
            SET budget = ? 
            WHERE id = ?
        ''', (budget_data.budget, user_id))
        
        conn.commit()
        conn.close()
        
        return {
            "success": True,
            "message": "Budget updated successfully",
            "new_budget": budget_data.budget
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating budget: {str(e)}")

# ============================================
# ADD THIS ENDPOINT TO YOUR main.py FILE
# Place it right after the delete_expense endpoint
# ============================================

@app.put("/expenses/{expense_id}")
async def update_expense(expense_id: int, expense: ExpenseCreate):
    """Update an existing expense"""
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check if expense exists
        cursor.execute('SELECT id, user_id FROM expenses WHERE id = ?', (expense_id,))
        existing_expense = cursor.fetchone()
        
        if not existing_expense:
            conn.close()
            raise HTTPException(status_code=404, detail="Expense not found")
        
        # Verify the user_id matches (security check)
        if existing_expense['user_id'] != expense.user_id:
            conn.close()
            raise HTTPException(status_code=403, detail="Not authorized to update this expense")
        
        # Update the expense
        cursor.execute('''
            UPDATE expenses 
            SET amount = ?, category = ?, date = ?, description = ?
            WHERE id = ?
        ''', (expense.amount, expense.category, expense.date, expense.description, expense_id))
        
        conn.commit()
        conn.close()
        
        return {
            "success": True,
            "message": "Expense updated successfully",
            "id": expense_id
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating expense: {str(e)}")
    
# ============================================
# NEW ENDPOINT: Get Spending Trend Data
# ============================================
@app.get("/admin/spending-trend")
async def get_spending_trend(period: str = "30days"):
    """Get spending trend data grouped by time period"""
    try:
        from datetime import datetime, timedelta
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Calculate date range based on period
        now = datetime.now()
        if period == "7days":
            start_date = (now - timedelta(days=7)).strftime('%Y-%m-%d')
            date_format = '%Y-%m-%d'  # Daily grouping
        elif period == "6months":
            start_date = (now - timedelta(days=180)).strftime('%Y-%m-%d')
            date_format = '%Y-%m'  # Monthly grouping
        elif period == "12months":
            start_date = (now - timedelta(days=365)).strftime('%Y-%m-%d')
            date_format = '%Y-%m'  # Monthly grouping
        else:  # 30days default
            start_date = (now - timedelta(days=30)).strftime('%Y-%m-%d')
            date_format = '%Y-%m-%d'  # Daily grouping
        
        # Get expenses within date range
        cursor.execute('''
            SELECT date, SUM(amount) as total
            FROM expenses
            WHERE date >= ?
            GROUP BY date
            ORDER BY date ASC
        ''', (start_date,))
        
        results = cursor.fetchall()
        conn.close()
        
        # Group by period
        grouped_data = {}
        for row in results:
            date_obj = datetime.strptime(row['date'], '%Y-%m-%d')
            
            if period in ['6months', '12months']:
                # Group by month
                key = date_obj.strftime('%b %Y')  # e.g., "Jan 2025"
            else:
                # Group by day
                key = date_obj.strftime('%b %d')  # e.g., "Jan 15"
            
            if key in grouped_data:
                grouped_data[key] += float(row['total'])
            else:
                grouped_data[key] = float(row['total'])
        
        # Convert to arrays for chart
        labels = list(grouped_data.keys())
        data = list(grouped_data.values())
        
        return {
            "success": True,
            "period": period,
            "labels": labels,
            "data": data,
            "total": sum(data)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching spending trend: {str(e)}")

# Add this NEW endpoint to your main.py file
# This endpoint is needed for the category spending chart

@app.get("/admin/category-spending")
async def get_category_spending(period: str = "month"):
    """Get category spending data for a specific period"""
    try:
        from datetime import datetime, timedelta
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Calculate date range based on period
        now = datetime.now()
        if period == "week":
            start_date = (now - timedelta(days=7)).strftime('%Y-%m-%d')
        elif period == "month":
            start_date = (now - timedelta(days=30)).strftime('%Y-%m-%d')
        else:  # all time
            start_date = '2000-01-01'
        
        # Get category totals within date range
        cursor.execute('''
            SELECT category, SUM(amount) as total, COUNT(*) as count
            FROM expenses
            WHERE date >= ?
            GROUP BY category
            ORDER BY total DESC
        ''', (start_date,))
        
        results = cursor.fetchall()
        
        # Calculate total
        total = sum(row['total'] for row in results)
        
        # Build response
        categories = []
        category_counts = []
        
        for row in results:
            categories.append({
                'category': row['category'],
                'total': float(row['total'])
            })
            category_counts.append(row['count'])
        
        conn.close()
        
        return {
            "success": True,
            "period": period,
            "categories": categories,
            "category_counts": category_counts,
            "total": float(total)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching category spending: {str(e)}")

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "database": "connected"}