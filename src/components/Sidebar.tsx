"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { getChats } from "@/lib/api";

interface Chat {
  chat_id: string;
  title: string;
  created: string;
}

interface SidebarProps {
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onShowDocuments: () => void;
  refreshKey: number;
}

export default function Sidebar({
  activeChatId,
  onSelectChat,
  onNewChat,
  onShowDocuments,
  refreshKey,
}: SidebarProps) {
  const { user, signOut } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);

  useEffect(() => {
    loadChats();
  }, [refreshKey]);

  const loadChats = async () => {
    try {
      const data = await getChats();
      setChats(data);
    } catch {
      // silently fail if not authenticated yet
    }
  };

  return (
    <div className="w-72 bg-gray-900 border-r border-gray-800 flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-lg font-bold text-white">AMZU Doc Chat</h1>
      </div>

      {/* Actions */}
      <div className="p-3 space-y-2">
        <button
          onClick={onNewChat}
          className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition"
        >
          + New Chat
        </button>
        <button
          onClick={onShowDocuments}
          className="w-full py-2 px-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition"
        >
          Documents
        </button>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {chats.map((chat) => (
          <button
            key={chat.chat_id}
            onClick={() => onSelectChat(chat.chat_id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate transition ${
              activeChatId === chat.chat_id
                ? "bg-gray-700 text-white"
                : "text-gray-400 hover:bg-gray-800 hover:text-white"
            }`}
          >
            {chat.title}
          </button>
        ))}
        {chats.length === 0 && (
          <p className="text-gray-600 text-xs text-center mt-4">
            No chats yet
          </p>
        )}
      </div>

      {/* User & Log Out */}
      <div className="p-3 border-t border-gray-800">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium shrink-0">
            {(user?.user_metadata?.display_name || user?.email || "U").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-white font-medium truncate">
              {user?.user_metadata?.display_name || "User"}
            </p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="w-full py-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-lg text-sm transition"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
