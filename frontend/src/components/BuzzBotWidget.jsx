import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, Send, Trash2, X } from "lucide-react";
import hiveMascot from "../assets/hive-mascot.PNG";
import { canUserAccess, findNavItem } from "../config/navItems";
import { useSession } from "../context/session";
import { clearBuzzBotChat, sendBuzzBotMessage } from "../services/api";
import { playButtonSound } from "../utils/buttonSound";
import { Link } from "react-router-dom";

// ----- Icon crop -----
const ICON_ZOOM = 2.2;
const ICON_FOCUS_X = 50;
const ICON_FOCUS_Y = 10;

const MAX_LENGTH = 1000;
const CLEARED_TEXT = "Chat cleared! How can I help you with HIVE? 🐝";

const WELCOME_MESSAGE = { id: "welcome", role: "bot", kind: "welcome" };

const ROLE_QUICK_PROMPTS = {
  seeker: [
    "Rooms under ₱4,000",
    "How does Find a Beestie work?",
    "How do I verify my PUP COR?",
  ],
  sharer: [
    "Tips for finding a roommate",
    "How to manage my Sharer listing",
    "Rooms under ₱4,000",
  ],
  keeper: [
    "Tips for pricing my room listing",
    "How to update listing availability",
    "How does Keeper ID verification work?",
  ],
};

function getBuzzBotPersona(user) {
  if (!user) return "seeker";
  if (user.role === "keeper") {
    return canUserAccess(user, findNavItem("beesties")) ? "sharer" : "keeper";
  }
  return "seeker";
}

function BuzzBotIcon({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`block shrink-0 overflow-hidden rounded-full ${className}`}
    >
      <img
        src={hiveMascot}
        alt=""
        className="h-full w-full object-cover"
        style={{
          objectPosition: `${ICON_FOCUS_X}% ${ICON_FOCUS_Y}%`,
          transform: `scale(${ICON_ZOOM})`,
          transformOrigin: `${ICON_FOCUS_X}% ${ICON_FOCUS_Y}%`,
        }}
      />
    </span>
  );
}

function WelcomeContent({ persona, onQuickPrompt }) {
  const prompts = ROLE_QUICK_PROMPTS[persona] ?? ROLE_QUICK_PROMPTS.seeker;

  return (
    <>
      <p>
        Hi there! I&apos;m <strong>BuzzBot</strong> 🐝 — your HIVE assistant!
      </p>
      <p className="mt-2">I can help you with:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {persona === "keeper" ? (
          <>
            <li>Pricing, inclusions &amp; posting room listings</li>
            <li>Updating room occupancy &amp; managing photos</li>
            <li>Keeper ID verification &amp; messaging Seekers</li>
            <li>Verified tenant reviews &amp; platform guidelines</li>
          </>
        ) : persona === "sharer" ? (
          <>
            <li>Matching with compatible Beestie roommates</li>
            <li>Managing your Sharer listing &amp; availability</li>
            <li>Room recommendations by budget or area</li>
            <li>Verification, messaging &amp; reviews on HIVE</li>
          </>
        ) : (
          <>
            <li>Room recommendations by budget or area</li>
            <li>How to browse &amp; filter Hives Hub listings</li>
            <li>Finding roommates with Find a Beestie!</li>
            <li>PUP COR verification, messaging &amp; reviews</li>
          </>
        )}
      </ul>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onQuickPrompt(prompt)}
            className="rounded-full border border-[#D3AF85]/70 bg-[#FFF9E8] px-2.5 py-1 text-left font-manrope text-[11px] font-semibold text-[#70420F] transition-colors hover:border-[#E59312] hover:bg-[#FFF0A6]"
          >
            {prompt}
          </button>
        ))}
      </div>
    </>
  );
}

