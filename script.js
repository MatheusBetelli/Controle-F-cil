// State Management
let transactions = JSON.parse(localStorage.getItem('bolsoClaro_transactions')) || [];
let monthlyLimit = parseFloat(localStorage.getItem('bolsoClaro_limit')) || 0;
let currentTheme = localStorage.getItem('bolsoClaro_theme') || 'light';

// DOM Elements
const themeToggleBtn = document.getElementById('themeToggle');
const htmlEl = document.documentElement;

const totalBalanceEl = document.getElementById('totalBalance');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const totalTransactionsEl = document.getElementById('totalTransactions');
const topCategoryEl = document.getElementById('topCategory');

const limitForm = document.getElementById('limitForm');
const limitAmountInput = document.getElementById('limitAmount');
const limitTextEl = document.getElementById('limitText');
const limitProgressBar = document.getElementById('limitProgressBar');

const transactionForm = document.getElementById('transactionForm');
const descInput = document.getElementById('desc');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');

const searchDescInput = document.getElementById('searchDesc');
const filterMonthInput = document.getElementById('filterMonth');
const filterTypeInput = document.getElementById('filterType');
const filterCategoryInput = document.getElementById('filterCategory');

const transactionListEl = document.getElementById('transactionList');
const listCountEl = document.getElementById('listCount');
const listEmptyState = document.getElementById('listEmptyState');

const chartContainer = document.getElementById('chartContainer');
const chartEmptyState = document.getElementById('chartEmptyState');

const exportCsvBtn = document.getElementById('exportCsvBtn');
const clearDataBtn = document.getElementById('clearDataBtn');

// Initialization
function init() {
    // Apply theme
    setTheme(currentTheme);
    
    // Default Data if Empty
    if (transactions.length === 0 && !localStorage.getItem('bolsoClaro_initialized')) {
        populateDefaultData();
        localStorage.setItem('bolsoClaro_initialized', 'true');
    }

    // Setup Date Input max to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;

    // Populate Month Filters
    populateMonthFilter();
    
    // Set Limit Input Value
    if(monthlyLimit > 0) limitAmountInput.value = monthlyLimit;

    // Render everything
    updateUI();

    // Event Listeners
    setupEventListeners();
}

// Default Data
function populateDefaultData() {
    const today = new Date();
    const currentMonth = today.toISOString().split('T')[0].substring(0, 7);
    
    transactions = [
        { id: 1, desc: 'Salário', amount: 5000, type: 'receita', category: 'Trabalho', date: `${currentMonth}-05` },
        { id: 2, desc: 'Aluguel', amount: 1500, type: 'despesa', category: 'Moradia', date: `${currentMonth}-10` },
        { id: 3, desc: 'Supermercado', amount: 600, type: 'despesa', category: 'Alimentação', date: `${currentMonth}-12` },
        { id: 4, desc: 'Gasolina', amount: 200, type: 'despesa', category: 'Transporte', date: `${currentMonth}-15` },
        { id: 5, desc: 'Cinema', amount: 80, type: 'despesa', category: 'Lazer', date: `${currentMonth}-20` }
    ];
    monthlyLimit = 3000;
    saveData();
}

// Persist Data
function saveData() {
    localStorage.setItem('bolsoClaro_transactions', JSON.stringify(transactions));
    localStorage.setItem('bolsoClaro_limit', monthlyLimit.toString());
}

// Helpers
function formatCurrency(value) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
}

function generateId() {
    return Math.floor(Math.random() * 1000000000);
}

