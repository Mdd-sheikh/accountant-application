import express from 'express'
import auth from '../middleware/auth.js'
import { createExpense, getExpenses, updateExpense, deleteExpense } from '../controller/expense.js'

const expenseRouter = express.Router()

expenseRouter.post("/create", auth, createExpense);
expenseRouter.get("/get", auth, getExpenses);
expenseRouter.put("/update/:id", auth, updateExpense);
expenseRouter.delete("/delete/:id", auth, deleteExpense);

export default expenseRouter;