function FormattedBotText({ text }) {
  const tokenRegex =
    /(\*\*\[[^\]]+\]\(\/[a-zA-Z0-9\-_/]+\)\*\*|\[[^\]]+\]\(\/[a-zA-Z0-9\-_/]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g;
  const tokens = text.split(tokenRegex);

  return (
    <span className="whitespace-pre-wrap">
      {tokens.map((part, idx) => {
        // Bold link: **[Label](/path)**
        const boldLinkMatch = part.match(
          /^\*\*\[([^\]]+)\]\((\/[a-zA-Z0-9\-_/]+)\)\*\*$/
        );
        if (boldLinkMatch) {
          return (
            <Link
              key={idx}
              to={boldLinkMatch[2]}
              className="font-bold text-[#B8750D] underline hover:text-[#70420F]"
            >
              {boldLinkMatch[1]}
            </Link>
          );
        }

        // Standard link: [Label](/path)
        const linkMatch = part.match(
          /^\[([^\]]+)\]\((\/[a-zA-Z0-9\-_/]+)\)$/
        );
        if (linkMatch) {
          return (
            <Link
              key={idx}
              to={linkMatch[2]}
              className="font-bold text-[#B8750D] underline hover:text-[#70420F]"
            >
              {linkMatch[1]}
            </Link>
          );
        }

        // Bold: **text**
        const boldMatch = part.match(/^\*\*([^*\n]+)\*\*$/);
        if (boldMatch) {
          return <strong key={idx}>{boldMatch[1]}</strong>;
        }

        // Italic: *text*
        const italicMatch = part.match(/^\*([^*\n]+)\*$/);
        if (italicMatch) {
          return <em key={idx}>{italicMatch[1]}</em>;
        }

        // Inline code: `text`
        const codeMatch = part.match(/^`([^`\n]+)`$/);
        if (codeMatch) {
          return (
            <code
              key={idx}
              className="rounded bg-[#FFF0A6]/60 px-1 py-0.5 font-mono text-xs text-[#70420F]"
            >
              {codeMatch[1]}
            </code>
          );
        }

        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
}

function Bubble({ message, persona, onQuickPrompt }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] wrap-break-word rounded-2xl px-3.5 py-2.5 font-manrope text-sm leading-6 ${
          isUser
            ? "rounded-br-md border border-[#E59312]/40 bg-[#F4B315]/30 text-[#1A141A]"
            : "rounded-bl-md border border-[#D3AF85]/40 bg-white text-[#1A141A]"
        } ${message.isError ? "italic text-red-700" : ""}`}
      >
        {message.kind === "welcome" ? (
          <WelcomeContent persona={persona} onQuickPrompt={onQuickPrompt} />
        ) : isUser || message.isError ? (
          <span className="whitespace-pre-wrap">{message.text}</span>
        ) : (
          <FormattedBotText text={message.text} />
        )}
      </div>
    </div>
  );
}

