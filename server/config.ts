import dotenv from 'dotenv';

// Load environment variables from .env file if it exists
dotenv.config();

export const config = {
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/automindmap',
    dbName: process.env.DATABASE_NAME || 'automindmap',
  },
  
  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY || '',
  },
  
  server: {
    port: parseInt(process.env.PORT || '5000', 10),
    host: process.env.HOST || '0.0.0.0',
    env: process.env.NODE_ENV || 'development',
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-here',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  }
};

// Validate required configuration
export const validateConfig = () => { //This function checks whether required configuration exists.
  const errors: string[] = []; //This creates an empty array where configuration errors will be collected.
  
  if (!config.mongodb.uri) {
    errors.push('MONGODB_URI is required');
  }
  
  if (!config.openrouter.apiKey) {
    errors.push('OPENROUTER_API_KEY or OPENROUTER_API_KEY is required');
  }
  
  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
  
  return config;
};



// Q: What is config.ts?

// "config.ts is a centralized configuration module for the backend. It loads environment variables using dotenv and organizes configuration for MongoDB, Gemini API, server settings, and JWT authentication."

// Q: Why use environment variables?

// "Sensitive values such as database credentials, API keys, and JWT secrets shouldn't be hardcoded in the source code. Environment variables allow us to configure them separately and keep secrets out of the codebase."

// Q: How is Gemini connected to this file?

// "The Gemini API key is loaded from the environment through config.ts, and ChatAI.ts uses config.gemini.apiKey to initialize the Google GenAI client."

// Q: What does validateConfig() do?

// "It checks whether required configuration such as the MongoDB URI and Gemini API key is available and throws an error if the required configuration is missing."