// Event Listeners
function setupEventListeners() {
    themeToggleBtn.addEventListener('click', () => {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        setTheme(currentTheme);
    });

    limitForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = parseFloat(limitAmountInput.value);
        if (val > 0) {
            monthlyLimit = val;
            saveData();
            updateUI();
            alert('Limite mensal atualizado com sucesso!');
        }
    });

    transactionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const desc = descInput.value.trim();
        const amount = parseFloat(amountInput.value);
        const type = typeInput.value;
        const category = categoryInput.value;
        const date = dateInput.value;

        if (!desc || isNaN(amount) || amount <= 0 || !date) {
            alert('Por favor, preencha todos os campos corretamente com valores válidos.');
            return;
        }

        const newTx = { id: generateId(), desc, amount, type, category, date };
        transactions.push(newTx);
        
        // Update month filters if new month added
        populateMonthFilter();
        
        // Select the month of the new transaction to view it
        const txMonth = date.substring(0, 7);
        filterMonthInput.value = txMonth;

        saveData();
        updateUI();
        
        // Reset form except date and type
        descInput.value = '';
        amountInput.value = '';
    });

    // Filters
    searchDescInput.addEventListener('input', updateUI);
    filterMonthInput.addEventListener('change', updateUI);
    filterTypeInput.addEventListener('change', updateUI);
    filterCategoryInput.addEventListener('change', updateUI);

    // Extras
    clearDataBtn.addEventListener('click', () => {
        if(confirm('Tem certeza que deseja apagar todos os dados? Esta ação não pode ser desfeita.')) {
            transactions = [];
            monthlyLimit = 0;
            saveData();
            limitAmountInput.value = '';
            populateMonthFilter();
            updateUI();
        }
    });

    exportCsvBtn.addEventListener('click', exportToCSV);
}

function setTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    localStorage.setItem('bolsoClaro_theme', theme);
}

function populateMonthFilter() {
    const months = new Set();
    transactions.forEach(t => months.add(t.date.substring(0, 7))); // YYYY-MM
    
    // Add current month if not exists
    const currentMonth = new Date().toISOString().split('T')[0].substring(0, 7);
    months.add(currentMonth);

    const sortedMonths = Array.from(months).sort().reverse();
    
    const currentVal = filterMonthInput.value;
    filterMonthInput.innerHTML = '<option value="todos">Todos os meses</option>';
    
    sortedMonths.forEach(m => {
        const [year, month] = m.split('-');
        const option = document.createElement('option');
        option.value = m;
        option.textContent = `${month}/${year}`;
        filterMonthInput.appendChild(option);
    });

    if(sortedMonths.includes(currentVal)) {
        filterMonthInput.value = currentVal;
    } else {
        filterMonthInput.value = currentMonth;
    }
}

// Render UI
function updateUI() {
    const filteredTransactions = getFilteredTransactions();
    const currentMonthTransactions = getTransactionsByMonth(filterMonthInput.value);

    renderDashboard(currentMonthTransactions);
    renderList(filteredTransactions);
    renderChart(currentMonthTransactions);
    updateLimitProgress(currentMonthTransactions);
}

