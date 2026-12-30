const mongoose = require('mongoose');

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  if (!global._mongooseConnPromise) {
    global._mongooseConnPromise = mongoose.connect(mongoUri).then((conn) => {
      console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    });
  }

  return global._mongooseConnPromise;
}

module.exports = connectDB;
