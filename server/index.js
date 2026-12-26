import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import peopleRoutes from './routes/people.js';

const app = express();
app.use(cors());         // lets the React app call this server
app.use(express.json()); // lets us read req.body

app.use('/api/people', peopleRoutes);

await mongoose.connect(process.env.MONGO_URI);
console.log('Connected to MongoDB');

app.listen(5001, () => console.log('Server running on http://localhost:5001'));
