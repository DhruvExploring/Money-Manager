// Represents a single transaction entry
class Transaction {
    constructor(id, amount, date, category, subCategory, description) {
        this.id = id;                 // Unique ID for the transaction
        this.amount = amount;         // Money amount
        this.date = date;             // Date of the transaction (YYYY-MM-DD)
        this.category = category;     // Either "Income" or "Expense"
        this.subCategory = subCategory; // More specific type (e.g. Food, Salary)
        this.description = description; // Optional note
    }
}

// Handles localStorage data
class DataManager {
    static getTransactions() {
        try {
            const transactions = localStorage.getItem('transactions');
            return transactions ? JSON.parse(transactions) : [];
        } catch (e) {
            console.error('Error retrieving transactions from localStorage', e);
            return [];
        }
    }

    static saveTransactions(transactions) {
        try {
            localStorage.setItem('transactions', JSON.stringify(transactions));
        } catch (e) {
            console.error('Error saving transactions to localStorage', e);
        }
    }
}

// Handles updating the DOM and forms
class UIController {
    constructor() {
        // Cache DOM references so we don’t keep calling document.getElementById
        this.totalIncomeEl = document.getElementById('total-income');
        this.totalExpensesEl = document.getElementById('total-expenses');
        this.netBalanceEl = document.getElementById('net-balance');
        this.transactionListEl = document.getElementById('transaction-list');
        this.modalEl = document.getElementById('transaction-form-modal');
        this.formTitleEl = document.getElementById('form-title');
        this.submitBtnEl = document.getElementById('submit-btn');

        // Error placeholders
        this.amountErrorEl = document.getElementById('amount-error');
        this.dateErrorEl = document.getElementById('date-error');
        this.categoryErrorEl = document.getElementById('category-error');
        this.subCategoryErrorEl = document.getElementById('sub-category-error');

        // Inputs
        this.categoryRadioEls = document.querySelectorAll('input[name="category"]');
        this.subCategorySelectEl = document.getElementById('sub-category');
    }

    // Updates the totals (income, expenses, balance) at the top
    renderSummary(income, expenses, balance) {
        this.totalIncomeEl.textContent = `₹${income.toFixed(2)}`;
        this.totalExpensesEl.textContent = `₹${expenses.toFixed(2)}`;
        this.netBalanceEl.textContent = `₹${balance.toFixed(2)}`;
    }

    // Renders all transactions into the table
    renderTransactions(transactions) {
        this.transactionListEl.innerHTML = '';

        if (transactions.length === 0) {
            this.transactionListEl.innerHTML =
                '<tr><td colspan="6" class="no-data">No transactions found.</td></tr>';
            return;
        }

        transactions.forEach(transaction => {
            const row = document.createElement('tr');
            const amountClass = transaction.category === 'Income' ? 'income-amount' : 'expense-amount';

            row.innerHTML = `
                <td data-label="Date">${transaction.date}</td>
                <td data-label="Category">${transaction.category}</td>
                <td data-label="Sub-Category">${transaction.subCategory}</td>
                <td data-label="Description">${transaction.description}</td>
                <td data-label="Amount" class="${amountClass}">₹${transaction.amount}</td>
                <td data-label="Actions" class="actions">
                    <button class="edit-btn" data-id="${transaction.id}">Edit</button>
                    <button class="delete-btn" data-id="${transaction.id}">Delete</button>
                </td>
            `;
            this.transactionListEl.appendChild(row);
        });
    }

    // Opens the form modal
    showForm(title, buttonText) {
        this.formTitleEl.textContent = title;
        this.submitBtnEl.textContent = buttonText;
        this.modalEl.style.display = 'flex';
    }

    // Closes the form modal
    hideForm() {
        this.modalEl.style.display = 'none';
    }

    // Pre-fills the form with an existing transaction (for editing)
    setFormValues(transaction) {
        document.getElementById('amount').value = transaction.amount;
        document.getElementById('date').value = transaction.date;
        document.querySelector(`input[name="category"][value="${transaction.category}"]`).checked = true;
        this.populateSubCategories(transaction.category);
        document.getElementById('sub-category').value = transaction.subCategory;
        document.getElementById('description').value = transaction.description;

        // Mark which transaction is being edited
        this.submitBtnEl.dataset.editId = transaction.id;
    }

    // Resets the form back to empty
    resetForm() {
        document.getElementById('transaction-form').reset();

        // Clear errors
        this.amountErrorEl.textContent = '';
        this.dateErrorEl.textContent = '';
        this.categoryErrorEl.textContent = '';
        this.subCategoryErrorEl.textContent = '';

        // Remove any "invalid" highlighting
        document.getElementById('amount').classList.remove('invalid');
        document.getElementById('date').classList.remove('invalid');
        document.getElementById('sub-category').classList.remove('invalid');

        // Reset subcategory dropdown
        this.subCategorySelectEl.innerHTML = '<option value="">Select sub-category</option>';

        // If we were editing, clear that state
        delete this.submitBtnEl.dataset.editId;
    }

    // Shows an error below the field
    displayError(field, message) {
        const errorElement = document.getElementById(`${field}-error`);
        const inputElement = document.getElementById(field);

        if (errorElement) errorElement.textContent = message;
        if (inputElement) inputElement.classList.add('invalid');
    }

