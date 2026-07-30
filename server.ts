import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Accept JSON requests
  app.use(express.json());

  // Initialize the Gemini SDK securely with User-Agent for standard telemetry
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY is not defined in the environment. Please configure it in your Secrets settings.");
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Helper to generate content from either Gemini or any OpenAI-compatible provider
  async function generateLLMContent({
    prompt,
    systemInstruction,
    settings,
    jsonMode = false,
  }: {
    prompt: string;
    systemInstruction: string;
    settings: any;
    jsonMode?: boolean;
  }): Promise<string> {
    const modelName = settings?.model || 'gemini-3.5-flash';
    const customApiKey = settings?.apiKey;
    const customBaseUrl = settings?.baseUrl;
    const temperature = typeof settings?.temperature === 'number' ? settings.temperature : 1.0;

    const isCustomEndpoint = !!customBaseUrl;
    const isNonGeminiModel = modelName && !modelName.toLowerCase().includes("gemini");

    if (isCustomEndpoint || isNonGeminiModel) {
      // 1. OpenAI-compatible route
      let finalBaseUrl = customBaseUrl || 'https://api.openai.com/v1';
      finalBaseUrl = finalBaseUrl.replace(/\/+$/, ''); // Strip trailing slash
      
      const finalApiKey = customApiKey || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || process.env.API_KEY || '';
      
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (finalApiKey) {
        headers["Authorization"] = `Bearer ${finalApiKey}`;
      }

      const messages: any[] = [];
      if (systemInstruction) {
        messages.push({ role: "system", content: systemInstruction });
      }
      messages.push({ role: "user", content: prompt });

      const requestBody: any = {
        model: modelName,
        messages: messages,
        temperature: temperature,
      };

      if (jsonMode) {
        requestBody.response_format = { type: "json_object" };
      }

      console.log(`[ZenithFlow Engine] Dispatching Custom LLM: ${modelName} via ${finalBaseUrl}/chat/completions`);
      const res = await fetch(`${finalBaseUrl}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`LLM custom endpoint returned ${res.status}: ${errText || res.statusText}`);
      }

      const json = await res.json();
      const content = json.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("Received empty content from Custom LLM endpoint.");
      }
      return content;
    } else {
      // 2. Default Google Gemini SDK
      let activeAi = ai;
      if (customApiKey) {
        activeAi = new GoogleGenAI({
          apiKey: customApiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build-custom-key',
            }
          }
        });
      }

      let resolvedModel = modelName;
      if (resolvedModel === "gemini-3-flash-preview" || resolvedModel === "gemini-1.5-flash") {
        resolvedModel = "gemini-3.5-flash";
      } else if (resolvedModel === "gemini-3-pro-preview") {
        resolvedModel = "gemini-3.1-pro-preview";
      }

      const config: any = {
        systemInstruction,
        temperature,
      };

      if (jsonMode) {
        config.responseMimeType = "application/json";
        config.responseSchema = {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
          },
        };
      }

      const response = await activeAi.models.generateContent({
        model: resolvedModel,
        contents: prompt,
        config,
      });

      return response.text || "";
    }
  }

  // API Controller Route: AI Subtask Breakdown Plan
  app.post("/api/gemini/breakdown", async (req, res) => {
    try {
      const { taskTitle, settings } = req.body;
      if (!taskTitle) {
        return res.status(400).json({ error: "Missing taskTitle parameter." });
      }

      const defaultSystemInstruction = "You are an expert productivity coach designed to help users break down, optimize, and streamline their daily workflow.";
      const systemInstruction = settings?.systemInstruction || defaultSystemInstruction;
      
      const isCustom = !!settings?.baseUrl || (settings?.model && !settings.model.toLowerCase().includes("gemini"));
      let prompt = `你是一位 GTD 生产力专家。 将以下任务拆解为 3-5 个具体的、可执行的子任务。 任务: "${taskTitle}"`;
      if (isCustom) {
        prompt += `。请务必将输出格式化为一个标准的 JSON 字符串数组，例如：["子任务一", "子任务二", "子任务三"]。请不要输出任何多余的段落、解释或 markdown 包裹块，直接返回合法的 JSON。`;
      }

      const rawText = await generateLLMContent({
        prompt,
        systemInstruction,
        settings,
        jsonMode: true
      });

      if (!rawText) {
        return res.json([]);
      }

      let cleanText = rawText.trim();
      if (cleanText.includes("```")) {
        const match = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (match) {
          cleanText = match[1].trim();
        }
      }

      try {
        const parsed = JSON.parse(cleanText);
        if (Array.isArray(parsed)) {
          return res.json(parsed);
        } else if (parsed && typeof parsed === 'object') {
          const possibleArray = Object.values(parsed).find(v => Array.isArray(v));
          if (possibleArray) {
            return res.json(possibleArray);
          }
        }
        res.json([cleanText]);
      } catch (e) {
        console.warn("JSON Parse failed on text:", cleanText, e);
        const lines = cleanText
          .split(/\n+/)
          .map(l => l.replace(/^[-*+\d.\s]+/, '').trim())
          .filter(l => l.length > 0 && !l.startsWith('[') && !l.endsWith(']'));
        if (lines.length > 0) {
          return res.json(lines.slice(0, 5));
        }
        res.json([taskTitle]);
      }
    } catch (error: any) {
      console.error("Server AI breakdown error:", error);
      res.status(500).json({ error: error.message || "智能解析失败" });
    }
  });

  // API Controller Route: AI GTD Prioritization Coach
  app.post("/api/gemini/prioritize", async (req, res) => {
    try {
      const { tasks, settings } = req.body;
      if (!Array.isArray(tasks) || tasks.length === 0) {
        return res.json({ text: "当前任务列表为空，先添加一些待办任务吧！" });
      }

      const defaultSystemInstruction = "You are an expert productivity coach helping users balance urgency and importance to achieve peak execution.";
      const systemInstruction = settings?.systemInstruction || defaultSystemInstruction;

      const taskSummaries = tasks
        .filter((t: any) => t.status !== 'done')
        .map((t: any) => `- ${t.title} (状态: ${t.status}, 截止期: ${t.endDate ? new Date(t.endDate).toLocaleDateString() : '无'})`)
        .join('\n');

      if (!taskSummaries) {
        return res.json({ text: "赞！你目前没有任何待处理的任务，完美的收件箱状态！" });
      }

      const prompt = `你是一位生产力教练。
        分析以下任务列表，并根据紧迫性和重要性建议当前最应该关注的 3 个任务。
        请用中文回答，保持简洁并具有激励性。
        
        任务列表:
        ${taskSummaries}`;

      const text = await generateLLMContent({
        prompt,
        systemInstruction,
        settings,
        jsonMode: false
      });

      res.json({ text: text || "专注于你的下一步行动。" });
    } catch (error: any) {
      console.error("Server AI prioritization error:", error);
      res.status(500).json({ error: error.message || "分析任务失败" });
    }
  });

  // Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite development or production routing middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[ZenithFlow Engine] Running securely at http://localhost:${PORT}`);
  });
}

startServer();
