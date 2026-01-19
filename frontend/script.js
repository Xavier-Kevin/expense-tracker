// Configuration
const API_BASE_URL = 'http://localhost:8000';

// Debug function to check API connectivity
async function checkAPIHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        console.log('✅ API Health Check:', data);
        return true;
    } catch (error) {
        console.error('❌ API Health Check Failed:', error);
        return false;
    }
}

// Check if user is logged in
function checkAuthentication() {
    const userId = sessionStorage.getItem('userId');
    const userName = sessionStorage.getItem('userName');
    
    console.log('🔐 Auth Check - UserID:', userId, 'UserName:', userName);
    
    if (!userId || !userName) {
        console.warn('⚠️ Not authenticated, redirecting to login...');
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Get user data with fallbacks
function getUserData() {
    return {
        userId: sessionStorage.getItem('userId'),
        userName: sessionStorage.getItem('userName'),
        userEmail: sessionStorage.getItem('userEmail'),
        userBudget: parseFloat(sessionStorage.getItem('userBudget')) || 20000
    };
}

// Initialize app only after authentication check
if (!checkAuthentication()) {
    throw new Error('Authentication required');
}

const { userId, userName, userEmail, userBudget } = getUserData();
console.log('👤 User Data:', { userId, userName, userEmail, userBudget });

// Display user name in header - with safety check
const userNameElement = document.getElementById('userName');
if (userNameElement) {
    userNameElement.textContent = userName;
} else {
    console.error('❌ userName element not found');
}

// ============================================
// THEME FUNCTIONALITY
// ============================================
const initTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    console.log('🎨 Theme initialized:', savedTheme);
};

const updateThemeIcon = (theme) => {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.setAttribute('title', theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    }
};

const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
    
    document.body.style.transition = 'background-color 0.3s ease, color 0.3s ease';
    console.log('🎨 Theme changed to:', newTheme);
};

// ============================================
// LOGOUT FUNCTIONALITY
// ============================================
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        const confirmed = await showModal(
            'Confirm Logout',
            'Are you sure you want to logout?',
            'info'
        );
        
        if (confirmed) {
            sessionStorage.clear();
            window.location.href = 'login.html';
        }
    });
} else {
    console.error('❌ logoutBtn element not found');
}

// ============================================
// FORM SETUP & DATE DROPDOWNS
// ============================================
// Populate date dropdowns
function populateDateDropdowns() {
    const daySelect = document.getElementById('dateDay');
    const monthSelect = document.getElementById('dateMonth');
    const yearSelect = document.getElementById('dateYear');
    
    if (!daySelect || !monthSelect || !yearSelect) return;
    
    // Populate days (1-31)
    for (let i = 1; i <= 31; i++) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = i;
        daySelect.appendChild(option);
    }
    
    // Populate months
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    months.forEach((month, index) => {
        const option = document.createElement('option');
        option.value = index + 1;
        option.textContent = month;
        monthSelect.appendChild(option);
    });
    
    // Populate years (current year and 2 years back)
    const currentYear = new Date().getFullYear();
    for (let i = currentYear; i >= currentYear - 2; i--) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = i;
        yearSelect.appendChild(option);
    }
    
    // Set today's date as default
    const today = new Date();
    daySelect.value = today.getDate();
    monthSelect.value = today.getMonth() + 1;
    yearSelect.value = today.getFullYear();
}

// Call the function
populateDateDropdowns();

// Amount increment/decrement functions
function incrementAmount() {
    const amountInput = document.getElementById('amount');
    if (amountInput) {
        const currentValue = parseFloat(amountInput.value) || 0;
        amountInput.value = (currentValue + 10).toFixed(2);
        validateAmount();
    }
}

function decrementAmount() {
    const amountInput = document.getElementById('amount');
    if (amountInput) {
        const currentValue = parseFloat(amountInput.value) || 0;
        if (currentValue > 10) {
            amountInput.value = (currentValue - 10).toFixed(2);
            validateAmount();
        }
    }
}

// ============================================
// CHARACTER COUNTER
// ============================================
const descriptionField = document.getElementById('description');
const charCount = document.getElementById('charCount');

