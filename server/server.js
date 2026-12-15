const env = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const app = require('./src/app');

const start = async () => {
  try {
    await connectDB(env.MONGO_URI);
    console.log('MongoDB connected');
    app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT} (${env.NODE_ENV})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();
