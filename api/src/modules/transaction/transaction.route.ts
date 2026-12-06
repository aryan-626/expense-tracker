import { Router } from "express";
import { validate } from "../../middleware/validation.middleware.js";
import { transactionSchema } from "./transaction.schema.js";
import { createTransaction, deleteTransaction, listTransactions, updateTransaction } from "./transaction.repository.js";

export const transactionRoutes = Router();

transactionRoutes.get("/", async (_, response, next) => {
  try {
    const transactions = await listTransactions();
    return response.status(201).json({ transactions: transactions });
  } catch (err) {
    next(err);
  }
});

transactionRoutes.post("/", validate(transactionSchema), async (request, response, next) => {
  try {
    const { amountMinor } = request.body;
    const transaction = await createTransaction(amountMinor);
    return response.status(201).json({transaction});
  } catch (err) {
    next(err);
  }
});

transactionRoutes.delete("/:id", async (request, response, next) => {
  try {
    const { id } = request.params;
    await deleteTransaction(id);
    return response.status(204).json();
  } catch (err) {
    next(err);
  }
});

transactionRoutes.patch("/:id", validate(transactionSchema), async (request, response, next) => {
  try {
    const { id } = request.params;
    const { amountMinor } = request.body;
    await updateTransaction(Array.isArray(id) ? id[0] : id, amountMinor);
    return response.json();
  } catch (err) {
    next(err);
  }
});
