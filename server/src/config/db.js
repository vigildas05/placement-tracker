const mongoose = require('mongoose');

const connectDB = async (uri) => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
};

const disconnectDB = () => mongoose.disconnect();

module.exports = { connectDB, disconnectDB };
