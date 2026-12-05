/* ==========================================================
   RentTrust – application logic (vanilla JS, hash router)
   ========================================================== */

const KEY = "renttrust_v1";
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = n => "₹" + Number(n).toLocaleString("en-IN");

/* ---------- persistent state (localStorage) ---------- */
function defaultDB() {
  return {
    session: null,
    properties: JSON.parse(JSON.stringify(SEED_PROPERTIES)),
    saved: [],
    requests: [
      { id: 101, propId: 2, tenant: "Aarav Patil", msg: "Interested from 1 Jan. Can we visit on Sunday?", status: "Pending", date: "3 Dec 2026" }
    ],
    payments: [
      { id: 1, label: "Rent – December 2026", amount: 24000, due: "5 Dec 2026", status: "Due" },
      { id: 2, label: "Electricity – November", amount: 1640, due: "10 Nov 2026", status: "Paid" },
      { id: 3, label: "Maintenance – November", amount: 1500, due: "5 Nov 2026", status: "Paid" }
    ],
    complaints: [
      { id: 1, title: "Bathroom tap leaking", cat: "Plumbing", priority: "High", status: "In progress", date: "1 Dec 2026", photo: "tap.jpg" },
      { id: 2, title: "Ceiling fan wobbling", cat: "Electrical", priority: "Medium", status: "Resolved", date: "20 Nov 2026", photo: "" }
    ],
    agreement: { propId: 1, text: SAMPLE_AGREEMENT, verified: false },
    inspection: {
      moveIn: Object.fromEntries(INSPECTION_ITEMS.map(i => [i, "Excellent"])),
      moveOut: Object.fromEntries(INSPECTION_ITEMS.map(i => [i, "Good"])),
      deductions: []
    },
    rentalsActive: [1]
  };
}
let DB = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.properties) return d; } catch (e) {}
  return defaultDB();
}
function save() { localStorage.setItem(KEY, JSON.stringify(DB)); }

