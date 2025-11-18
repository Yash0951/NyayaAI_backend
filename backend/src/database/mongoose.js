const mongoose = require('mongoose');
const { MONGO_URI } = require('../config/env');

async function connectMongo() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(MONGO_URI, {
    autoIndex: true,
  });
  console.log('MongoDB connected');
}

module.exports = { connectMongo };