// ============================================
// ENHANCED AI HANDLER - SEPARATE MODALS
// ============================================

const AI_API_URL = 'http://localhost:8000/api/parse-expense';
const AI_CHAT_URL = 'http://localhost:8000/api/chat';

// Debug function
function debugLog(message, data = null) {
    console.log(`[AI Handler] ${message}`, data || '');
}

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', initializeAIHandler);

function initializeAIHandler() {
    debugLog('Initializing AI Handler...');
    
    // ============================================
    // AI HELPER MODAL (Expense Parsing)
    // ============================================
    
    const aiHelperBtn = document.getElementById('aiHelperBtn');
    const aiModalOverlay = document.getElementById('aiModalOverlay');
    const aiCloseBtn = document.getElementById('aiCloseBtn');
    const aiCancelBtn = document.getElementById('aiCancelBtn');
    const aiParseBtn = document.getElementById('aiParseBtn');
    const aiInput = document.getElementById('aiInput');
    const aiStatus = document.getElementById('aiStatus');

    debugLog('AI Helper Button:', aiHelperBtn ? 'Found ✓' : 'Missing ✗');
    debugLog('AI Helper Modal:', aiModalOverlay ? 'Found ✓' : 'Missing ✗');

    // Open AI Helper Modal (Expense Parsing)
    if (aiHelperBtn) {
        aiHelperBtn.addEventListener('click', () => {
            debugLog('AI Helper button clicked - opening expense parse mode');
            openAIHelperModal();
        });
    }

    function openAIHelperModal() {
        debugLog('Opening AI Helper modal');
        
        if (!aiModalOverlay) {
            debugLog('ERROR: AI Helper modal not found!');
            alert('Error: Modal not found. Check console for details.');
            return;
        }

        aiModalOverlay.classList.add('show');
        
        if (aiInput) {
            aiInput.value = '';
            aiInput.focus();
        }
        
        if (aiStatus) {
            aiStatus.innerHTML = '';
            aiStatus.className = 'ai-status';
        }
        
        debugLog('AI Helper modal opened');
    }

    // Close AI Helper Modal
    if (aiCloseBtn) {
        aiCloseBtn.addEventListener('click', closeAIHelperModal);
    }

    if (aiCancelBtn) {
        aiCancelBtn.addEventListener('click', closeAIHelperModal);
    }

    if (aiModalOverlay) {
        aiModalOverlay.addEventListener('click', (e) => {
            if (e.target === aiModalOverlay) {
                closeAIHelperModal();
            }
        });
    }

    function closeAIHelperModal() {
        debugLog('Closing AI Helper modal');
        if (aiModalOverlay) {
            aiModalOverlay.classList.remove('show');
        }
        if (aiInput) aiInput.value = '';
        if (aiStatus) {
            aiStatus.innerHTML = '';
            aiStatus.className = 'ai-status';
        }
    }

    // Handle Parse Button (AI Helper)
    if (aiParseBtn) {
        aiParseBtn.addEventListener('click', async () => {
            debugLog('Parse button clicked');
            
            if (!aiInput) {
                debugLog('ERROR: Input field not found');
                return;
            }
            
            const text = aiInput.value.trim();
            
            if (!text) {
                debugLog('Empty input, ignoring');
                return;
            }
            
            debugLog('Processing expense input:', text);
            
            aiParseBtn.disabled = true;
            const originalText = aiParseBtn.textContent;
            aiParseBtn.innerHTML = '<span class="ai-loading"></span>';
            
            try {
                debugLog('Making API call to parse expense...');

                const response = await fetch(AI_API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text })
                });

                debugLog('API response status:', response.status);

                const result = await response.json();
                debugLog('API response data:', result);

                if (response.ok && result.success) {
                    // Show success message
                    if (aiStatus) {
                        aiStatus.innerHTML = `<p style="color: #10b981; padding: 12px; background: rgba(16, 185, 129, 0.1); border-radius: 8px; margin-top: 12px;">✅ Expense parsed successfully! Filling form...</p>`;
                        aiStatus.className = 'ai-status show';
                    }
                    
                    // Fill form and close modal
                    setTimeout(() => {
                        fillFormFields(result.data);
                        closeAIHelperModal();
                        const form = document.getElementById('expenseForm');
                        if (form) {
                            form.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }, 800);
                } else {
                    if (aiStatus) {
                        aiStatus.innerHTML = `<p style="color: #ef4444; padding: 12px; background: rgba(239, 68, 68, 0.1); border-radius: 8px; margin-top: 12px;">❌ ${result.error || 'Could not parse the expense. Please try again with a clearer description.'}</p>`;
                        aiStatus.className = 'ai-status show';
                    }
                }
            } catch (error) {
                debugLog('Error occurred:', error);
                console.error('AI Error:', error);
                if (aiStatus) {
                    aiStatus.innerHTML = `<p style="color: #ef4444; padding: 12px; background: rgba(239, 68, 68, 0.1); border-radius: 8px; margin-top: 12px;">❌ Sorry, I encountered an error. Please try again.</p>`;
                    aiStatus.className = 'ai-status show';
                }
            } finally {
                aiParseBtn.disabled = false;
                aiParseBtn.textContent = originalText;
            }
        });
    }

    // Keyboard shortcut for AI Helper
    if (aiInput) {
        aiInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (aiParseBtn) aiParseBtn.click();
            }
        });
    }

    // ============================================
    // AI ADVISER MODAL (Conversation/Chat)
    // ============================================
    
    const aiFloatBtn = document.getElementById('aiFloatBtn');
    const aiAdviserModalOverlay = document.getElementById('aiAdviserModalOverlay');
    const aiAdviserCloseBtn = document.getElementById('aiAdviserCloseBtn');
    const aiAdviserCancelBtn = document.getElementById('aiAdviserCancelBtn');
    const aiAdviserSendBtn = document.getElementById('aiAdviserSendBtn');
    const aiAdviserInput = document.getElementById('aiAdviserInput');
    const aiAdviserStatus = document.getElementById('aiAdviserStatus');

    debugLog('AI Float Button:', aiFloatBtn ? 'Found ✓' : 'Missing ✗');
    debugLog('AI Adviser Modal:', aiAdviserModalOverlay ? 'Found ✓' : 'Missing ✗');

    // Conversation state for AI Adviser
    let conversationHistory = [];
    let currentUserData = null;

    // Open AI Adviser Modal (Conversation)
    if (aiFloatBtn) {
        aiFloatBtn.addEventListener('click', () => {
            debugLog('Float button clicked - opening conversation mode');
            openAIAdviserModal();
        });
    }

    function openAIAdviserModal() {
        debugLog('Opening AI Adviser modal');
        
        if (!aiAdviserModalOverlay) {
            debugLog('ERROR: AI Adviser modal not found!');
            alert('Error: Modal not found. Check console for details.');
            return;
        }

        aiAdviserModalOverlay.classList.add('show');
        conversationHistory = [];
        
        // Get current user data from sessionStorage
        currentUserData = {
            userId: sessionStorage.getItem('userId') ? parseInt(sessionStorage.getItem('userId')) : null,
            userName: sessionStorage.getItem('userName'),
            userBudget: sessionStorage.getItem('userBudget') ? parseFloat(sessionStorage.getItem('userBudget')) : 20000
        };
        debugLog('User data loaded:', currentUserData);
        
        displayWelcomeMessage();
        
        if (aiAdviserInput) {
            aiAdviserInput.value = '';
            aiAdviserInput.focus();
        }
        
        debugLog('AI Adviser modal opened');
    }

    // Close AI Adviser Modal
    if (aiAdviserCloseBtn) {
        aiAdviserCloseBtn.addEventListener('click', closeAIAdviserModal);
    }

    if (aiAdviserCancelBtn) {
        aiAdviserCancelBtn.addEventListener('click', closeAIAdviserModal);
    }

    if (aiAdviserModalOverlay) {
        aiAdviserModalOverlay.addEventListener('click', (e) => {
            if (e.target === aiAdviserModalOverlay) {
                closeAIAdviserModal();
            }
        });
    }

    function closeAIAdviserModal() {
        debugLog('Closing AI Adviser modal');
        if (aiAdviserModalOverlay) {
            aiAdviserModalOverlay.classList.remove('show');
        }
        conversationHistory = [];
        if (aiAdviserInput) aiAdviserInput.value = '';
        if (aiAdviserStatus) {
            aiAdviserStatus.innerHTML = '';
            aiAdviserStatus.className = 'ai-status';
        }
    }

    function displayWelcomeMessage() {
        if (!aiAdviserStatus) return;
        
        const welcomeHTML = `
        <div class="ai-message ai-message-assistant">
            <div class="ai-avatar">🤖</div>
            <div class="ai-message-content">
                <p><strong>Hi! I'm Neo, your personal finance adviser.</strong></p>
                <p>I'm here to help you understand your spending, save smarter, and reach your money goals. Feel free to ask me anything!</p>
                <p>What would you like to know about your finances?</p>
            </div>
        </div>
    `;
        
        aiAdviserStatus.innerHTML = welcomeHTML;
        aiAdviserStatus.className = 'ai-status show conversation-mode';
        debugLog('Welcome message displayed');
    }

    function addUserMessage(text) {
        if (!aiAdviserStatus) return;
        
        const messageHTML = `
            <div class="ai-message ai-message-user">
                <div class="ai-message-content">
                    <p>${escapeHtml(text)}</p>
                </div>
                <div class="ai-avatar user-avatar">👤</div>
            </div>
        `;
        
        aiAdviserStatus.insertAdjacentHTML('beforeend', messageHTML);
        scrollToBottom();
        debugLog('User message added');
    }

    function addAssistantMessage(text, isTyping = false) {
        if (!aiAdviserStatus) return;
        
        // Format text: convert markdown-like syntax to HTML
        let formattedText = text;
        if (!isTyping) {
            // Convert **bold** to <strong>
            formattedText = formattedText.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            
            // Convert bullet points to list items
            const lines = formattedText.split('\n');
            let inList = false;
            let html = '';
            
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();
                
                if (line.startsWith('- ')) {
                    if (!inList) {
                        html += '<ul>';
                        inList = true;
                    }
                    html += `<li>${line.substring(2)}</li>`;
                } else {
                    if (inList) {
                        html += '</ul>';
                        inList = false;
                    }
                    if (line) {
                        html += `<p>${line}</p>`;
                    }
                }
            }
            
            if (inList) {
                html += '</ul>';
            }
            
            formattedText = html;
        }
        
        const messageHTML = `
            <div class="ai-message ai-message-assistant ${isTyping ? 'typing' : ''}">
                <div class="ai-avatar">🤖</div>
                <div class="ai-message-content">
                    ${formattedText}
                </div>
            </div>
        `;
        
        aiAdviserStatus.insertAdjacentHTML('beforeend', messageHTML);
        scrollToBottom();
        debugLog('Assistant message added');
    }

    function scrollToBottom() {
        if (aiAdviserStatus) {
            aiAdviserStatus.scrollTop = aiAdviserStatus.scrollHeight;
        }
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Handle Send Button (AI Adviser)
    if (aiAdviserSendBtn) {
        aiAdviserSendBtn.addEventListener('click', async () => {
            debugLog('Send button clicked');
            
            if (!aiAdviserInput) {
                debugLog('ERROR: Input field not found');
                return;
            }
            
            const text = aiAdviserInput.value.trim();
            
            if (!text) {
                debugLog('Empty input, ignoring');
                return;
            }
            
            debugLog('Processing chat input:', text);
            
            addUserMessage(text);
            aiAdviserInput.value = '';
            
            conversationHistory.push({
                role: 'user',
                content: text
            });
            
            addAssistantMessage('Typing...', true);
            
            try {
                const response = await fetch(AI_CHAT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        message: text,
                        conversation_history: conversationHistory,
                        user_id: currentUserData.userId
                    })
                });

                const typingMessage = aiAdviserStatus.querySelector('.ai-message-assistant.typing');
                if (typingMessage) typingMessage.remove();

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                debugLog('Chat response:', data);

                if (data.success && data.response) {
                    addAssistantMessage(data.response);
                    conversationHistory.push({
                        role: 'assistant',
                        content: data.response
                    });
                } else {
                    addAssistantMessage("I apologize, but I couldn't process your message. Please try again.");
                }

            } catch (error) {
                debugLog('ERROR in chat:', error);
                const typingMessage = aiAdviserStatus.querySelector('.ai-message-assistant.typing');
                if (typingMessage) typingMessage.remove();
                addAssistantMessage("I'm having trouble connecting right now. Please check that the server is running and try again.");
            }
        });
    }

    // Keyboard shortcut for AI Adviser
    if (aiAdviserInput) {
        aiAdviserInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (aiAdviserSendBtn) aiAdviserSendBtn.click();
            }
        });
    }

    // ============================================
    // FORM FILLING HELPER
    // ============================================

    function fillFormFields(data) {
        debugLog('Filling form fields with data:', data);
        
        const amountField = document.getElementById('amount');
        const categoryField = document.getElementById('category');
        const dateField = document.getElementById('date');
        const descriptionField = document.getElementById('description');
        const charCount = document.getElementById('charCount');
        
        if (amountField) amountField.value = data.amount;
        if (categoryField) categoryField.value = data.category;
        if (dateField) dateField.value = data.date;
        if (descriptionField) descriptionField.value = data.description;
        
        if (charCount && data.description) {
            charCount.textContent = `${data.description.length}/200 characters`;
        }
        
        // Trigger validation if functions exist
        if (typeof validateAmount === 'function') validateAmount();
        if (typeof validateCategory === 'function') validateCategory();
        if (typeof validateDate === 'function') validateDate();
        if (data.description && typeof validateDescription === 'function') validateDescription();
        
        debugLog('Form fields filled successfully');
    }

    debugLog('✅ AI Handler initialized successfully!');
}

// Log when script loads
debugLog('AI Handler script loaded');