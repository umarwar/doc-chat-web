"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { getChatMessages, streamChat } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChatViewProps {
  chatId: string | null;
  onChatCreated: (chatId: string) => void;
}

export default function ChatView({ chatId, onChatCreated }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string | null>(chatId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setCurrentChatId(chatId);
    if (chatId) {
      loadMessages(chatId);
    } else {
      setMessages([]);
    }
  }, [chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadMessages = async (id: string) => {
    try {
      const data = await getChatMessages(id);
      setMessages(
        data.map((m: { role: string; content: string }) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }))
      );
    } catch {
      // failed to load
    }
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setStreaming(true);

    // Add empty assistant message for streaming
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    cancelRef.current = streamChat(
      userMessage,
      currentChatId,
      (token) => {
        setMessages((prev) => {
          const lastIndex = prev.length - 1;
          const last = prev[lastIndex];
          if (last.role === "assistant") {
            return [
              ...prev.slice(0, lastIndex),
              { ...last, content: last.content + token },
            ];
          }
          return prev;
        });
      },
      (metadata) => {
        setCurrentChatId(metadata.chat_id);
        onChatCreated(metadata.chat_id);
      },
      () => {
        setStreaming(false);
      },
      (error) => {
        console.error("Chat error:", error);
        setMessages((prev) => {
          const lastIndex = prev.length - 1;
          const last = prev[lastIndex];
          if (last.role === "assistant" && !last.content) {
            return [
              ...prev.slice(0, lastIndex),
              { ...last, content: "Sorry, something went wrong. Please try again." },
            ];
          }
          return prev;
        });
        setStreaming(false);
      }
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-400 mb-2">
                Document Chat
              </h2>
              <p className="text-gray-600">
                Ask questions about your uploaded documents
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[70%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-200"
              }`}
            >
              {msg.role === "assistant" ? (
                msg.content ? (
                  <div className="prose prose-sm prose-invert max-w-none [&>p]:mb-2 [&>ul]:mb-2 [&>ol]:mb-2 [&>h3]:text-base [&>h3]:font-semibold [&>h3]:mt-3 [&>h3]:mb-1">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  streaming && <span className="animate-pulse">Thinking...</span>
                )
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-800">
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder="Ask about your documents..."
            className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
            disabled={streaming}
          />
          <button
            onClick={handleSend}
            disabled={streaming || !input.trim()}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium disabled:opacity-50 transition"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
