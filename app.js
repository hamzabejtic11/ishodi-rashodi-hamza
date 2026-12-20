import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js";
import {
  getFirestore, collection, addDoc, deleteDoc, doc, query, orderBy,
  onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

const CATEGORIES = {
  expense: ["Hrana", "Prijevoz", "Računi", "Škola", "Zabava", "Odjeća", "Ostalo"],
  income: ["Džeparac", "Plata", "Poklon", "Ostalo"]
};

const $ = (id) => document.getElementById(id);
const loginView = $("login-view"), appView = $("app-view");
const form = $("tx-form"), list = $("tx-list"), emptyMsg = $("empty");

let transactions = [];
let unsubscribe = null;

const fmt = (n) =>
  new Intl.NumberFormat("bs-BA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " KM";

const fmtDate = (iso) => {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}.`;
};

/* ---------- Prijava / odjava ---------- */
$("google-btn").addEventListener("click", async () => {
  $("login-error").textContent = "";
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    if (err.code !== "auth/popup-closed-by-user") {
      $("login-error").textContent = "Prijava nije uspjela: " + err.message;
    }
  }
});

$("logout-btn").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, (user) => {
  if (user) {
    loginView.hidden = true;
    appView.hidden = false;
    $("user-name").textContent = user.displayName || "Korisnik";
    $("user-email").textContent = user.email;
    $("user-photo").src = user.photoURL || "";
    initForm();
    listen(user.uid);
  } else {
    if (unsubscribe) unsubscribe();
    unsubscribe = null;
    transactions = [];
    appView.hidden = true;
    loginView.hidden = false;
  }
});

/* ---------- Obrazac ---------- */
function currentType() {
  return form.elements["type"].value;
}

function fillCategories() {
  const select = $("tx-category");
  select.replaceChildren(...CATEGORIES[currentType()].map((c) => new Option(c, c)));
}

function initForm() {
  fillCategories();
  if (!$("tx-date").value) $("tx-date").value = new Date().toISOString().slice(0, 10);
}

form.querySelectorAll('input[name="type"]').forEach((r) => r.addEventListener("change", fillCategories));

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const user = auth.currentUser;
  if (!user) return;

  const amount = parseFloat($("tx-amount").value);
  const description = $("tx-desc").value.trim();
  if (!description || !(amount > 0)) return;

  try {
    await addDoc(collection(db, "users", user.uid, "transactions"), {
      type: currentType(),
      description,
      amount: Math.round(amount * 100) / 100,
      category: $("tx-category").value,
      date: $("tx-date").value,
      createdAt: serverTimestamp()
    });
    $("tx-desc").value = "";
    $("tx-amount").value = "";
    $("tx-desc").focus();
  } catch (err) {
    alert("Spremanje nije uspjelo: " + err.message);
  }
});

/* ---------- Firestore (samo podaci prijavljenog korisnika) ---------- */
function listen(uid) {
  if (unsubscribe) unsubscribe();
  const q = query(collection(db, "users", uid, "transactions"), orderBy("date", "desc"));
  unsubscribe = onSnapshot(q, (snap) => {
    transactions = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    render();
  }, (err) => console.error("Firestore:", err.message));
}

/* ---------- Prikaz ---------- */
function render() {
  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = income - expense;

  $("sum-income").textContent = fmt(income);
  $("sum-expense").textContent = fmt(expense);
  $("sum-balance").textContent = fmt(balance);
  $("sum-balance").className = balance < 0 ? "expense" : "";

  const filter = $("filter").value;
  const shown = transactions.filter((t) => filter === "all" || t.type === filter);

  list.replaceChildren(...shown.map(rowFor));
  emptyMsg.hidden = shown.length > 0;
}

function rowFor(t) {
  const li = document.createElement("li");
  li.className = "tx " + t.type;

  const info = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = t.description;            // textContent => nema XSS-a
  const meta = document.createElement("span");
  meta.textContent = `${t.category} · ${fmtDate(t.date)}`;
  info.append(title, meta);

  const amount = document.createElement("b");
  amount.textContent = (t.type === "income" ? "+" : "−") + fmt(t.amount);

  const del = document.createElement("button");
  del.className = "del";
  del.setAttribute("aria-label", "Obriši transakciju " + t.description);
  del.textContent = "Obriši";
  del.addEventListener("click", async () => {
    if (!confirm("Obrisati ovu transakciju?")) return;
    await deleteDoc(doc(db, "users", auth.currentUser.uid, "transactions", t.id));
  });

  li.append(info, amount, del);
  return li;
}

$("filter").addEventListener("change", render);