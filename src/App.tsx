import { useEffect, useRef, useState } from "react";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  isError?: boolean;
}

const INITIAL_GREETING: ChatMessage = {
  id: "greeting",
  role: "model",
  text: "안녕하세요!  무엇이든 물어보세요.",
};

function getCurrentViewLabel(): string {
  const hash = window.location.hash || "#/home";
  if (hash.startsWith("#/explore")) return "제품 탐색";
  if (hash.startsWith("#/compare")) return "제품 비교";
  if (hash.startsWith("#/certs")) return "인증 정보";
  if (hash.startsWith("#/b2b")) return "기업 서비스";
  if (hash.startsWith("#/product/")) return `제품 상세 (${hash.replace("#/product/", "")})`;
  return "홈";
}

export default function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== "greeting" && !m.isError)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: apiMessages,
          currentView: getCurrentViewLabel(),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };

      if (!res.ok || !data.reply) {
        throw new Error(
          data.error || "답변을 가져오는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요."
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: "model",
          text: data.reply as string,
        },
      ]);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.";
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "model",
          text: message,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  return (
    <>
      {isOpen && (
        <section
          className="eb-chatbot-window"
          role="dialog"
          aria-label="EcoBeauty Index 안내 챗봇"
        >
          <header className="eb-chatbot-header">
            <div className="eb-chatbot-title-wrap">
              <span className="eb-chatbot-title">EcoBeauty Index 안내 챗봇</span>
              <span className="eb-chatbot-subtitle">사이트 내용·평가 기준·제품 정보를 안내해 드려요</span>
            </div>
            <button
              type="button"
              className="eb-chatbot-close"
              onClick={() => setIsOpen(false)}
              aria-label="챗봇 닫기"
            >
              ×
            </button>
          </header>

          <div className="eb-chatbot-messages" aria-live="polite">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`eb-chatbot-row ${msg.role}${msg.isError ? " error" : ""}`}
              >
                <div className="eb-chatbot-bubble">{msg.text}</div>
              </div>
            ))}
            {isLoading && (
              <div className="eb-chatbot-row model loading">
                <div className="eb-chatbot-bubble">답변을 준비하고 있어요…</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="eb-chatbot-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="eb-chatbot-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="궁금한 내용을 입력해 주세요"
              aria-label="질문 입력"
            />
            <button
              type="submit"
              className="eb-chatbot-send"
              disabled={isLoading || !input.trim()}
            >
              전송
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="eb-chatbot-fab"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "챗봇 닫기" : "챗봇 열기"}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8A2.5 2.5 0 0 1 17.5 16H9l-4.2 3.6A.5.5 0 0 1 4 19.2V5.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="9.5" r="1" fill="currentColor" />
          <circle cx="12" cy="9.5" r="1" fill="currentColor" />
          <circle cx="15" cy="9.5" r="1" fill="currentColor" />
        </svg>
        <span>챗봇</span>
      </button>
    </>
  );
}
