import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import expenseRoutes from './routes/expenses.js';
import peopleRoutes from './routes/people.js';

const app = express();
app.use(cors());         // lets the React app call this server
app.use(express.json()); // lets us read req.body

app.use('/api/people', peopleRoutes);
app.use('/api/expenses', expenseRoutes);

// Any error thrown in a route ends up here, so the client always gets a clear JSON message.
// Express knows this is the error handler because it has four parameters.
app.use((error, req, res, next) => {
  if (error.name === 'CastError') return res.status(404).json({ error: 'Nothing exists with that id.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'The request body is not valid JSON.' });
  if (error.code === 11000) return res.status(400).json({ error: 'That person already exists.' });
  console.error(error);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is missing. Copy .env.example to .env and add your connection string.');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
console.log('Connected to MongoDB');

app.listen(5001, () => console.log('Server running on http://localhost:5001'));