    // Wipes out all error messages + red borders
    clearErrors() {
        document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
        document.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
    }
    
    // Loads subcategories depending on whether it's Income or Expense
    populateSubCategories(category) {
        const subCategories = category === 'Income'
            ? ['Salary', 'Allowances', 'Bonus', 'Petty Cash', 'Other']
            : ['Rent', 'Food', 'Shopping', 'Entertainment', 'Other'];
        
        this.subCategorySelectEl.innerHTML = '<option value="">Select sub-category</option>';
        subCategories.forEach(sub => {
            const option = document.createElement('option');
            option.value = sub;
            option.textContent = sub;
            this.subCategorySelectEl.appendChild(option);
        });
    }
}

// The main app
class App {
    constructor() {
        this.ui = new UIController();
        this.transactions = DataManager.getTransactions(); // Load existing data
        this.init();
    }

    init() {
        this.ui.renderTransactions(this.transactions);
        this.updateSummary();
        this.addEventListeners();
    }

    // Recalculates totals and updates the UI
    updateSummary() {
        const totalIncome = this.transactions
            .filter(t => t.category === 'Income')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalExpenses = this.transactions
            .filter(t => t.category === 'Expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const netBalance = totalIncome - totalExpenses;
        this.ui.renderSummary(totalIncome, totalExpenses, netBalance);
    }
    
    // Attach event listeners for buttons, form, etc.
    addEventListeners() {
        document.getElementById('add-transaction-btn').addEventListener('click', () => {
            this.ui.resetForm();
            this.ui.showForm('Add Transaction', 'Add Transaction');
        });
        
        document.querySelector('.close-btn').addEventListener('click', () => {
            this.ui.hideForm();
        });

        // Close modal when clicking outside
        window.addEventListener('click', (event) => {
            if (event.target === this.ui.modalEl) {
                this.ui.hideForm();
            }
        });

        // Handle form submission
        document.getElementById('transaction-form').addEventListener('submit', this.handleFormSubmit.bind(this));
        
        // Edit/Delete buttons inside the transaction table
        this.ui.transactionListEl.addEventListener('click', (event) => {
            if (event.target.classList.contains('edit-btn')) {
                const id = event.target.dataset.id;
                this.handleEdit(id);
            }
            if (event.target.classList.contains('delete-btn')) {
                const id = event.target.dataset.id;
                this.handleDelete(id);
            }
        });

        // Update subcategories when category changes
        this.ui.categoryRadioEls.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.ui.populateSubCategories(e.target.value);
            });
        });
    }
    
    // Handles add/edit form submission
    handleFormSubmit(event) {
        event.preventDefault();
        this.ui.clearErrors();
        
        const amount = parseFloat(document.getElementById('amount').value);
        const date = document.getElementById('date').value;
        const category = document.querySelector('input[name="category"]:checked')?.value;
        const subCategory = document.getElementById('sub-category').value;
        const description = document.getElementById('description').value;
        const editId = this.ui.submitBtnEl.dataset.editId;

        try {
            // Validation rules
            if (isNaN(amount) || amount <= 0) throw new Error('Amount must be a positive number.');
            if (!date || new Date(date) > new Date()) throw new Error('Date must be valid and not in the future.');
            if (!category) throw new Error('Please select a category.');
            if (!subCategory) throw new Error('Please select a sub-category.');

            if (editId) {
                this.updateTransaction(editId, amount, date, category, subCategory, description);
            } else {
                this.addTransaction(amount, date, category, subCategory, description);
            }
        } catch (error) {
            // Display relevant error message next to the field
            if (error.message.includes('Amount')) this.ui.displayError('amount', error.message);
            if (error.message.includes('Date')) this.ui.displayError('date', error.message);
            if (error.message.includes('category')) this.ui.displayError('category', error.message);
            if (error.message.includes('sub-category')) this.ui.displayError('sub-category', error.message);
        }
    }
    
    // Create new transaction
    addTransaction(amount, date, category, subCategory, description) {
        // Generate new ID (sequential)
        const newId = this.transactions.length ? Math.max(...this.transactions.map(t => t.id)) + 1 : 1;
        const newTransaction = new Transaction(newId, amount, date, category, subCategory, description);

        this.transactions.push(newTransaction);
        this.saveAndRefresh();
        this.ui.hideForm();
    }
    
    // Load transaction data into the form for editing
    handleEdit(id) {
        const transactionToEdit = this.transactions.find(t => t.id == id);
        if (transactionToEdit) {
            this.ui.setFormValues(transactionToEdit);
            this.ui.showForm('Edit Transaction', 'Save Changes');
        }
    }
    
    // Update an existing transaction
    updateTransaction(id, amount, date, category, subCategory, description) {
        const transactionIndex = this.transactions.findIndex(t => t.id == id);
        if (transactionIndex !== -1) {
            this.transactions[transactionIndex] = new Transaction(id, amount, date, category, subCategory, description);
            this.saveAndRefresh();
            this.ui.hideForm();
        }
    }
    
    // Remove a transaction after confirmation
    handleDelete(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id != id);
            this.saveAndRefresh();
        }
    }
    
    // Saves data and refreshes UI
    saveAndRefresh() {
        DataManager.saveTransactions(this.transactions);
        this.ui.renderTransactions(this.transactions);
        this.updateSummary();
    }
}

// Starting the app
new App();
