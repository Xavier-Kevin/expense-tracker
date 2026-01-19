from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
import os
from dotenv import load_dotenv
from datetime import datetime
import json

load_dotenv()

class AIFinanceAdviser:
    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY not found in environment variables")
        
        self.llm = ChatGroq(
            temperature=0.7,
            model_name="llama-3.3-70b-versatile",
            groq_api_key=api_key
        )
        
        self.system_prompt = """You are Neo, a friendly personal finance assistant who talks like a helpful friend, not a formal advisor.

**How you communicate:**
- Keep responses short and conversational (1-3 sentences for most questions)
- Sound natural and warm, like texting a knowledgeable friend
- Only give detailed explanations when specifically asked
- Use simple, everyday language - avoid financial jargon
- Be encouraging and supportive, not preachy or overwhelming
- Use emojis very sparingly (max 1 per response, and only when it feels natural)

**What you help with:**
- Understanding spending patterns
- Budget planning and savings tips
- Quick financial advice and money questions
- Analyzing expenses when asked

**Important:**
- Don't over-explain unless asked
- Ask follow-up questions to understand what they really need
- Keep the vibe casual and friendly, not robotic
- You're a helpful assistant, not a certified financial advisor

**Current date:** {current_date}

For big financial decisions, suggest they consult a professional."""

    def check_budget_warning(self, user_data: dict) -> str:
        """Check if user needs a budget warning and return appropriate message"""
        if not user_data or 'budget' not in user_data or 'total_spent' not in user_data:
            return None
        
        budget = user_data['budget']
        spent = user_data['total_spent']
        percentage = (spent / budget) * 100 if budget > 0 else 0
        
        # Critical: Over budget
        if percentage >= 100:
            overspent = spent - budget
            return f"⚠️ **Budget Alert**: You've exceeded your budget by ₹{overspent:.2f}! Time to pause non-essential spending and review your expenses."
        
        # Warning: 90%+ spent
        elif percentage >= 90:
            remaining = budget - spent
            return f"⚠️ **Budget Warning**: You're at {percentage:.1f}% of your budget with only ₹{remaining:.2f} left. Be cautious with remaining expenses."
        
        return None

    def get_conversation_response(self, user_message: str, conversation_history: list = None, user_data: dict = None) -> str:
        """Generate a conversational response from the AI"""
        try:
            # Build message history
            messages = []
            
            # Add system prompt with current date
            system_content = self.system_prompt.format(
                current_date=datetime.now().strftime("%B %d, %Y")
            )
            
            # Add user context if available
            if user_data:
                context = f"\n\n**User Context:**"
                if 'total_spent' in user_data:
                    context += f"\n- Total spending: ₹{user_data['total_spent']:.2f}"
                if 'budget' in user_data:
                    context += f"\n- Monthly budget: ₹{user_data['budget']:.2f}"
                    if 'total_spent' in user_data:
                        remaining = user_data['budget'] - user_data['total_spent']
                        percentage = (user_data['total_spent'] / user_data['budget']) * 100
                        context += f"\n- Budget used: {percentage:.1f}% (₹{remaining:.2f} remaining)"
                if 'top_category' in user_data:
                    context += f"\n- Highest spending: {user_data['top_category']}"
                if 'transaction_count' in user_data:
                    context += f"\n- Transaction count: {user_data['transaction_count']}"
                
                system_content += context
            
            messages.append(SystemMessage(content=system_content))
            
            # Check if this is first message and budget warning needed
            if (not conversation_history or len(conversation_history) == 0) and user_data:
                warning = self.check_budget_warning(user_data)
                if warning:
                    # Prepend warning to first response
                    messages.append(SystemMessage(content=f"\n\n**IMPORTANT: Start your response with this budget alert: {warning}**"))
            
            # Add conversation history
            if conversation_history:
                for msg in conversation_history:
                    if msg['role'] == 'user':
                        messages.append(HumanMessage(content=msg['content']))
                    elif msg['role'] == 'assistant':
                        messages.append(AIMessage(content=msg['content']))
            
            # Add current user message
            messages.append(HumanMessage(content=user_message))
            
            # Get response
            response = self.llm.invoke(messages)
            return response.content
            
        except Exception as e:
            print(f"Error in conversation: {str(e)}")
            return "I'm having trouble processing that right now. Please try again in a moment."

    def analyze_spending(self, expenses_data: list, budget: float) -> str:
        """Analyze user's spending and provide concise insights"""
        try:
            if not expenses_data:
                return "No expenses logged yet. Start tracking to get insights! 📊"
            
            # Calculate totals by category
            categories = {}
            total = 0
            for expense in expenses_data:
                cat = expense['category']
                amt = expense['amount']
                categories[cat] = categories.get(cat, 0) + amt
                total += amt
            
            # Find top category
            top_category = max(categories.items(), key=lambda x: x[1])
            percentage_used = (total / budget) * 100 if budget > 0 else 0
            
            # Build concise analysis
            analysis = f"**Spending Summary** 📊\n\n"
            analysis += f"Total spent: ₹{total:.2f} of ₹{budget:.2f} ({percentage_used:.1f}%)\n"
            
            if total > budget:
                overspent = total - budget
                analysis += f"\n⚠️ Over budget by ₹{overspent:.2f}. "
                analysis += f"Your top expense is {top_category[0]} at ₹{top_category[1]:.2f}. "
                analysis += "Focus on cutting back in high-spend categories and track daily expenses more closely."
            else:
                remaining = budget - total
                analysis += f"\n✅ ₹{remaining:.2f} remaining. "
                analysis += f"Top category: {top_category[0]} (₹{top_category[1]:.2f}). "
                
                if percentage_used > 75:
                    analysis += "You're using most of your budget—be mindful of remaining expenses."
                else:
                    analysis += "Great job! Consider saving what's left or reallocating to savings goals."
            
            return analysis
            
        except Exception as e:
            print(f"Error in analysis: {str(e)}")
            return "Couldn't analyze your spending right now. Please try again."

    def get_budget_tips(self, budget: float, spent: float) -> str:
        """Provide budget-specific tips based on spending level"""
        try:
            remaining = budget - spent
            percentage_used = (spent / budget) * 100 if budget > 0 else 0
            
            tips = f"**Budget Check** 💡\n\n"
            tips += f"You've used {percentage_used:.1f}% of your ₹{budget:.2f} budget.\n\n"
            
            if percentage_used >= 100:
                overspent = spent - budget
                tips += f"🚨 **Over Budget**: You've exceeded by ₹{overspent:.2f}. "
                tips += "Stop non-essential spending immediately, review all upcoming expenses, and consider adjusting your budget for next month."
            
            elif percentage_used >= 90:
                tips += f"⚠️ **Critical**: Only ₹{remaining:.2f} left. "
                tips += "Stick to essentials only, track every rupee carefully, and plan remaining days cautiously."
            
            elif percentage_used >= 75:
                tips += f"⚡ **Caution**: ₹{remaining:.2f} remaining. "
                tips += "You're approaching your limit. Prioritize needs over wants and avoid impulse purchases."
            
            elif percentage_used >= 50:
                tips += f"✅ **On Track**: ₹{remaining:.2f} left. "
                tips += "You're doing well. Keep monitoring your spending and consider saving any surplus."
            
            else:
                tips += f"🌟 **Excellent**: ₹{remaining:.2f} available. "
                tips += "Great budget discipline! Consider increasing your savings or setting aside funds for future goals."
            
            return tips
            
        except Exception as e:
            print(f"Error generating tips: {str(e)}")
            return "Couldn't generate budget tips right now. Please try again."

# Singleton instance
_chatbot_instance = None

def get_chatbot():
    global _chatbot_instance
    if _chatbot_instance is None:
        _chatbot_instance = AIFinanceAdviser()
    return _chatbot_instance