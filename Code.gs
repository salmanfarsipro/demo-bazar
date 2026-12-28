// Google Sheet → Extensions → Apps Script-এ পেস্ট করুন। GitHub-এ তুলতে হবে না।
const sheet = (n) => SpreadsheetApp.getActive().getSheetByName(n);
const safe = (v) => "'" + String(v).trim();  // ফর্মুলা ঠেকায়, ফোনের 0 রাখে

function setup() {
  const ss = SpreadsheetApp.getActive();
  if (!sheet("Products")) {
    const s = ss.insertSheet("Products");
    s.appendRow(["id", "name", "price", "unit", "stock", "image"]);
    s.appendRow(["P1", "মরিচের গুঁড়া", 220, "৫০০ গ্রাম", 20, ""]);
    s.appendRow(["P2", "রাইস কুকার", 2500, "১টি", 5, ""]);
  }
  if (!sheet("Orders")) ss.insertSheet("Orders")
    .appendRow(["id", "date", "name", "phone", "address", "items", "total", "status"]);
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("ADMIN_TOKEN")) props.setProperty("ADMIN_TOKEN", Utilities.getUuid());
  Logger.log("ADMIN TOKEN: " + props.getProperty("ADMIN_TOKEN"));
}

function rows(n) {
  const [head, ...data] = sheet(n).getDataRange().getValues();
  return data.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
function need(cond, message) { if (!cond) throw new Error(message); }
function rowOf(n, id) {
  const i = rows(n).findIndex((r) => String(r.id) === String(id));
  need(i >= 0, "পাওয়া যায়নি");
  return i + 2;
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let out;
  try {
    lock.waitLock(20000);
    out = { ok: true, ...handle(JSON.parse(e.postData.contents)) };
  } catch (err) {
    out = { ok: false, error: err.message };
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle(q) {
  if (q.action === "products") return { products: rows("Products") };
  if (q.action === "order") return order(q);
  const secret = PropertiesService.getScriptProperties().getProperty("ADMIN_TOKEN");
  need(secret && q.token === secret, "ভুল টোকেন");
  if (q.action === "list") return { products: rows("Products"), orders: rows("Orders").reverse() };
  if (q.action === "delete") sheet("Products").deleteRow(rowOf("Products", q.id));
  if (q.action === "status") {
    need(["নতুন", "কনফার্ম", "ডেলিভারি", "বাতিল"].includes(q.status), "ভুল স্ট্যাটাস");
    sheet("Orders").getRange(rowOf("Orders", q.id), 8).setValue(q.status);
  }
  if (q.action === "save") {
    const p = q.product, price = Number(p.price), stock = Number(p.stock), image = String(p.image || "").trim();
    need(String(p.name).trim() && price > 0 && Number.isInteger(stock) && stock >= 0, "তথ্য ঠিক নেই");
    need(!image || /^[\w.-]+\.(jpe?g|png|webp)$/i.test(image), "ছবির নাম ইংরেজিতে, স্পেস ছাড়া দিন");
    const row = [p.id || "P" + Date.now(), safe(p.name), price, safe(p.unit), stock, image];
    if (p.id) sheet("Products").getRange(rowOf("Products", p.id), 1, 1, 6).setValues([row]);
    else sheet("Products").appendRow(row);
  }
  return {};
}

function order(q) {
  const name = String(q.name || "").trim().slice(0, 60);
  const address = String(q.address || "").trim().slice(0, 250);
  need(name && address && /^01[3-9]\d{8}$/.test(q.phone), "নাম, ঠিকানা বা মোবাইল ঠিক নেই");
  need(Array.isArray(q.items) && q.items.length, "কার্ট খালি");
  const products = rows("Products"), seen = {};
  let total = q.area === "in" ? 60 : 120;
  const lines = q.items.map((item) => {
    const i = products.findIndex((p) => String(p.id) === String(item.id));
    const qty = Number(item.qty), p = products[i];
    need(p && !seen[i] && Number.isInteger(qty) && qty > 0 && qty <= 50 && qty <= p.stock, "স্টক বা পরিমাণ ঠিক নেই, পেজ রিলোড দিন");
    seen[i] = true;
    total += p.price * qty;  // দাম সবসময় শিট থেকে
    return { row: i + 2, stock: p.stock - qty, text: p.name + " × " + qty };
  });
  const orderId = "D" + Date.now();
  sheet("Orders").appendRow([orderId, new Date(), safe(name), safe(q.phone), safe(address),
    safe(lines.map((l) => l.text).join(", ")), total, "নতুন"]);
  lines.forEach((l) => sheet("Products").getRange(l.row, 5).setValue(l.stock));
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "নতুন অর্ডার " + orderId, "মোট ৳" + total); } catch (err) {}
  return { orderId, total };
}
