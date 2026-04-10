import { supabase } from "./supabase";

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Not authenticated");
  }

  return {
    Authorization: `Bearer ${session.access_token}`,
  };
}

export async function uploadDocument(file: File) {
  const headers = await getAuthHeaders();
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_URL}/api/upload`, {
    method: "POST",
    headers,
    body: formData,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getDocuments() {
  const headers = await getAuthHeaders();

  const res = await fetch(`${API_URL}/api/documents`, {
    headers,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function deleteDocument(documentId: string) {
  const headers = await getAuthHeaders();

  const res = await fetch(`${API_URL}/api/documents/${documentId}`, {
    method: "DELETE",
    headers,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getUploadStatus(documentId: string) {
  const headers = await getAuthHeaders();

  const res = await fetch(`${API_URL}/api/status/${documentId}`, {
    headers,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getChats() {
  const headers = await getAuthHeaders();

  const res = await fetch(`${API_URL}/api/chat/all`, {
    headers,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getChatMessages(chatId: string) {
  const headers = await getAuthHeaders();

  const res = await fetch(`${API_URL}/api/chat/messages/${chatId}`, {
    headers,
  });

  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export function streamChat(
  message: string,
  chatId: string | null,
  onToken: (token: string) => void,
  onMetadata: (data: { chat_id: string; history_id: string }) => void,
  onDone: () => void,
  onError: (error: string) => void
): () => void {
  let aborted = false;

  (async () => {
    try {
      const headers = await getAuthHeaders();

      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          ...(chatId && { chat_id: chatId }),
        }),
      });

      if (!res.ok) {
        onError(await res.text());
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        onError("No response body");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (!aborted) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let currentEvent = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEvent = line.slice(7).trim();
          } else if (line.startsWith("data: ")) {
            const data = line.slice(6);

            if (currentEvent === "token") {
              onToken(data);
            } else if (currentEvent === "metadata") {
              onMetadata(JSON.parse(data));
            } else if (currentEvent === "done") {
              onDone();
            } else if (currentEvent === "error") {
              onError(JSON.parse(data).error);
            }
          }
        }
      }
    } catch (err) {
      if (!aborted) {
        onError(err instanceof Error ? err.message : "Unknown error");
      }
    }
  })();

  return () => {
    aborted = true;
  };
}
