
interface Settlement {
    from: string; // The person who owes money
    to: string;   // The person who is owed money
    amount: number;
}

interface UserExpense {
    userId: string;
    userName: string;
    amount: number; // Total amount PAID by the user
}

export const calculateSettlements = (expenses: UserExpense[]): Settlement[] => {
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
    const userCount = expenses.length;

    if (userCount === 0) return [];

    const averageExpense = totalExpense / userCount;

    // Calculate balances: +ve means paid more (get back), -ve means paid less (owe)
    const balances = expenses.map(e => ({
        userId: e.userId,
        userName: e.userName,
        balance: e.amount - averageExpense,
    }));

    const debtors = balances.filter(b => b.balance < -0.01).sort((a, b) => a.balance - b.balance); // Ascending (most negative first)
    const creditors = balances.filter(b => b.balance > 0.01).sort((a, b) => b.balance - a.balance); // Descending (most positive first)

    const settlements: Settlement[] = [];

    let i = 0; // Index for debtors
    let j = 0; // Index for creditors

    while (i < debtors.length && j < creditors.length) {
        const debtor = debtors[i];
        const creditor = creditors[j];

        // The amount to settle is the minimum of what debtor owes and creditor is owed
        const debtAmount = Math.abs(debtor.balance);
        const creditAmount = creditor.balance;
        const settlementAmount = Math.min(debtAmount, creditAmount);

        if (settlementAmount > 0.005) { // Avoid tiny float errors
            settlements.push({
                from: debtor.userName,
                to: creditor.userName,
                amount: settlementAmount
            });
        }

        // Update balances
        debtor.balance += settlementAmount;
        creditor.balance -= settlementAmount;

        // Move indices if settled
        if (Math.abs(debtor.balance) < 0.01) i++;
        if (creditor.balance < 0.01) j++;
    }

    return settlements;
};
