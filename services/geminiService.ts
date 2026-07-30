import { Task, AISettings } from "../types";

export const suggestTaskBreakdown = async (taskTitle: string, settings: AISettings): Promise<string[]> => {
  try {
    const response = await fetch("/api/gemini/breakdown", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ taskTitle, settings }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json() as string[];
  } catch (error) {
    console.error("Error generating breakdown from server:", error);
    return ["暂时无法生成任务拆解，请重试。"];
  }
};

export const prioritizeTasks = async (tasks: Task[], settings: AISettings): Promise<string> => {
  try {
    const response = await fetch("/api/gemini/prioritize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tasks, settings }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.text || "专注于你的下一步行动。";
  } catch (error) {
    console.error("Error prioritizing from server:", error);
    return "无法分析任务，请确认网络配置。";
  }
};