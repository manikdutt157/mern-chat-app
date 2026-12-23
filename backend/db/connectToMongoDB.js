import mongoose from "mongoose";

let connectionPromise;

const connectToMongoDB = async () => {
  const mongoUri = process.env.MONGO_DB_URI?.trim();
  if (!mongoUri) {
    throw new Error(
      "MONGO_DB_URI is missing. Add your MongoDB connection string to the service's environment variables."
    );
  }

  // Fail with actionable guidance while keeping credentials out of the logs.
  if (
    !/^mongodb(?:\+srv)?:\/\//i.test(mongoUri) ||
    /[\s"'<>]/.test(mongoUri) ||
    /<[^>]+>|xxxxx|replace_with|your_username|your_password/i.test(mongoUri)
  ) {
    throw new Error(
      "MONGO_DB_URI is malformed. It must be a complete mongodb:// or mongodb+srv:// URI with no quotes, spaces, or placeholder values."
    );
  }

  try {
    if (mongoose.connection.readyState !== 1) {
      connectionPromise ??= mongoose
        .connect(mongoUri, { serverSelectionTimeoutMS: 5000 })
        .catch((error) => {
          connectionPromise = undefined;
          throw error;
        });
      await connectionPromise;
    }
    console.log("Connected to MongoDB");
  } catch (error) {
    if (error.name === "MongoParseError") {
      throw new Error(
        "MongoDB rejected MONGO_DB_URI as invalid. Check that it is the full Atlas connection string and URL-encode special characters in the username or password."
      );
    }
    console.error("Error connecting to MongoDB:", error.message);
    throw error;
  }
};

export default connectToMongoDB;
