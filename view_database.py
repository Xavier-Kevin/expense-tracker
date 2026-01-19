import sqlite3
import os

def clear_screen():
    """Clear terminal screen"""
    os.system('cls' if os.name == 'nt' else 'clear')

def get_db_connection():
    """Get database connection"""
    conn = sqlite3.connect("expenses.db")
    conn.row_factory = sqlite3.Row
    return conn

def show_header():
    """Display program header"""
    print("\n" + "="*60)
    print("📊 EXPENSE TRACKER - DATABASE MANAGER")
    print("="*60 + "\n")

def list_users():
    """Show list of all users (ID and Name only)"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT id, name, email FROM users ORDER BY id')
    users = cursor.fetchall()
    conn.close()
    
    if users:
        print(f"\n👥 Total Users: {len(users)}\n")
        print(f"{'ID':<5} {'Name':<25} {'Email':<30}")
        print("-"*60)
        for user in users:
            print(f"{user['id']:<5} {user['name']:<25} {user['email']:<30}")
        print()
    else:
        print("\n❌ No users found.\n")
    
    return users

def view_all_tables():
    """Display all tables and their complete contents"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Get all table names
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
    tables = cursor.fetchall()
    
    if not tables:
        print("\n📭 No tables found in database.\n")
        conn.close()
        return
    
    print("\n" + "="*80)
    print("🗄️  DATABASE TABLES & CONTENTS")
    print("="*80)
    
    for table in tables:
        table_name = table['name']
        
        # Get table info
        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = cursor.fetchall()
        
        # Get row count
        cursor.execute(f"SELECT COUNT(*) as count FROM {table_name}")
        row_count = cursor.fetchone()['count']
        
        # Display table header
        print(f"\n📋 TABLE: {table_name.upper()}")
        print(f"   Rows: {row_count}")
        print("-"*80)
        
        if row_count == 0:
            print("   (Empty table)")
            continue
        
        # Get column names
        col_names = [col['name'] for col in columns]
        
        # Get all data
        cursor.execute(f"SELECT * FROM {table_name}")
        rows = cursor.fetchall()
        
        # Calculate column widths
        col_widths = {}
        for col_name in col_names:
            max_width = len(col_name)
            for row in rows:
                value_str = str(row[col_name]) if row[col_name] is not None else 'NULL'
                max_width = max(max_width, len(value_str))
            col_widths[col_name] = min(max_width + 2, 30)  # Cap at 30 characters
        
        # Print column headers
        header = "   "
        separator = "   "
        for col_name in col_names:
            width = col_widths[col_name]
            header += f"{col_name:<{width}} "
            separator += "-" * width + " "
        
        print(header)
        print(separator)
        
        # Print rows
        for row in rows:
            row_str = "   "
            for col_name in col_names:
                width = col_widths[col_name]
                value = row[col_name]
                
                if value is None:
                    value_str = "NULL"
                elif isinstance(value, float):
                    value_str = f"{value:.2f}"
                else:
                    value_str = str(value)
                
                # Truncate if too long
                if len(value_str) > width - 1:
                    value_str = value_str[:width-4] + "..."
                
                row_str += f"{value_str:<{width}} "
            
            print(row_str)
    
    print("\n" + "="*80 + "\n")
    conn.close()

def view_user_details():
    """View detailed information about a specific user"""
    users = list_users()
    if not users:
        return
    
    try:
        user_id = int(input("Enter User ID to view details: "))
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get user info
        cursor.execute('SELECT * FROM users WHERE id = ?', (user_id,))
        user = cursor.fetchone()
        
        if not user:
            print(f"\n❌ User with ID {user_id} not found.\n")
            conn.close()
            return
        
        # Get user's expenses
        cursor.execute('''
            SELECT * FROM expenses 
            WHERE user_id = ? 
            ORDER BY date DESC
        ''', (user_id,))
        expenses = cursor.fetchall()
        
        # Get total spending by category
        cursor.execute('''
            SELECT category, COUNT(*) as count, SUM(amount) as total
            FROM expenses
            WHERE user_id = ?
            GROUP BY category
            ORDER BY total DESC
        ''', (user_id,))
        categories = cursor.fetchall()
        
        conn.close()
        
        # Display user details
        print("\n" + "="*60)
        print("📋 USER DETAILS")
        print("="*60)
        print(f"ID:            {user['id']}")
        print(f"Name:          {user['name']}")
        print(f"Email:         {user['email']}")
        print(f"Budget:        ₹{user['budget']:.2f}")
        print(f"Registered:    {user['created_at']}")
        print("-"*60)
        
        # Display expenses
        if expenses:
            total_spent = sum(exp['amount'] for exp in expenses)
            print(f"\n💰 EXPENSES (Total: {len(expenses)} entries | Spent: ₹{total_spent:.2f})")
            print("-"*60)
            print(f"{'Date':<12} {'Category':<15} {'Amount':<10} {'Description':<20}")
            print("-"*60)
            for exp in expenses:
                desc = exp['description'][:17] + "..." if exp['description'] and len(exp['description']) > 20 else exp['description'] or "-"
                print(f"{exp['date']:<12} {exp['category']:<15} ₹{exp['amount']:<9.2f} {desc:<20}")
            
            # Display category summary
            print(f"\n📊 SPENDING BY CATEGORY")
            print("-"*60)
            for cat in categories:
                percentage = (cat['total'] / total_spent) * 100
                print(f"{cat['category']:<15} ₹{cat['total']:>8.2f} ({percentage:.1f}%) - {cat['count']} entries")
            
            # Budget status
            remaining = user['budget'] - total_spent
            status = "✅ Under Budget" if remaining >= 0 else "⚠️ Over Budget"
            print("-"*60)
            print(f"Budget Status: {status} | Remaining: ₹{remaining:.2f}")
        else:
            print("\n🔭 No expenses recorded yet.")
        
        print("="*60 + "\n")
        
    except ValueError:
        print("\n❌ Invalid input. Please enter a number.\n")

