import mongoose from 'mongoose';

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb+srv://jananiasha57_db_user:EZody3s4cqX6XhzB@cluster0.j1oeftk.mongodb.net/giftora_ai';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    if (error.message.includes('querySrv ECONNREFUSED') && uri.startsWith('mongodb+srv://')) {
      try {
        const connectionUrl = new URL(uri);
        const credentials = connectionUrl.username && connectionUrl.password
          ? `${connectionUrl.username}:${connectionUrl.password}@`
          : '';
        const fallbackUri =
          `mongodb://${credentials}ac-kz0hqac-shard-00-02.j1oeftk.mongodb.net:27017/` +
          `giftora_ai?tls=true&directConnection=true&authSource=admin`;
        const conn = await mongoose.connect(fallbackUri);
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return;
      } catch (fallbackError) {
        console.error(`MongoDB connection error: ${fallbackError.message}`);
        process.exit(1);
      }
    } else {
      console.error(`MongoDB connection error: ${error.message}`);
      process.exit(1);
    }
  }
};
