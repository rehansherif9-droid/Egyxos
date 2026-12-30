import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  MessageCircle,
  RotateCcw,
  SendHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { PageRoute } from '../types/egyxos';
import { useLanguage } from '../i18n/LanguageContext';
import { CHAT_STARTER_PROMPTS } from '../i18n/entities';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface EGYXOSChatbotProps {
  currentRoute?: PageRoute;
  selectedGovernorateName?: string;
  selectedLandmarkName?: string;
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `egyxos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderInlineBold(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyIdx: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={`list-${keyIdx}`} className="my-1.5 space-y-1 ps-4 list-disc">
        {listItems.map((item, idx) => (
          <li key={`li-${keyIdx}-${idx}`} className="leading-relaxed">
            {renderInlineBold(item, `li-${keyIdx}-${idx}`)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      if (elements.length > 0) {
        elements.push(<div key={`sp-${idx}`} className="h-1.5" />);
      }
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    flushList(idx);
    elements.push(
      <p key={`p-${idx}`} className="leading-relaxed">
        {renderInlineBold(line, `p-${idx}`)}
      </p>
    );
  });

  flushList(lines.length);
  return elements;
}

export const EGYXOSChatbot: React.FC<EGYXOSChatbotProps> = ({
  currentRoute,
  selectedGovernorateName,
  selectedLandmarkName,
}) => {
  const { t, lang, currentLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());

  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages, isLoading]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = async (rawText: string, isRetry = false) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);

    const priorHistory = messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    if (!isRetry) {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: formatTime(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    setIsLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          sessionId,
          history: isRetry
            ? priorHistory.slice(0, -1)
            : priorHistory,
          context: {
            route: currentRoute,
            governorate: selectedGovernorateName,
            landmark: selectedLandmarkName,
            language: currentLanguage.englishName,
          },
        }),
      });

      let payload: { reply?: string; sessionId?: string; error?: string } = {};
      try {
        payload = await response.json();
      } catch {
        payload = {};
      }

      if (!response.ok) {
        throw new Error(
          payload.error ||
            'Could not get a response from the EGYXOS assistant. Please try again.'
        );
      }

      if (payload.sessionId) {
        setSessionId(payload.sessionId);
      }

      const replyText = payload.reply?.trim();
      if (!replyText) {
        throw new Error(
          'The assistant returned an empty response. Please try again.'
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          timestamp: formatTime(),
        },
      ]);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the assistant.';
      setErrorMsg(message);
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleClearChat = () => {
    abortRef.current?.abort();
    setIsLoading(false);
    setMessages([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setInput('');
    setSessionId(createSessionId());
  };

  return (
    <>
      {/* Floating Chat Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={`${t.guideTitle} — ${t.guideSubtitle}`}
          aria-expanded={isOpen}
          className="egyxos-pill-black egyxos-focus fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2.5 rounded-full p-3.5 sm:px-5 sm:py-3.5 cursor-pointer"
        >
          <MessageCircle
            className="w-6 h-6 text-[#bc965d] shrink-0"
            strokeWidth={2.2}
          />
          <span className="hidden sm:inline font-display font-bold text-[15px] text-[#f4eee2] whitespace-nowrap">
            {t.askGuide}
          </span>
        </button>
      )}

      {/* Responsive Chat Window */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={`${t.guideTitle} — ${t.guideSubtitle}`}
          className="fixed inset-x-3 bottom-3 top-14 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:h-[580px] sm:max-h-[calc(100vh-48px)] z-50 flex flex-col overflow-hidden rounded-[2rem] border-[3px] border-[#0a0a0a] egyxos-wall-light shadow-[0_24px_60px_rgba(12,8,4,0.34)]"
        >
          {/* Header Bar matching EGYXOS sandstone-gold cards */}
          <header className="egyxos-wall-gold flex items-center justify-between gap-3 border-b-[2.5px] border-[#0a0a0a] px-5 py-3.5 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0a0a0a] text-[#bc965d] shrink-0">
                <MessageCircle className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-extrabold text-[1.08rem] leading-tight text-[#0a0a0a] truncate">
                  {t.guideTitle}
                </h2>
                <p className="text-[11px] font-semibold text-[#4a3f2f] truncate">
                  {t.guideSubtitle} · {currentLanguage.nativeName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleClearChat}
                disabled={messages.length === 0 && !errorMsg}
                aria-label={t.clearChat}
                title={t.clearChat}
                className="egyxos-focus flex h-9 w-9 items-center justify-center rounded-full border border-[#0a0a0a]/25 bg-[#faf6ee] text-[#0a0a0a] hover:bg-[#ba965e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t.close}
                title={t.close}
                className="egyxos-focus flex h-9 w-9 items-center justify-center rounded-full border border-[#0a0a0a]/25 bg-[#0a0a0a] text-[#f4eee2] hover:bg-[#24211e] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Scrollable Message Thread */}
          <div
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
            aria-live="polite"
            style={{ fontFamily: 'var(--font-sans), var(--font-arabic)' }}
          >
            {/* Welcome card + bilingual starter prompts */}
            {messages.length === 0 && !isLoading && (
              <div className="space-y-4">
                <div className="rounded-2xl border-[2px] border-[#0a0a0a]/20 bg-[#faf6ee]/95 p-4 text-sm text-[#1c1610] leading-relaxed">
                  <p className="font-display font-bold text-[#0a0a0a] text-base">
                    {t.guideWelcome}
                  </p>
                  <p className="mt-1.5">
                    {t.guideIntro}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#5c5449] px-1">
                    {t.guideSuggested}
                  </p>
                  <div className="flex flex-col gap-2">
                    {CHAT_STARTER_PROMPTS[lang].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        dir="auto"
                        onClick={() => void sendMessage(prompt)}
                        className="egyxos-pill-gold egyxos-focus text-start rounded-2xl px-4 py-2.5 text-sm font-semibold cursor-pointer leading-snug"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Conversation History */}
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    dir="auto"
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm ${
                      isUser
                        ? 'bg-[#0a0a0a] text-[#f4eee2] rounded-br-sm'
                        : 'bg-[#faf6ee] text-[#0a0a0a] border-[2px] border-[#0a0a0a]/20 rounded-bl-sm shadow-sm'
                    }`}
                  >
                    {isUser ? (
                      <p className="leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text}
                      </p>
                    ) : (
                      <div className="space-y-0.5 break-words">
                        {renderFormattedText(msg.text)}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-[10px] font-medium text-[#5c5449] tabular-nums">
                    {isUser ? t.you : t.guideTitle} · {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-start">
                <div
                  className="flex items-center gap-2 rounded-2xl rounded-bl-sm border-[2px] border-[#0a0a0a]/20 bg-[#faf6ee] px-4 py-3 text-sm text-[#4a3f2f]"
                  role="status"
                >
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[#ba965e] animate-bounce [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 rounded-full bg-[#8c6730] animate-bounce [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 rounded-full bg-[#0a0a0a] animate-bounce" />
                  </span>
                  <span className="font-medium">{t.guideThinking}</span>
                </div>
              </div>
            )}

            {/* Error Alert with Retry */}
            {errorMsg && (
              <div
                role="alert"
                className="rounded-2xl border-[2px] border-[#7a2323] bg-[#fbeaea] p-3.5 text-sm text-[#5c1616]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="leading-snug break-words">{errorMsg}</p>
                    {lastFailedPrompt && (
                      <button
                        type="button"
                        onClick={() => void sendMessage(lastFailedPrompt, true)}
                        className="egyxos-focus inline-flex items-center gap-1.5 rounded-full border border-[#7a2323] bg-white px-3 py-1 text-xs font-bold text-[#5c1616] hover:bg-[#f4dcdc] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t.retry}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div ref={endOfMessagesRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t-[2px] border-[#0a0a0a]/20 bg-[#f7f2e7] p-3 shrink-0"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder={t.guidePlaceholder}
                aria-label={t.guidePlaceholder}
                dir="auto"
                maxLength={2000}
                disabled={isLoading}
                className="egyxos-focus flex-1 resize-none rounded-2xl border-[2px] border-[#0a0a0a]/25 bg-white px-4 py-2.5 text-sm text-[#0a0a0a] placeholder:text-[#786f62] max-h-28 focus:border-[#0a0a0a] disabled:opacity-60"
                style={{ fontFamily: 'var(--font-sans), var(--font-arabic)' }}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label={t.submitBtn}
                className="egyxos-pill-black egyxos-focus flex h-11 w-11 items-center justify-center rounded-full shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
              >
                <SendHorizontal className="w-5 h-5 text-[#bc965d]" />
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] text-[#5c5449]">
              {t.guideDisclaimer}
            </p>
          </form>
        </section>
      )}
    </>
  );
};

export default EGYXOSChatbot;