function getFilteredTransactions() {
    const search = searchDescInput.value.toLowerCase();
    const month = filterMonthInput.value;
    const type = filterTypeInput.value;
    const category = filterCategoryInput.value;

    return transactions.filter(t => {
        const matchSearch = t.desc.toLowerCase().includes(search);
        const matchMonth = month === 'todos' ? true : t.date.startsWith(month);
        const matchType = type === 'todos' ? true : t.type === type;
        const matchCategory = category === 'todas' ? true : t.category === category;
        return matchSearch && matchMonth && matchType && matchCategory;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function getTransactionsByMonth(month) {
    if (month === 'todos') return transactions;
    return transactions.filter(t => t.date.startsWith(month));
}

function renderDashboard(txs) {
    let income = 0;
    let expense = 0;
    const categories = {};

    txs.forEach(t => {
        if (t.type === 'receita') {
            income += t.amount;
        } else {
            expense += t.amount;
            categories[t.category] = (categories[t.category] || 0) + t.amount;
        }
    });

    const balance = income - expense;
    
    let topCat = '-';
    let maxCatVal = 0;
    for (const [cat, val] of Object.entries(categories)) {
        if (val > maxCatVal) {
            maxCatVal = val;
            topCat = cat;
        }
    }

    totalBalanceEl.textContent = formatCurrency(balance);
    totalBalanceEl.className = `amount ${balance >= 0 ? 'success' : 'danger'}`;
    
    totalIncomeEl.textContent = formatCurrency(income);
    totalExpenseEl.textContent = formatCurrency(expense);
    totalTransactionsEl.textContent = txs.length;
    topCategoryEl.textContent = topCat;
}

function updateLimitProgress(txs) {
    if (monthlyLimit <= 0) {
        limitTextEl.textContent = 'Não definido';
        limitProgressBar.style.width = '0%';
        limitProgressBar.style.backgroundColor = 'var(--text-muted)';
        return;
    }

    let expense = txs.filter(t => t.type === 'despesa').reduce((acc, t) => acc + t.amount, 0);
    let percentage = (expense / monthlyLimit) * 100;
    let displayPercent = Math.min(percentage, 100).toFixed(1);

    limitTextEl.textContent = `${formatCurrency(expense)} / ${formatCurrency(monthlyLimit)} (${displayPercent}%)`;
    
    let w = Math.min(percentage, 100);
    limitProgressBar.style.width = `${w}%`;

    if (percentage > 100) {
        limitProgressBar.style.backgroundColor = 'var(--danger)';
    } else if (percentage >= 80) {
        limitProgressBar.style.backgroundColor = 'var(--warning)';
    } else {
        limitProgressBar.style.backgroundColor = 'var(--success)';
    }
}

function renderList(txs) {
    transactionListEl.innerHTML = '';
    listCountEl.textContent = `${txs.length} transações`;

    if (txs.length === 0) {
        transactionListEl.parentElement.classList.add('hidden');
        listEmptyState.classList.remove('hidden');
        return;
    }

    transactionListEl.parentElement.classList.remove('hidden');
    listEmptyState.classList.add('hidden');

    txs.forEach(t => {
        const tr = document.createElement('tr');
        
        const formattedAmount = formatCurrency(t.amount);
        const amountClass = t.type === 'receita' ? 'val-receita' : 'val-despesa';
        const sign = t.type === 'receita' ? '+' : '-';

        tr.innerHTML = `
            <td>${t.desc}</td>
            <td><span class="cat-badge">${t.category}</span></td>
            <td>${formatDate(t.date)}</td>
            <td class="${amountClass}">${sign} ${formattedAmount}</td>
            <td>
                <button class="btn btn-danger btn-small" onclick="deleteTransaction(${t.id})">Excluir</button>
            </td>
        `;
        transactionListEl.appendChild(tr);
    });
}

// Global scope for onclick
window.deleteTransaction = function(id) {
    if(confirm('Deseja excluir esta transação?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveData();
        populateMonthFilter();
        updateUI();
    }
};

function renderChart(txs) {
    chartContainer.innerHTML = '';
    const expenses = txs.filter(t => t.type === 'despesa');
    
    if (expenses.length === 0) {
        chartContainer.classList.add('hidden');
        chartEmptyState.classList.remove('hidden');
        return;
    }

    chartContainer.classList.remove('hidden');
    chartEmptyState.classList.add('hidden');

    const catTotals = {};
    let maxTotal = 0;

    expenses.forEach(t => {
        catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
    });

    for (const val of Object.values(catTotals)) {
        if (val > maxTotal) maxTotal = val;
    }

    // Build bars
    for (const [cat, val] of Object.entries(catTotals)) {
        const percentage = (val / maxTotal) * 100;
        
        const wrapper = document.createElement('div');
        wrapper.className = 'chart-bar-wrapper';
        wrapper.title = `${cat}: ${formatCurrency(val)}`;

        wrapper.innerHTML = `
            <div class="chart-value">${formatCurrency(val).split(',')[0]}</div>
            <div class="chart-bar" style="height: ${percentage}%;"></div>
            <div class="chart-label">${cat}</div>
        `;
        chartContainer.appendChild(wrapper);
    }
}

function exportToCSV() {
    if (transactions.length === 0) {
        alert('Não há transações para exportar.');
        return;
    }

    const headers = ['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor (R$)'];
    const rows = transactions.map(t => {
        return [
            formatDate(t.date),
            t.type,
            t.category,
            t.desc,
            t.amount.toFixed(2).replace('.', ',')
        ].join(';'); // Use semicolon for pt-BR Excel compat
    });

    const csvContent = [headers.join(';'), ...rows].join('\n');
    
    const blob = new Blob(["\uFEFF"+csvContent], { type: 'text/csv;charset=utf-8;' }); // BOM for Excel UTF-8
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `bolso_claro_export_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Run
init();
