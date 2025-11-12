import React, { useState } from "react";
const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
export default function Upload() {
  const [file, setFile] = useState(null);
  const [model, setModel] = useState("");
  const [uploader, setUploader] = useState("");
  const [status, setStatus] = useState("");
  async function onSubmit(e) {
    e.preventDefault();
    if (!file) return setStatus("Escolha um arquivo");
    setStatus("Enviando...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("model", model);
      formData.append("uploader", uploader);
      const headers = {};
      if (import.meta.env.VITE_BACKEND_API_KEY)
        headers["x-api-key"] = import.meta.env.VITE_BACKEND_API_KEY;
      const res = await fetch(`${BACKEND}/upload`, {
        method: "POST",
        headers,
        body: formData,
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setStatus("Upload feito. File ID: " + (data.file_id || "n/a"));
    } catch (err) {
      console.error(err);
      setStatus("Erro: " + err.message);
    }
  }
  return (
    <div className="upload-root">
      <form onSubmit={onSubmit}>
        <label>Arquivo (PDF ou TXT)</label>
        <input
          type="file"
          accept=".pdf,.txt"
          onChange={(e) => setFile(e.target.files[0])}
        />
        <label>Modelo (ex: Carrier XYZ)</label>
        <input
          type="text"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="Modelo"
        />
        <label>Uploader</label>
        <input
          type="text"
          value={uploader}
          onChange={(e) => setUploader(e.target.value)}
          placeholder="Seu nome"
        />
        <button type="submit">Enviar e Processar</button>
      </form>
      <p className="status">{status}</p>
    </div>
  );
}
