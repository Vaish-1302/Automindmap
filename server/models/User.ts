import mongoose, { Document, Schema } from 'mongoose'; //Mongoose to define how users are stored.
import bcrypt from 'bcryptjs'; //bcrypt is used for password hashing. You should never store users' passwords as plain text.

export interface IUser extends Document { //This defines the TypeScript structure of a user document.
  email: string;
  password: string;
  firstName: string; 
  lastName: string; 
  profileImageUrl?: string; //The ? means it's optional. A user can have a profile image, but doesn't have to.
  resetPasswordToken?: string; 
  resetPasswordExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>; //You're defining a method that can be called on a User. Does the password entered during login match the stored password hash? It returns a promise that resolves to true or false.
}

const userSchema = new Schema<IUser>({ //This defines the actual MongoDB structure.
  email: { 
    type: String,
    required: true,
    unique: true,
    lowercase: true, //It converts the email to lowercase.
    trim: true //Removes unnecessary spaces.
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  profileImageUrl: {
    type: String,
    default: '' //If the user doesn't provide a profile image, it defaults to an empty string.
  },
  resetPasswordToken: {
    type: String,
    default: undefined
  },
  resetPasswordExpires: {
    type: Date,
    default: undefined
  } //These fields are optional. They're used when the user wants to reset their password.
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) { //This is a Mongoose pre-save middleware/hook.
  // It means: Before a User document is saved to MongoDB, execute this function.
  // Why? -> Because you want to hash the password before storing it.

  if (!this.isModified('password')) return next(); //If the password hasn't changed (like when updating the user's email), don't hash it again. Just move on to the next middleware or save operation.
  
  const salt = await bcrypt.genSalt(12); //Generate a salt. A salt is random data used during hashing to make password hashes more resistant to attacks. The 12 is the bcrypt cost factor/work factor.

  this.password = await bcrypt.hash(this.password, salt); //This is the actual password hashing.
      //Suppose the user enters: MyPassword123. Before saving: MyPassword123. After Saving: $2b$12$.... Then the hash is stored in MongoDB. The original password is not stored.
  next(); //The pre-save operation is finished. Continue saving the user.
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> { //This is a method that can be called on a User document. It checks if the password entered during login matches the stored hashed password.
  return bcrypt.compare(candidatePassword, this.password); //bcrypt checks whether the entered password corresponds to the stored hash.
};

export default mongoose.model<IUser>('User', userSchema); //Finally, we export the model so it can be used in other parts of the application. This model will allow us to create, read, update, and delete summaries in the MongoDB database.


  //                   USER MODEL
  //                       │
  //       ┌───────────────┼────────────────┐
  //       │               │                │
  //     email          password          name
  //       │               │
  //       │          bcrypt hash
  //       │               │
  //       │       ┌───────┴────────┐
  //       │       │                │
  //  Registration              Login
  //       │                       │
  //  pre-save hook          comparePassword()
  //       │                       │
  //  bcrypt.hash()          bcrypt.compare()
  //       │                       │
  //       └───────────┬───────────┘
  //                   │
  //                   ▼
  //              MongoDB User


// 1. Why do you use bcrypt? -> I use bcrypt to securely hash user passwords before storing them in the database. We should never store plain-text passwords.

// 2. Why do you use pre('save')? -> It's a Mongoose pre-save middleware that allows me to hash the password automatically before the user document is stored in MongoDB."

// 3. Why do you check isModified('password')? -> To avoid hashing the password again when another user field is updated. Without this check, an already hashed password could be hashed again.

// 4. How does login verify the password? -> After finding the user by email, the application calls comparePassword(), which uses bcrypt.compare() to compare the password entered by the user with the stored password hash.

// 5. Why is email unique? -> To prevent multiple user accounts from being created with the same email address.

// 6. What is isPremium? -> It's a Boolean field used to determine whether a user has premium access. It defaults to false for new users.

// 7. What are resetPasswordToken and resetPasswordExpires? -> They support the password-reset flow. A temporary token can be generated for the user and an expiration time can be associated with it so that the reset request isn't valid indefinitely.