// ---- Google Apps Script Web App URL (το δικό σου) ----
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyjiH4CAIztYDw72L5Hhm02xMrN7TYx403JrHiAZvbrCwezGbw5tYAG829AQZ6xpNTy/exec";

// helper: 10ψήφιο τηλέφωνο
const isValidPhone = (val) => /^[0-9]{10}$/.test((val || "").trim());

// Generic POST προς Apps Script με FormData
async function postToSheet(formEl, extra) {
  const fd = new FormData(formEl);
  Object.entries(extra || {}).forEach(([k,v]) => fd.append(k, v));
  const res = await fetch(SCRIPT_URL, { method: "POST", body: fd });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(data.error || "Αποτυχία αποστολής");
  return data;
}

// Προαιρετικό toast
function showToast(text) {
  const toast = document.createElement("div");
  toast.textContent = text;
  Object.assign(toast.style, {
    position:"fixed", top:"20px", right:"20px",
    background:"#13c16b", color:"#0b0d0c",
    padding:"10px 16px", borderRadius:"8px",
    fontWeight:"600", boxShadow:"0 2px 6px rgba(0,0,0,.3)", zIndex:9999
  });
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

document.addEventListener("DOMContentLoaded", () => {
  /* ===== GIFTS: εικόνες + φίλτρα ===== */
  const grid = document.getElementById("giftGrid");
  const citySel = document.getElementById("giftCity");
  const cats = document.getElementById("giftCats");

  if (grid && citySel && cats) {
    // set images από data-img
    grid.querySelectorAll(".gift-card").forEach(card => {
      const img = card.querySelector(".gift-card__img");
      if (img && card.dataset.img) img.src = card.dataset.img;
    });

    let activeCat = "all";
    const apply = () => {
      const cityVal = citySel.value;
      const cards = [...grid.querySelectorAll(".gift-card")];
      cards.forEach(c => c.style.display = "none");
      const filtered = cards.filter(c => {
        const okCity = cityVal === "all" || c.dataset.city === cityVal;
        const okCat  = activeCat === "all" || c.dataset.cat  === activeCat;
        return okCity && okCat;
      });
      filtered.slice(0,8).forEach(c => c.style.display = "");
    };

    citySel.addEventListener("change", apply);
    cats.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      cats.querySelectorAll(".chip").forEach(c => c.classList.remove("chip--active"));
      btn.classList.add("chip--active");
      activeCat = btn.dataset.cat || "all";
      apply();
    });

    apply();
  }

  /* ===== ΦΟΡΜΕΣ → Google Sheets ===== */
  // USER form
  const userForm = document.getElementById("userForm");
  if (userForm) {
    userForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = userForm.querySelector("#u_phone")?.value;
      if (!isValidPhone(phone)) {
        alert("Το τηλέφωνο (χρήστη) πρέπει να έχει 10 ψηφία.");
        return;
      }
      const msg = document.getElementById("u_msg");
      try {
        await postToSheet(userForm, { form: "users" });
        if (msg) msg.textContent = "Ευχαριστούμε! Η εγγραφή καταχωρήθηκε.";
        showToast("Η φόρμα στάλθηκε με επιτυχία!");
        userForm.reset();
      } catch (err) {
        if (msg) msg.textContent = "Σφάλμα: " + err.message;
      }
    });
  }

  // STORE form
  const storeForm = document.getElementById("storeForm");
  if (storeForm) {
    storeForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = storeForm.querySelector("#s_phone")?.value;
      if (!isValidPhone(phone)) {
        alert("Το τηλέφωνο (καταστήματος) πρέπει να έχει 10 ψηφία.");
        return;
      }
      const terms = storeForm.querySelector("#s_terms");
      if (!terms?.checked) {
        alert("Πρέπει να αποδεχτείς τους όρους συνεργασίας.");
        return;
      }
      const msg = document.getElementById("s_msg");
      try {
        await postToSheet(storeForm, { form: "stores" });
        if (msg) msg.textContent = "Ευχαριστούμε! Θα επικοινωνήσουμε άμεσα.";
        showToast("Η φόρμα στάλθηκε με επιτυχία!");
        storeForm.reset();
      } catch (err) {
        if (msg) msg.textContent = "Σφάλμα: " + err.message;
      }
    });
  }

  /* ===== FAQ search (μία φορά) ===== */
  const input = document.getElementById("faqSearch");
  const items = Array.from(document.querySelectorAll(".faq__item"));
  const counter = document.getElementById("faqCount");
  if (input && items.length) {
    const update = () => {
      const q = input.value.trim().toLowerCase();
      let visible = 0;
      items.forEach(d => {
        const match = !q || d.textContent.toLowerCase().includes(q);
        d.style.display = match ? "" : "none";
        if (match) visible++;
      });
      counter.textContent = q ? `Βρέθηκαν ${visible} αποτέλεσμα/τα` : "";
    };
    input.addEventListener("input", update);
    update();
  }

  /* ===== Modal Όρων ===== */
  const modal = document.getElementById("termsModal");
  const openBtn = document.getElementById("openTerms");
  const closeBtn = document.getElementById("closeTerms");
  if (modal && openBtn && closeBtn) {
    openBtn.addEventListener("click", (e) => { e.preventDefault(); modal.style.display = "flex"; });
    closeBtn.addEventListener("click", () => modal.style.display = "none");
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.style.display = "none"; });
  }
});
// χρήση του ίδιου SCRIPT_URL που έχεις ήδη
document.addEventListener("DOMContentLoaded", () => {
  const bForm = document.getElementById("birthdayForm");
  if (!bForm) return;

  bForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = bForm.querySelector("#b_ownerEmail").value.trim();
    if (!email) { alert("Συμπλήρωσε το email σου."); return; }

    const fd = new FormData(bForm);
    fd.append("form", "birthdays"); // <-- λέμε στο Script τι τύπος φόρμας είναι

    try {
      const res = await fetch(SCRIPT_URL, { method: "POST", body: fd });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Αποτυχία");

      document.getElementById("b_msg").textContent = "Έγινε! Θα σε ειδοποιήσουμε εγκαίρως.";
      bForm.reset();
    } catch (err) {
      document.getElementById("b_msg").textContent = "Σφάλμα: " + err.message;
    }
  });
});
// (προαιρετικό) φτιάξε calendar event στον default calendar του script owner
try {
  const cal = CalendarApp.getDefaultCalendar();
  // Μετατροπή σε φετινή ημερομηνία (ώστε να έχει υπενθύμιση φέτος)
  const dtParts = String(p.birthdayDate).split('-'); // YYYY-MM-DD
  const thisYear = new Date().getFullYear();
  const start = new Date(thisYear, Number(dtParts[1])-1, Number(dtParts[2]));
  const end   = new Date(thisYear, Number(dtParts[1])-1, Number(dtParts[2])+1);

  const ev = cal.createAllDayEvent(`🎂 ${p.friendName} γενέθλια`, start, end, {
    description: 'BirthdayGo reminder'
  });
  // reminder π.χ. leadDays πριν
  ev.addEmailReminder(Number(p.leadDays || '1') * 24 * 60);
} catch(e) { /* ignore if no permission */ }
document.querySelectorAll('.nav a').forEach(link => {
  link.addEventListener('click', function(e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});
 // === Hamburger menu ===
(function(){
  const toggle = document.querySelector('.nav-toggle');
  const nav    = document.getElementById('siteNav');
  if (!toggle || !nav) return;

  // backdrop
  let backdrop = document.querySelector('.nav-backdrop');
  if (!backdrop){
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);
  }

  const open = () => {
    document.body.classList.add('nav-open');
    toggle.setAttribute('aria-expanded','true');
  };
  const close = () => {
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded','false');
  };

  toggle.addEventListener('click', () => {
    if (document.body.classList.contains('nav-open')) close(); else open();
  });
  backdrop.addEventListener('click', close);

  // κλείσιμο όταν πατηθεί link
  nav.querySelectorAll('a').forEach(a=>{
    a.addEventListener('click', close);
  });

  // κλείσιμο με ESC
  document.addEventListener('keydown', (e)=>{
    if (e.key === 'Escape') close();
  });
})();