if (descriptionField && charCount) {
    descriptionField.addEventListener('input', function() {
        const count = this.value.length;
        charCount.textContent = `${count}/200 characters`;
        if (count > 180) {
            charCount.style.color = '#ef4444';
        } else {
            charCount.style.color = '#888';
        }
        
        if (this.value.length > 0) {
            validateDescription();
        } else {
            const errorElement = document.getElementById('descriptionError');
            if (errorElement) errorElement.classList.remove('show');
        }
    });
}

// ============================================
// VALIDATION FUNCTIONS
// ============================================
function validateAmount() {
    const amountInput = document.getElementById('amount');
    const errorMsg = document.getElementById('amountError');
    
    if (!amountInput || !errorMsg) return false;
    
    const amount = parseFloat(amountInput.value);
    
    if (!amount || amount <= 0 || amount > 1000000) {
        errorMsg.classList.add('show');
        return false;
    } else {
        errorMsg.classList.remove('show');
        return true;
    }
}

function validateCategory() {
    const categoryInput = document.getElementById('category');
    const errorMsg = document.getElementById('categoryError');
    
    if (!categoryInput || !errorMsg) return false;
    
    const category = categoryInput.value;
    
    if (!category) {
        errorMsg.classList.add('show');
        return false;
    } else {
        errorMsg.classList.remove('show');
        return true;
    }
}

function validateDate() {
    const daySelect = document.getElementById('dateDay');
    const monthSelect = document.getElementById('dateMonth');
    const yearSelect = document.getElementById('dateYear');
    const errorMsg = document.getElementById('dateError');
    
    if (!daySelect || !monthSelect || !yearSelect || !errorMsg) return false;
    
    const day = daySelect.value;
    const month = monthSelect.value;
    const year = yearSelect.value;
    
    if (!day || !month || !year) {
        errorMsg.classList.add('show');
        return false;
    }
    
    // Check if date is valid and not in future
    const selectedDate = new Date(year, month - 1, day);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    if (selectedDate > today) {
        errorMsg.textContent = 'Date cannot be in the future';
        errorMsg.classList.add('show');
        return false;
    }
    
    errorMsg.classList.remove('show');
    return true;
}

function validateDescription() {
    const descriptionInput = document.getElementById('description');
    const errorMsg = document.getElementById('descriptionError');
    
    if (!descriptionInput || !errorMsg) return true;
    
    const description = descriptionInput.value.trim();
    
    if (description.length === 0) {
        errorMsg.classList.remove('show');
        return true;
    }
    
    if (description.length < 3) {
        errorMsg.textContent = 'Description must be at least 3 characters';
        errorMsg.classList.add('show');
        return false;
    }
    
    if (/^\d/.test(description)) {
        errorMsg.textContent = 'Description cannot start with a number';
        errorMsg.classList.add('show');
        return false;
    }
    
    if (!/[a-zA-Z]/.test(description)) {
        errorMsg.textContent = 'Description must contain at least one letter';
        errorMsg.classList.add('show');
        return false;
    }
    
    errorMsg.classList.remove('show');
    return true;
}

// Add real-time validation with safety checks
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateDay = document.getElementById('dateDay');
const dateMonth = document.getElementById('dateMonth');
const dateYear = document.getElementById('dateYear');

if (amountInput) amountInput.addEventListener('blur', validateAmount);
if (categoryInput) categoryInput.addEventListener('change', validateCategory);
if (dateDay) dateDay.addEventListener('change', validateDate);
if (dateMonth) dateMonth.addEventListener('change', validateDate);
if (dateYear) dateYear.addEventListener('change', validateDate);
if (descriptionField) descriptionField.addEventListener('blur', validateDescription);

// ============================================
// CHART INITIALIZATION
// ============================================
let expenseChart = null;

