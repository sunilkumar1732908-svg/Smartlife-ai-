"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Search,
  Trash2,
  Bot,
  CheckCircle2,
  XCircle,
  FileText,
} from "lucide-react";
import { GlassCard } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MarkdownRenderer } from "@/components/assistant/markdown-renderer";
import { useToast } from "@/components/providers/toast-provider";

interface ProposedAction {
  type: string;
  summary: string;
  status: "pending" | "executed" | "cancelled";
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  metadata?: { proposedAction?: ProposedAction } | null;
  attachments?: Array<{ name: string; size: number }> | null;
}

interface ConversationItem {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const SUGGESTED_PROMPTS = [
  "Plan my day.",
  "How much did I spend this month?",
  "Create a weekly workout plan.",
  "Analyze my monthly expenses.",
  "Remind me about my upcoming tasks.",
  "Help me achieve my savings goal.",
  "Analyze my productivity.",
  "Suggest improvements to my daily routine.",
];

function AssistantInner() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const initialChatId = searchParams.get("chat");

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialChatId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [openAiConfigured, setOpenAiConfigured] = useState(false);

  const [chatSearch, setChatSearch] = useState("");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [attachment, setAttachment] = useState<{
    name: string;
    content: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tempIdRef = useRef(0);

  const fetchConversations = async (query = "", targetConvId?: string) => {
    const res = await fetch(
      `/api/ai/conversations${query ? `?q=${encodeURIComponent(query)}` : ""}`
    );
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations ?? []);
      setOpenAiConfigured(Boolean(data.openAiConfigured));
      const lookupId = targetConvId ?? activeId;
      if (lookupId) {
        const found = (data.conversations as ConversationItem[]).find(
          (c) => c.id === lookupId
        );
        if (found) setMessages(found.messages);
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/ai/conversations${chatSearch ? `?q=${encodeURIComponent(chatSearch)}` : ""}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || cancelled) return;
        setConversations(data.conversations ?? []);
        setOpenAiConfigured(Boolean(data.openAiConfigured));
        if (initialChatId) {
          const found = (data.conversations as ConversationItem[]).find(
            (c) => c.id === initialChatId
          );
          if (found) setMessages(found.messages);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [chatSearch, initialChatId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, streaming]);

  const selectConversation = (conv: ConversationItem) => {
    setActiveId(conv.id);
    setMessages(conv.messages);
  };

  const startNewChat = () => {
    setActiveId(null);
    setMessages([]);
  };

  const deleteConversation = async (id: string) => {
    const res = await fetch(`/api/ai/conversations?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (activeId === id) startNewChat();
      fetchConversations(chatSearch);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150_000) {
      toast({
        type: "error",
        title: "File too large",
        description: "Please attach text, CSV, JSON, or Markdown files under 150 KB.",
      });
      return;
    }
    const text = await file.text();
    setAttachment({ name: file.name, content: text });
    toast({ type: "info", title: `Attached ${file.name}` });
  };

  const toggleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      toast({
        type: "info",
        title: "Voice input unavailable",
        description: "Your browser does not support Web Speech recognition.",
      });
      return;
    }

    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = "en-US";
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const sendMessage = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || streaming) return;

    tempIdRef.current += 1;
    const seq = tempIdRef.current;

    const userMsg: ChatMessage = {
      id: `tmp-u-${seq}`,
      role: "user",
      content: text,
      attachments: attachment
        ? [{ name: attachment.name, size: attachment.content.length }]
        : null,
    };

    const tempAssistantId = `tmp-a-${seq}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: tempAssistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    const currentAttachment = attachment;
    setAttachment(null);
    setStreaming(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId ?? undefined,
          message: text,
          attachment: currentAttachment,
        }),
      });

