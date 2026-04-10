"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import ChatView from "@/components/ChatView";
import DocumentsView from "@/components/DocumentsView";

type View = "chat" | "documents";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [view, setView] = useState<View>("chat");
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen bg-gray-950">
      <Sidebar
        activeChatId={activeChatId}
        onSelectChat={(chatId) => {
          setActiveChatId(chatId);
          setView("chat");
        }}
        onNewChat={() => {
          setActiveChatId(null);
          setView("chat");
        }}
        onShowDocuments={() => setView("documents")}
        refreshKey={sidebarRefreshKey}
      />

      <main className="flex-1">
        {view === "chat" ? (
          <ChatView
            chatId={activeChatId}
            onChatCreated={(chatId) => {
              setActiveChatId(chatId);
              setSidebarRefreshKey((k) => k + 1);
            }}
          />
        ) : (
          <DocumentsView />
        )}
      </main>
    </div>
  );
}
