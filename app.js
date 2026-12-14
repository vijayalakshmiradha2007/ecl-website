// Shared app shell: sidebar, header, roles, alerts, search, toasts, settings, audit log.
(function () {
  if (sessionStorage.getItem("ecl") !== "yes") return;
  const L = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const S = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const safe = t => String(t).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  const BANKS = { pearl:"Pearl Gulf Bank", sahyadri:"Sahyadri Trust Bank", crescent:"Crescent National Bank" };
  const bank = BANKS[sessionStorage.getItem("bank")] || "Pearl Gulf Bank";
  const cfg = Object.assign({ role:"Manager", accent:"#4c8dff", cur:"", buf:250000, s3:5, scen:"" }, L("ecl-set", {}));
  const money = v => (cfg.cur || "$") + Math.round(v).toLocaleString("en-US");
  const DEF = [["Meridian Housing Co-op","Mortgage",450000,760,770,0,12],["Atlas Logistics Ltd","Business",320000,690,720,0,5],["Greenfield Retail","Business",210000,610,700,35,4],["Priya Nair","Personal",60000,560,650,95,3],["Harbor Education Trust","Education",150000,720,730,0,8]].map((b, i) => b.concat([[[0,0,0,0,0,0,0,0,0,0,0,0],[0,0,0,1,0,0,0,1,0,0,0,0],[0,0,1,0,1,2,0,1,2,2,1,2],[0,1,2,2,3,3,3,3,3,3,3,3],[0,0,0,0,1,0,0,0,0,0,0,0]][i]]));
  const LGD = { Mortgage:.2, Business:.45, Personal:.65, Education:.45, Vehicle:.4 }, pdOf = s => .01 + Math.max(0, 750 - s) / 450 * .25;
  const calc = (b, g, bp) => { const m = Math.max(.8, 1 + (-g * .3 + bp * .004)), pd = Math.min(.95, pdOf(b[3]) * m), st = b[5] >= 90 ? 3 : (b[5] >= 30 || (pd >= .03 && pd >= 2 * pdOf(b[4]))) ? 2 : 1, p = st === 3 ? 1 : st === 2 ? 1 - Math.pow(1 - pd, b[6]) : pd, loss = (LGD[b[1]] || .5) * b[2]; return { st, loss, ecl: p * loss }; };
  document.documentElement.style.setProperty("--blue", cfg.accent);
  window.ECLDEF = DEF;
  window.audit = x => { const a = L("ecl-audit", []); a.push({ t:new Date().toISOString(), u:bank, r:cfg.role, x }); S("ecl-audit", a.slice(-200)); };
  window.toast = m => { const d = document.createElement("div"); d.className = "t"; d.textContent = m; document.getElementById("ts").appendChild(d); setTimeout(() => d.remove(), 3200); };

  const pages = [["Home","index.html","⌂"],["Forecaster","forecaster.html","↗"],["Dashboard","dashboard.html","▦"],["Risk Lab","lab.html","◎"],["Learn","learn.html","?"],["Bank site","bank.html","▣"]];
  if (cfg.role === "Manager") pages.push(["Approvals","workflow.html","✓"]);
  pages.push(["Audit log","workflow.html#audit","≡"]);
  const file = location.pathname.split("/").pop() || "index.html";
  function alerts() {
    const P = L("ecl-portfolio", DEF), C = P.map(b => calc(b, -2.5, 150)), ex = P.reduce((t, b) => t + b[2], 0) || 1, a = [];
    const s3 = P.filter((b, i) => C[i].st === 3).reduce((t, b) => t + b[2], 0) / ex * 100, res = C.reduce((t, c) => t + c.ecl, 0);
    const n30 = P.filter(b => b[5] >= 30 && b[5] < 90).length, pend = L("ecl-apps", []).filter(x => x.status === "Pending").length;
    if (s3 > cfg.s3) a.push(`Stage 3 exposure is ${s3.toFixed(1)}% of the portfolio (limit ${cfg.s3}%).`);
    if (res > cfg.buf) a.push(`Severe-scenario reserve ${money(res)} exceeds the capital buffer ${money(cfg.buf)}.`);
    if (n30) a.push(`${n30} borrower(s) are 30 to 89 days past due.`);
    if (pend && cfg.role === "Manager") a.push(`${pend} loan application(s) await your review.`);
    return a;
  }
  function modal(html) {
    const m = document.createElement("div"); m.className = "mo";
    m.innerHTML = `<div class="mc"><button class="x">Close</button>${html}</div>`;
    m.addEventListener("click", e => { if (e.target === m || e.target.classList.contains("x")) m.remove(); });
    document.body.appendChild(m); return m;
  }
  function palette() {
    const P = L("ecl-portfolio", DEF), items = pages.map(p => [p[0], p[1]]).concat(P.map((b, i) => ["Borrower: " + b[0], "forecaster.html#b" + i]), [["Settings", ""]]);
    const m = modal('<h2>Search</h2><input id="q" placeholder="Search pages and borrowers" style="width:100%"><ul id="ql"></ul>'), q = m.querySelector("#q"), ul = m.querySelector("#ql");
    const draw = () => { const f = items.filter(x => x[0].toLowerCase().includes(q.value.toLowerCase())).slice(0, 8); ul.innerHTML = f.length ? f.map((x, i) => `<li data-u="${x[1]}" class="${i ? "" : "on"}">${safe(x[0])}</li>`).join("") : "<li>No matches</li>"; };
    const go = u => { m.remove(); if (u === "") settings(); else location.href = u; };
    q.addEventListener("input", draw);
    q.addEventListener("keydown", e => { if (e.key === "Enter") { const o = ul.querySelector("li"); if (o && o.dataset.u !== undefined) go(o.dataset.u); } if (e.key === "Escape") m.remove(); });
    ul.addEventListener("click", e => { if (e.target.dataset.u !== undefined) go(e.target.dataset.u); });
    draw(); q.focus();
  }
  function settings() {
    const m = modal(`<h2>Settings</h2><label>Role (demo)</label><select id="s1"><option>Manager</option><option>Analyst</option></select>
      <label>Currency</label><select id="s2"><option value="">Page default</option><option>$</option><option>₹</option><option>€</option><option>£</option></select>
      <label>Default scenario</label><select id="s3"><option value="">Severe Recession</option><option>Mild Slowdown (-1.0% GDP, +75 bps)</option><option>Extreme Stagflation (-4.0% GDP, +250 bps)</option></select>
      <label>Capital buffer</label><input id="s4" type="number" value="${cfg.buf}"><label>Stage 3 alert limit (% of exposure)</label><input id="s5" type="number" value="${cfg.s3}">
      <label>Accent colour</label><input id="s6" type="color" value="${cfg.accent}"><p><button id="sv" style="margin-top:14px">Save settings</button></p>`);
    m.querySelector("#s1").value = cfg.role; m.querySelector("#s2").value = cfg.cur; m.querySelector("#s3").value = cfg.scen;
    m.querySelector("#sv").addEventListener("click", () => {
      const v = id => m.querySelector(id).value, n = { role:v("#s1"), cur:v("#s2"), scen:v("#s3"), buf:+v("#s4") || 0, s3:+v("#s5") || 0, accent:v("#s6") };
      S("ecl-set", n);
      try { n.cur ? localStorage.setItem("ecl-cur", n.cur) : localStorage.removeItem("ecl-cur"); n.scen ? localStorage.setItem("ecl-scen", n.scen) : localStorage.removeItem("ecl-scen"); } catch (e) {}
      Object.assign(cfg, n); window.audit("Settings changed"); location.reload();
    });
  }

  document.body.classList.add("shell");
  document.body.insertAdjacentHTML("afterbegin", `<div id="ld"></div><div id="ts"></div>
    <aside id="sb"><div class="lg">ECL Forecaster</div>${pages.map(p => `<a href="${p[1]}" class="${p[1].split("#")[0] === file && (p[1].includes("#audit") === (location.hash === "#audit")) ? "on" : ""}"><i>${p[2]}</i>${p[0]}</a>`).join("")}<a href="#" id="st"><i>⚙</i>Settings</a></aside>
    <header id="tb"><b>${safe(document.title.split("|")[0].trim())}</b><div class="rt"><button id="sr">Search (Ctrl+K)</button><button id="bl">Alerts<span class="bd" id="bn"></span></button><div class="av">${bank[0]}</div><div><small>Logged in as</small><br><b>${bank}</b> <small>${cfg.role}</small></div><button id="lo">Log out</button></div></header>`);
  const n = alerts().length; document.getElementById("bn").textContent = n || ""; document.getElementById("bn").hidden = !n;
  document.getElementById("ld").style.width = "100%"; setTimeout(() => document.getElementById("ld").remove(), 700);
  document.getElementById("sr").addEventListener("click", palette);
  document.getElementById("st").addEventListener("click", e => { e.preventDefault(); settings(); });
  document.getElementById("lo").addEventListener("click", () => { window.audit("Logged out"); sessionStorage.clear(); location.href = "index.html#login"; });
  document.getElementById("bl").addEventListener("click", () => {
    const old = document.getElementById("bp"); if (old) return old.remove();
    const a = alerts(), p = document.createElement("div"); p.id = "bp";
    p.innerHTML = a.length ? a.map(x => `<p>${safe(x)}</p>`).join("") : "<p>No alerts. Everything is within your limits.</p>";
    document.querySelector("#tb .rt").appendChild(p);
  });
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette(); } });
})();