from langchain_groq import ChatGroq
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import PydanticOutputParser
from pydantic import BaseModel, Field
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
import json
import re

load_dotenv()

class ExpenseData(BaseModel):
    amount: float = Field(description="The expense amount")
    category: str = Field(description="Expense category: Food, Travel, Rent, Bills, Entertainment, Healthcare, Shopping, Education, or Other")
    description: str = Field(description="Brief description of the expense")
    date: str = Field(description="Date in YYYY-MM-DD format")

class AIExpenseParser:
    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY not found in environment variables")
        
        self.llm = ChatGroq(
            temperature=0,
            model_name="llama-3.3-70b-versatile",
            groq_api_key=api_key
        )
        
        self.parser = PydanticOutputParser(pydantic_object=ExpenseData)
        
        self.prompt = PromptTemplate(
            template="""You are an AI assistant that parses natural language expense descriptions into structured data.

Today's date is {today_date}.

Parse the following expense description and extract:
- amount (number only, no currency symbols)
- category (must be one of: Food, Travel, Rent, Bills, Entertainment, Healthcare, Shopping, Education, Other)
- description (brief, relevant description)
- date (in YYYY-MM-DD format)

Date parsing rules:
- "today" = {today_date}
- "yesterday" = {yesterday_date}
- If a specific date is mentioned, use that date
- If no date is mentioned, use today's date

Category mapping guidelines:
- Groceries, food, dining, restaurant, cafe → Food
- Transport, taxi, uber, bus, train, flight → Travel
- House rent, apartment, housing → Rent
- Electricity, water, internet, phone bill → Bills
- Movie, game, concert, party → Entertainment
- Doctor, medicine, hospital, pharmacy → Healthcare
- Clothes, electronics, gadgets, shopping → Shopping
- Books, course, tuition, school → Education
- Anything else → Other

User input: {user_input}

{format_instructions}

Return ONLY valid JSON, no additional text.""",
            input_variables=["user_input", "today_date", "yesterday_date"],
            partial_variables={"format_instructions": self.parser.get_format_instructions()}
        )
    
    # Update the is_expense_related method in ai_parser.py

    def is_expense_related(self, user_input: str) -> bool:
        """Quick validation to check if input is expense-related"""
        input_lower = user_input.lower().strip()
    
        # Very short inputs that are clearly not expenses
        if len(input_lower) < 3:
            return False
    
        # Common non-expense patterns (greetings, questions, etc.)
        non_expense_keywords = [
            'hello', 'hi', 'hey', 'how are you', 'what', 'who', 'when', 'where',
            'weather', 'time', 'help', 'test', 'thanks', 'thank you', 'ok', 'okay',
            'yes', 'no', 'maybe', 'why', 'how'
        ]
    
        # Check if entire input matches non-expense keywords
        if input_lower in non_expense_keywords:
            return False
    
        # Check if input starts with common question words
        question_starters = ['what', 'who', 'when', 'where', 'why', 'how', 'is', 'are', 'can', 'could', 'would']
        if any(input_lower.startswith(word) for word in question_starters):
            return False
    
        # Check if input contains numbers (most expenses have amounts)
        has_numbers = bool(re.search(r'\d', user_input))
    
        # EXPANDED expense-related keywords
        expense_keywords = [
            # Basic spending
            'spent', 'paid', 'bought', 'purchase', 'purchased', 'cost', 'price', 'bill',
            'rupee', 'rupees', 'rs', '₹', 'inr', 'money', 'expense', 
        
            # Loans & EMI
            'loan', 'emi', 'installment', 'repayment', 'repaid', 'payback', 'pay back',
            'interest', 'principal', 'mortgage', 'downpayment', 'down payment',
        
            # Credit & Debt
            'credit card', 'debit card', 'card payment', 'due', 'outstanding',
            'borrowed', 'lent', 'owe', 'owed', 'debt',
        
            # Banking
            'withdraw', 'withdrew', 'withdrawal', 'deposit', 'deposited',
            'transfer', 'transferred', 'sent money', 'received',
        
            # Refunds & Returns
            'refund', 'refunded', 'returned', 'reimbursed', 'reimbursement',
            'cashback', 'cash back', 'credited',
        
            # Categories
            'groceries', 'food', 'rent', 'electricity', 'water', 'shopping', 
            'restaurant', 'cafe', 'coffee', 'lunch', 'dinner', 'breakfast', 
            'taxi', 'uber', 'ola', 'bus', 'train', 'flight', 'ticket', 'petrol', 'fuel',
            'movie', 'game', 'concert', 'entertainment',
            'medicine', 'doctor', 'hospital', 'pharmacy', 'medical',
            'book', 'books', 'course', 'fee', 'tuition', 'school', 'college',
            'subscription', 'membership', 'premium',
            'insurance', 'policy premium',
        
            # Common verbs
            'gave', 'given', 'pay', 'paying', 'spend', 'spending'
        ]
    
        has_expense_keyword = any(keyword in input_lower for keyword in expense_keywords)
    
        # If it has numbers AND expense keywords, it's likely valid
        if has_numbers and has_expense_keyword:
            return True
    
        # If it has expense keywords but no numbers, might still be valid
        # (e.g., "bought groceries" without amount mentioned)
        if has_expense_keyword:
            return True
    
     # If it has numbers but no expense keywords, check if it looks like an amount
        if has_numbers:
            # Look for currency symbols or amount patterns
            currency_pattern = r'(₹|rs\.?|inr)\s*\d+|\d+\s*(₹|rs\.?|inr|rupees?)'
            if re.search(currency_pattern, input_lower):
                return True
    
        # If none of the above, it's probably not an expense
        return False
    
    def parse_expense(self, user_input: str) -> dict:
        """Parse natural language expense into structured data"""
        try:
            # Validate input first
            if not self.is_expense_related(user_input):
                return {
                    "success": False,
                    "error": "This doesn't seem to be an expense. Please describe a purchase or payment with an amount (e.g., 'spent 500 on groceries')"
                }
            
            today = datetime.now()
            yesterday = today - timedelta(days=1)
            
            formatted_prompt = self.prompt.format(
                user_input=user_input,
                today_date=today.strftime("%Y-%m-%d"),
                yesterday_date=yesterday.strftime("%Y-%m-%d")
            )
            
            response = self.llm.invoke(formatted_prompt)
            parsed_data = self.parser.parse(response.content)
            
            # Additional validation: ensure amount is reasonable
            if parsed_data.amount <= 0:
                return {
                    "success": False,
                    "error": "Invalid amount detected. Amount must be greater than 0."
                }
            
            if parsed_data.amount > 10000000:
                return {
                    "success": False,
                    "error": "Amount seems too high. Please enter a reasonable expense amount (less than ₹1 crore)."
                }
            
            return {
                "success": True,
                "data": {
                    "amount": parsed_data.amount,
                    "category": parsed_data.category,
                    "description": parsed_data.description,
                    "date": parsed_data.date
                }
            }
        except Exception as e:
            error_msg = str(e)
            
            # Provide more helpful error messages
            if "parse" in error_msg.lower():
                return {
                    "success": False,
                    "error": "Could not understand the expense format. Please include an amount and description (e.g., 'spent 500 on groceries')"
                }
            
            return {
                "success": False,
                "error": f"Failed to parse expense: {error_msg}"
            }

# Singleton instance
_parser_instance = None

def get_parser():
    global _parser_instance
    if _parser_instance is None:
        _parser_instance = AIExpenseParser()
    return _parser_instance