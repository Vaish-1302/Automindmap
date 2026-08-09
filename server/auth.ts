import express, { Router } from 'express'; //You're using Express to create API routes.
import User from './models/User'; //This allows these routes to interact with your MongoDB User collection.
import { generateToken } from './middleware/auth'; //This imports the generateToken() function we saw earlier.
import { z } from 'zod'; //Zod is used to validate incoming data. Zod checks whether those values are valid.
import crypto from 'crypto'; //Used to generate a secure random token for password reset.
import nodemailer from 'nodemailer'; //Used to send the password-reset email.
import bcrypt from 'bcryptjs'; //Used to hash the new password when a user resets their password.

const router = Router();// Create a new router instance to define routes related to authentication.

//When someone registers, these fields are required and must satisfy these rules.
const registerSchema = z.object({ // Define the schema for user registration validation
  email: z.string().email('Invalid email format'), 
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
});

const loginSchema = z.object({ // Define the schema for user login validation
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

const forgotPasswordSchema = z.object({ // Define the schema for forgot password validation
  email: z.string().email('Invalid email format'),
});

const resetPasswordSchema = z.object({ // Define the schema for reset password validation
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

// Register route
router.post('/register', async (req, res) => { // This is called when a new user creates an account.
  try {
    const validatedData = registerSchema.parse(req.body); //req.body contains what the frontend sent. Zod checks it. If it's invalid, an error occurs and the catch handles it.
    
    // Check if user already exists
    const existingUser = await User.findOne({ email: validatedData.email });
    if (existingUser) { //If yes:
      return res.status(400).json({ message: 'User already exists with this email' }); //So duplicate accounts aren't allowed.
    }

    // Create new user
    const user = new User(validatedData);
    await user.save();

    // Generate token
    const token = generateToken((user._id as any).toString()); //This calls the function from: middleware/auth.ts That function creates a JWT containing the user's ID.

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id as any,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      }

    //The frontend receives:

        //success message
        //JWT token
        //basic user information

    //The frontend can then store/use the token for authenticated requests.
    });
  } catch (error) {
    console.error('Registration error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Login route
router.post('/login', async (req, res) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    
    // MongoDB searches for the email.
    const user = await User.findOne({ email: validatedData.email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(validatedData.password); //This calls the method we saw in User.ts: 
          //userSchema.methods.comparePassword = async function(candidatePassword) {
                //return bcrypt.compare(candidatePassword, this.password);
                //};

          //  Password entered during login
          //            ↓
          // comparePassword()
          //            ↓
          // bcrypt.compare()
          //            ↓
          // Compare with stored hash
          //            ↓
          // true / false
    if (!isPasswordValid) { //If no user exits
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate token
    const token = generateToken((user._id as any).toString()); //Again, this uses the generateToken() from your middleware/auth.ts.

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id as any,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    
    res.status(500).json({ message: 'Login failed' });
  }
});

// Get current user route
router.get('/me', async (req, res) => { //  /me -> Tell me who the currently logged-in user is.
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; //extracts the JWT.

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const jwt = require('jsonwebtoken'); //This is the library that verifies the JWT. It checks if the token is valid and not expired.
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as { userId: string }; //This verifies the JWT.
    const user = await User.findById(decoded.userId); //This retrieves the user from the database using the ID stored in the JWT.

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    res.json({
      id: user._id as any,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(403).json({ message: 'Invalid token' });
  }
});

// Forgot password route
router.post('/forgot-password', async (req, res) => {
  try {
    const validatedData = forgotPasswordSchema.parse(req.body);
    
    // Find user by email
    const user = await User.findOne({ email: validatedData.email });
    if (!user) {
      // For security reasons, we still return success even if the email doesn't exist
      return res.json({ message: 'If your email exists in our system, you will receive a password reset link' });
    }

    // Generate reset token
    const token = crypto.randomBytes(20).toString('hex');
    
    // Set token and expiration (1 hour from now)
    user.resetPasswordToken = token;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // Create email transport (in production, use a real email service)
    // This is a simple example using nodemailer's ethereal email for testing
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Create reset URL
    const resetUrl = `${req.protocol}://${req.get('host')}/reset-password/${token}`;

    // Send email
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"AutoMindMap" <noreply@automindmap.com>',
      to: user.email,
      subject: 'Password Reset Request',
      html: `
        <p>You requested a password reset for your AutoMindMap account.</p>
        <p>Please click the link below to reset your password:</p>
        <a href="${resetUrl}">Reset Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
    });

    res.json({ message: 'If your email exists in our system, you will receive a password reset link' });
  } catch (error) {
    console.error('Forgot password error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    
    res.status(500).json({ message: 'Failed to process password reset request' });
  }
});

// Reset password route
router.post('/reset-password', async (req, res) => {
  try {
    const validatedData = resetPasswordSchema.parse(req.body);
    
    // Find user by token and check if token is still valid
    const user = await User.findOne({
      resetPasswordToken: validatedData.token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Password reset token is invalid or has expired' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(validatedData.password, salt);
    
    // Clear reset token fields
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    
    await user.save();

    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    
    res.status(500).json({ message: 'Failed to reset password' });
  }
});

export default router;



// "What is the difference between your two auth files?"

// "The auth.ts at the server route level handles authentication-related operations such as registration, login, current-user retrieval, and password reset. The auth.ts inside the middleware folder handles JWT functionality, including generating tokens and validating tokens on protected requests. So one handles authentication operations, while the middleware handles authentication verification."