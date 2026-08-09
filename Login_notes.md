1. Where does the login page code come from?
    client/
    src/
        pages/
            login.tsx

2. During login, bcrypt compares them
    Your login code uses:
        const isPasswordValid =
            await user.comparePassword(validatedData.password);
    And User.ts defines:
        userSchema.methods.comparePassword =
        async function(candidatePassword: string) {
        return bcrypt.compare(
            candidatePassword,
            this.password
        );
        };
    So:
    Password entered by user
        ↓
     bcrypt.compare()
        ↓
    Compare with hashed password
            ↓
    true / false

    If false:
        return res.status(401).json({
            message: 'Invalid email or password'
            });

3. If the password is correct → JWT
    If the password matches:
        const token = generateToken(
            (user._id as any).toString()
            );
    This calls the generateToken() function from the middleware/auth.ts file we studied earlier.
    It creates a JWT containing:{userId}
    and signs it using your: JWT_SECRET
    The token is valid for: 7 days

                     LOGIN PAGE
              client/frontend
                    │
                    │ email + password
                    ▼
              POST /login
                    │
                    ▼
          Authentication route
              auth/login
                    │
                    ▼
          Zod validates input
                    │
                    ▼
       User.findOne({ email })
                    │
                    ▼
              MongoDB
             users collection
                    │
                    ▼
           User found?
             /          \
           No            Yes
           │              │
           ▼              ▼
        401          bcrypt.compare()
                          │
                    ┌─────┴─────┐
                  Wrong        Correct
                    │             │
                    ▼             ▼
                   401       generateToken()
                                  │
                                  ▼
                                JWT
                                  │
                                  ▼
                         Send to frontend

The login page does NOT directly talk to MongoDB.
It is:          
Frontend
   ↓
Backend API
   ↓
Mongoose User model
   ↓
MongoDB

Zod is a TypeScript/JavaScript library used for validating data.

In your AutoMindMap project, you use it to make sure that the data coming from the frontend is in the correct format before your backend processes it.