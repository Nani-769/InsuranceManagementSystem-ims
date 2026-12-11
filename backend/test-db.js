// Run: npm run test-db   (checks only the MongoDB connection)
import mongoose from 'mongoose';
try {
  await mongoose.connect(process.env.MONGO_URI ?? process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log('Connected to database:', mongoose.connection.name);
} catch (e) { console.error('Failed:', e.message); process.exitCode = 1; }
await mongoose.disconnect();
