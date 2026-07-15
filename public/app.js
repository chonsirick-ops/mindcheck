const sendBtn = document.getElementById("send");
const message = document.getElementById("message");
const output = document.getElementById("output");
const startBtn = document.getElementById("start");
const chips = document.querySelectorAll(".chip");
const companion = document.getElementById("companion");

// "Start my check-in" — the questionnaire is a later milestone, so for now
// we gently guide the user to the companion instead of pretending it exists.
startBtn?.addEventListener("click", () => {
  companion.scrollIntoView({ behavior: "smooth", block: "start" });
  message.focus();
});

// Quick-feeling chips prefill the message box (never auto-send).
chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const text = chip.textContent.replace(/^[^\w]+/, "").trim();
    message.value = message.value ? `${message.value} ${text}` : text;
    message.focus();
  });
});

async function sendMessage() {
  const text = message.value.trim();
  if (!text) {
    message.focus();
    return;
  }
  output.classList.add("is-thinking");
  output.textContent = "Milo is thinking… 💭";
  sendBtn.disabled = true;
  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await response.json();
    output.classList.remove("is-thinking");
    output.textContent = data.text || data.error || "Hmm, no reply came through. Try again in a moment.";
  } catch (error) {
    output.classList.remove("is-thinking");
    output.textContent = "It looks like the server isn't reachable. Please confirm it's running at http://localhost:3000.";
  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn?.addEventListener("click", sendMessage);

// Ctrl/Cmd + Enter to send.
message?.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") sendMessage();
});
