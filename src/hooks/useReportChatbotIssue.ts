import { useCallback } from "react";

import { Entry } from "@/contexts/chatbot-conversation/contract/types";
import { HistoryItem } from "@/models/HistoryItem";

const REPORT_CHATBOT_ISSUE_URL = "/api/report/chatbot/issues";

interface ChatbotIssueReport {
  author?: string;
  comments?: string;
  timestamp?: Date;
  uiHistory: HistoryItem[];
}

export default function useReportChatbotIssue() {
  const load = useCallback(async (id: string): Promise<Entry[]> => {
    try {
      const response = await fetch(`${REPORT_CHATBOT_ISSUE_URL}/?id=${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();
        return result;
      }
    } catch (error) {
      console.error("Error:", error);
    }
    return [];
  }, []);

  const report = useCallback(async (body: ChatbotIssueReport) => {
    try {
      const response = await fetch(`${REPORT_CHATBOT_ISSUE_URL}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (response.ok) {
        const result = await response.json();
        return result;
      }
    } catch (error) {
      console.error("Error:", error);
    }
  }, []);

  return { report, load };
}