/* ---------- helpers ---------- */
function toast(msg, type = "") {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast show " + type;
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.className = "toast"), 2600);
}
function openModal(html) { $("#modal").innerHTML = `<div class="modal">${html}</div>`; $("#modal").hidden = false; }
function closeModal() { $("#modal").hidden = true; }
function go(hash) { location.hash = hash; }
const me = () => DB.session;
const initials = n => (n || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();

/* ---------- AI: extract key terms from agreement text (regex demo) ---------- */
function extractTerms(text) {
  const pick = re => { const m = text.match(re); return m ? m[1].trim() : null; };
  return {
    rent: pick(/rent(?:\s+amount)?[^\d₹Rs]*(?:₹|Rs\.?)\s*([\d,]+)/i) && "₹" + pick(/rent(?:\s+amount)?[^\d₹Rs]*(?:₹|Rs\.?)\s*([\d,]+)/i),
    deposit: pick(/deposit[^\d₹Rs]*(?:₹|Rs\.?)\s*([\d,]+)/i) && "₹" + pick(/deposit[^\d₹Rs]*(?:₹|Rs\.?)\s*([\d,]+)/i),
    duration: pick(/(?:duration|lease term|term)[^\d]*(\d+\s*(?:months?|years?))/i),
    notice: pick(/notice(?:\s+period)?[^\d]*(\d+\s*(?:days?|months?))/i)
  };
}

/* ---------- Views ---------- */
const views = {};

views.home = () => `
<section class="hero">
  <div class="container">
    <span class="eyebrow">🔐 Transparent renting, end to end</span>
    <h1>Find your next home and <span>manage it</span> without the paperwork.</h1>
    <p class="lead">Search verified rentals, sign digitally, track rent and deposits, raise complaints and document property condition with AI-assisted checks.</p>
    <form class="search-card" data-form="search">
      <select name="city">
        <option value="">All cities</option>
        ${[...new Set(DB.properties.map(p => p.city))].map(c => `<option>${c}</option>`).join("")}
      </select>
      <select name="bhk">
        <option value="">Any BHK</option><option value="1">1 BHK</option><option value="2">2 BHK</option><option value="3">3 BHK+</option>
      </select>
      <input name="q" placeholder="Locality, project or landmark" />
      <button class="btn btn-primary" type="submit">Search rentals</button>
    </form>
    <div class="tabs-hero">
      <span class="chip" data-action="quick" data-q="type=Apartment">Apartments</span>
      <span class="chip" data-action="quick" data-q="type=Villa">Villas</span>
      <span class="chip" data-action="quick" data-q="furnishing=Furnished">Furnished</span>
      <span class="chip" data-action="quick" data-q="verified=1">Verified only</span>
      <span class="chip" data-action="quick" data-q="city=Ahilyanagar">Ahilyanagar</span>
    </div>
  </div>
</section>

<div class="container stats">
  <div class="stat"><strong>${DB.properties.length}+</strong><span>Listings across 4 cities</span></div>
  <div class="stat"><strong>4 fields</strong><span>Auto-extracted from agreements</span></div>
  <div class="stat"><strong>100%</strong><span>Human-verified AI outputs</span></div>
  <div class="stat"><strong>0</strong><span>Brokerage fees for tenants</span></div>
</div>

<section class="block container">
  <div class="section-head">
    <div><h2>Featured rentals</h2><p>Hand-picked homes with verified owners</p></div>
    <a class="link-more" href="#/listings">View all →</a>
  </div>
  <div class="grid-3">${DB.properties.slice(0, 3).map(propMini).join("")}</div>
</section>

<section class="block" style="background:#fff">
  <div class="container">
    <div class="section-head"><div><h2>Everything in one place</h2><p>Built for tenants, landlords and administrators</p></div></div>
    <div class="grid-3">
      ${[
        ["🔎", "Smart search", "Filter by city, BHK, budget, furnishing and verified status.", "#dff2ef"],
        ["📄", "Digital agreements", "Store agreements securely and let AI pull out rent, deposit, duration and notice period.", "#ffe8dd"],
        ["💳", "Rent & bill tracking", "Rent, electricity, maintenance and deposits with a clear payment history.", "#fff3d1"],
        ["🛠️", "Maintenance complaints", "Raise issues with photos, track status and see landlord responses.", "#e4f0ff"],
        ["📸", "Move-in / move-out check", "Compare inspection records to highlight possible changes in condition.", "#f2e8ff"],
        ["🧾", "Deposit settlement", "Transparent deductions, refund calculation and approval workflow.", "#e3f7ec"]
      ].map(([i, t, d, bg]) => `<div class="feature"><div class="ico" style="background:${bg}">${i}</div><h3>${t}</h3><p>${d}</p></div>`).join("")}
    </div>
  </div>
</section>

<section class="block container">
  <div class="section-head"><div><h2>How RentTrust works</h2><p>From search to deposit refund in four steps</p></div></div>
  <div class="grid-4 steps">
    <div class="step"><h3>Search & shortlist</h3><p>Find verified homes and save your favourites.</p></div>
    <div class="step"><h3>Request & agree</h3><p>Send a rental request and upload the agreement.</p></div>
    <div class="step"><h3>Live & track</h3><p>Pay rent, log complaints and keep records together.</p></div>
    <div class="step"><h3>Inspect & settle</h3><p>Compare move-in and move-out condition, then settle the deposit.</p></div>
  </div>
  <div class="cta" style="margin-top:50px">
    <div><h2>Ready to rent with clarity?</h2><p>Create a free account in under a minute.</p></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a class="btn btn-light" href="#/register">Create account</a>
      <a class="btn btn-ghost" style="color:#fff;border-color:#fff" href="#/listings">Browse rentals</a>
    </div>
  </div>
</section>`;

function propMini(p) {
  return `
  <div class="prop-card" style="grid-template-columns:1fr" data-action="open" data-id="${p.id}">
    <div class="prop-media" style="background:${p.grad};min-height:170px">
      ${p.verified ? `<span class="badge verified">✔ Verified</span>` : ""}
      <span>${p.icon}</span>
    </div>
    <div class="prop-body">
      <h3>${esc(p.title)}</h3>
      <div class="loc">📍 ${esc(p.locality)}, ${esc(p.city)}</div>
      <div class="price">${inr(p.rent)} <small>/ month</small></div>
    </div>
  </div>`;
}

views.listings = (params) => {
  const f = {
    city: params.get("city") || "", type: params.get("type") || "", bhk: params.get("bhk") || "",
    furnishing: params.get("furnishing") || "", max: params.get("max") || "", q: params.get("q") || "",
    verified: params.get("verified") || "", sort: params.get("sort") || "relevance"
  };
  let list = DB.properties.filter(p =>
    (!f.city || p.city === f.city) &&
    (!f.type || p.type === f.type) &&
    (!f.bhk || (f.bhk === "3" ? p.bhk >= 3 : p.bhk === +f.bhk)) &&
    (!f.furnishing || p.furnishing === f.furnishing) &&
    (!f.max || p.rent <= +f.max) &&
    (!f.verified || p.verified) &&
    (!f.q || (p.title + p.locality + p.city).toLowerCase().includes(f.q.toLowerCase()))
  );
  if (f.sort === "low") list.sort((a, b) => a.rent - b.rent);
  if (f.sort === "high") list.sort((a, b) => b.rent - a.rent);
  const cities = [...new Set(DB.properties.map(p => p.city))];
  const types = [...new Set(DB.properties.map(p => p.type))];
  return `
  <div class="page-head"><div class="container">
    <h1>Rentals ${f.city ? "in " + esc(f.city) : "across India"}</h1>
    <p>${list.length} properties match your search</p>
  </div></div>
  <div class="container layout">
    <aside class="filters" id="filters">
      <h3>Filters <button class="reset" data-action="reset">Reset</button></h3>
      <div class="filter-group"><label class="lbl">City</label>
        <select data-filter="city"><option value="">All</option>${cities.map(c => `<option ${c === f.city ? "selected" : ""}>${c}</option>`).join("")}</select></div>
      <div class="filter-group"><label class="lbl">Property type</label>
        <select data-filter="type"><option value="">All</option>${types.map(c => `<option ${c === f.type ? "selected" : ""}>${c}</option>`).join("")}</select></div>
      <div class="filter-group"><label class="lbl">BHK</label>
        <select data-filter="bhk"><option value="">Any</option>
          <option value="1" ${f.bhk === "1" ? "selected" : ""}>1 BHK</option>
          <option value="2" ${f.bhk === "2" ? "selected" : ""}>2 BHK</option>
          <option value="3" ${f.bhk === "3" ? "selected" : ""}>3 BHK+</option></select></div>
      <div class="filter-group"><label class="lbl">Max rent (₹)</label>
        <input type="number" data-filter="max" value="${f.max}" placeholder="e.g. 30000" /></div>
      <div class="filter-group"><label class="lbl">Furnishing</label>
        <select data-filter="furnishing"><option value="">Any</option>
          ${["Furnished", "Semi-furnished", "Unfurnished"].map(x => `<option ${x === f.furnishing ? "selected" : ""}>${x}</option>`).join("")}</select></div>
      <label class="check"><input type="checkbox" data-filter="verified" ${f.verified ? "checked" : ""}/> Verified owners only</label>
    </aside>
    <section>
      <div class="toolbar">
        <span class="count">${list.length} results</span>
        <select data-filter="sort">
          <option value="relevance">Sort: Relevance</option>
          <option value="low" ${f.sort === "low" ? "selected" : ""}>Rent: low to high</option>
          <option value="high" ${f.sort === "high" ? "selected" : ""}>Rent: high to low</option>
        </select>
      </div>
      <div class="prop-list">
        ${list.length ? list.map(propCard).join("") : `<div class="empty"><h3>No homes match these filters</h3><p>Try widening your budget or clearing a filter.</p></div>`}
      </div>
    </section>
  </div>`;
};

function propCard(p) {
  const saved = DB.saved.includes(p.id);
  return `
  <article class="prop-card" data-action="open" data-id="${p.id}">
    <div class="prop-media" style="background:${p.grad}">
      ${p.verified ? `<span class="badge verified">✔ Verified</span>` : `<span class="badge">Unverified</span>`}
      <button class="save-btn" data-action="save" data-id="${p.id}" title="Save">${saved ? "❤️" : "🤍"}</button>
      <span>${p.icon}</span>
    </div>
    <div class="prop-body">
      <h3>${esc(p.title)}</h3>
      <div class="loc">📍 ${esc(p.locality)}, ${esc(p.city)} · Posted ${esc(p.posted)}</div>
      <div class="specs">
        <span class="spec">${p.bhk} BHK</span><span class="spec">${p.area} sq ft</span>
        <span class="spec">${esc(p.furnishing)}</span><span class="spec">${esc(p.type)}</span>
      </div>
      <div class="price">${inr(p.rent)} <small>/ month · Deposit ${inr(p.deposit)}</small></div>
      <div class="prop-foot">
        <span class="muted">Available: ${esc(p.available)}</span>
        <button class="btn btn-dark btn-sm" data-action="open" data-id="${p.id}">View details</button>
      </div>
    </div>
  </article>`;
}

views.property = (id) => {
  const p = DB.properties.find(x => x.id === +id);
  if (!p) return `<div class="container" style="padding:80px 0"><h2>Property not found</h2><a class="link-more" href="#/listings">Back to listings</a></div>`;
  const saved = DB.saved.includes(p.id);
  return `
  <div class="container detail-wrap">
    <div>
      <div class="detail-hero" style="background:${p.grad}">${p.icon}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 10px;gap:10px;flex-wrap:wrap">
        <div>
          <h1 style="font-size:28px">${esc(p.title)}</h1>
          <div class="loc" style="font-size:15px">📍 ${esc(p.locality)}, ${esc(p.city)}</div>
        </div>
        <div>${p.verified ? `<span class="pill ok">✔ Verified listing</span>` : `<span class="pill warn">Unverified</span>`}</div>
      </div>
      <div class="card"><h2>Key details</h2>
        <div class="kv">
          <div><small>Rent / month</small><strong>${inr(p.rent)}</strong></div>
          <div><small>Security deposit</small><strong>${inr(p.deposit)}</strong></div>
          <div><small>Area</small><strong>${p.area} sq ft</strong></div>
          <div><small>Configuration</small><strong>${p.bhk} BHK</strong></div>
          <div><small>Furnishing</small><strong>${esc(p.furnishing)}</strong></div>
          <div><small>Floor</small><strong>${esc(p.floor)}</strong></div>
        </div>
      </div>
      <div class="card"><h2>About this home</h2><p class="muted" style="font-size:15px">${esc(p.desc)}</p></div>
      <div class="card"><h2>Amenities</h2><div class="amen">${p.amenities.map(a => `<span>✓ ${esc(a)}</span>`).join("")}</div></div>
      <div class="card"><h2>Location</h2>
        <div style="height:200px;border-radius:14px;background:repeating-linear-gradient(45deg,var(--teal-100) 0 12px,#fff 12px 24px);display:grid;place-items:center;color:var(--teal-700);font-weight:700">
          📍 ${esc(p.locality)}, ${esc(p.city)} <span class="muted" style="display:block;font-weight:500">(map integration point for Google Maps API)</span>
        </div>
      </div>
    </div>
    <aside class="sticky-card">
      <div class="card">
        <div class="price" style="font-size:32px">${inr(p.rent)} <small>/ month</small></div>
        <p class="muted" style="margin:4px 0 16px">Deposit ${inr(p.deposit)} · Available ${esc(p.available)}</p>
        <div class="owner">
          <div class="avatar">${initials(p.owner)}</div>
          <div><strong>${esc(p.owner)}</strong><div class="muted" style="font-size:13px">Owner · ${p.verified ? "ID verified" : "ID pending"}</div></div>
        </div>
        <button class="btn btn-primary btn-block" data-action="request" data-id="${p.id}">Send rental request</button>
        <button class="btn btn-ghost btn-block" style="margin-top:10px" data-action="save" data-id="${p.id}">${saved ? "❤️ Saved" : "🤍 Save property"}</button>
        <div class="ai-note">🤖 AI reads uploaded agreements to suggest rent, deposit, duration and notice period. You confirm every value.</div>
      </div>
    </aside>
  </div>`;
};

/* ---------- Auth ---------- */
views.login = () => `
<div class="auth-wrap">
  <div class="auth-side">
    <h1>Welcome back to RentTrust</h1>
    <p>Your rentals, payments, complaints and inspections – all in one secure dashboard.</p>
    <ul><li>Role-based access for tenants, landlords & admins</li><li>AI suggestions that always need your verification</li><li>Complete, time-stamped rental history</li></ul>
  </div>
  <div class="auth-form"><div class="auth-box">
    <h2>Log in</h2><p>Choose your role and sign in.</p>
    <div class="role-tabs" id="roleTabs">
      <button class="on" data-action="role" data-role="tenant">Tenant</button>
      <button data-action="role" data-role="landlord">Landlord</button>
      <button data-action="role" data-role="admin">Admin</button>
    </div>
    <form data-form="login">
      <div class="field"><label>Email</label><input name="email" type="email" required value="tenant@renttrust.in" /></div>
      <div class="field"><label>Password</label><input name="password" type="password" required value="tenant123" /></div>
      <button class="btn btn-primary btn-block" type="submit">Log in</button>
    </form>
    <div class="demo-box"><p>Demo accounts (stored in your browser only):</p>
      <div class="row">
        ${DEMO_ACCOUNTS.map(a => `<button class="btn btn-sm btn-ghost" data-action="demo" data-role="${a.role}">${a.role}</button>`).join("")}
      </div></div>
    <p class="muted" style="margin-top:18px">New here? <a class="link-more" href="#/register">Create an account</a></p>
  </div></div>
</div>`;

views.register = () => `
<div class="auth-wrap">
  <div class="auth-side">
    <h1>Rent smarter, rent clearer</h1>
    <p>Set up your profile in under a minute. Landlords can list properties; tenants can search and track everything.</p>
    <ul><li>No brokerage for tenants</li><li>Verified profiles build trust</li><li>Your data is protected by role-based access</li></ul>
  </div>
  <div class="auth-form"><div class="auth-box">
    <h2>Create your account</h2><p>It takes less than a minute.</p>
    <form data-form="register">
      <div class="field"><label>Full name</label><input name="name" required placeholder="Your full name" /></div>
      <div class="form-row">
        <div class="field"><label>Email</label><input name="email" type="email" required placeholder="you@email.com" /></div>
        <div class="field"><label>Mobile</label><input name="phone" required pattern="[0-9]{10}" placeholder="10-digit number" /></div>
      </div>
      <div class="field"><label>I am a</label>
        <select name="role"><option value="tenant">Tenant – looking for a home</option><option value="landlord">Landlord – listing a property</option></select></div>
      <div class="field"><label>Password</label><input name="password" type="password" minlength="6" required placeholder="Minimum 6 characters" /></div>
      <button class="btn btn-primary btn-block" type="submit">Create account</button>
    </form>
    <p class="muted" style="margin-top:18px">Already registered? <a class="link-more" href="#/login">Log in</a></p>
  </div></div>
</div>`;

/* ---------- Dashboards ---------- */
const TENANT_NAV = [["overview", "🏠", "Overview"], ["rental", "📄", "My rental & AI"], ["payments", "💳", "Payments & bills"], ["complaints", "🛠️", "Complaints"], ["inspection", "📸", "Inspection"], ["deposit", "🧾", "Deposit settlement"], ["requests", "📬", "My requests"]];
const LANDLORD_NAV = [["overview", "🏠", "Overview"], ["properties", "🏢", "My properties"], ["requests", "📬", "Rental requests"], ["payments", "💳", "Rent received"], ["complaints", "🛠️", "Complaints"], ["inspection", "📸", "Inspection"], ["deposit", "🧾", "Deposit settlement"]];
const ADMIN_NAV = [["overview", "🏠", "Overview"], ["users", "👥", "Users"], ["properties", "🏢", "Listings verification"]];

let dashTab = "overview";

views.dashboard = () => {
  const u = me();
  if (!u) return views.login();
  const nav = u.role === "tenant" ? TENANT_NAV : u.role === "landlord" ? LANDLORD_NAV : ADMIN_NAV;
  if (!nav.find(n => n[0] === dashTab)) dashTab = "overview";
  return `
  <div class="dash">
    <aside class="side">
      <div class="who"><div class="avatar">${initials(u.name)}</div><div><strong>${esc(u.name)}</strong><small>${u.role}</small></div></div>
      ${nav.map(([k, i, l]) => `<button class="${dashTab === k ? "on" : ""}" data-action="tab" data-tab="${k}">${i} ${l}</button>`).join("")}
      <button class="logout" data-action="logout">⎋ Log out</button>
    </aside>
    <section class="dash-main">${dashPanel(u.role)}</section>
  </div>`;
};

function dashPanel(role) {
  const t = dashTab;
  const head = (h, s) => `<h1>${h}</h1><p class="sub">${s}</p>`;
  if (role === "admin") {
    if (t === "users") return head("Users", "Registered accounts on RentTrust") + `
      <div class="card"><table><tr><th>Name</th><th>Role</th><th>Status</th></tr>
      ${DEMO_ACCOUNTS.map(a => `<tr><td>${a.name}</td><td style="text-transform:capitalize">${a.role}</td><td><span class="pill ok">Active</span></td></tr>`).join("")}
      </table></div>`;
    if (t === "properties") return head("Listing verification", "Approve or revoke verified status for listings") + `
      <div class="card"><table><tr><th>Property</th><th>City</th><th>Owner</th><th>Status</th><th></th></tr>
      ${DB.properties.map(p => `<tr><td>${esc(p.title)}</td><td>${p.city}</td><td>${esc(p.owner)}</td>
        <td><span class="pill ${p.verified ? "ok" : "warn"}">${p.verified ? "Verified" : "Pending"}</span></td>
        <td><button class="btn btn-sm btn-ghost" data-action="verify" data-id="${p.id}">${p.verified ? "Revoke" : "Verify"}</button></td></tr>`).join("")}
      </table></div>`;
    return adminOverview();
  }
  if (role === "landlord") {
    if (t === "properties") return head("My properties", "Add and manage your listings") + landlordAddProperty() + `
      <div class="card"><table><tr><th>Property</th><th>Rent</th><th>Status</th></tr>
      ${DB.properties.filter(p => p.owner === me().name || p.owner === "Rajesh Deshmukh").map(p => `<tr><td>${esc(p.title)}</td><td>${inr(p.rent)}</td><td><span class="pill ${p.verified ? "ok" : "warn"}">${p.verified ? "Verified" : "Pending review"}</span></td></tr>`).join("")}
      </table></div>`;
    if (t === "requests") return head("Rental requests", "Accept or decline tenant requests") + requestsTable(true);
    if (t === "payments") return head("Rent received", "Mark rent as received and view history") + paymentsTable(true);
    if (t === "complaints") return head("Maintenance complaints", "Assign repairs and update status") + complaintsTable(true);
    if (t === "inspection") return head("Move-in / move-out inspection", "Record and compare property condition") + inspectionPanel();
    if (t === "deposit") return head("Deposit settlement", "Propose deductions and approve refunds") + depositPanel();
    return landlordOverview();
  }
  // tenant
  if (t === "rental") return head("My rental & AI review", "Stored agreement with AI-extracted terms") + rentalPanel();
  if (t === "payments") return head("Payments & bills", "Rent, electricity and maintenance history") + paymentsTable(false);
  if (t === "complaints") return head("Maintenance complaints", "Raise and track issues") + complaintForm() + complaintsTable(false);
  if (t === "inspection") return head("Move-in / move-out inspection", "Compare condition to highlight possible changes") + inspectionPanel();
  if (t === "deposit") return head("Deposit settlement", "Review deductions and refund") + depositPanel();
  if (t === "requests") return head("My requests", "Track rental requests you have sent") + requestsTable(false);
  return tenantOverview();
}

function tenantOverview() {
  const due = DB.payments.filter(p => p.status === "Due");
  const open = DB.complaints.filter(c => c.status !== "Resolved");
  return `<h1>Welcome, ${esc(me().name.split(" ")[0])} 👋</h1><p class="sub">Here is your rental at a glance.</p>
  <div class="kpis">
    <div class="kpi coral"><small>Rent due</small><strong>${due.length ? inr(due[0].amount) : "Paid"}</strong></div>
    <div class="kpi"><small>Security deposit</small><strong>${inr(DB.properties[0].deposit)}</strong></div>
    <div class="kpi"><small>Open complaints</small><strong>${open.length}</strong></div>
    <div class="kpi ok"><small>Agreement status</small><strong>${DB.agreement.verified ? "Verified" : "To review"}</strong></div>
  </div>
  <div class="panel-grid">
    <div class="card"><h2>Recent activity</h2>
      <ul class="timeline">
        <li><span class="dot"></span><div><strong>Rent for November paid</strong><div class="muted" style="font-size:13px">3 Dec 2026</div></div></li>
        <li><span class="dot coral"></span><div><strong>Complaint "Bathroom tap leaking" in progress</strong><div class="muted" style="font-size:13px">1 Dec 2026</div></div></li>
        <li><span class="dot saf"></span><div><strong>Rental request sent for Baner villa</strong><div class="muted" style="font-size:13px">3 Dec 2026</div></div></li>
      </ul></div>
    <div class="card"><h2>Quick actions</h2>
      <div class="inline-form">
        <button class="btn btn-primary" data-action="tab" data-tab="payments">Pay rent</button>
        <button class="btn btn-ghost" data-action="tab" data-tab="complaints">Raise complaint</button>
        <button class="btn btn-ghost" data-action="tab" data-tab="rental">Review agreement</button>
      </div></div>
  </div>`;
}

function landlordOverview() {
  const pending = DB.requests.filter(r => r.status === "Pending").length;
  return `<h1>Landlord dashboard</h1><p class="sub">Your properties, tenants and collections.</p>
  <div class="kpis">
    <div class="kpi"><small>Active listings</small><strong>${DB.properties.length}</strong></div>
    <div class="kpi coral"><small>Pending requests</small><strong>${pending}</strong></div>
    <div class="kpi ok"><small>Rent collected (Nov)</small><strong>${inr(24000)}</strong></div>
    <div class="kpi"><small>Open complaints</small><strong>${DB.complaints.filter(c => c.status !== "Resolved").length}</strong></div>
  </div>
  <div class="card"><h2>Add a new property</h2><p class="muted">Use the "My properties" tab to publish a listing.</p></div>`;
}

function adminOverview() {
  return `<h1>Admin overview</h1><p class="sub">Platform health and verification queue.</p>
  <div class="kpis">
    <div class="kpi"><small>Listings</small><strong>${DB.properties.length}</strong></div>
    <div class="kpi ok"><small>Verified</small><strong>${DB.properties.filter(p => p.verified).length}</strong></div>
    <div class="kpi coral"><small>Pending verification</small><strong>${DB.properties.filter(p => !p.verified).length}</strong></div>
    <div class="kpi"><small>Open complaints</small><strong>${DB.complaints.filter(c => c.status !== "Resolved").length}</strong></div>
  </div>`;
}

function landlordAddProperty() {
  return `<div class="card"><h2>Add property</h2>
  <form class="inline-form" data-form="addProperty">
    <div class="form-row">
      <div class="field"><label>Title</label><input name="title" required placeholder="e.g. Spacious 2BHK near station" /></div>
      <div class="field"><label>City</label><input name="city" required placeholder="City" /></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Locality</label><input name="locality" required /></div>
      <div class="field"><label>BHK</label><select name="bhk"><option>1</option><option selected>2</option><option>3</option></select></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Monthly rent (₹)</label><input name="rent" type="number" required min="1000" /></div>
      <div class="field"><label>Security deposit (₹)</label><input name="deposit" type="number" required min="0" /></div>
    </div>
    <div class="field"><label>Description</label><textarea name="desc" placeholder="Describe the home"></textarea></div>
    <div><button class="btn btn-primary" type="submit">Publish listing</button></div>
  </form></div>`;
}

function rentalPanel() {
  const a = DB.agreement;
  const ex = extractTerms(a.text);
  const cell = (label, val, src) => `<div class="extract"><small>${label}</small><strong>${val || "Not found"}</strong><em>${val ? "AI extracted · verify" : "Review manually"}</em></div>`;
  return `
  <div class="panel-grid">
    <div class="card">
      <h2>Agreement text</h2>
      <pre class="agreement">${esc(a.text)}</pre>
      <form class="inline-form" style="margin-top:14px" data-form="agreement">
        <label class="field" style="margin:0"><label>Upload a new agreement (paste text or demo file)</label>
          <textarea name="text" placeholder="Paste agreement text here…"></textarea></label>
        <div><button class="btn btn-dark btn-sm" type="submit">Run AI extraction</button></div>
      </form>
    </div>
    <div class="card">
      <h2>AI-extracted terms</h2>
      <div class="extract-grid">
        ${cell("Monthly rent", ex.rent)}
        ${cell("Security deposit", ex.deposit)}
        ${cell("Lease duration", ex.duration)}
        ${cell("Notice period", ex.notice)}
      </div>
      <p class="muted" style="font-size:13px">AI suggestions support your review and do not replace legal advice or human judgment.</p>
      <label class="check" style="margin-top:14px"><input type="checkbox" data-action="verifyAgreement" ${a.verified ? "checked" : ""}/> I have checked these terms against the signed agreement</label>
    </div>
  </div>`;
}

function paymentsTable(isLandlord) {
  const total = DB.payments.filter(p => p.status === "Paid").reduce((s, p) => s + p.amount, 0);
  return `
  <div class="card"><table>
    <tr><th>Description</th><th>Amount</th><th>Due</th><th>Status</th><th></th></tr>
    ${DB.payments.map(p => `<tr><td>${esc(p.label)}</td><td>${inr(p.amount)}</td><td>${esc(p.due)}</td>
      <td><span class="pill ${p.status === "Paid" ? "ok" : "warn"}">${p.status}</span></td>
      <td>${p.status === "Due" ? (isLandlord ? `<button class="btn btn-sm btn-dark" data-action="markPaid" data-id="${p.id}">Mark received</button>` : `<button class="btn btn-sm btn-primary" data-action="pay" data-id="${p.id}">Pay now</button>`) : ""}</td></tr>`).join("")}
  </table>
  <p class="muted" style="margin-top:14px">Total paid on record: <strong style="color:var(--teal-900)">${inr(total)}</strong></p></div>`;
}

function complaintForm() {
  return `<div class="card"><h2>Raise a complaint</h2>
  <form class="inline-form" data-form="complaint">
    <div class="form-row">
      <div class="field"><label>Issue</label><input name="title" required placeholder="e.g. Kitchen chimney not working" /></div>
      <div class="field"><label>Category</label><select name="cat"><option>Plumbing</option><option>Electrical</option><option>Carpentry</option><option>Painting</option><option>Other</option></select></div>
    </div>
    <div class="form-row">
      <div class="field"><label>Priority</label><select name="priority"><option>Low</option><option selected>Medium</option><option>High</option></select></div>
      <div class="field"><label>Photo evidence</label><input name="photo" type="file" accept="image/*" /></div>
    </div>
    <div><button class="btn btn-primary" type="submit">Submit complaint</button></div>
  </form></div>`;
}

function complaintsTable(isLandlord) {
  const next = { "Open": "In progress", "In progress": "Resolved", "Resolved": "Resolved" };
  return `<div class="card"><table>
    <tr><th>Issue</th><th>Category</th><th>Priority</th><th>Raised</th><th>Status</th>${isLandlord ? "<th></th>" : ""}</tr>
    ${DB.complaints.map(c => `<tr><td>${esc(c.title)}${c.photo ? ` <span class="pill info">📎 photo</span>` : ""}</td><td>${esc(c.cat)}</td>
      <td><span class="pill ${c.priority === "High" ? "bad" : c.priority === "Medium" ? "warn" : "info"}">${c.priority}</span></td>
      <td>${esc(c.date)}</td>
      <td><span class="pill ${c.status === "Resolved" ? "ok" : "warn"}">${c.status}</span></td>
      ${isLandlord ? `<td>${c.status !== "Resolved" ? `<button class="btn btn-sm btn-dark" data-action="advance" data-id="${c.id}">Update status</button>` : ""}</td>` : ""}
    </tr>`).join("")}
  </table></div>`;
}

function requestsTable(isLandlord) {
  return `<div class="card"><table>
    <tr><th>Property</th><th>${isLandlord ? "Tenant" : "Message"}</th><th>Date</th><th>Status</th>${isLandlord ? "<th></th>" : ""}</tr>
    ${DB.requests.map(r => {
      const p = DB.properties.find(x => x.id === r.propId) || { title: "Property" };
      return `<tr><td>${esc(p.title)}</td><td>${esc(isLandlord ? r.tenant : r.msg)}</td><td>${esc(r.date)}</td>
      <td><span class="pill ${r.status === "Accepted" ? "ok" : r.status === "Declined" ? "bad" : "warn"}">${r.status}</span></td>
      ${isLandlord && r.status === "Pending" ? `<td><button class="btn btn-sm btn-primary" data-action="reqAccept" data-id="${r.id}">Accept</button> <button class="btn btn-sm btn-ghost" data-action="reqDecline" data-id="${r.id}">Decline</button></td>` : isLandlord ? "<td></td>" : ""}
    </tr>`;}).join("")}
  </table></div>`;
}

function inspectionPanel() {
  const ins = DB.inspection;
  const opts = c => ["Excellent", "Good", "Fair", "Damaged"].map(o => `<option ${o === c ? "selected" : ""}>${o}</option>`).join("");
  const rows = INSPECTION_ITEMS.map(item => {
    const a = ins.moveIn[item], b = ins.moveOut[item];
    const drop = CONDITION_RANK[a] - CONDITION_RANK[b];
    const flag = drop > 0;
    return `<div class="cmp-row ${flag ? "flag" : ""}">
      <strong>${item}</strong>
      <select data-action="inspect" data-set="moveIn" data-item="${item}">${opts(a)}</select>
      <select data-action="inspect" data-set="moveOut" data-item="${item}">${opts(b)}</select>
      <span class="pill ${flag ? (drop >= 2 ? "bad" : "warn") : "ok"}">${flag ? (drop >= 2 ? "Significant change" : "Possible change") : "No change"}</span>
    </div>`;
  }).join("");
  const changes = INSPECTION_ITEMS.filter(i => CONDITION_RANK[ins.moveIn[i]] > CONDITION_RANK[ins.moveOut[i]]).length;
  return `<div class="card">
    <h2>Condition comparison</h2>
    <p class="muted" style="font-size:14px;margin-bottom:14px">Select the condition recorded at move-in and move-out. Rows flagged in orange highlight possible changes for human review. Images can be attached as evidence in the full backend version.</p>
    <div class="cmp-row cmp-head" style="border:none"><span>Item</span><span>Move-in</span><span>Move-out</span><span>Result</span></div>
    <div class="compare">${rows}</div>
    <div class="ai-note" style="margin-top:16px">🤖 ${changes} item(s) show possible change. This is an AI-assisted suggestion; final deposit decisions need human confirmation.</div>
  </div>`;
}

function depositPanel() {
  const dep = DB.properties[0].deposit;
  const ded = DB.inspection.deductions;
  const totalDed = ded.reduce((s, d) => s + d.amount, 0);
  const refund = Math.max(dep - totalDed, 0);
  return `
  <div class="kpis">
    <div class="kpi"><small>Deposit held</small><strong>${inr(dep)}</strong></div>
    <div class="kpi coral"><small>Proposed deductions</small><strong>${inr(totalDed)}</strong></div>
    <div class="kpi ok"><small>Proposed refund</small><strong>${inr(refund)}</strong></div>
    <div class="kpi"><small>Status</small><strong>${totalDed ? "Awaiting approval" : "No deductions"}</strong></div>
  </div>
  <div class="panel-grid">
    <div class="card"><h2>Proposed deductions</h2>
      <form class="inline-form" data-form="deduction">
        <div class="form-row">
          <div class="field"><label>Reason</label><input name="reason" required placeholder="e.g. Wall repainting" /></div>
          <div class="field"><label>Amount (₹)</label><input name="amount" type="number" min="1" required /></div>
        </div>
        <div><button class="btn btn-dark btn-sm" type="submit">Add deduction</button></div>
      </form>
      <table style="margin-top:14px">
        ${ded.length ? ded.map((d, i) => `<tr><td>${esc(d.reason)}</td><td>${inr(d.amount)}</td><td><button class="btn btn-sm btn-ghost" data-action="removeDed" data-id="${i}">Remove</button></td></tr>`).join("") : `<tr><td class="muted">No deductions proposed yet.</td></tr>`}
      </table>
    </div>
    <div class="card"><h2>Approval workflow</h2>
      <ul class="timeline">
        <li><span class="dot"></span><div><strong>1. Inspection recorded</strong></div></li>
        <li><span class="dot ${totalDed ? "saf" : ""}"></span><div><strong>2. Deductions proposed</strong></div></li>
        <li><span class="dot"></span><div><strong>3. Tenant review</strong><div class="muted" style="font-size:13px">Tenant accepts or raises a dispute</div></div></li>
        <li><span class="dot"></span><div><strong>4. Refund released</strong></div></li>
      </ul>
      <div class="inline-form" style="margin-top:16px">
        <button class="btn btn-primary" data-action="approveSettlement">Approve settlement</button>
      </div>
    </div>
  </div>`;
}

/* ---------- Router ---------- */
function render() {
  const raw = (location.hash || "#/home").slice(1);
  const [path, qs] = raw.split("?");
  const params = new URLSearchParams(qs || "");
  const parts = path.split("/").filter(Boolean);
  const page = parts[0] || "home";
  const protectedPages = ["dashboard"];
  if (protectedPages.includes(page) && !me()) { toast("Please log in to continue", "err"); go("#/login"); return; }

  let html;
  if (page === "property") html = views.property(parts[1]);
  else if (page === "listings") html = views.listings(params);
  else if (page === "login") html = views.login();
  else if (page === "register") html = views.register();
  else if (page === "dashboard") html = views.dashboard();
  else html = views.home();

  $("#app").innerHTML = html;
  renderNav();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "auto" : "auto" });
  bindInspectionSelects();
}

