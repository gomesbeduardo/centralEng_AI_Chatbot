import React, { useState, useRef } from "react";
const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
export default function Chat() {
  const [messages, setMessages] = useState([
    {
      from: "bot",
      text: "Olá, me diga seu problema e também a marca do aparelho, modelo e código de erro se houver.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();
  async function sendMessage(e) {
    e && e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setMessages((m) => [...m, { from: "user", text }]);
    setInput("");
    setLoading(true);
    try {
      const body = { userId: "tech-1", message: text };
      const headers = { "Content-Type": "application/json" };
      if (import.meta.env.VITE_BACKEND_API_KEY)
        headers["x-api-key"] = import.meta.env.VITE_BACKEND_API_KEY;
      const res = await fetch(`${BACKEND}/api/chat`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setMessages((m) => [
        ...m,
        { from: "bot", text: data.reply || "Sem resposta." },
      ]);
    } catch (err) {
      console.error(err);
      setMessages((m) => [
        ...m,
        { from: "bot", text: "Erro ao consultar backend: " + err.message },
      ]);
    } finally {
      setLoading(false);
      inputRef.current && inputRef.current.focus();
    }
  }
  return (
    <div className="chat-root">
      <div className="messages" role="log" aria-live="polite">
        {messages.map((m, i) => (
          <div
            key={i}
            className={"msg " + (m.from === "user" ? "user" : "bot")}
          >
            <div className="bubble">{m.text}</div>
          </div>
        ))}
      </div>
      <form className="composer" onSubmit={sendMessage}>
        <input
          ref={inputRef}
          placeholder="Descreva o problema..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Enviando..." : "Enviar"}
        </button>
      </form>
    </div>
  );
}