export default function BuzzBotWidget() {
  const { user } = useSession();
  const persona = getBuzzBotPersona(user);

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const launcherRef = useRef(null);
  const inputRef = useRef(null);
  const logRef = useRef(null);
  const nextId = useRef(0);
  const chatVersion = useRef(0);

  function makeMessage(role, messageText, extra = {}) {
    nextId.current += 1;
    return {
      id: `buzz-${nextId.current}`,
      role,
      text: messageText,
      ...extra,
    };
  }

  const handleClose = useCallback(() => {
    playButtonSound();
    setIsOpen(false);
    requestAnimationFrame(() => {
      launcherRef.current?.focus();
    });
  }, []);

  const handleOpen = useCallback(() => {
    playButtonSound();
    setIsOpen(true);
  }, []);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        handleClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  useEffect(() => {
    if (isOpen && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isSending, isOpen]);

  function handleClear() {
    chatVersion.current += 1;
    setIsSending(false);
    setMessages([makeMessage("bot", CLEARED_TEXT)]);
    clearBuzzBotChat();
    inputRef.current?.focus();
  }

  async function sendPrompt(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const version = chatVersion.current;

    setMessages((previous) => [...previous, makeMessage("user", trimmed)]);
    setText("");
    setIsSending(true);

    try {
      const { reply } = await sendBuzzBotMessage({ message: trimmed });

      if (version !== chatVersion.current) return;

      setMessages((previous) => [...previous, makeMessage("bot", reply)]);
    } catch {
      if (version !== chatVersion.current) return;

      setMessages((previous) => [
        ...previous,
        makeMessage("bot", "Failed to reach BuzzBot. Please try again.", {
          isError: true,
        }),
      ]);
    } finally {
      if (version === chatVersion.current) {
        setIsSending(false);
        inputRef.current?.focus();
      }
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await sendPrompt(text);
  }

  return (
    <>
      {/* Centered Right-Edge Vertical Tab Trigger (hidden completely while drawer is open so it never overlaps or intercepts clicks) */}
      <button
        ref={launcherRef}
        type="button"
        onClick={handleOpen}
        aria-expanded={isOpen}
        aria-controls="buzzbot-window"
        aria-label="Open BuzzBot AI Assistant"
        title="Ask BuzzBot"
        className={
          isOpen
            ? "hidden"
            : "fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-l-xl border border-r-0 border-[#B8750D] bg-linear-to-b from-[#FFF0A6] via-[#F4B315] to-[#E59312] px-2 py-3.5 text-[#1A141A] shadow-[-4px_4px_16px_rgba(66,55,56,0.22)] transition-all duration-200 hover:pr-3 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E5915] focus-visible:ring-offset-2 motion-reduce:transition-none"
        }
      >
        <ChevronLeft size={14} strokeWidth={2.6} aria-hidden="true" />
        <BuzzBotIcon className="h-6 w-6 border border-[#FFFCF5]/80" />
        <span className="[writing-mode:vertical-rl] rotate-180 font-barlow text-xs font-extrabold uppercase tracking-wider leading-none">
          BuzzBot
        </span>
      </button>

      {/* Mobile / Tablet Outside-Click Backdrop */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={handleClose}
          className="fixed inset-0 top-16 z-30 bg-[#1A141A]/30 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Docked Slide-Out Drawer Container */}
      <div
        className={`fixed bottom-0 right-0 top-16 z-40 flex lg:relative lg:bottom-auto lg:right-auto lg:top-auto lg:z-20 lg:h-full lg:shrink-0 ${
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {/* Unified Page-Fit Slide-Out Side Section */}
        <div
          id="buzzbot-window"
          aria-hidden={!isOpen}
          inert={!isOpen ? "" : undefined}
          className={`h-full overflow-hidden transition-[width] duration-300 ease-in-out motion-reduce:transition-none ${
            isOpen ? "w-[min(22.5rem,calc(100vw-2.5rem))] sm:w-90" : "w-0"
          }`}
        >
          <section
            aria-label="BuzzBot chat"
            className="flex h-full w-[min(22.5rem,calc(100vw-2.5rem))] flex-col border-l border-[#D3AF85]/70 bg-[#FFFCF5] shadow-[-8px_0_24px_rgba(66,55,56,0.12)] sm:w-90 lg:shadow-none"
          >
            {/* Sticky Header */}
            <header className="flex shrink-0 items-center justify-between gap-2 bg-[#E59312] px-4 py-3 text-[#1A141A]">
              <div className="flex min-w-0 items-center gap-2.5">
                <BuzzBotIcon className="h-9 w-9 border border-[#FFFCF5]/70" />
                <p className="min-w-0 truncate font-barlow text-lg font-extrabold leading-none">
                  BuzzBot{" "}
                  <span className="font-manrope text-xs font-semibold">
                    HIVE AI Assistant
                  </span>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear chat"
                  title="Clear chat"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[#1A141A]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A141A]"
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close BuzzBot"
                  title="Close BuzzBot"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1A141A]/20 bg-[#FFF9E8]/40 text-[#1A141A] transition-colors hover:bg-[#FFF9E8]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A141A]"
                >
                  <X size={18} strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Scrollable Messages */}
            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              aria-label="BuzzBot conversation"
              tabIndex={0}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#FFF9E8]/60 p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8E5915] [scrollbar-gutter:stable]"
            >
              {messages.map((message) => (
                <Bubble
                  key={message.id}
                  message={message}
                  persona={persona}
                  onQuickPrompt={(prompt) => sendPrompt(prompt)}
                />
              ))}

              {isSending && (
                <div role="status" className="flex justify-start">
                  <span className="sr-only">BuzzBot is typing</span>
                  <div
                    aria-hidden="true"
                    className="flex gap-1 rounded-2xl rounded-bl-md border border-[#D3AF85]/40 bg-white px-4 py-3"
                  >
                    {[0, 150, 300].map((delay) => (
                      <span
                        key={delay}
                        style={{ animationDelay: `${delay}ms` }}
                        className="h-2 w-2 rounded-full bg-[#D3AF85] motion-safe:animate-bounce"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
            {/* Pinned Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="flex shrink-0 items-center gap-2 border-t border-[#D3AF85]/40 bg-[#FFFCF5] p-3"
            >
              <label htmlFor="buzzbot-input" className="sr-only">
                Ask BuzzBot about HIVE
              </label>

              <input
                id="buzzbot-input"
                ref={inputRef}
                type="text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && event.nativeEvent?.isComposing) {
                    event.preventDefault();
                  }
                }}
                maxLength={MAX_LENGTH}
                autoComplete="off"
                enterKeyHint="send"
                placeholder="Ask me about HIVE..."
                className="h-11 min-w-0 flex-1 rounded-xl border border-[#D3AF85]/50 bg-white px-3.5 font-manrope text-sm text-[#1A141A] outline-none transition-colors placeholder:text-[#B5A69A] focus:border-[#F4B315]"
              />

              <button
                type="submit"
                disabled={!text.trim() || isSending}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E59312] text-[#1A141A] transition-colors hover:bg-[#F4B315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8E5915] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send size={18} aria-hidden="true" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