def delete_user_by_email():
    """Delete a user and all their expenses by email"""
    list_users()
    
    email = input("\nEnter email address to delete: ").strip().lower()
    
    if not email:
        print("\n❌ Email cannot be empty.\n")
        return
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if user exists
    cursor.execute('SELECT id, name FROM users WHERE email = ?', (email,))
    user = cursor.fetchone()
    
    if not user:
        print(f"\n❌ No user found with email: {email}\n")
        conn.close()
        return
    
    # Confirm deletion
    print(f"\n⚠️ WARNING: You are about to delete:")
    print(f"   User: {user['name']} (ID: {user['id']})")
    print(f"   Email: {email}")
    print(f"   This will also delete ALL their expenses!")
    
    confirm = input("\nType 'DELETE' to confirm: ").strip()
    
    if confirm == 'DELETE':
        cursor.execute('DELETE FROM expenses WHERE user_id = ?', (user['id'],))
        cursor.execute('DELETE FROM users WHERE id = ?', (user['id'],))
        conn.commit()
        print(f"\n✅ User '{user['name']}' and all their expenses deleted successfully.\n")
    else:
        print("\n❌ Deletion cancelled.\n")
    
    conn.close()

def delete_all_records():
    """Delete all users and expenses from database"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT COUNT(*) as count FROM users')
    user_count = cursor.fetchone()['count']
    
    cursor.execute('SELECT COUNT(*) as count FROM expenses')
    expense_count = cursor.fetchone()['count']
    
    conn.close()
    
    if user_count == 0 and expense_count == 0:
        print("\n🔭 Database is already empty.\n")
        return
    
    print("\n" + "="*60)
    print("⚠️ DANGER: DELETE ALL RECORDS")
    print("="*60)
    print(f"Total Users:    {user_count}")
    print(f"Total Expenses: {expense_count}")
    print("\n⚠️ This will DELETE EVERYTHING from the database!")
    print("   This action CANNOT be undone!")
    print("="*60)
    
    confirm = input("\nType 'DELETE ALL' to confirm: ").strip()
    
    if confirm == 'DELETE ALL':
        conn = get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM expenses')
        cursor.execute('DELETE FROM users')
        conn.commit()
        conn.close()
        
        print("\n✅ All records deleted successfully. Database is now empty.\n")
    else:
        print("\n❌ Deletion cancelled.\n")

def show_menu():
    """Display main menu"""
    show_header()
    print("1. View All Users (List)")
    print("2. View User Details")
    print("3. View All Tables & Contents")
    print("4. Delete User by Email")
    print("5. Delete All Records")
    print("6. Exit")
    print("-"*60)

def main():
    """Main program loop"""
    while True:
        clear_screen()
        show_menu()
        
        choice = input("Enter your choice (1-6): ").strip()
        
        if choice == '1':
            list_users()
            input("\nPress Enter to continue...")
        
        elif choice == '2':
            view_user_details()
            input("\nPress Enter to continue...")
        
        elif choice == '3':
            view_all_tables()
            input("\nPress Enter to continue...")
        
        elif choice == '4':
            delete_user_by_email()
            input("\nPress Enter to continue...")
        
        elif choice == '5':
            delete_all_records()
            input("\nPress Enter to continue...")
        
        elif choice == '6':
            print("\n👋 Goodbye!\n")
            break
        
        else:
            print("\n❌ Invalid choice. Please enter 1-6.\n")
            input("Press Enter to continue...")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n👋 Program interrupted. Goodbye!\n")
    except Exception as e:
        print(f"\n❌ Error: {e}\n")