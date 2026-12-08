
const STORAGE_KEY = "pennypilot-transactions-v1";
const THEME_KEY = "pennypilot-theme";

const form = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const errorBox = document.getElementById("error");
const transactionList = document.getElementById("transactionList");

let transactions = loadTransactions();

// Format amount in Indian Rupees
const formatMoney = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);
};

// Set today's date
const today = new Date();
dateInput.value = today.toLocaleDateString("en-CA");

// Load saved transactions
function loadTransactions() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        return [];
    }
}

// Save transactions
function saveTransactions() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transactions)
    );
}

// Validate form
function validateForm(description, amount, date) {

    if (description.trim() === "") {
        return "Please enter a description.";
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        return "Amount must be greater than zero.";
    }

    if (!date) {
        return "Please select a date.";
    }

    if (date > today.toLocaleDateString("en-CA")) {
        return "Future dates are not allowed.";
    }

    return "";
}

// Calculate income and expenses
function calculateTotals() {

    return transactions.reduce((totals, item) => {

        totals[item.type] += Number(item.amount);

        return totals;

    }, {
        income: 0,
        expense: 0
    });
}

// Update summary cards
function renderSummary() {

    const totals = calculateTotals();

    const balance = totals.income - totals.expense;

    document.getElementById("totalIncome").textContent =
        formatMoney(totals.income);

    document.getElementById("totalExpense").textContent =
        formatMoney(totals.expense);

    document.getElementById("balance").textContent =
        formatMoney(balance);

    document.getElementById("balanceMessage").textContent =
        balance < 0
            ? "You spent more than received"
            : balance === 0
            ? "All balanced out"
            : "You are doing well";

    renderChart();
}

// Display transactions
function renderTransactions() {

    const filter = document.getElementById("filterType").value;

    const filteredTransactions = transactions
        .filter(item => filter === "all" || item.type === filter)
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

    if (filteredTransactions.length === 0) {

        const message = transactions.length === 0
            ? ["✨ A fresh start!", "Your transactions will appear here."]
            : ["No transactions found.", "Try changing your filter."];

        transactionList.innerHTML = `
            <div class="empty-state">
                <h3>${message[0]}</h3>
                <p>${message[1]}</p>
            </div>
        `;

        return;
    }

    transactionList.innerHTML = filteredTransactions.map(item => {

        const isIncome = item.type === "income";

        const sign = isIncome ? "+" : "−";

        const safeDescription = escapeHTML(item.description);
        const safeCategory = escapeHTML(item.category);

        const formattedDate = new Date(
            item.date + "T00:00:00"
        ).toLocaleDateString("en-IN");

        return `
            <div class="transaction-item ${item.type}">

                <span class="transaction-symbol">
                    ${isIncome ? "↗" : "↘"}
                </span>

                <div>
                    <p class="transaction-name">
                        ${safeDescription}
                    </p>

                    <p class="transaction-meta">
                        ${safeCategory} · ${item.type}
                    </p>
                </div>

                <span class="transaction-date">
                    ${formattedDate}
                </span>

                <span class="transaction-amount">
                    ${sign}${formatMoney(Number(item.amount))}
                </span>

                <button
                    class="delete-button"
                    data-delete-id="${item.id}"
                    aria-label="Delete ${safeDescription}"
                    type="button">
                    ×
                </button>

            </div>
        `;

    }).join("");
}

// Prevent HTML injection in user-entered text
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Category-wise expense chart
function renderChart() {

    const categoryData = transactions
        .filter(item => item.type === "expense")
        .reduce((result, item) => {

            result[item.category] =
                (result[item.category] || 0) + Number(item.amount);

            return result;

        }, {});

    const categories = Object.entries(categoryData)
        .sort((a, b) => b[1] - a[1]);

    const total = categories.reduce(
        (sum, item) => sum + item[1], 0
    );

    document.getElementById("chartTotal").textContent =
        formatMoney(total);

    const chart = document.getElementById("categoryChart");

    if (categories.length === 0) {

        chart.innerHTML = `
            <p class="empty-chart">
                Add an expense to see your spending breakdown.
            </p>
        `;

        return;
    }

    chart.innerHTML = categories.map(([category, amount]) => {

        const percentage = (amount / total) * 100;

        return `
            <div class="category-row">

                <span>${escapeHTML(category)}</span>

                <div class="bar-track"
                    role="progressbar"
                    aria-valuenow="${percentage.toFixed(0)}"
                    aria-valuemin="0"
                    aria-valuemax="100">

                    <div class="bar-fill"
                        style="width:${percentage}%">
                    </div>

                </div>

                <span class="category-amount">
                    ${formatMoney(amount)}
                </span>

            </div>
        `;

    }).join("");
}

// Refresh complete application
function refreshApp() {

    saveTransactions();

    renderSummary();

    renderTransactions();
}

// Add transaction
form.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();

    const amount = Number(amountInput.value);

    const date = dateInput.value;

    const errorMessage = validateForm(
        description,
        amount,
        date
    );

    if (errorMessage) {

        errorBox.textContent = errorMessage;

        return;
    }

    const transaction = {
        id: Date.now(),
        description: description,
        amount: amount,
        type: typeInput.value,
        category: categoryInput.value,
        date: date
    };

    transactions.push(transaction);

    refreshApp();

    form.reset();

    dateInput.value = today.toLocaleDateString("en-CA");

    errorBox.textContent = "";

    descriptionInput.focus();

});

// Clear error while typing
form.addEventListener("input", function() {
    errorBox.textContent = "";
});

// Delete transaction
transactionList.addEventListener("click", function(event) {

    const button = event.target.closest("[data-delete-id]");

    if (!button) return;

    const id = Number(button.dataset.deleteId);

    transactions = transactions.filter(
        item => item.id !== id
    );

    refreshApp();

});

// Filter transactions
document.getElementById("filterType")
    .addEventListener("change", renderTransactions);

// Dark and light mode
document.getElementById("themeToggle")
    .addEventListener("click", function() {

        document.body.classList.toggle("dark");

        const isDark = document.body.classList.contains("dark");

        localStorage.setItem(
            THEME_KEY,
            isDark ? "dark" : "light"
        );

        this.textContent = isDark ? "☀ Light Mode" : "☾ Dark Mode";

    });

// Restore saved theme
function applySavedTheme() {

    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === "dark") {

        document.body.classList.add("dark");

        document.getElementById("themeToggle").textContent =
            "☀ Light Mode";
    }
}

// Export CSV
document.getElementById("exportBtn")
    .addEventListener("click", function() {

        if (transactions.length === 0) {
            errorBox.textContent =
                "Add a transaction before exporting.";
            return;
        }

        const headers = [
            "Description",
            "Amount",
            "Type",
            "Category",
            "Date"
        ];

        const rows = transactions.map(
            ({ description, amount, type, category, date }) => {

                return [
                    description,
                    amount,
                    type,
                    category,
                    date
                ].map(value =>
                    `"${String(value).replace(/"/g, '""')}"`
                ).join(",");

            }
        );

        const csv = [
            headers.join(","),
            ...rows
        ].join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "pennypilot-transactions.csv";

        link.click();

        URL.revokeObjectURL(url);

    });

// Initial application loading
applySavedTheme();
renderSummary();
renderTransactions();
