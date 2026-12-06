import { useCallback, useEffect, useState } from "react";

type Transaction = { id: string; amountMinor: string; updated: boolean };

export default function App() {
  const [amountMinor, setAmountMinor] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const loadTransactions = useCallback(async () => {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/transactions`);
    const { transactions } = await res.json();
    setTransactions(
      transactions.map((transaction: { id: string; amountMinor: string }) => ({
        id: transaction.id,
        amountMinor: transaction.amountMinor,
        updated: false,
      })),
    );
  }, []);

  useEffect(() => {
    loadTransactions();
  }, []);

  const handleAdd = async () => {
    if (!amountMinor.trim()) return;

    const parsed = { amountMinor: amountMinor };

    const res = await fetch(`${import.meta.env.VITE_API_URL}/transactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsed),
    });

    if (!res.ok) {
      console.error("failed to add transaction");
      return;
    }

    const { transaction } = await res.json();

    setAmountMinor("");

    setTransactions((prev) => [...prev, transaction]);
  };

  const handleRemove = async (transaction: Transaction) => {
    const res = await fetch(`${import.meta.env.VITE_API_URL}/transactions/${transaction.id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      console.error("failed to delete transaction");
      return;
    }

    loadTransactions();
  };

  const handleUpdate = async (transaction: Transaction) => {
    const parsed = { amountMinor: transaction.amountMinor };

    const res = await fetch(`${import.meta.env.VITE_API_URL}/transactions/${transaction.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsed),
    });

    if (!res.ok) {
      console.error("failed to update transaction");
      return;
    }

    setTransactions((prev) => prev.map((item) => (item.id === transaction.id ? { ...item, updated: false } : item)));
  };

  const updateTransactionAmountLocal = (id: string, newAmountMinor: string) => {
    setTransactions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, amountMinor: newAmountMinor, updated: true } : item)),
    );
  };

  return (
    <>
      <input value={amountMinor} onChange={(e) => setAmountMinor(e.target.value)} />
      <button onClick={() => handleAdd()}>add</button>
      {transactions.map((transaction) => (
        <div key={transaction.id}>
          <input
            value={transaction.amountMinor}
            onChange={(e) => updateTransactionAmountLocal(transaction.id, e.target.value)}
          />
          <button disabled={!transaction.updated} onClick={() => handleUpdate(transaction)}>
            update
          </button>
          <button onClick={() => handleRemove(transaction)}>remove</button>
        </div>
      ))}
    </>
  );
}
