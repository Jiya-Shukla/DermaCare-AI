import { useEffect, useRef, useState } from "react";
import { api } from "../api";

// turns **bold** into <strong>
function format(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

const SUGGESTIONS = [
  "What causes acne?",
  "Eczema me kya karna chahiye?",
  "Daily skincare tips",
  "Fungal infection se kaise bachein?",
];

export default function AIAssistant() {
  const role = localStorage.getItem("role");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async (msg) => {
    const question = (msg ?? text).trim();
    if (!question || loading) return;
    setMessages((m) => [...m, { from: "me", text: question }]);
    setText("");
    setLoading(true);
    try {
      const data = await api("/ai/chat", { method: "POST", body: { message: question } });
      setMessages((m) => [...m, { from: "ai", text: data.reply }]);
    } catch (err) {
      setMessages((m) => [...m, { from: "ai", text: "⚠️ " + err.message, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>🤖 SkinAssist (AI Skin Assistant)</h1>
        <p>{role === "patient"
          ? "Ask about your treatment, medicines, appointments or skin care"
          : "Ask general skin health questions"}</p>
      </div>
      <div className="alert warn">⚠️ General educational information only. It is not a diagnosis and does not replace a doctor.</div>

      <div className="chat card">
        <div className="chat-body">
          {messages.length === 0 && (
            <div className="chat-empty">
              <h2>👋 Hello!</h2>
              <p>Try one of these:</p>
              <div className="chips">
                {SUGGESTIONS.map((s) => (
                  <button key={s} className="chip" onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={"bubble " + m.from + (m.error ? " err" : "")}>
              {format(m.text)}
            </div>
          ))}
          {loading && <div className="bubble ai">Thinking...</div>}
          <div ref={endRef} />
        </div>
        <div className="chat-input">
          <input value={text} onChange={(e) => setText(e.target.value)}
                 onKeyDown={(e) => e.key === "Enter" && send()}
                 placeholder="Ask a skin-related question..." />
          <button className="btn primary" onClick={() => send()} disabled={loading || !text.trim()}>Send</button>
        </div>
      </div>
    </div>
  );
}
