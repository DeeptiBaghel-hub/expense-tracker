let expenses = JSON.parse(localStorage.getItem("expenses")) || [];

function updateUI() {
    const list = document.getElementById("expense-list");
    const total = document.getElementById("total");

    list.innerHTML = "";
    let sum = 0;

    expenses.forEach((expense, index) => {
        sum += expense.amount;

        const li = document.createElement("li");
        li.innerHTML = `
            ${expense.category} - ₹${expense.amount}
            <button onclick="deleteExpense(${index})">Delete</button>
        `;
        list.appendChild(li);
    });

    total.textContent = sum;
    localStorage.setItem("expenses", JSON.stringify(expenses));
}

function addExpense() {
    const category = document.getElementById("category").value;
    const amount = parseFloat(document.getElementById("amount").value);

    if (category && amount) {
        expenses.push({ category, amount });
        updateUI();
        document.getElementById("category").value = "";
        document.getElementById("amount").value = "";
    }
}

function deleteExpense(index) {
    expenses.splice(index, 1);
    updateUI();
}

updateUI();