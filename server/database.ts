//Connect your Node.js/Express backend to MongoDB.

import mongoose from 'mongoose';
import { config } from './config.js';

// This creates an asynchronous function whose job is to connect to MongoDB.

// Why async?

// Because connecting to a database takes time. Your application has to wait for MongoDB to respond.
const connectDatabase = async () => {
  try {
    const mongoUri = config.mongodb.uri;
    const dbName = config.mongodb.dbName;

    await mongoose.connect(mongoUri, { //await: "Wait until the MongoDB connection succeeds or fails before continuing."
      dbName: dbName,
    });

    console.log('Connected to MongoDB successfully');
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
};

export default connectDatabase;

  //                .env
  //                  │
  //                  ▼
  //              config.ts
  //                  │
  //         MongoDB URI + DB name
  //                  │
  //                  ▼
  //             Database.ts
  //                  │
  //                  ▼
  //            mongoose.connect()
  //                  │
  //             ┌────┴────┐
  //             │         │
  //         Success      Failure
  //             │         │
  //             ▼         ▼
  //      Server continues  process.exit(1)
  //             │
  //             ▼
  //       MongoDB connected
  //             │
  //     ┌───────┼────────┐
  //     ▼       ▼        ▼
  //   User   Summary    Chat
  //  Model    Model     Model
  //     │       │        │
  //     └───────┼────────┘
  //             ▼
  //          MongoDB

// "What is Database.ts?"

// You can say:

// "Database.ts is responsible for establishing the connection between my backend and MongoDB using Mongoose. It gets the MongoDB URI and database name from the configuration, connects using mongoose.connect(), handles connection errors, and stops the application if the database connection fails."

// That's a strong answer.

// "Why are you using Mongoose?"

// "Mongoose provides an abstraction over MongoDB. It allows us to define schemas and models and makes it easier to perform database operations from the Node.js backend."

// "What happens if MongoDB is unavailable?"

// "The connection attempt throws an error, which is caught by the catch block. The error is logged and the Node.js process exits with status code 1 because the application cannot function correctly without its database."

//"Does Database.ts save your summaries?"

// "No, Database.ts only establishes the connection to MongoDB. The actual saving of summaries is handled by the Summary model, which uses the established connection to perform database operations."