function renderNav() {
  const u = me();
  $("#navActions").innerHTML = u
    ? `<a class="btn btn-ghost btn-sm" href="#/dashboard">Dashboard</a><div class="avatar" title="${esc(u.name)}">${initials(u.name)}</div>`
    : `<a class="btn btn-ghost btn-sm" href="#/login">Log in</a><a class="btn btn-primary btn-sm" href="#/register">Sign up</a>`;
}

function bindInspectionSelects() {
  document.querySelectorAll("select[data-action='inspect']").forEach(sel => {
    sel.addEventListener("change", () => {
      DB.inspection[sel.dataset.set][sel.dataset.item] = sel.value;
      save();
      if (location.hash.startsWith("#/dashboard")) render();
    });
  });
}

/* ---------- Event delegation ---------- */
const actions = {
  open: el => go("#/property/" + el.dataset.id),
  quick: el => go("#/listings?" + el.dataset.q),
  reset: () => go("#/listings"),
  role: el => {
    document.querySelectorAll("#roleTabs button").forEach(b => b.classList.toggle("on", b === el));
    const demo = DEMO_ACCOUNTS.find(a => a.role === el.dataset.role);
    const f = document.querySelector("form[data-form='login']");
    f.email.value = demo.email; f.password.value = demo.password;
  },
  demo: el => {
    const a = DEMO_ACCOUNTS.find(x => x.role === el.dataset.role);
    loginAs(a);
  },
  save: el => {
    const id = +el.dataset.id;
    DB.saved = DB.saved.includes(id) ? DB.saved.filter(x => x !== id) : [...DB.saved, id];
    save(); toast(DB.saved.includes(id) ? "Saved to your shortlist" : "Removed from shortlist", "ok");
    render();
  },
  request: el => {
    if (!me()) { toast("Log in as a tenant to send a request", "err"); return go("#/login"); }
    const p = DB.properties.find(x => x.id === +el.dataset.id);
    openModal(`<h2>Request to rent</h2><p class="muted" style="margin-bottom:14px">${esc(p.title)} · ${inr(p.rent)}/month</p>
      <form data-form="request" data-id="${p.id}">
        <div class="field"><label>Preferred move-in date</label><input type="date" name="date" required /></div>
        <div class="field"><label>Message to owner</label><textarea name="msg" placeholder="Introduce yourself briefly"></textarea></div>
        <div class="actions"><button type="button" class="btn btn-ghost" data-action="closeModal">Cancel</button><button class="btn btn-primary" type="submit">Send request</button></div>
      </form>`);
  },
  closeModal: () => closeModal(),
  tab: el => { dashTab = el.dataset.tab; if (location.hash !== "#/dashboard") go("#/dashboard"); else render(); },
  logout: () => { DB.session = null; save(); renderNav(); toast("Logged out"); go("#/home"); },
  verify: el => {
    const p = DB.properties.find(x => x.id === +el.dataset.id);
    p.verified = !p.verified; save(); toast(p.verified ? "Listing verified" : "Verification revoked", "ok"); render();
  },
  markPaid: el => {
    const p = DB.payments.find(x => x.id === +el.dataset.id); p.status = "Paid"; save(); toast("Rent marked received", "ok"); render();
  },
  pay: el => {
    const p = DB.payments.find(x => x.id === +el.dataset.id);
    openModal(`<h2>Pay ${inr(p.amount)}</h2><p class="muted" style="margin-bottom:14px">${esc(p.label)}</p>
      <div class="field"><label>Payment method</label><select><option>UPI</option><option>Net banking</option><option>Debit / credit card</option></select></div>
      <div class="field"><label>UPI ID</label><input placeholder="yourname@bank" /></div>
      <div class="actions"><button class="btn btn-ghost" data-action="closeModal">Cancel</button><button class="btn btn-primary" data-action="confirmPay" data-id="${p.id}">Confirm payment</button></div>`);
  },
  confirmPay: el => {
    const p = DB.payments.find(x => x.id === +el.dataset.id); p.status = "Paid"; save(); closeModal(); toast("Payment recorded – receipt generated", "ok"); render();
  },
  advance: el => {
    const c = DB.complaints.find(x => x.id === +el.dataset.id);
    c.status = c.status === "Open" ? "In progress" : "Resolved"; save(); toast("Complaint status updated", "ok"); render();
  },
  reqAccept: el => { DB.requests.find(r => r.id === +el.dataset.id).status = "Accepted"; save(); toast("Request accepted", "ok"); render(); },
  reqDecline: el => { DB.requests.find(r => r.id === +el.dataset.id).status = "Declined"; save(); toast("Request declined"); render(); },
  removeDed: el => { DB.inspection.deductions.splice(+el.dataset.id, 1); save(); render(); },
  approveSettlement: () => toast("Settlement approved and sent to tenant", "ok"),
  verifyAgreement: el => { DB.agreement.verified = el.checked; save(); toast(el.checked ? "Terms confirmed by you" : "Verification removed"); }
};

