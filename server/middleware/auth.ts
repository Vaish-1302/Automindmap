import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction, RequestHandler } from 'express'; //These are related to Express.
import User, { IUser } from '../models/User';  //This imports your User database model.

export interface AuthRequest extends Request {   //Create a new type called AuthRequest that has everything a normal Express Request has, PLUS something extra.
  user?: IUser;  //The request can have a user property, and that user will contain an IUser object.
}


//generateToken() = creates a JWT containing the user's ID, valid for 7 days.
export const generateToken = (userId: string): string => { //This function creates the JWT token.
  if (!process.env.JWT_SECRET) { //JWT_SECRET is a secret value stored in your environment variables.
    throw new Error('JWT_SECRET environment variable is not set');
  }
  
  return jwt.sign(
    { userId }, //This is the information stored inside the token.
    process.env.JWT_SECRET, //This is the information stored inside the token.
    { expiresIn: '7d' }); //The token expires after 7 days.
};        


//authenticateToken() = middleware function that checks if the incoming request has a valid JWT. If it does, it attaches the user to the request object and calls next() to proceed. If not, it sends an error response.
export const authenticateToken: RequestHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization; //Request ke headers mein jo Authorization information hai, woh mujhe do. Usually it looks like: Authorization: Bearer eyJhbGciOi...

    //Extract the actual token = We have "Bearer eyJhbGciOi...". The space splits it into two parts: "Bearer" and the actual token. We only want the token.
    const token = authHeader && authHeader.split(' ')[1]; //split(' ')= Jahan-jahan space hai, wahan se string ko separate kar do. [1] = Remember that array positions start from 0. Position:0 = "Bearer", Position:1 = "eyJhbGciOi...". So, [1] gives "eyJhbGciOi..."

    if (!token) {  //If there's no token, it means the user is not authenticated.
      res.status(401).json({ message: 'Access token required' });
      return;
    }

    if (!process.env.JWT_SECRET) {  //The server needs the same secret used when the token was created. 
      throw new Error('JWT_SECRET environment variable is not set'); //If the secret is not set, we can't verify the token, so we throw an error.  
    }


    //jwt.verify() checks whether:
          // the token is valid,
          // the token hasn't been tampered with,
          // the token was signed using the correct secret,
          // the token hasn't expired.
          //f everything is valid, it gives you the decoded information.

    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { userId: string };
    const user = await User.findById(decoded.userId);  //Give me the user whose ID is stored in this JWT

    //For example:
          // JWT
          //  ↓
          // userId = 12345
          //  ↓
          // MongoDB
          //  ↓
          // Find user 12345

    if (!user) {
      res.status(401).json({ message: 'User not found' });
      return;
    }

    // Before this, the JWT gave us a userId. If we can't find the user reject the request. 

    (req as AuthRequest).user = user; // Attach the user to the request object. Now, any route that uses this middleware can access the authenticated user via req.user.(Request ke andar authenticated user ki information store kar do)

    next(); // If everything is good, call next() to proceed to the next middleware or route handler.

  } catch (error) { // If there's an error (like an invalid token), catch it and send a 403 Forbidden response.
    console.error('Authentication error:', error);
    res.status(403).json({ message: 'Invalid token' });
    return;
  }
};



                                    //          USER
                                    //            │
                                    //            │ Login
                                    //            ▼
                                    //     Server authenticates
                                    //            │
                                    //            ▼
                                    //      generateToken()
                                    //            │
                                    //            ▼
                                    //       JWT Token
                                    //            │
                                    //            │
                                    //            ▼
                                    // ┌─────────────────────┐
                                    // │ Future API Request  │
                                    // │                     │
                                    // │ Authorization:      │
                                    // │ Bearer <JWT>        │
                                    // └──────────┬──────────┘
                                    //            │
                                    //            ▼
                                    //   authenticateToken()
                                    //            │
                                    //            ▼
                                    //     Extract JWT
                                    //            │
                                    //            ▼
                                    //      jwt.verify()
                                    //            │
                                    //      ┌─────┴─────┐
                                    //      │           │
                                    //   Invalid       Valid
                                    //      │           │
                                    //      ▼           ▼
                                    //   Reject      Get userId
                                    //                  │
                                    //                  ▼
                                    //           Find user in DB
                                    //                  │
                                    //             ┌────┴────┐
                                    //             │         │
                                    //           Not found   Found
                                    //             │         │
                                    //             ▼         ▼
                                    //           Reject   req.user = user
                                    //                       │
                                    //                       ▼
                                    //                     next()
                                    //                       │
                                    //                       ▼
                                    //                Protected API
// What is auth.ts

// The auth.ts file implements JWT-based authentication middleware. When a user logs in, the server generates a JWT containing the user's ID. For protected API requests, the middleware extracts the token from the Authorization header, verifies it using the JWT secret, retrieves the corresponding user from the database, attaches the user to the request, and then allows the request to continue. If the token is missing or invalid, the request is rejected.

//"How do you ensure one user's history isn't shown to another user?"

//Your auth.ts is part of the answer—but we need to look at the routes/controllers and database queries that use req.user to understand whether your project actually enforces that correctly.