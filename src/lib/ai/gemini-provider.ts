import {
  AIProvider,
  AIChatOptions,
  AIChatResponse,
  AIVisionOptions,
  CustomCakeSuggestion,
  AIMessageProduct,
} from "./types";
import { executeTool, toGeminiToolDeclarations } from "./tools";
import { SYSTEM_PROMPT } from "./rag";
import { sanitizeMessages } from "./sanitizer";
import { toAIMessageProducts } from "./fallback-provider";
import { prisma } from "../prisma";

export class GeminiHttpError extends Error {
  status: number;
  statusText: string;

  constructor(status: number, statusText: string, bodyText: string) {
    super(`Gemini API error (${status}): ${statusText} ${bodyText.slice(0, 100)}`.trim());
    this.name = "GeminiHttpError";
    this.status = status;
    this.statusText = statusText;
  }
}

export function getErrorKind(err: any): string {
  if (err?.name === "AbortError" || err?.code === "ABORT_ERR") {
    return "timeout";
  }
  if (err instanceof GeminiHttpError || typeof err?.status === "number") {
    return `http-${err.status}`;
  }
  if (err instanceof TypeError || String(err?.message || "").includes("fetch failed")) {
    return "network";
  }
  return "error";
}

export class GeminiAIProvider implements AIProvider {
  name = "Google Gemini Provider";
  public apiKey: string;
  public model: string;

  constructor(apiKey: string, model?: string) {
    this.apiKey = apiKey.trim();
    this.model = model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  }

  async chat(options: AIChatOptions): Promise<AIChatResponse> {
    // 1. Sanitize user input to scrub phone numbers & emails before sending to external API
    const sanitized = sanitizeMessages(options.messages);

    // 2. Limit history to last 6 messages (3 turns) to stay within free tier token limits
    const recent = sanitized.slice(-6);

    const contents: any[] = recent.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const tools = toGeminiToolDeclarations();
    const payload: any = {
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents,
      tools: [{ functionDeclarations: tools }],
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        maxOutputTokens: options.maxTokens ?? 1000,
      },
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new GeminiHttpError(res.status, res.statusText, errText);
      }

      const data = await res.json();
      const candidate = data.candidates?.[0];
      const parts = candidate?.content?.parts || [];
      const functionCallPart = parts.find((p: any) => p.functionCall);

      // 3. Handle Tool Calling (Function Calling)
      if (functionCallPart) {
        const { name, args } = functionCallPart.functionCall;
        const toolResult = await executeTool(name, args || {});

        // Build product rich cards for client UI
        let matchedProducts: AIMessageProduct[] = [];
        if (name === "searchProducts" && Array.isArray(toolResult)) {
          matchedProducts = toAIMessageProducts(toolResult, 2);
        } else if (name === "checkStock" && toolResult?.found && toolResult.id) {
          const p = await prisma.product.findUnique({ where: { id: toolResult.id } });
          if (p) matchedProducts = toAIMessageProducts([p], 1);
        }

        // Second turn: send function response back to Gemini to synthesize natural response
        // Preserve candidate.content (with thoughtSignature & id) and use role "user" for functionResponse
        const turn2Contents = [
          ...contents,
          candidate.content || {
            role: "model",
            parts: [{ functionCall: { name, args } }],
          },
          {
            role: "user",
            parts: [
              {
                functionResponse: {
                  name,
                  response: { output: toolResult },
                },
              },
            ],
          },
        ];

        const turn2Start = Date.now();
        const ctrl2 = new AbortController();
        const timeout2 = setTimeout(() => ctrl2.abort(), 20000); // 20s timeout
        let turn2Error: any = null;

        try {
          const res2 = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: payload.systemInstruction,
              contents: turn2Contents,
              generationConfig: payload.generationConfig,
            }),
            signal: ctrl2.signal,
          });
          clearTimeout(timeout2);

          if (res2.ok) {
            const data2 = await res2.json();
            const text2 = data2.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text2) {
              return {
                message: {
                  role: "assistant",
                  content: text2,
                  products: matchedProducts.length > 0 ? matchedProducts : undefined,
                },
                finishReason: "stop",
              };
            }
          } else {
            const errText2 = await res2.text().catch(() => "");
            turn2Error = new GeminiHttpError(res2.status, res2.statusText, errText2);
          }
        } catch (err: any) {
          clearTimeout(timeout2);
          turn2Error = err;
        }

        // Log when second turn fails ("half Gemini" branch)
        const turn2Duration = Date.now() - turn2Start;
        const turn2ErrorKind = getErrorKind(turn2Error);
        console.warn(
          `[AI Chat] source=gemini (tool-turn2-fallback) model=${this.model} duration=${turn2Duration}ms error=${turn2ErrorKind}`
        );

        // Fallback message if 2nd turn times out or fails
        return {
          message: {
            role: "assistant",
            content: toolResult.message || `Dạ em đã kiểm tra thông tin từ bếp cho anh/chị xong ạ!`,
            products: matchedProducts.length > 0 ? matchedProducts : undefined,
          },
          finishReason: "stop",
        };
      }

      // Standard text response without tool call
      const text =
        parts.find((p: any) => p.text)?.text ||
        "Dạ Sweetie Cake sẵn sàng hỗ trợ anh/chị chọn bánh kem tươi hảo hạng ạ! 🎂";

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
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts }] }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new GeminiHttpError(res.status, res.statusText, errText);
      }
      const data = await res.json();
      let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();

      return JSON.parse(text);
    } catch (err: any) {
      clearTimeout(timeoutId);
      throw err;
    }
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
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new GeminiHttpError(res.status, res.statusText, errText);
      }
      const data = await res.json();
      let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();

      return JSON.parse(text);
    } catch (err: any) {
      clearTimeout(timeoutId);
      throw err;
    }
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
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // 20s timeout

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new GeminiHttpError(res.status, res.statusText, errText);
      }
      const data = await res.json();
      let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
      text = text.replace(/```json/g, "").replace(/```/g, "").trim();

      return JSON.parse(text);
    } catch (err: any) {
      clearTimeout(timeoutId);
      throw err;
    }
  }
}
