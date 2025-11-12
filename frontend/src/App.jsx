import React, { useState } from "react";
import Chat from "./components/Chat";
import Upload from "./components/Upload";
export default function App() {
  const [view, setView] = useState("chat");
  return (
    <div className="container">
      <header>
        <h1>AC Support - MVP</h1>
        <nav>
          <button
            onClick={() => setView("chat")}
            className={view === "chat" ? "active" : ""}
          >
            Chat
          </button>
          <button
            onClick={() => setView("upload")}
            className={view === "upload" ? "active" : ""}
          >
            Upload
          </button>
        </nav>
      </header>
      <main>{view === "chat" ? <Chat /> : <Upload />}</main>
      <footer>
        <small>MVP - Frontend integrated with FastAPI backend</small>
      </footer>
    </div>
  );
}
