import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
  paidBy: { type: String, required: true }, // the person's name, for example "Aman"
  date: { type: Date, default: Date.now },
});

export default mongoose.model('Expense', expenseSchema);