      if (!res.ok || !res.body) {
        toast({ type: "error", title: "AI request failed" });
        setStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let resolvedConvId = activeId;
      let resolvedAction: ProposedAction | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          if (!evt.startsWith("data: ")) continue;
          const payload = JSON.parse(evt.slice(6)) as {
            type: string;
            conversationId?: string;
            proposedAction?: ProposedAction | null;
            text?: string;
            messageId?: string;
          };

          if (payload.type === "meta") {
            if (payload.conversationId) {
              resolvedConvId = payload.conversationId;
              setActiveId(payload.conversationId);
            }
            if (payload.proposedAction) {
              resolvedAction = payload.proposedAction;
            }
          } else if (payload.type === "delta" && payload.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? { ...m, content: m.content + payload.text }
                  : m
              )
            );
          } else if (payload.type === "done") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAssistantId
                  ? {
                      ...m,
                      id: payload.messageId ?? m.id,
                      metadata: resolvedAction
                        ? { proposedAction: resolvedAction }
                        : null,
                    }
                  : m
              )
            );
          }
        }
      }

      if (resolvedConvId) {
        await fetchConversations(chatSearch, resolvedConvId);
      }
    } finally {
      setStreaming(false);
    }
  };

  const handleActionDecision = async (
    messageId: string,
    decision: "approve" | "cancel"
  ) => {
    const res = await fetch("/api/ai/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, decision }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: data.error ?? "Action failed" });
      return;
    }

    toast({
      type: decision === "approve" ? "success" : "info",
      title:
        decision === "approve"
          ? data.confirmationNote ?? "Action confirmed and saved"
          : "Action cancelled",
    });

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.metadata?.proposedAction
          ? {
              ...m,
              metadata: {
                proposedAction: {
                  ...m.metadata.proposedAction,
                  status: decision === "approve" ? "executed" : "cancelled",
                },
              },
            }
          : m
      )
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 h-[calc(100vh-140px)] min-h-[560px]">
      {/* Conversation Sidebar */}
      <GlassCard className="lg:col-span-1 flex flex-col p-4 overflow-hidden">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold">Chat History</h2>
          <Button size="sm" variant="outline" onClick={startNewChat}>
            <Plus className="w-3.5 h-3.5" />
            New
          </Button>
        </div>

        <div className="relative mb-3">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={chatSearch}
            onChange={(e) => setChatSearch(e.target.value)}
            placeholder="Search conversations..."
            className="w-full h-9 pl-8 pr-3 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5">
          {conversations.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] text-center py-8">
              No saved conversations yet.
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
                  activeId === conv.id
                    ? "bg-indigo-500/20 border border-indigo-500/40 text-[var(--text-primary)]"
                    : "hover:bg-white/5 text-[var(--text-muted)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectConversation(conv)}
                  className="flex-1 text-left truncate"
                >
                  {conv.title}
                </button>
                <button
                  type="button"
                  onClick={() => deleteConversation(conv.id)}
                  aria-label="Delete chat"
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </GlassCard>

      {/* Main Chat Window */}
      <GlassCard className="lg:col-span-3 flex flex-col p-0 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold">SmartLife AI Assistant</h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Data-grounded assistant across tasks, finance, habits & calendar
              </p>
            </div>
          </div>
          <Badge tone={openAiConfigured ? "emerald" : "cyan"}>
            {openAiConfigured ? "OpenAI Live Mode" : "Built-in Local Context AI"}
          </Badge>
        </div>

        {/* Messages Viewport */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-5 py-8">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold">
                  How can SmartLife AI optimize your day?
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Ask about your schedule, spending, tasks, or goals—or ask me
                  to create a task or log an expense with confirmation.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] hover:border-indigo-500/50 text-left text-xs font-medium transition cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              const proposed = msg.metadata?.proposedAction;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white"
                        : "bg-[var(--bg-secondary)] border border-[var(--border-subtle)]"
                    }`}
                  >
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-2 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/20 text-[11px]">
                        <FileText className="w-3 h-3" />
                        <span>{msg.attachments[0].name}</span>
                      </div>
                    )}
                    {isUser ? (
                      <p className="text-xs sm:text-sm whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    ) : msg.content ? (
                      <MarkdownRenderer content={msg.content} />
                    ) : (
                      <div className="flex items-center gap-1.5 py-1">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" />
                        <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.15s]" />
                        <span className="w-2 h-2 rounded-full bg-violet-400 animate-bounce [animation-delay:0.3s]" />
                      </div>
                    )}
                  </div>

                  {/* Confirmation Card for Proposed Sensitive Actions */}
                  {proposed && (
                    <div className="mt-2 max-w-[85%] sm:max-w-[78%] rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-3.5 text-xs space-y-2.5">
                      <p className="font-semibold text-[var(--text-primary)]">
                        {proposed.summary}
                      </p>
                      {proposed.status === "pending" ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() =>
                              handleActionDecision(msg.id, "approve")
                            }
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm & Execute
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              handleActionDecision(msg.id, "cancel")
                            }
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Badge
                          tone={
                            proposed.status === "executed"
                              ? "emerald"
                              : "neutral"
                          }
                        >
                          {proposed.status === "executed"
                            ? "Confirmed & Executed in Database"
                            : "Cancelled"}
                        </Badge>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>

        {/* Composer */}
        <div className="p-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60">
          {attachment && (
            <div className="mb-2 inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-xs text-cyan-300">
              <FileText className="w-3.5 h-3.5" />
              <span>{attachment.name}</span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="hover:text-white"
              >
                ×
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.json,.md"
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach text or CSV file"
              className="p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label="Voice input"
              className={`p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] ${
                listening ? "text-rose-400 border-rose-500/50" : "text-[var(--text-muted)]"
              }`}
            >
              {listening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SmartLife AI anything or type 'Create a task: ...'"
              className="flex-1 h-10 px-3.5 rounded-xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm focus:border-indigo-500 focus:outline-none"
            />
            <Button type="submit" loading={streaming} disabled={!input.trim()}>
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        </div>
      </GlassCard>
    </div>
  );
}

export default function AssistantPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 rounded-2xl bg-white/5 animate-pulse" />
      }
    >
      <AssistantInner />
    </Suspense>
  );
}
