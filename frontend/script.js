document.getElementById("chatTab").onclick = () => {
  document.getElementById("chat").style.display = "flex";
  document.getElementById("upload").style.display = "none";
  document.getElementById("chatTab").classList.add("active");
  document.getElementById("uploadTab").classList.remove("active");
};

document.getElementById("uploadTab").onclick = () => {
  document.getElementById("chat").style.display = "none";
  document.getElementById("upload").style.display = "flex";
  document.getElementById("uploadTab").classList.add("active");
  document.getElementById("chatTab").classList.remove("active");
};

document.getElementById("sendButton").onclick = async () => {
  const input = document.getElementById("messageInput");
  const msg = input.value.trim();
  if (!msg) return;

  const messages = document.getElementById("messages");
  const userMsg = document.createElement("div");
  userMsg.className = "msg user";
  userMsg.innerHTML = `<div class='bubble'>${msg}</div>`;
  messages.appendChild(userMsg);
  input.value = "";

  const res = await fetch("http://127.0.0.1:8000/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": "teste123"
    },
    body: JSON.stringify({ userId: "test_user", message: msg })
  });

  const data = await res.json();
  const botMsg = document.createElement("div");
  botMsg.className = "msg";
  botMsg.innerHTML = `<div class='bubble'>${data.reply || data.detail || "Erro ao responder."}</div>`;
  messages.appendChild(botMsg);
  messages.scrollTop = messages.scrollHeight;
};

document.getElementById("themeSwitch").addEventListener("change", function () {
  document.body.classList.toggle("dark", this.checked);
});