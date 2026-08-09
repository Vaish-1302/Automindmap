import mongoose, { Document, Schema } from 'mongoose'; //Mongoose to define how bookmarks are stored.
// mongoose → Mongoose functionality
// Schema → used to define the structure of a MongoDB document
// Document → TypeScript type representing a Mongoose document

export interface IBookmark extends Document {
  userId: mongoose.Types.ObjectId; //This identifies which user created the bookmark.
  summaryId: mongoose.Types.ObjectId; //This identifies which summary was bookmarked.
  createdAt: Date; //This stores when the bookmark was created.
}
//A bookmark contains: userId, summaryId, createdAt

const bookmarkSchema = new Schema<IBookmark>({ //This creates the actual Mongoose schema.
  userId: {
    type: Schema.Types.ObjectId, //MongoDB uses ObjectIds to identify documents.
    ref: 'User', //This ObjectId refers to a document in the User collection/model.
    required: true //This field is required; a bookmark cannot exist without a user.
  },
  summaryId: {
    type: Schema.Types.ObjectId, //This ObjectId refers to a document in the Summary collection/model.
    ref: 'Summary', //This field is required; a bookmark cannot exist without a summary.
    required: true //A bookmark must have a summary.
  }
}, {
  timestamps: true //This option automatically adds createdAt and updatedAt fields to the schema, which Mongoose will manage for you.
});

//Prevent the same user from bookmarking the same summary more than once.
//The combination userId + summaryId must be unique.
bookmarkSchema.index(
  { userId: 1, summaryId: 1 }, //The 1 indicates an ascending index.
  { unique: true });

export default mongoose.model<IBookmark>(
  'Bookmark', 
  bookmarkSchema
);
//This creates the Mongoose model called: 'Bookmark' based on the bookmarkSchema. The model is used to interact with the bookmarks collection in the MongoDB database.



// 1. What is Bookmark.ts? -> It defines the Mongoose model/schema for storing user bookmarks.

// 2. What does userId represent? -> It identifies the user who created the bookmark and references the User model.

// 3. What does summaryId represent? -> It identifies the summary that the user bookmarked and references the Summary model.

// 4. Why timestamps: true? -> It automatically adds createdAt and updatedAt fields.

// 5. Why the unique index? -> It prevents the same user from bookmarking the same summary multiple times while still allowing different users to bookmark the same summary.
