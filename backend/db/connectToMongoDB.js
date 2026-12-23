import mongoose from "mongoose";

const connectToMongoDB = async () => {
  const mongoUri = process.env.MONGO_DB_URI;
  if (!mongoUri) {
    throw new Error("MONGO_DB_URI is not set");
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error.message);
    throw error;
  }
};

export default connectToMongoDB;
