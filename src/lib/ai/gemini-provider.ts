import {
  AIProvider,
  AIChatOptions,
  AIChatResponse,
  AIVisionOptions,
  CustomCakeSuggestion,
} from "./types";
import { executeTool } from "./tools";
import { SYSTEM_PROMPT } from "./rag";

export class GeminiAIProvider implements AIProvider {
  name = "Google Gemini Provider";
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = "gemini-1.5-flash") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async chat(options: AIChatOptions): Promise<AIChatResponse> {
    const contents = options.messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    // Prepend system instruction
    const systemInstruction = {
      role: "user",
      parts: [{ text: SYSTEM_PROMPT }],
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [systemInstruction, ...contents],
          generationConfig: {
            temperature: options.temperature ?? 0.7,
            maxOutputTokens: options.maxTokens ?? 1000,
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`Gemini API error: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      const text =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Dạ Sweetie Cake xin lỗi vì sự gián đoạn mạng, anh/chị cần em hỗ trợ gì thêm không ạ? 🎂";

      return {
        message: {
          role: "assistant",
          content: text,
        },
        finishReason: "stop",
      };
    } catch (err: any) {
      clearTimeout(timeoutId);
      throw err;
    }
  }

  async analyzeCustomCake(options: AIVisionOptions): Promise<CustomCakeSuggestion> {
    // If vision or text prompt
    const prompt = `Bạn là Bếp trưởng tiệm bánh Sweetie Cake. Hãy phân tích yêu cầu đặt bánh sau và trả về DUY NHẤT một chuỗi JSON hợp lệ không kèm markdown backticks:
Yêu cầu: "${options.prompt}"
Định dạng JSON bắt buộc:
{
  "occasion": "Sinh nhật" | "Bánh cưới" | "Kỷ niệm" | "Thôi nôi / Bé yêu" | "Khai trương / Sự kiện",
  "servingsGuests": "2 - 4 người (Bento / Mini)" | "6 - 8 người (1 Tầng nhỏ)" | "10 - 15 người (1 Tầng lớn)" | "20 - 30 người (2 Tầng tiệc)" | "Trên 30 người (3 Tầng lộng lẫy)",
  "tiers": "1 Tầng" | "2 Tầng" | "3 Tầng" | "Bánh hộp Bento mini",
  "flavor": "Chocolate Valrhona 70% & Vani" | "Dâu tây tươi Đà Lạt & Chiffon" | "Matcha Uji Kyoto & Đậu đỏ" | "Xoài Cát Chu & Chanh leo" | "Bông lan phô mai Nhật" | "Cốt bánh Thuần chay / Healthy",
  "filling": "Dâu tây tươi Đà Lạt & Kem sữa",
  "frostingStyle": "Kem bơ Hàn Quốc hoa nặn" | "Tráng gương Mirror Glaze & Dát vàng" | "Fondant nghệ thuật 3D" | "Kem tươi tối giản Minimalist" | "Hoa tươi hữu cơ cao cấp",
  "messageOnCake": "Lời chúc ngắn gọn trên mặt bánh",
  "budgetEstimate": 550000,
  "chefAdvice": "Lời khuyên ngắn gọn của bếp trưởng về bảo quản và thẩm mỹ"
}`;

    const parts: any[] = [{ text: prompt }];
    if (options.imageBase64) {
      parts.push({
        inline_data: {
          mime_type: "image/jpeg",
          data: options.imageBase64.replace(/^data:image\/\w+;base64,/, ""),
        },
      });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts }] }),
    });

    if (!res.ok) throw new Error("Gemini Vision request failed");
    const data = await res.json();
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    return JSON.parse(text);
  }

  async generateDescription(options: {
    productName: string;
    category: string;
    ingredients?: string[];
  }): Promise<{ shortDescription: string; description: string }> {
    const prompt = `Viết mô tả ngắn (1-2 câu) và mô tả chi tiết (3-4 câu) bằng tiếng Việt phong cách tiệm bánh Pháp cao cấp Haute Pâtisserie cho bánh "${options.productName}" thuộc danh mục "${options.category}".
Trả về DUY NHẤT một JSON hợp lệ:
{
  "shortDescription": "...",
  "description": "..."
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    if (!res.ok) throw new Error("Gemini description generation failed");
    const data = await res.json();
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    return JSON.parse(text);
  }

  async summarizeRevenue(options: {
    orders: any[];
    totalRevenue: number;
  }): Promise<{ summary: string; insights: string[]; recommendations: string[] }> {
    const prompt = `Tóm tắt số liệu doanh thu và vận hành ca bếp tiệm bánh Sweetie Cake:
Tổng doanh thu: ${options.totalRevenue} VND, Số đơn hàng: ${options.orders.length}.
Trả về DUY NHẤT JSON:
{
  "summary": "1-2 câu tóm tắt",
  "insights": ["3 gạch đầu dòng điểm nhấn"],
  "recommendations": ["2 gạch đầu dòng khuyến nghị bếp"]
}`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    if (!res.ok) throw new Error("Gemini revenue summary failed");
    const data = await res.json();
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    return JSON.parse(text);
  }
}
