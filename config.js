// Apps Script-এর Web app লিঙ্ক (শেষে /exec) নিচে বসান
const API_URL = "https://script.google.com/macros/s/AKfycbzQwBFljFYlR7hzOq5S1GmRAac6sE__PjlyskecyyppwxkAdt30PbQYJSCHcHWZqV53ag/exec";

async function api(body) {
  if (!API_URL.startsWith("https://")) throw new Error("config.js ফাইলে API লিঙ্ক বসানো হয়নি");
  const res = await fetch(API_URL, { method: "POST", body: JSON.stringify(body) });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error);
  return data;
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
