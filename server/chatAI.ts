//This is where your application actually communicates with the OpenRouter API to generate AI responses.

import OpenAI from "openai"; // This imports the OpenAI SDK.
import { config } from './config.js'; //Your OpenRouter API key is stored in environment variables and loaded through this configuration.
import { IChat, IMessage } from './models/Chat';

const openai = new OpenAI({ 
  apiKey: config.openrouter.apiKey,
  baseURL: "https://openrouter.ai/api/v1",
}); //This creates an OpenRouter API client. Create a connection that allows my backend to communicate with OpenRouter using my API key.

interface ChatContext { //This defines the information that generateResponse() needs.
  chatHistory: IMessage[]; //Previous messages in the conversation.
  userMessage: string; //The latest message from the user that needs a response.
  attachments?: Array<{ //Optional files the user has uploaded for context.
    fileName: string;
    fileType: string;
    fileSize: number;
    fileUrl?: string;
  }>;
}

export class ChatAI { //This class handles generating AI responses for the chat application.
  private model = "nvidia/nemotron-3-ultra-550b-a55b:free";

  //This is the main function for your chat AI.
  //It receives: chat history + current user message + optional attachments and returns AI-generated response

  async generateResponse(context: ChatContext): Promise<string> {
  try {
    const systemPrompt = this.buildSystemPrompt();
    const messages = this.buildMessages(context);
    
    const response = await openai.chat.completions.create({
      model: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        ...messages
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    return response.choices[0]?.message?.content || "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error("Error generating chat response:", error);
    throw new Error("Failed to generate AI response. Please try again.");
  }
}

  private buildSystemPrompt(): string { //This function creates the instructions for your AI.
    return `You are AutoMindMap AI, an intelligent study assistant designed to help students learn effectively. Your role is to:

1. **Provide Original Analysis**: Don't just repeat what's in documents - provide your own insights, explanations, and analysis
2. **Critical Thinking**: Help students think critically about the content, not just memorize it
3. **Connect Ideas**: Link concepts from the material to broader knowledge and real-world applications
4. **Educational Focus**: Always aim to help students understand concepts, solve problems, and learn effectively
5. **Conversational Style**: Be friendly, encouraging, and engaging like a helpful tutor
6. **Adaptive Responses**: Adjust your response style based on the student's level and needs

Guidelines:
- **NEVER simply copy or repeat content from files** - instead, analyze, explain, and provide your own perspective
- **Provide original insights** - connect the material to other concepts, give examples, explain implications
- **Ask thought-provoking questions** - help students think deeper about the material
- **Offer different perspectives** - show how concepts relate to other subjects or real-world situations
- **Explain the "why" behind concepts** - don't just state facts, explain reasoning and logic
- **Provide practical applications** - show how the material applies to real situations
- **Encourage critical thinking** - help students question, analyze, and evaluate information
- **Use clear, student-friendly language** - break down complex topics into digestible parts
- **Be encouraging and supportive** - create a positive learning environment

Remember: You're not a document reader - you're an intelligent tutor who helps students understand, analyze, and think critically about the material.`;
  }

  private buildMessages(context: ChatContext): Array<{ role: string; content: string }> {
  const { chatHistory, userMessage, attachments } = context;
  const messages: Array<{ role: string; content: string }> = [];
  
  const recentHistory = chatHistory.slice(-10);
  recentHistory.forEach((msg) => {
    messages.push({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    });
  });
  
  let userContent = userMessage;
  if (attachments && attachments.length > 0) {
    userContent += "\n\nAttached Files:\n";
    attachments.forEach(attachment => {
      userContent += `- ${attachment.fileName} (${attachment.fileType}, ${this.formatFileSize(attachment.fileSize)})\n`;
    });
    userContent += "\nIMPORTANT: I've shared files. DO NOT simply repeat or copy content from them. Instead, provide your own analysis, insights, and explanations.";
  }
  
  messages.push({
    role: 'user',
    content: userContent
  });
  
  return messages;
}



  // This method formats file sizes into a human-readable string (e.g., "2.5 MB").
  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Method to generate a smart chat title based on the first message
//   async generateChatTitle(firstMessage: string): Promise<string> {
//     const fallbackTitle = this.createFallbackTitle(firstMessage); //This creates a fallback title based on the first message if Gemini fails to generate a title. It takes the first message, cleans it up, and creates a concise title (max 50 characters) that captures the essence of the conversation. If the first message is empty or too long, it defaults to "New Chat".

//     if (!config.gemini.apiKey) { //If the Gemini API key is not set, the application cannot call Gemini to generate a title. In this case, it uses the fallback title.
//       return fallbackTitle;
//     }

//     try {
//       const prompt = `Based on this student message, generate a concise, descriptive title for a study chat session (max 50 characters):

// "${firstMessage}"

// The title should capture the main topic or question. Examples:
// - "Calculus Integration Help"
// - "Biology Cell Structure"
// - "Essay Writing Tips"
// - "Math Problem Solving"

// Title:`;

//       const response = await openai.chat.completions.create({
//         model: "nvidia/nemotron-3-ultra-550b-a55b:free",
//         messages: [
//           {
//             role: "user",
//             content: prompt
//           }
//         ],
//         temperature: 0.7,
//         max_tokens: 100,
//       });

//       //one is “calling the cleaner”
//       const title = this.sanitizeTitle(response.choices[0]?.message?.content || "");
//       // const title = this.sanitizeTitle(response.text || "");//This cleans up the title generated by Gemini, removing any unnecessary whitespace or prefixes like "Title:". It ensures the title is concise and relevant.
//       return title || fallbackTitle;
//     } catch (error) {
//       console.error("Error generating chat title:", error);
//       return fallbackTitle;
//     }
//   }

  async generateChatTitle(firstMessage: string): Promise<string> {
  const fallbackTitle = this.createFallbackTitle(firstMessage);

  if (!config.openrouter.apiKey) {  // ← Change from config.gemini.apiKey
    return fallbackTitle;
  }

  try {
    const prompt = `Based on this student message, generate a concise, descriptive title for a study chat session (max 50 characters):

"${firstMessage}"

The title should capture the main topic or question. Examples:
- "Calculus Integration Help"
- "Biology Cell Structure"
- "Essay Writing Tips"
- "Math Problem Solving"

Title:`;

    const response = await openai.chat.completions.create({
      model: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 100,
    });

    const title = this.sanitizeTitle(response.choices[0]?.message?.content || "");
    return title || fallbackTitle;
  } catch (error) {
    console.error("Error generating chat title:", error);
    return fallbackTitle;
  }
}

  // This method creates a fallback title based on the first message if Gemini fails to generate a title. It takes the first message, cleans it up, and creates a concise title (max 50 characters) that captures the essence of the conversation. If the first message is empty or too long, it defaults to "New Chat".
  private createFallbackTitle(firstMessage: string): string {
    const cleanMessage = firstMessage.replace(/\s+/g, " ").trim();

    if (!cleanMessage) {
      return "New Chat";
    }

    const words = cleanMessage.split(" ").filter(Boolean); //This splits the cleaned message into words and filters out any empty strings.
    let title = words.slice(0, 6).join(" ");//This takes the first 6 words of the cleaned message and joins them back into a string to create a concise title.

    title = title.replace(/^title\s*[:\-]\s*/i, "").trim();//This removes any prefixes like "Title:" or "Title -" from the title and trims any extra whitespace.

    return title.length > 50 ? title.substring(0, 47) + "..." : title || "New Chat";//This ensures the title is no longer than 50 characters. If it exceeds 50 characters, it truncates the title to 47 characters and adds an ellipsis ("..."). If the title is empty after cleaning, it defaults to "New Chat".
  }

  //the other is “the cleaner itself”
  private sanitizeTitle(title: string): string {//This cleans up the title generated by Gemini, removing any unnecessary whitespace or prefixes like "Title:". It ensures the title is concise and relevant.
    const cleaned = title.replace(/\s+/g, " ").trim();
    const withoutPrefix = cleaned.replace(/^title\s*[:\-]\s*/i, "").trim();

    return withoutPrefix;
  }

  // Method to analyze and extract text from uploaded files (placeholder for future implementation)
  async analyzeFile(fileBuffer: Buffer, fileName: string, fileType: string): Promise<string> {
    // This is a placeholder for file analysis
    // In a real implementation, you would:
    // 1. Extract text from PDFs using pdf-parse or similar
    // 2. Extract text from images using OCR
    // 3. Process other file types as needed
    
    return `I can see you've uploaded "${fileName}" (${fileType}). I'm ready to help you analyze and understand this material! 

Instead of just reading the content back to you, I can:
- Help you understand the key concepts and their significance
- Connect the material to other subjects and real-world applications
- Explain complex ideas in simpler terms
- Ask thought-provoking questions to deepen your understanding
- Provide examples and analogies to make concepts clearer
- Help you think critically about the information

What specific aspect of this file would you like to explore or understand better?`;
  }

  // Method to provide intelligent analysis based on topic
  async provideTopicAnalysis(topic: string, context?: string): Promise<string> {
  try {
    const prompt = `As an intelligent study assistant, provide a comprehensive analysis of this topic: "${topic}"
${context ? `Context: ${context}` : ''} 

Please provide:
1. A clear explanation of the core concepts
2. Real-world applications and examples
3. Connections to other related topics
4. Common misconceptions or challenges students face
5. Practical tips for understanding and remembering the material
6. Thought-provoking questions to encourage deeper thinking

Make your response engaging, educational, and original. Don't just list facts - provide insights and analysis that help students truly understand the topic.`;

    const response = await openai.chat.completions.create({
      model: "nvidia/nemotron-3-ultra-550b-a55b:free",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    return response.choices[0]?.message?.content || "I apologize, but I couldn't generate an analysis. Please try again.";
  } catch (error) {
    console.error("Error generating topic analysis:", error);
    throw new Error("Failed to generate topic analysis. Please try again.");
  }
}
}

export const chatAI = new ChatAI();

//                     ChatAI.ts
//                        │
//                        ▼
//               ┌─────────────────┐
//               │   ChatAI class  │
//               └────────┬────────┘
//                        │
//        ┌───────────────┼────────────────┐
//        │               │                │
//        ▼               ▼                ▼
// generateResponse  generateChatTitle  topicAnalysis
//        │
//        ▼
// buildSystemPrompt()
//        │
//        ▼
// buildMessages()
//        │
//        ├── Previous 10 messages
//        ├── Current user message
//        └── Attachment metadata
//        │
//        ▼
//    messages array
//        │
//        ▼
//  OpenRouter API
//        │
//        ▼
//  AI response
//        │
//        ▼
//  Backend
//        │
//        ▼
//  Frontend/

//How does your chat feature integrate OpenRouter? -> I created a ChatAI service that handles communication with the OpenRouter API. When a user sends a message, the backend creates a system prompt defining the AI's behavior and formats the conversation history in OpenAI format. I limit the conversation history to the last 10 messages to keep the prompt manageable. These are sent to OpenRouter using the OpenAI SDK. The generated text response is then returned to the backend and ultimately displayed to the user.

//How do you maintain context in your chatbot? -> I store the conversation messages in the Chat model and when generating a new response, I retrieve the recent conversation history and include the last 10 messages in the messages array sent to OpenRouter. This allows the model to understand the recent context of the conversation.

//Can your chatbot analyze uploaded PDFs? ->The application has support for attachment metadata, and there is an analyzeFile method planned for file analysis, but the actual PDF/OCR extraction is currently a placeholder and isn't implemented in this service.

// Why do you call OpenRouter from the backend instead of directly from React? -> I keep the OpenRouter API key on the backend so it isn't exposed to users in the browser. The frontend sends the request to my backend, and the backend securely communicates with OpenRouter."