function initChart(data) {
    const canvas = document.getElementById('expenseChart');
    
    if (!canvas) {
        console.error('❌ Chart canvas not found');
        return;
    }
    
    const ctx = canvas.getContext('2d');
    const categories = Object.keys(data);
    const amounts = Object.values(data);
    
    const colors = [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
        '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
    ];

    if (expenseChart) {
        expenseChart.destroy();
    }

    try {
        expenseChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categories.length > 0 ? categories : ['No Data'],
                datasets: [{
                    data: amounts.length > 0 ? amounts : [1],
                    backgroundColor: categories.length > 0 ? colors.slice(0, categories.length) : ['#94a3b8'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                if (categories.length === 0) return 'No expenses yet';
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ₹${value.toFixed(2)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
        console.log('✅ Chart initialized successfully');
    } catch (error) {
        console.error('❌ Chart initialization failed:', error);
    }
}

// Initialize with empty data
initChart({});

// ============================================
// MODAL FUNCTIONS
// ============================================
function showModal(title, message, type = 'confirm') {
    return new Promise((resolve) => {
        const overlay = document.getElementById('modalOverlay');
        if (!overlay) {
            console.error('❌ Modal overlay not found');
            resolve(false);
            return;
        }
        
        const modal = overlay.querySelector('.modal');
        const modalTitle = document.getElementById('modalTitle');
        const modalMessage = document.getElementById('modalMessage');
        const cancelBtn = document.getElementById('modalCancel');
        const confirmBtn = document.getElementById('modalConfirm');

        if (!modal || !modalTitle || !modalMessage || !cancelBtn || !confirmBtn) {
            console.error('❌ Modal elements not found');
            resolve(false);
            return;
        }

        const newCancelBtn = cancelBtn.cloneNode(true);
        const newConfirmBtn = confirmBtn.cloneNode(true);
        
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        modalTitle.textContent = title;
        modalMessage.textContent = message;

        modal.className = 'modal';
        
        if (type === 'danger') {
            modal.classList.add('danger');
        } else if (type === 'success') {
            modal.classList.add('success');
        } else if (type === 'info') {
            modal.classList.add('info');
        }

        overlay.classList.add('show');

        const handleConfirm = () => {
            overlay.classList.remove('show');
            resolve(true);
        };

        const handleCancel = () => {
            overlay.classList.remove('show');
            resolve(false);
        };

        const handleOverlayClick = (e) => {
            if (e.target === overlay) {
                handleCancel();
            }
        };

        newConfirmBtn.addEventListener('click', handleConfirm, { once: true });
        newCancelBtn.addEventListener('click', handleCancel, { once: true });
        overlay.addEventListener('click', handleOverlayClick, { once: true });
    });
}

function showAlert(title, message, type = 'info') {
    return new Promise((resolve) => {
        const overlay = document.getElementById('modalOverlay');
        if (!overlay) {
            console.error('❌ Modal overlay not found');
            resolve(true);
            return;
        }
        
        const modal = overlay.querySelector('.modal');
        const modalTitle = document.getElementById('modalTitle');
        const modalMessage = document.getElementById('modalMessage');
        const cancelBtn = document.getElementById('modalCancel');
        const confirmBtn = document.getElementById('modalConfirm');

        if (!modal || !modalTitle || !modalMessage || !cancelBtn || !confirmBtn) {
            console.error('❌ Modal elements not found');
            resolve(true);
            return;
        }

        const newCancelBtn = cancelBtn.cloneNode(true);
        const newConfirmBtn = confirmBtn.cloneNode(true);
        
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        modalTitle.textContent = title;
        modalMessage.textContent = message;

        modal.className = 'modal';
        
        if (type === 'success') {
            modal.classList.add('success');
        } else if (type === 'danger') {
            modal.classList.add('danger');
        } else {
            modal.classList.add('info');
        }

        newCancelBtn.style.display = 'none';
        newConfirmBtn.textContent = 'OK';

        overlay.classList.add('show');

        const handleConfirm = () => {
            overlay.classList.remove('show');
            newCancelBtn.style.display = 'block';
            newConfirmBtn.textContent = 'Confirm';
            resolve(true);
        };

        const handleOverlayClick = (e) => {
            if (e.target === overlay) {
                handleConfirm();
            }
        };

        newConfirmBtn.addEventListener('click', handleConfirm, { once: true });
        overlay.addEventListener('click', handleOverlayClick, { once: true });
    });
}

// ============================================
// FORM SUBMISSION - FIXED VERSION
// ============================================
const expenseForm = document.getElementById('expenseForm');

if (expenseForm) {
    expenseForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Validate all fields
        const isAmountValid = validateAmount();
        const isCategoryValid = validateCategory();
        const isDateValid = validateDate();
        const isDescriptionValid = validateDescription();

        if (!isAmountValid || !isCategoryValid || !isDateValid || !isDescriptionValid) {
            console.log('❌ Form validation failed');
            return;
        }

        // Get form values
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value;
        const day = document.getElementById('dateDay').value;
        const month = document.getElementById('dateMonth').value;
        const year = document.getElementById('dateYear').value;
        const description = document.getElementById('description').value.trim();

        // Construct date in YYYY-MM-DD format
        const dateString = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

        const formData = {
            user_id: parseInt(userId),
            amount: amount,
            category: category,
            date: dateString,
            description: description || ''
        };

        console.log('📤 Submitting form data:', formData);

        try {
            const editingId = sessionStorage.getItem('editingExpenseId');
            
            if (editingId) {
                // UPDATE existing expense
                console.log('✏️ Updating expense:', editingId);
                
                const response = await fetch(`${API_BASE_URL}/expenses/${editingId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                if (response.ok) {
                    console.log('✅ Expense updated successfully');
                    
                    const successMsg = document.getElementById('successMessage');
                    if (successMsg) {
                        successMsg.textContent = '✅ Expense updated successfully!';
                        successMsg.classList.add('show');
                        setTimeout(() => successMsg.classList.remove('show'), 3000);
                    }

                    // Reset editing state
                    sessionStorage.removeItem('editingExpenseId');
                    const submitBtn = expenseForm.querySelector('.btn:not(.btn-danger)');
                    if (submitBtn) {
                        submitBtn.textContent = 'Add Expense';
                        submitBtn.style.background = '';
                    }

                    expenseForm.reset();
                    const charCount = document.getElementById('charCount');
                    if (charCount) {
                        charCount.textContent = '0/200 characters';
                        charCount.style.color = '#888';
                    }

                    // Reset date dropdowns to today
                    const today = new Date();
                    document.getElementById('dateDay').value = today.getDate();
                    document.getElementById('dateMonth').value = today.getMonth() + 1;
                    document.getElementById('dateYear').value = today.getFullYear();

                    await loadSummary();
                } else {
                    const errorData = await response.json();
                    console.error('❌ Error updating expense:', errorData);
                    await showAlert('Error', 'Error updating expense. Please try again.', 'danger');
                }
            } else {
                // CREATE new expense
                console.log('➕ Creating new expense');
                
                const response = await fetch(`${API_BASE_URL}/expenses`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                if (response.ok) {
                    console.log('✅ Expense added successfully');
                    
                    const successMsg = document.getElementById('successMessage');
                    if (successMsg) {
                        successMsg.textContent = '✅ Expense added successfully!';
                        successMsg.classList.add('show');
                        setTimeout(() => successMsg.classList.remove('show'), 3000);
                    }

                    expenseForm.reset();
                    const charCount = document.getElementById('charCount');
                    if (charCount) {
                        charCount.textContent = '0/200 characters';
                        charCount.style.color = '#888';
                    }

                    // Reset date dropdowns to today
                    const today = new Date();
                    document.getElementById('dateDay').value = today.getDate();
                    document.getElementById('dateMonth').value = today.getMonth() + 1;
                    document.getElementById('dateYear').value = today.getFullYear();

                    await loadSummary();
                } else {
                    const errorData = await response.json();
                    console.error('❌ Error adding expense:', errorData);
                    await showAlert('Error', 'Error adding expense. Please try again.', 'danger');
                }
            }
        } catch (error) {
            console.error('❌ Network error:', error);
            await showAlert('Connection Error', 'Unable to connect to the server. Please ensure the backend is running on http://localhost:8000', 'danger');
        }
    });
} else {
    console.error('❌ Expense form not found');
}
// ============================================
// RESET BUTTON
// ============================================
const resetBtn = document.getElementById('resetBtn');
if (resetBtn) {
    resetBtn.addEventListener('click', async () => {
        const confirmed = await showModal(
            'Delete All Expenses?',
            'Are you sure you want to delete ALL your expenses? This action cannot be undone!',
            'danger'
        );
        
        if (!confirmed) {
            return;
        }

        console.log('🗑️ Resetting all expenses...');

        try {
            const response = await fetch(`${API_BASE_URL}/expenses/reset/${userId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                console.log('✅ All expenses deleted');
                
                if (expenseForm) expenseForm.reset();
                if (charCount) {
                    charCount.textContent = '0/200 characters';
                    charCount.style.color = '#888';
                }
                
                await loadSummary();
            } else {
                console.error('❌ Error resetting expenses');
                await showAlert('Error', 'Error resetting data. Please try again.', 'danger');
            }
        } catch (error) {
            console.error('❌ Network error:', error);
            await showAlert('Connection Error', 'Unable to connect to the server.', 'danger');
        }
    });
}

// ============================================
// CATEGORY EMOJI MAPPING
// ============================================
const categoryEmojis = {
    'Food': '🍔',
    'Travel': '✈️',
    'Rent': '🏠',
    'Bills': '💡',
    'Entertainment': '🎬',
    'Healthcare': '⚕️',
    'Shopping': '🛍️',
    'Education': '📚',
    'Other': '📌'
};

// ============================================
// UPDATE STATS CARDS
// ============================================
async function updateStatsCards() {
    console.log('📊 Updating stats cards...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/summary/${userId}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('✅ Summary data received:', data);
        
        const total = data.total || 0;
        const categories = data.categories || {};
        
        // Get expenses for this month and last month
        const expensesResponse = await fetch(`${API_BASE_URL}/expenses/${userId}`);
        if (!expensesResponse.ok) {
            throw new Error(`HTTP error! status: ${expensesResponse.status}`);
        }
        
        const expenses = await expensesResponse.json();
        console.log('✅ Expenses data received:', expenses.length, 'expenses');
        
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
        const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
        
        // Calculate current month spending
        const currentMonthExpenses = expenses.filter(exp => {
            const expDate = new Date(exp.date);
            return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
        });
        const currentMonthTotal = currentMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        // Calculate last month spending
        const lastMonthExpenses = expenses.filter(exp => {
            const expDate = new Date(exp.date);
            return expDate.getMonth() === lastMonth && expDate.getFullYear() === lastMonthYear;
        });
        const lastMonthTotal = lastMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        // Calculate percentage change
        let percentageChange = 0;
        let trendDirection = 'neutral';
        let trendText = 'No change from last month';
        
        if (lastMonthTotal > 0) {
            percentageChange = ((currentMonthTotal - lastMonthTotal) / lastMonthTotal) * 100;
            
            if (percentageChange > 0) {
                trendDirection = 'negative';
                trendText = `↑ ${Math.abs(percentageChange).toFixed(1)}% from last month`;
            } else if (percentageChange < 0) {
                trendDirection = 'positive';
                trendText = `↓ ${Math.abs(percentageChange).toFixed(1)}% from last month`;
            } else {
                trendText = 'Same as last month';
            }
        } else if (currentMonthTotal > 0) {
            trendDirection = 'negative';
            trendText = 'First month with expenses';
        }
        
        // Update Total Spent with dynamic trend
        const statTotalSpent = document.getElementById('statTotalSpent');
        if (statTotalSpent) {
            statTotalSpent.textContent = `₹${total.toFixed(2)}`;
        }
        
        const totalTrendSpan = document.querySelector('.stat-box:nth-child(1) .stat-trend');
        if (totalTrendSpan) {
            totalTrendSpan.textContent = trendText;
            totalTrendSpan.className = `stat-trend ${trendDirection}`;
        }
        
        // Budget Left with percentage remaining
        const budgetLeft = userBudget - total;
        const budgetPercentage = ((budgetLeft / userBudget) * 100).toFixed(1);
        
        const statBudgetLeft = document.getElementById('statBudgetLeft');
        if (statBudgetLeft) {
            statBudgetLeft.textContent = `₹${budgetLeft.toFixed(2)}`;
        }
        
        const budgetTrendSpan = document.querySelector('.stat-box:nth-child(2) .stat-trend');
        if (budgetTrendSpan) {
            let budgetTrendClass = 'positive';
            if (budgetPercentage < 20) {
                budgetTrendClass = 'negative';
            } else if (budgetPercentage < 50) {
                budgetTrendClass = 'neutral';
            }
            budgetTrendSpan.textContent = `${budgetPercentage}% remaining`;
            budgetTrendSpan.className = `stat-trend ${budgetTrendClass}`;
        }
        
        // Transactions count
        const transactionCount = expenses ? expenses.length : 0;
        const statTransactions = document.getElementById('statTransactions');
        if (statTransactions) {
            statTransactions.textContent = transactionCount;
        }
        
        const transactionsTrendSpan = document.querySelector('.stat-box:nth-child(3) .stat-trend');
        if (transactionsTrendSpan) {
            transactionsTrendSpan.textContent = `${currentMonthExpenses.length} this month`;
        }
        
        // Top Category
        const statTopCategory = document.getElementById('statTopCategory');
        const statTopAmount = document.getElementById('statTopAmount');
        
        if (Object.keys(categories).length > 0) {
            const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
            const topCategoryPercentage = ((topCategory[1] / total) * 100).toFixed(1);
            
            if (statTopCategory) statTopCategory.textContent = topCategory[0];
            if (statTopAmount) statTopAmount.textContent = `₹${topCategory[1].toFixed(2)} (${topCategoryPercentage}%)`;
        } else {
            if (statTopCategory) statTopCategory.textContent = '-';
            if (statTopAmount) statTopAmount.textContent = '₹0';
        }
        
        console.log('✅ Stats cards updated successfully');
    } catch (error) {
        console.error('❌ Error updating stats:', error);
    }
}

// ============================================
// LOAD TRANSACTIONS
// ============================================
async function loadTransactions(filter = 'all') {
    console.log('📋 Loading transactions with filter:', filter);
    
    try {
        const response = await fetch(`${API_BASE_URL}/expenses/${userId}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const expenses = await response.json();
        console.log('✅ Transactions loaded:', expenses.length, 'expenses');
        
        const transactionsList = document.getElementById('transactionsList');
        if (!transactionsList) {
            console.error('❌ transactionsList element not found');
            return;
        }
        
        if (!expenses || expenses.length === 0) {
            transactionsList.innerHTML = `
                <div class="empty-transactions">
                    <div class="empty-icon">🔭</div>
                    <p>No transactions yet</p>
                    <span>Start adding expenses to see them here</span>
                </div>
            `;
            return;
        }
        
        // Filter expenses based on selected filter
        let filteredExpenses = expenses;
        const now = new Date();
        
        if (filter === 'week') {
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            filteredExpenses = expenses.filter(exp => new Date(exp.date) >= weekAgo);
        } else if (filter === 'month') {
            const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
            filteredExpenses = expenses.filter(exp => new Date(exp.date) >= monthAgo);
        }
        
        // Sort by date (newest first)
        filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        // Take only the most recent 10 transactions
        filteredExpenses = filteredExpenses.slice(0, 10);
        
        // Generate HTML
        const transactionsHTML = filteredExpenses.map(expense => {
            const emoji = categoryEmojis[expense.category] || '📌';
            const date = new Date(expense.date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short'
            });
            
            return `
                <div class="transaction-item">
                    <div class="transaction-left">
                        <div class="transaction-icon">${emoji}</div>
                        <div class="transaction-details">
                            <h4>${expense.description || expense.category}</h4>
                            <div class="transaction-meta">
                                <span class="transaction-category">${expense.category}</span>
                                <span>${date}</span>
                            </div>
                        </div>
                    </div>
                    <div class="transaction-right">
                        <div class="transaction-amount">₹${expense.amount.toFixed(2)}</div>
                        <button class="btn-edit-transaction" onclick="editExpense(${expense.id})" title="Edit expense">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-delete-transaction" onclick="deleteExpense(${expense.id})" title="Delete expense">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                <line x1="10" y1="11" x2="10" y2="17"></line>
                                <line x1="14" y1="11" x2="14" y2="17"></line>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        transactionsList.innerHTML = transactionsHTML;
        console.log('✅ Transactions displayed successfully');
        
    } catch (error) {
        console.error('❌ Error loading transactions:', error);
        const transactionsList = document.getElementById('transactionsList');
        if (transactionsList) {
            transactionsList.innerHTML = `
                <div class="empty-transactions">
                    <div class="empty-icon">⚠️</div>
                    <p>Error loading transactions</p>
                    <span>Please check console for details</span>
                </div>
            `;
        }
    }
}

// ============================================
// FILTER TRANSACTIONS
// ============================================
function filterTransactions(filter) {
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Load filtered transactions
    loadTransactions(filter);
}

// ============================================
// LOAD SUMMARY
// ============================================
async function loadSummary() {
    console.log('📊 Loading summary...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/summary/${userId}`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('✅ Summary loaded:', data);

        if (data.categories && Object.keys(data.categories).length > 0) {
            initChart(data.categories);
        } else {
            initChart({});
        }

        const total = data.total || 0;
        const totalSpentElement = document.getElementById('totalSpent');
        const budgetLeftElement = document.getElementById('budgetLeft');
        
        if (totalSpentElement) {
            totalSpentElement.textContent = `₹${total.toFixed(2)}`;
        }
        if (budgetLeftElement) {
            budgetLeftElement.textContent = `₹${(userBudget - total).toFixed(2)}`;
        }

        const alertElement = document.getElementById('budgetAlert');
        const warningElement = document.getElementById('budgetWarning');

        if (alertElement && warningElement) {
            const budgetLeft = userBudget - total;
            const budgetPercentage = ((budgetLeft / userBudget) * 100);
    
            // Critical: Over budget (100%+)
            if (total > userBudget) {
                alertElement.classList.add('show');
                warningElement.classList.remove('show');
            }
            // Warning: 10% or less remaining (90%+)
            else if (budgetPercentage <= 10) {
                alertElement.classList.remove('show');
                warningElement.classList.add('show');
        
                // Update warning message with remaining amount
                const warningText = warningElement.querySelector('span:last-child');
                if (warningText) {
                    warningText.textContent = `Warning: Only ₹${budgetLeft.toFixed(2)} left (${budgetPercentage.toFixed(1)}% of budget remaining)!`;
                }
            }
            // Safe: More than 10% remaining
            else {
                alertElement.classList.remove('show');
                warningElement.classList.remove('show');
            }
        }
        
        // Update stats cards and transactions
        await updateStatsCards();
        await loadTransactions();
        
        console.log('✅ Summary loaded successfully');
    } catch (error) {
        console.error('❌ Error loading summary:', error);
        console.error('Error details:', error.message);
        initChart({});
        
        // Show error in console but continue
        await showAlert('Data Loading Issue', 
            'There was an issue loading your data. Please check:\n' +
            '1. Backend is running on http://localhost:8000\n' +
            '2. Check browser console for details\n' +
            '3. Verify your network connection', 
            'danger');
    }
}

// ============================================
// DELETE EXPENSE FUNCTIONALITY
// ============================================
async function deleteExpense(expenseId) {
    const confirmed = await showModal(
        'Delete Expense',
        'Are you sure you want to delete this expense? This action cannot be undone.',
        'danger'
    );
    
    if (!confirmed) {
        return;
    }
    
    console.log('🗑️ Deleting expense:', expenseId);
    
    try {
        const response = await fetch(`${API_BASE_URL}/expenses/${expenseId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            console.log('✅ Expense deleted successfully');
            await loadSummary(); // Reload all data
        } else {
            console.error('❌ Failed to delete expense');
            await showAlert('Error', 'Failed to delete expense. Please try again.', 'danger');
        }
    } catch (error) {
        console.error('❌ Error deleting expense:', error);
        await showAlert('Connection Error', 'Unable to connect to the server.', 'danger');
    }
}

// Make deleteExpense available globally
window.deleteExpense = deleteExpense;

// ============================================
// EDIT EXPENSE FUNCTIONALITY
// ============================================
async function editExpense(expenseId) {
    console.log('📝 Editing expense:', expenseId);
    
    try {
        // Fetch the expense details
        const response = await fetch(`${API_BASE_URL}/expenses/${userId}`);
        const expenses = await response.json();
        const expense = expenses.find(exp => exp.id === expenseId);
        
        if (!expense) {
            await showAlert('Error', 'Expense not found.', 'danger');
            return;
        }
        
        // Fill form with expense data
        const amountInput = document.getElementById('amount');
        const categoryInput = document.getElementById('category');
        const daySelect = document.getElementById('dateDay');
        const monthSelect = document.getElementById('dateMonth');
        const yearSelect = document.getElementById('dateYear');
        const descriptionInput = document.getElementById('description');
        const charCount = document.getElementById('charCount');
        
        if (amountInput) amountInput.value = expense.amount;
        if (categoryInput) categoryInput.value = expense.category;
        
        // Parse date
        const expenseDate = new Date(expense.date);
        if (daySelect) daySelect.value = expenseDate.getDate();
        if (monthSelect) monthSelect.value = expenseDate.getMonth() + 1;
        if (yearSelect) yearSelect.value = expenseDate.getFullYear();
        
        if (descriptionInput) descriptionInput.value = expense.description || '';
        if (charCount && expense.description) {
            charCount.textContent = `${expense.description.length}/200 characters`;
        }
        
        // Scroll to form
        document.getElementById('expenseForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Store the expense ID for updating
        sessionStorage.setItem('editingExpenseId', expenseId);
        
        // Change button text
        const submitBtn = document.querySelector('#expenseForm .btn:not(.btn-danger)');
        if (submitBtn) {
            submitBtn.textContent = 'Update Expense';
            submitBtn.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        }
        
    } catch (error) {
        console.error('❌ Error loading expense:', error);
        await showAlert('Error', 'Failed to load expense details.', 'danger');
    }
}

// Make editExpense available globally
window.editExpense = editExpense;

// ============================================
// UPDATE BUDGET FUNCTIONALITY
// ============================================
const editBudgetBtn = document.getElementById('editBudgetBtn');
if (editBudgetBtn) {
    editBudgetBtn.addEventListener('click', () => {
        const budgetModal = document.getElementById('budgetModalOverlay');
        const currentBudgetDisplay = document.getElementById('currentBudgetDisplay');
        const newBudgetInput = document.getElementById('newBudget');
        
        if (!budgetModal || !currentBudgetDisplay || !newBudgetInput) {
            console.error('❌ Budget modal elements not found');
            return;
        }
        
        // Display current budget
        currentBudgetDisplay.textContent = userBudget.toFixed(2);
        newBudgetInput.value = '';
        
        // Show modal
        budgetModal.classList.add('show');
        newBudgetInput.focus();
    });
}

// Budget Modal Cancel
const budgetModalCancel = document.getElementById('budgetModalCancel');
if (budgetModalCancel) {
    budgetModalCancel.addEventListener('click', () => {
        const budgetModal = document.getElementById('budgetModalOverlay');
        const budgetError = document.getElementById('budgetUpdateError');
        if (budgetModal) budgetModal.classList.remove('show');
        if (budgetError) budgetError.classList.remove('show');
    });
}

// Budget Modal Confirm
const budgetModalConfirm = document.getElementById('budgetModalConfirm');
if (budgetModalConfirm) {
    budgetModalConfirm.addEventListener('click', async () => {
        const newBudgetInput = document.getElementById('newBudget');
        const errorMsg = document.getElementById('budgetUpdateError');
        
        if (!newBudgetInput || !errorMsg) return;
        
        const newBudget = parseFloat(newBudgetInput.value);
        
        // Validate
        if (!newBudget || newBudget < 1000) {
            errorMsg.classList.add('show');
            return;
        }
        
        errorMsg.classList.remove('show');
        
        try {
            const response = await fetch(`${API_BASE_URL}/users/${userId}/budget`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ budget: newBudget })
            });

            if (response.ok) {
                // Update session storage
                sessionStorage.setItem('userBudget', newBudget);
                
                // Close modal
                const budgetModal = document.getElementById('budgetModalOverlay');
                if (budgetModal) budgetModal.classList.remove('show');
                
                // Reload page to update budget everywhere
                window.location.reload();
            } else {
                await showAlert('Error', 'Failed to update budget. Please try again.', 'danger');
            }
        } catch (error) {
            console.error('Error updating budget:', error);
            await showAlert('Connection Error', 'Unable to connect to the server.', 'danger');
        }
    });
}

// Close budget modal when clicking outside
const budgetModalOverlay = document.getElementById('budgetModalOverlay');
if (budgetModalOverlay) {
    budgetModalOverlay.addEventListener('click', (e) => {
        if (e.target.id === 'budgetModalOverlay') {
            budgetModalOverlay.classList.remove('show');
            const budgetError = document.getElementById('budgetUpdateError');
            if (budgetError) budgetError.classList.remove('show');
        }
    });
}

// ============================================
// INITIALIZE ON DOM READY
// ============================================
async function initializeApp() {
    console.log('🚀 Initializing application...');
    
    // Check API health first
    const apiHealthy = await checkAPIHealth();
    if (!apiHealthy) {
        await showAlert(
            'Backend Connection Error',
            'Cannot connect to the backend server at http://localhost:8000\n\n' +
            'Please ensure:\n' +
            '1. Backend is running (python main.py)\n' +
            '2. Backend is on port 8000\n' +
            '3. No firewall is blocking the connection',
            'danger'
        );
        return;
    }
    
    // Initialize theme
    initTheme();
    
    // Add theme toggle event listener
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
        console.log('✅ Theme toggle initialized');
    } else {
        console.error('❌ Theme toggle button not found');
    }
    
    // Load initial data
    await loadSummary();
    
    console.log('✅ Application initialized successfully');
}

// Run initialization
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}