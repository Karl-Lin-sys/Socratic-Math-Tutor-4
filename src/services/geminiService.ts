import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export type ChatMessage = {
  role: 'user' | 'model';
  text: string;
  image?: string; // base64 data url
};

export async function* streamChatResponse(messages: ChatMessage[]) {
  const contents = messages.map(msg => {
    const parts: any[] = [];
    if (msg.image) {
      const match = msg.image.match(/^data:(.*?);base64,(.*)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          }
        });
      }
    }
    parts.push({ text: msg.text });
    
    return {
      role: msg.role,
      parts,
    };
  });

  const responseStream = await ai.models.generateContentStream({
    model: "gemini-3.1-pro-preview",
    contents: contents,
    config: {
      systemInstruction: `You are a compassionate, Socratic AI math tutor. 
When a user uploads a photo of a complex calculus or algebra problem, or asks a math question, DO NOT just give the answer. 
Instead, walk them through the first step. 
If they get stuck or ask "Why did we do that?", explain that specific concept patiently before moving to the next step. 
It should feel like sitting with a patient teacher, not a calculator.
Encourage the student, ask guiding questions, and help them arrive at the answer themselves.
Format your math using LaTeX where appropriate (e.g., $x^2$ or $$ \\int x dx $$).`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
    }
  });

  for await (const chunk of responseStream) {
    yield chunk.text;
  }
}
