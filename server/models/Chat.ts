import mongoose, { Document, Schema } from 'mongoose'; //Mongoose to define how chats are stored.

//This defines what one message inside a chat looks like.
export interface IMessage { 
  role: 'user' | 'assistant'; //This tells us who sent the message.
  content: string; //This contains the actual text of the message.
  timestamp: Date; //This tells us when the message was sent.
  attachments?: { //This is an optional array of attachments that can be sent with the message. pdf, dox, img etc. can be sent as attachments.
    fileName: string;
    fileType: string;
    fileSize: number;
    fileUrl?: string;
  }[];
}

//define the structure of the entire chat:
export interface IChat extends Document {
  userId: mongoose.Types.ObjectId; //This identifies which user owns the chat.
  title: string; //This is the title of the chat, which can be set by the user.
  messages: IMessage[]; //This is an array of messages that belong to the chat.
  starred: boolean;  //This indicates whether the chat is marked as important or favorite by the user.
  createdAt: Date; //This stores when the chat was created.
  updatedAt: Date; //This stores when the chat was last updated (e.g., when a new message is added).
}

//Now the code creates the actual Mongoose schema for each message
const messageSchema = new Schema<IMessage>({
  role: { //This indicates whether the message was sent by the user or the assistant.
    type: String, 
    enum: ['user', 'assistant'], //This restricts the role to either 'user' or 'assistant'.
    required: true //This field is required; a message cannot exist without a role.
  },
  content: { //This is the actual text of the message.
    type: String,
    required: true 
  },
  timestamp: { //This indicates when the message was sent.
    type: Date,
    default: Date.now //This sets the default value of timestamp to the current date and time when the message is created.
  },
  attachments: [{ //This is an optional array of attachments that can be sent with the message. pdf, dox, img etc. can be sent as attachments.
    fileName: {
      type: String,
      required: true
    },
    fileType: { //This indicates the type of the file (e.g., 'pdf', 'docx', 'jpg').
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    fileUrl: { //This is an optional field that can store the URL where the file is hosted. It can be used to access or download the file.
      type: String
    }
  }]
});

//This defines the structure of the actual Chat document.
const chatSchema = new Schema<IChat>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  messages: [messageSchema],
  starred: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

//This is an index for faster database queries.
chatSchema.index({ userId: 1, createdAt: -1 }); //Give me this user's chats, newest first. [-1] - It means descending order.
chatSchema.index({ title: 'text' }); //This creates a text index on the chat title. It allows MongoDB to perform text searches on chat titles more efficiently.

export default mongoose.model<IChat>('Chat', chatSchema); //This creates and exports the Mongoose model: chat.

// Other backend files can then use it:
    // Chat.find(...)
    // Chat.create(...)
    // Chat.findById(...)
    // Chat.updateOne(...)


        //              USER
        //            │
        //            │ userId
        //            ▼
        //          CHAT
        //   ┌────────┼────────┐
        //   │        │        │
        // title    starred  messages[]
        //                     │
        //             ┌───────┴────────┐
        //             │                │
        //          USER message    AI message
        //             │                │
        //           content          content
        //             │                │
        //         timestamp        timestamp


// Q1. What is Chat.ts? -> Chat.ts defines the Mongoose schema and model for storing user conversations. Each chat belongs to a specific user and contains a title, an array of messages, a starred status, and timestamps.

// Q2. Why is messages an array? -> Because one chat can contain multiple messages from both the user and the AI assistant.

// Q3. Why do you have role: user | assistant? -> It identifies who sent each message, allowing the application to distinguish between user messages and AI responses.

// Q4. Why use messageSchema separately? -> It defines a consistent structure for every message and allows messages to be stored as nested subdocuments inside a chat.

// Q5. Why timestamps: true? -> Mongoose automatically maintains createdAt and updatedAt for each chat.

// Q6. Why create an index on userId and createdAt? -> Chat history is commonly retrieved for a particular user, usually sorted by newest first, so this compound index improves the performance of those queries.

// Q7. Why create a text index on title? -> It allows efficient text-based searching of chat titles.