export interface AIMessageProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  image: string;
  rating?: number;
  tag?: string;
  shortDescription?: string;
}

export interface AIMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: AIToolCall[];
  products?: AIMessageProduct[];
}

export interface AIToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string; // JSON string
  };
}

export interface AIToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, any>;
      required?: string[];
    };
  };
}

export interface AIChatOptions {
  messages: AIMessage[];
  tools?: AIToolDefinition[];
  temperature?: number;
  maxTokens?: number;
}

export interface AIChatResponse {
  message: AIMessage;
  finishReason: "stop" | "tool_calls" | "length" | "error";
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface AIVisionOptions {
  prompt: string;
  imageBase64?: string;
  imageUrl?: string;
}

export interface CustomCakeSuggestion {
  occasion: string;
  servingsGuests: string;
  tiers: string;
  flavor: string;
  filling: string;
  frostingStyle: string;
  messageOnCake: string;
  budgetEstimate: number;
  chefAdvice: string;
  breakdown?: {
    baseTiersCost: number;
    frostingCost: number;
    decorCost: number;
    deliveryFee: number;
  };
  technicalNotes?: string[];
}

export interface AIProvider {
  name: string;
  chat(options: AIChatOptions): Promise<AIChatResponse>;
  chatStream?(
    options: AIChatOptions,
    onChunk: (chunk: string) => void
  ): Promise<AIChatResponse>;
  analyzeCustomCake(options: AIVisionOptions): Promise<CustomCakeSuggestion>;
  generateDescription(options: {
    productName: string;
    category: string;
    ingredients?: string[];
  }): Promise<{ shortDescription: string; description: string }>;
  summarizeRevenue(options: {
    orders: any[];
    totalRevenue: number;
  }): Promise<{ summary: string; insights: string[]; recommendations: string[] }>;
}