function loginAs(a) {
  DB.session = { role: a.role, name: a.name, email: a.email };
  save(); renderNav(); toast("Welcome, " + a.name.split(" ")[0] + "!", "ok");
  go("#/dashboard");
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  if (el.tagName === "SELECT" || el.tagName === "INPUT" && el.type === "checkbox" && el.dataset.action === "verifyAgreement") return;
  if (el.dataset.action === "open" && e.target.closest("button[data-action='save']")) return;
  const fn = actions[el.dataset.action];
  if (fn) { if (el.dataset.action !== "save" && el.dataset.action !== "verifyAgreement") e.stopPropagation(); fn(el); }
});

document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.action === "verifyAgreement") actions.verifyAgreement(el);
  if (el.dataset.filter) {
    const hash = location.hash.startsWith("#/listings") ? location.hash : "#/listings";
    const p = new URLSearchParams(hash.split("?")[1] || "");
    const val = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value;
    if (el.dataset.filter === "verified") { val ? p.set("verified", "1") : p.delete("verified"); }
    else val ? p.set(el.dataset.filter, val) : p.delete(el.dataset.filter);
    go("#/listings?" + p.toString());
  }
});

document.addEventListener("input", e => {
  if (e.target.dataset.filter === "max") {
    clearTimeout(e.target._t);
    e.target._t = setTimeout(() => {
      const p = new URLSearchParams((location.hash.split("?")[1]) || "");
      e.target.value ? p.set("max", e.target.value) : p.delete("max");
      go("#/listings?" + p.toString());
    }, 600);
  }
});

