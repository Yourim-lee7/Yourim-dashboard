(function () {
  "use strict";

  const CFG = window.HUB_CONFIG || { groups: [], shared: [] };
  const LS_LINKS = "inductor-hub.links.v1";
  const LS_REVIEW = "inductor-hub.review.v1";

  /* ───────── 숫자 표기 ───────── */
  const PREFIX = [
    [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"]
  ];
  function si(v, unit, digits = 3) {
    if (!isFinite(v)) return "—";
    if (v === 0) return "0 " + unit;
    const a = Math.abs(v);
    for (const [f, p] of PREFIX) {
      if (a >= f) return fmt(v / f, digits) + " " + p + unit;
    }
    return v.toExponential(2) + " " + unit;
  }
  function fmt(v, digits = 3) {
    return Number(v.toPrecision(digits)).toLocaleString("ko-KR", { maximumFractionDigits: 6 });
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ───────── 토로이드 그림 ───────── */
  const svg = document.getElementById("toroid");
  const NS = "http://www.w3.org/2000/svg";
  const R_OUT = 96, R_IN = 52, MAX_DRAWN = 80;

  function el(name, attrs) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function drawToroid(N) {
    svg.textContent = "";
    // 코어 본체 (페라이트)
    svg.appendChild(el("circle", { r: (R_OUT + R_IN) / 2, fill: "none", stroke: "var(--ferrite)", "stroke-width": R_OUT - R_IN }));
    svg.appendChild(el("circle", { r: R_OUT, fill: "none", stroke: "#2C3336", "stroke-width": 1.5 }));
    svg.appendChild(el("circle", { r: R_IN, fill: "none", stroke: "#2C3336", "stroke-width": 1.5 }));

    const drawn = Math.max(1, Math.min(N, MAX_DRAWN));
    const span = Math.PI * 1.7;               // 권선 영역 306°
    const start = Math.PI / 2 + (Math.PI * 2 - span) / 2; // 아래쪽에 리드 간격
    const g = el("g", {});
    let first, last;
    for (let i = 0; i < drawn; i++) {
      const t = drawn === 1 ? 0.5 : i / (drawn - 1);
      const a = start + span * t;
      const skew = 0.05;                       // 감긴 방향 기울기
      const x1 = Math.cos(a - skew) * (R_IN - 5), y1 = Math.sin(a - skew) * (R_IN - 5);
      const x2 = Math.cos(a + skew) * (R_OUT + 5), y2 = Math.sin(a + skew) * (R_OUT + 5);
      g.appendChild(el("line", { x1, y1, x2, y2, class: "wire" }));
      if (i === 0) first = { x: x2, y: y2 };
      last = { x: x2, y: y2 };
    }
    svg.appendChild(g);
    // 리드선
    const lead = (p, dx) => svg.appendChild(el("path", {
      d: `M${p.x} ${p.y} Q ${p.x + dx} ${p.y + 12} ${p.x + dx * 1.4} 118`, class: "wire"
    }));
    lead(first, -6);
    lead(last, 6);

    // 중심 표기
    const t = el("text", { x: 0, y: 6, "text-anchor": "middle", fill: "var(--ferrite)", "font-size": 22, "font-weight": 700, "font-family": "inherit" });
    t.textContent = "N = " + N;
    svg.appendChild(t);
    if (N > MAX_DRAWN) {
      const s = el("text", { x: 0, y: 26, "text-anchor": "middle", fill: "var(--ink-2)", "font-size": 10, "font-family": "inherit" });
      s.textContent = MAX_DRAWN + "턴까지 그림";
      svg.appendChild(s);
    }
  }

  /* ───────── 히어로 빠른 계산 ───────── */
  const qN = document.getElementById("q-n");
  const qAL = document.getElementById("q-al");
  const qOut = document.getElementById("q-out");
  function updateQuick() {
    const N = Math.max(0, Math.round(+qN.value || 0));
    const AL = +qAL.value || 0;
    const L = AL * 1e-9 * N * N; // H
    const s = si(L, "H").split(" ");
    qOut.querySelector(".q-val").textContent = s[0];
    qOut.querySelector(".q-unit").textContent = s[1] || "H";
    if (N > 0) drawToroid(N);
  }
  document.getElementById("quick").addEventListener("input", updateQuick);
  document.getElementById("quick").addEventListener("submit", (e) => e.preventDefault());
  updateQuick();

  /* ───────── 계산기 ───────── */
  const RHO20 = 1.724e-8, ALPHA = 0.00393;
  const CALCS = {
    turns: ({ L, AL }) => {
      const n = Math.sqrt((L * 1e-6) / (AL * 1e-9));
      const nr = Math.ceil(n);
      return [
        main(fmt(n, 4) + " 턴"),
        sub(`올림 ${nr}턴 → L = ${si(AL * 1e-9 * nr * nr, "H")}`)
      ];
    },
    flux: ({ L, I, N, Ae, Bsat }) => {
      const B = (L * 1e-6 * I) / (N * Ae * 1e-6); // T
      const ratio = (B * 1000) / Bsat;
      return [
        main(fmt(B * 1000, 4) + " mT"),
        sub(`B<sub>sat</sub> 대비 ${fmt(ratio * 100, 3)}%`),
        ratio < 0.8 ? flag("포화 여유 있음 (80% 미만)", "ok") : flag("포화 위험: 턴 수, A<sub>e</sub>, 재질을 다시 검토", "warn")
      ];
    },
    ripple: ({ Vin, Vout, L, f, Io }) => {
      const dI = ((Vin - Vout) * Vout) / (Vin * L * 1e-6 * f * 1e3);
      const ratio = dI / Io;
      return [
        main("ΔI = " + fmt(dI, 3) + " A<sub>pp</sub>"),
        sub(`I<sub>pk</sub> = ${fmt(Io + dI / 2, 3)} A · 리플률 ${fmt(ratio * 100, 3)}%`),
        ratio <= 0.4 ? flag("일반 목표(20~40%) 이내", "ok") : flag("리플이 큼: L 또는 f<sub>sw</sub> 증가 검토", "warn")
      ];
    },
    dcr: ({ d, N, mlt, T, I }) => {
      const A = Math.PI * Math.pow((d * 1e-3) / 2, 2);
      const rho = RHO20 * (1 + ALPHA * (T - 20));
      const R = (rho * N * mlt * 1e-3) / A;
      const J = I / (A * 1e6);
      return [
        main("DCR = " + si(R, "Ω")),
        sub(`동손 P = ${si(I * I * R, "W")} · 전류밀도 ${fmt(J, 3)} A/mm²`),
        J <= 6 ? flag("전류밀도 6 A/mm² 이하", "ok") : flag("전류밀도 높음: 선경 또는 병렬 권선 검토", "warn")
      ];
    },
    energy: ({ L, I }) => {
      const E = 0.5 * L * 1e-6 * I * I;
      return [main("E = " + si(E, "J"))];
    },
    srf: ({ L, C }) => {
      const f = 1 / (2 * Math.PI * Math.sqrt(L * 1e-6 * C * 1e-12));
      return [main("SRF ≈ " + si(f, "Hz")), sub("사용 주파수는 보통 SRF의 1/3~1/5 이하로 둡니다")];
    }
  };
  const main = (h) => `<span class="r-main">${h}</span>`;
  const sub = (h) => `<span class="r-sub">${h}</span>`;
  const flag = (h, k) => `<span class="r-flag ${k}">${h}</span>`;

  document.querySelectorAll("form.calc").forEach((form) => {
    const fn = CALCS[form.dataset.calc];
    const out = form.querySelector("output");
    const run = () => {
      const v = {};
      let bad = false;
      form.querySelectorAll("input").forEach((i) => {
        const n = parseFloat(i.value);
        if (!isFinite(n) || n <= 0) bad = true;
        v[i.name] = n;
      });
      if (bad) { out.innerHTML = sub("모든 값을 0보다 큰 수로 입력하세요"); return; }
      if (form.dataset.calc === "ripple" && v.Vout >= v.Vin) { out.innerHTML = sub("벅 컨버터는 V<sub>out</sub>이 V<sub>in</sub>보다 작아야 합니다"); return; }
      out.innerHTML = fn(v).join("");
    };
    form.addEventListener("input", run);
    form.addEventListener("submit", (e) => e.preventDefault());
    run();
  });

  /* ───────── 저장소 링크 ─────────
     config/links.js 가 기본값, 화면에서 바꾼 내용만 localStorage 에 덮어씀 */
  let local = load(LS_LINKS, {});
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }
  function save() { try { localStorage.setItem(LS_LINKS, JSON.stringify(local)); } catch (_) {} }

  function linksFor(gid, base) {
    const o = local[gid] || {};
    const slots = base.map((l, i) => (o.slots && i in o.slots ? o.slots[i] : l));
    return { slots, extra: o.extra || [] };
  }
  const isSafe = (u) => /^(https?:|file:|smb:|\\\\|\/)/i.test(u.trim());

  function itemHTML(gid, kind, idx, l) {
    const has = l && l.url;
    const label = esc(l.name);
    const body = has && isSafe(l.url)
      ? `<a class="live" href="${esc(l.url)}" target="_blank" rel="noopener">${label}</a>`
      : `<span class="waiting"><span class="pending-dot" aria-hidden="true"></span>${label}<span class="sr-only" style="position:absolute;left:-999px">, 연결 대기</span></span>`;
    return `<li class="link-item">${body}<button type="button" class="icon-btn" data-g="${gid}" data-k="${kind}" data-i="${idx}" aria-label="${label} ${has ? "수정" : "주소 연결"}">${has ? "수정" : "연결"}</button></li>`;
  }

  function render() {
    const ol = document.getElementById("stages");
    ol.innerHTML = CFG.groups.map((g) => {
      const { slots, extra } = linksFor(g.id, g.links);
      const live = slots.concat(extra).some((l) => l && l.url);
      return `<li class="stage${live ? " has-link" : ""}">
        <span class="stage-no">${g.stage}</span>
        <h3>${esc(g.title)}</h3>
        <p class="hint">${esc(g.hint || "")}</p>
        <ul class="link-list">
          ${slots.map((l, i) => l ? itemHTML(g.id, "slot", i, l) : "").join("")}
          ${extra.map((l, i) => itemHTML(g.id, "extra", i, l)).join("")}
        </ul>
        <button type="button" class="add-link" data-g="${g.id}" data-k="new">+ 링크 추가</button>
      </li>`;
    }).join("");

    const { slots, extra } = linksFor("_shared", CFG.shared || []);
    document.getElementById("shared").innerHTML =
      slots.map((l, i) => l ? itemHTML("_shared", "slot", i, l) : "").join("") +
      extra.map((l, i) => itemHTML("_shared", "extra", i, l)).join("") +
      `<li><button type="button" class="add-link" data-g="_shared" data-k="new">+ 링크 추가</button></li>`;
  }

  /* 대화상자 */
  const dlg = document.getElementById("link-dialog");
  const form = document.getElementById("link-form");
  const rmBtn = document.getElementById("dlg-remove");
  let editing = null;

  function baseOf(gid) {
    return gid === "_shared" ? (CFG.shared || []) : (CFG.groups.find((g) => g.id === gid) || { links: [] }).links;
  }
  function openDialog(gid, kind, idx) {
    editing = { gid, kind, idx };
    const { slots, extra } = linksFor(gid, baseOf(gid));
    const cur = kind === "slot" ? slots[idx] : kind === "extra" ? extra[idx] : { name: "", url: "" };
    form.name.value = cur.name || "";
    form.url.value = cur.url || "";
    rmBtn.hidden = !(cur.url) && kind !== "extra";
    rmBtn.textContent = kind === "extra" ? "링크 삭제" : "연결 해제";
    document.getElementById("dlg-title").textContent = kind === "new" ? "링크 추가" : "링크 연결";
    dlg.showModal();
    (cur.name ? form.url : form.name).focus();
  }
  function commit(value) {
    const { gid, kind, idx } = editing;
    const o = (local[gid] = local[gid] || {});
    if (kind === "slot") { o.slots = o.slots || {}; o.slots[idx] = value; }
    else if (kind === "extra") {
      o.extra = o.extra || [];
      if (value) o.extra[idx] = value; else o.extra.splice(idx, 1);
    } else if (value) { (o.extra = o.extra || []).push(value); }
    save(); render();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]");
    if (!b) return;
    openDialog(b.dataset.g, b.dataset.k, +b.dataset.i);
  });
  form.addEventListener("submit", (e) => {
    const url = form.url.value.trim();
    if (!isSafe(url)) {
      e.preventDefault();
      form.url.setCustomValidity("https://, file://, \\\\서버\\경로 형태로 입력하세요");
      form.url.reportValidity();
      return;
    }
    commit({ name: form.name.value.trim(), url });
  });
  form.url.addEventListener("input", () => form.url.setCustomValidity(""));
  document.getElementById("dlg-cancel").addEventListener("click", () => dlg.close());
  rmBtn.addEventListener("click", () => {
    const { gid, kind, idx } = editing;
    if (kind === "extra") commit(null);
    else commit({ name: form.name.value.trim() || baseOf(gid)[idx].name, url: "" });
    dlg.close();
  });

  /* 내보내기 / 가져오기 / 초기화 */
  document.getElementById("export").addEventListener("click", () => {
    const merged = JSON.parse(JSON.stringify(CFG));
    merged.groups.forEach((g) => {
      const { slots, extra } = linksFor(g.id, g.links);
      g.links = slots.concat(extra).filter(Boolean);
    });
    const s = linksFor("_shared", CFG.shared || []);
    merged.shared = s.slots.concat(s.extra).filter(Boolean);
    const text = JSON.stringify(merged, null, 2);
    try {
      const blob = new Blob([text], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "inductor-hub-links.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (_) {}
    navigator.clipboard && navigator.clipboard.writeText(text).then(
      () => status("설정 JSON을 내려받고 클립보드에도 복사했습니다."),
      () => status("설정 JSON을 내려받았습니다. 파일이 안 보이면 다운로드가 막힌 환경입니다.")
    );
  });
  const statusEl = document.getElementById("cfg-status");
  function status(msg) { statusEl.textContent = msg; }
  document.getElementById("import").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data.groups)) throw new Error();
      local = {};
      data.groups.forEach((g) => { local[g.id] = { slots: Object.assign({}, g.links) }; });
      if (Array.isArray(data.shared)) local._shared = { slots: Object.assign({}, data.shared) };
      // 설정 파일보다 많은 칸은 추가 링크로 옮김
      Object.keys(local).forEach((gid) => {
        const n = baseOf(gid).length;
        const s = local[gid].slots;
        local[gid].extra = Object.keys(s).filter((k) => +k >= n).map((k) => s[k]);
        Object.keys(s).forEach((k) => { if (+k >= n) delete s[k]; });
      });
      save(); render(); status("설정을 가져왔습니다.");
    } catch {
      status("가져오지 못했습니다. 설정 내보내기로 받은 JSON 파일인지 확인하세요.");
      return void (e.target.value = "");
    }
    e.target.value = "";
  });
  const resetBtn = document.getElementById("reset");
  let armed = null;
  resetBtn.addEventListener("click", () => {
    if (!armed) {
      resetBtn.textContent = "한 번 더 누르면 지웁니다";
      armed = setTimeout(() => { armed = null; resetBtn.textContent = "화면에서 추가한 링크 지우기"; }, 4000);
      return;
    }
    clearTimeout(armed); armed = null;
    resetBtn.textContent = "화면에서 추가한 링크 지우기";
    local = {}; save(); render(); status("config/links.js 기본값으로 돌아갔습니다.");
  });

  render();

  /* ───────── 설계 검토 체크리스트 ───────── */
  const REVIEW = [
    { title: "전기적 특성", items: [
      "목표 인덕턴스와 허용 오차(±%)를 측정 주파수·전압 조건과 함께 정의",
      "DC 바이어스 인가 시 인덕턴스 감소율이 사양 이내 (Isat 기준)",
      "온도상승 기준 정격전류(Irms)와 주변 온도 조건 확인",
      "DCR 최대값과 동손이 효율 목표를 만족",
      "SRF가 사용 주파수 대비 충분히 높음",
      "코어 손실(철손)을 동작 주파수·자속 스윙에서 계산"
    ]},
    { title: "기구·재료", items: [
      "외형 치수와 실장 높이가 고객 도면과 일치",
      "랜드 패턴(풋프린트) 권장안 작성",
      "권선 내열 등급과 절연 내압 확인",
      "코어 재질의 온도 특성(µ, Bsat 변화) 반영",
      "자기 차폐 여부와 주변 부품 간섭(EMI) 검토"
    ]},
    { title: "신뢰성·양산", items: [
      "적용 신뢰성 규격(AEC-Q200 등)과 시험 항목 확정",
      "리플로 솔더링 조건 내성 확인",
      "공정 능력(턴 수 편차, 코어 갭 편차) 반영한 산포 예측",
      "대체 자재와 2차 공급원 검토",
      "승인원·데이터시트에 측정 조건 명기"
    ]}
  ];
  const state = load(LS_REVIEW, {});
  const list = document.getElementById("review-list");
  let total = 0;
  list.innerHTML = REVIEW.map((sec, si_) => `<fieldset><legend>${esc(sec.title)}</legend>${sec.items.map((t, i) => {
    const id = `rv-${si_}-${i}`; total++;
    return `<label class="check"><input type="checkbox" id="${id}" ${state[id] ? "checked" : ""}><span>${esc(t)}</span></label>`;
  }).join("")}</fieldset>`).join("");
  document.getElementById("rv-total").textContent = total;
  const count = () => { document.getElementById("rv-count").textContent = list.querySelectorAll("input:checked").length; };
  list.addEventListener("change", (e) => {
    state[e.target.id] = e.target.checked;
    try { localStorage.setItem(LS_REVIEW, JSON.stringify(state)); } catch (_) {}
    count();
  });
  document.getElementById("rv-reset").addEventListener("click", () => {
    list.querySelectorAll("input").forEach((i) => (i.checked = false));
    try { localStorage.removeItem(LS_REVIEW); } catch (_) {}
    for (const k in state) delete state[k];
    count();
  });
  count();
})();
