import mongoose, { Document, Schema } from 'mongoose'; //Mongoose to define how summary are stored.

export interface ISummary extends Document {
  userId: mongoose.Types.ObjectId; //This tells us which user created the summary.
  title: string; //The title of the summary, which is usually derived from the video title or user input.
  videoUrl: string;  //The URL of the video that the summary is based on. This is important for reference and for users to revisit the original content.
  videoDuration?: string; //The duration of the video. This is optional and can be useful for users to know how long the original content is.
  summary: string; //The actual summary text. This is the core content that the user is interested in.
  createdAt: Date; //The date and time when the summary was created. This is automatically managed by Mongoose's timestamps option.
  updatedAt: Date; //The date and time when the summary was last updated. This is also automatically managed by Mongoose's timestamps option.
}

const summarySchema = new Schema<ISummary>({ //Now we're creating the actual Mongoose schema.
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User', //This sets up a reference to the User model, allowing us to populate user details when querying summaries.
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  videoUrl: {
    type: String,
    required: true,
    trim: true
  },
  videoDuration: {
    type: String,
    default: 'Unknown'
  },
  summary: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Index for faster queries
summarySchema.index(
  { userId: 1, 
    createdAt: -1 }
  ); //Give me all summaries belonging to this user, with the newest ones first.  [-1] - It means descending order.
summarySchema.index(
  { title: 'text', 
    summary: 'text' }
  ); //This creates a text index on: title and summary. Why? -> So your application can perform text searches.

export default mongoose.model<ISummary>('Summary', summarySchema); //Finally, we export the model so it can be used in other parts of the application. This model will allow us to create, read, update, and delete summaries in the MongoDB database.

    //          USER
    //            │
    //            │ enters video URL
    //            ▼
    //    Backend processes video
    //            │
    //            ▼
    //      Gets video content
    //            │
    //            ▼
    //        Gemini API
    //            │
    //            ▼
    //     Generates summary
    //            │
    //            ▼
    //       Summary.ts
    //            │
    //    ┌───────┼────────┐
    //    ▼       ▼        ▼
    // userId  videoUrl  summary

// Q: What is Summary.ts? -> Summary.ts defines the Mongoose schema and model used to store generated video summaries in MongoDB. Each summary is associated with a user and contains the video URL, title, duration, summary content, and timestamps.

// Q: Why is userId required? -> It associates each summary with the user who created it, allowing the application to retrieve user-specific summaries.

// Q: Why is videoUrl stored? -> It allows the application to keep track of the source video from which the summary was generated.

// Q: What happens if video duration isn't available? -> The videoDuration field has a default value of 'Unknown', so the document can still be created even if the duration isn't available.

// Q: Why did you create an index on userId and createdAt? -> Because the application frequently needs to retrieve summaries for a particular user, usually ordered by newest first. The compound index improves the performance of those queries.

// Q: Why create a text index on title and summary? -> It supports efficient text-based searching across summary titles and content.