document.addEventListener("submit", e => {
  const f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  switch (f.dataset.form) {
    case "search": {
      const p = new URLSearchParams();
      if (d.city) p.set("city", d.city);
      if (d.bhk) p.set("bhk", d.bhk);
      if (d.q) p.set("q", d.q);
      go("#/listings?" + p.toString());
      break;
    }
    case "login": {
      const a = DEMO_ACCOUNTS.find(x => x.email === d.email && x.password === d.password);
      if (a) loginAs(a);
      else {
        const u = DB.users?.find(x => x.email === d.email && x.password === d.password);
        if (u) loginAs(u); else toast("Invalid email or password", "err");
      }
      break;
    }
    case "register": {
      const acct = { role: d.role, name: d.name, email: d.email, password: d.password };
      DB.users = [...(DB.users || []), acct];
      save(); loginAs(acct); break;
    }
    case "request": {
      const p = DB.properties.find(x => x.id === +f.dataset.id);
      DB.requests.unshift({ id: Date.now(), propId: p.id, tenant: me()?.name || "Tenant", msg: d.msg || "I am interested in this property.", status: "Pending", date: new Date(d.date || Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) });
      save(); closeModal(); toast("Request sent to the owner", "ok"); break;
    }
    case "agreement": {
      if (!d.text.trim()) { toast("Paste agreement text first", "err"); break; }
      DB.agreement.text = d.text; DB.agreement.verified = false; save(); toast("AI extraction complete – please verify", "ok"); render(); break;
    }
    case "complaint": {
      const file = f.photo.files[0];
      DB.complaints.unshift({ id: Date.now(), title: d.title, cat: d.cat, priority: d.priority, status: "Open", date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }), photo: file ? file.name : "" });
      save(); toast("Complaint registered", "ok"); render(); break;
    }
    case "addProperty": {
      const id = Math.max(...DB.properties.map(p => p.id)) + 1;
      DB.properties.push({ id, title: d.title, city: d.city, locality: d.locality, type: "Apartment", bhk: +d.bhk, area: 900, rent: +d.rent, deposit: +d.deposit, furnishing: "Unfurnished", verified: false, owner: me().name, available: "Immediately", posted: "Just now", floor: "-", amenities: [], grad: "linear-gradient(135deg,#0f4c5c,#ff6b4a)", icon: "🏠", desc: d.desc || "New listing." });
      save(); toast("Listing published – pending verification", "ok"); render(); break;
    }
    case "deduction": {
      DB.inspection.deductions.push({ reason: d.reason, amount: +d.amount }); save(); toast("Deduction added"); render(); break;
    }
  }
});

window.addEventListener("hashchange", render);
document.addEventListener("DOMContentLoaded", () => { renderNav(); render(); });
