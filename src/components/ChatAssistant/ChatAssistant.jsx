import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuthHeader from "react-auth-kit/hooks/useAuthHeader";
import { FaTimes, FaPaperPlane } from "react-icons/fa";
import { axiosInstance } from "../../Utility/urlInstance.js";
import classes from "./ChatAssistant.module.css";

const MAX_LENGTH = 300; // keep in step with the backend limit

// Named after Sir M. Visvesvaraya (1861-1960), one of India's greatest engineers.
const BOT_NAME = "Visvesvaraya";
const INTRO = {
  from: "bot",
  text: `Namaste! I am ${BOT_NAME}, your assistant, named after Sir M. Visvesvaraya, one of the greatest engineers of India. How may I help you today?`,
  suggestions: [
    "How do I book a slot?",
    "Which equipment is available?",
    "How long is a booking period?",
  ],
  links: [],
};

// Turns email addresses in an answer into mailto links; everything else stays text.
const EMAIL_RE = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
const renderText = (text) =>
  text.split(EMAIL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={`mailto:${part}`}>
        {part}
      </a>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );

// Small original illustration of a wise Indian teacher (guru)
export function GuruAvatar({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="8 7 48 48" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="32" fill="#fde7b3" />
      <path d="M6 64C8 49 21 45 32 45s24 4 26 19z" fill="#e8791d" />
      <path d="M26 45l6 9 6-9" fill="#fff3d6" />
      <rect x="28" y="38" width="8" height="8" rx="3" fill="#b9794a" />
      <ellipse cx="32" cy="30" rx="12" ry="13.5" fill="#cf9560" />
      <path d="M20.5 31c1 15 22 15 23 0-2 7-6 9-11.500 9S22.500 38 20.500 31z" fill="#f7f7f7" />
      <path d="M27 36.500c3 2 7 2 10 0" stroke="#b9794a" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      <path d="M17.500 24c0-11 29-11 29 0-4-5-25-5-29 0z" fill="#fff" />
      <path d="M18 22c3-11 25-11 28 0-6-4-22-4-28 0z" fill="#fff" stroke="#e6dcc3" strokeWidth="0.8" />
      <path d="M18.200 23.500c8-4 19-4 27.600 0" stroke="#e8791d" strokeWidth="3" fill="none" />
      <circle cx="27" cy="29.500" r="1.500" fill="#3b2412" />
      <circle cx="37" cy="29.500" r="1.500" fill="#3b2412" />
      <path d="M24.500 26.500q2.500-1.500 5 0M34.500 26.500q2.500-1.500 5 0" stroke="#f3f3f3" strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <path d="M32 14.500v4.500" stroke="#c4271c" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// Floating help assistant, shown on every page for logged-in users.
function ChatAssistant() {
  const authHeader = useAuthHeader();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INTRO]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const logRef = useRef(null);
  const inputRef = useRef(null);
  const startedRef = useRef(false);

  const ask = async (question, { silent = false } = {}) => {
    const text = question.trim();
    if (!text || loading) return;
    if (!silent) setMessages((m) => [...m, { from: "user", text }]);
    setInput("");
    setLoading(true);
    try {
      const res = await axiosInstance.post(
        "/assistant/ask",
        { message: text },
        { headers: { Authorization: authHeader } },
      );
      const { answer, suggestions = [], links = [] } = res.data || {};
      setMessages((m) =>
        silent
          ? [{ ...INTRO, suggestions, links }] // role-aware chips under the intro
          : [...m, { from: "bot", text: answer, suggestions, links }],
      );
    } catch (error) {
      const serverMessage = error?.response?.data?.message;
      if (!silent) {
        setMessages((m) => [
          ...m,
          {
            from: "bot",
            text:
              serverMessage ||
              "I couldn't reach the server. Please check your connection and try again.",
            suggestions: [],
            links: [],
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  // First time the window opens: greet with role-specific suggestions
  useEffect(() => {
    if (open && !startedRef.current) {
      startedRef.current = true;
      ask("help", { silent: true });
    }
    if (open && inputRef.current) inputRef.current.focus();
    // eslint-disable-next-line
  }, [open]);

  // keep the newest message in view
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, loading, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    ask(input);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") setOpen(false);
  };

  const goTo = (to) => {
    navigate(to);
    setOpen(false);
  };

  const lastBotIndex = messages.reduce(
    (idx, m, i) => (m.from === "bot" ? i : idx),
    -1,
  );

  return (
    <>
      {open && (
        <section
          className={classes.panel}
          role="dialog"
          aria-label={`${BOT_NAME}, portal assistant`}
          onKeyDown={handleKeyDown}
        >
          <header className={classes.header}>
            <div className={classes.avatar}><GuruAvatar size={42} /></div>
            <div className={classes.heading}>
              <div className={classes.title}>{BOT_NAME}, your assistant</div>
              <div className={classes.subtitle}>
                Booking, equipment and how-to help
              </div>
            </div>
            <button
              type="button"
              className={classes.close}
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <FaTimes aria-hidden="true" />
            </button>
          </header>

          <div
            className={classes.log}
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`${classes.row} ${
                  m.from === "user" ? classes.rowUser : classes.rowBot
                }`}
              >
                <div
                  className={`${classes.bubble} ${
                    m.from === "user" ? classes.bubbleUser : classes.bubbleBot
                  }`}
                >
                  {renderText(m.text)}
                </div>

                {m.from === "bot" && m.links && m.links.length > 0 && (
                  <div className={classes.chips}>
                    {m.links.map((l) => (
                      <button
                        type="button"
                        key={l.to}
                        className={classes.linkChip}
                        onClick={() => goTo(l.to)}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                )}

                {i === lastBotIndex && !loading && m.suggestions && m.suggestions.length > 0 && (
                  <div className={classes.chips}>
                    {m.suggestions.map((s) => (
                      <button
                        type="button"
                        key={s}
                        className={classes.chip}
                        onClick={() => ask(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className={`${classes.row} ${classes.rowBot}`}>
                <div className={`${classes.bubble} ${classes.bubbleBot} ${classes.typing}`} aria-label="Assistant is typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
          </div>

          <form className={classes.form} onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              className={classes.input}
              type="text"
              value={input}
              maxLength={MAX_LENGTH}
              placeholder="Ask about booking or equipment"
              aria-label="Your question"
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className={classes.send}
              disabled={!input.trim() || loading}
              aria-label="Send question"
            >
              <FaPaperPlane aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={classes.fab}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close assistant" : `Open assistant, ${BOT_NAME}`}
        aria-expanded={open}
      >
        {open ? <FaTimes aria-hidden="true" /> : <GuruAvatar size={52} />}
      </button>
    </>
  );
}

export default ChatAssistant;
