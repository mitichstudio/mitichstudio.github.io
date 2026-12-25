const greeting = document.querySelector("#greeting");
const hour = new Date().getHours();

if (hour < 12) {
  greeting.textContent = "Good morning! ☀️";
} else if (hour < 18) {
  greeting.textContent = "Good afternoon! 👋";
} else {
  greeting.textContent = "Good evening! 🌙";
}

const themeBtn = document.querySelector("#theme");

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    themeBtn.textContent = "☀️";
  } else {
    themeBtn.textContent = "🌙";
  }
});

const copyBtn = document.querySelector("#copy");

copyBtn.addEventListener("click", () => {
  navigator.clipboard.writeText("mitichstudio@gmail.com");
  copyBtn.textContent = "✅ Copied!";

  setTimeout(() => {
    copyBtn.textContent = "📋 Copy my email";
  }, 2000);
});

const bio = document.querySelector(".bio");
const text = bio.textContent;
bio.textContent = "";

let i = 0;

function typeBio() {
  if (i < text.length) {
    bio.textContent += text[i];
    i++;
    setTimeout(typeBio, 40);
  }
}

typeBio();
