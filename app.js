(() => {
  "use strict";

  const STORAGE_KEY = "dana_kaget_app_v2";

  const SVG = {
    arrowIn: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7L7 17"/><path d="M17 17H7V7"/></svg>`,
    arrowOut: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>`,
    envelope: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 8l10 6 10-6"/></svg>`,
    envelopeLg: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 7l10 7 10-7"/><circle cx="12" cy="14" r="2.2" fill="currentColor" stroke="none"/></svg>`,
    qris: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M17 17h4v4h-4z"/></svg>`,
    checkCircle: `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#15803d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="16 9 10.5 14.5 8 12"/></svg>`,
  };

  const DEFAULT_STATE = {
    user: {
      name: "Malik Thohir",
      phone: "0812-3456-7890",
      pin: "123456",
      biometric: true,
      darkMode: false,
      hideBalance: false,
    },
    balance: 2450000,
    points: 1250,
    notifications: [
      { id: "n1", title: "Amplop Dana Kaget Harian Tersedia", body: "Klaim amplop kejutan harian hingga Rp 50.000 langsung dari Beranda.", time: "Baru saja", unread: true },
      { id: "n2", title: "Potongan QRIS Rp 5.000", body: "Voucher aktif untuk pembayaran minimal Rp 25.000 di seluruh merchant QRIS.", time: "2 jam lalu", unread: true },
    ],
    cards: [
      { id: "c1", bank: "BCA", number: "•••• 4821", holder: "Malik Thohir", style: "bank-bca" },
      { id: "c2", bank: "Mandiri", number: "•••• 9034", holder: "Malik Thohir", style: "bank-mandiri" },
    ],
    pockets: [
      { id: "p1", name: "Dana Darurat", saved: 750000, target: 2000000 },
      { id: "p2", name: "Liburan Akhir Tahun", saved: 400000, target: 1500000 },
    ],
    transactions: [
      {
        id: "TRX-90124",
        title: "Terima Dana Kaget dari Raka",
        category: "kaget",
        type: "in",
        amount: 50000,
        method: "Amplop Dana Kaget",
        dateGroup: "Hari Ini",
        time: "09:42 WIB",
      },
      {
        id: "TRX-90123",
        title: "Kopi Tuku Kemang - QRIS",
        category: "qris",
        type: "out",
        amount: 28000,
        method: "QRIS Saldo Utama",
        dateGroup: "Hari Ini",
        time: "08:15 WIB",
      },
      {
        id: "TRX-90118",
        title: "Isi Saldo via BCA Virtual Account",
        category: "topup",
        type: "in",
        amount: 500000,
        method: "Transfer Bank BCA",
        dateGroup: "Kemarin",
        time: "19:30 WIB",
      },
      {
        id: "TRX-90115",
        title: "Token Listrik PLN 100rb",
        category: "ppob",
        type: "out",
        amount: 101500,
        method: "Saldo Utama",
        dateGroup: "Kemarin",
        time: "14:10 WIB",
      },
      {
        id: "TRX-90102",
        title: "Buat Dana Kaget Grup Alumni",
        category: "kaget",
        type: "out",
        amount: 100000,
        method: "Saldo Utama",
        dateGroup: "29 Nov",
        time: "20:05 WIB",
      },
    ],
  };

  let state = loadState();
  let activeFilter = "all";
  let searchQuery = "";
  let flashOn = false;
  let payCodeSeconds = 299;
  let pendingPinCallback = null;
  let pinBuffer = "";
  let deferredInstallPrompt = null;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function formatRp(num) {
    return "Rp " + Number(num || 0).toLocaleString("id-ID");
  }

  function formatNowTime() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    return `${hh}:${mm} WIB`;
  }

  function genTxId() {
    return "TRX-" + Math.floor(10000 + Math.random() * 89999);
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function switchTab(tabName) {
    $$(".tab-view").forEach((v) => v.classList.remove("active"));
    const target = $(`#tab-${tabName}`);
    if (target) target.classList.add("active");

    $$(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.tab === tabName));
    $("#mainScroll").scrollTop = 0;

    if (tabName === "qr") drawMyQrCode();
  }

  function renderAll() {
    applyTheme();
    renderHeaderAndBalance();
    renderHomeRecent();
    renderActivityList();
    renderWallet();
    renderProfile();
    updateNotifDot();
  }

  function applyTheme() {
    document.body.classList.toggle("dark", Boolean(state.user.darkMode));
    const switchDark = $("#switchDark");
    if (switchDark) switchDark.classList.toggle("on", Boolean(state.user.darkMode));
  }

  function updateNotifDot() {
    const hasUnread = state.notifications.some((n) => n.unread);
    $("#notifDot").style.display = hasUnread ? "block" : "none";
  }

  function renderHeaderAndBalance() {
    const firstName = state.user.name.split(" ")[0] || "Pengguna";
    $("#homeGreeting").textContent = `Halo, ${firstName}`;
    $("#homeBalance").textContent = state.user.hideBalance ? "Rp ••••••••" : formatRp(state.balance);
  }

  function txRowHtml(tx) {
    const isPlus = tx.type === "in";
    let icon = isPlus ? SVG.arrowIn : SVG.arrowOut;
    let cls = isPlus ? "tx-in" : "tx-out";
    if (tx.category === "kaget") {
      icon = SVG.envelope;
      cls = "tx-kaget";
    } else if (tx.category === "qris") {
      icon = SVG.qris;
    }
    return `
      <div class="tx-item" data-tx-id="${escapeHtml(tx.id)}">
        <div class="tx-avatar ${cls}">${icon}</div>
        <div class="tx-info">
          <div class="tx-title">${escapeHtml(tx.title)}</div>
          <div class="tx-meta">${escapeHtml(tx.method)} • ${escapeHtml(tx.time)}</div>
        </div>
        <div class="tx-amount ${isPlus ? "plus" : "minus"}">
          ${isPlus ? "+" : "-"}${formatRp(tx.amount)}
        </div>
      </div>
    `;
  }

  function renderHomeRecent() {
    const container = $("#homeRecentTx");
    const items = state.transactions.slice(0, 4);
    container.innerHTML = items.length
      ? items.map(txRowHtml).join("")
      : `<div class="empty-state">Belum ada mutasi transaksi.</div>`;
  }

  function renderActivityList() {
    const filtered = state.transactions.filter((tx) => {
      const matchFilter =
        activeFilter === "all" ||
        (activeFilter === "in" && tx.type === "in") ||
        (activeFilter === "out" && tx.type === "out") ||
        (activeFilter === "kaget" && tx.category === "kaget") ||
        (activeFilter === "qris" && tx.category === "qris");

      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        tx.title.toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q) ||
        tx.id.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });

    const totalIn = state.transactions.filter((t) => t.type === "in").reduce((s, t) => s + t.amount, 0);
    const totalOut = state.transactions.filter((t) => t.type === "out").reduce((s, t) => s + t.amount, 0);
    $("#sumIncome").textContent = formatRp(totalIn);
    $("#sumExpense").textContent = formatRp(totalOut);

    const container = $("#activityListContainer");
    if (!filtered.length) {
      container.innerHTML = `<div class="empty-state">Tidak ada transaksi yang cocok dengan filter.</div>`;
      return;
    }

    const groups = {};
    filtered.forEach((tx) => {
      if (!groups[tx.dateGroup]) groups[tx.dateGroup] = [];
      groups[tx.dateGroup].push(tx);
    });

    container.innerHTML = Object.entries(groups)
      .map(
        ([dateLabel, list]) => `
        <div class="date-group-label">${escapeHtml(dateLabel)}</div>
        <div class="tx-list">${list.map(txRowHtml).join("")}</div>
      `
      )
      .join("");
  }

  function renderWallet() {
    const pocketSum = state.pockets.reduce((s, p) => s + p.saved, 0);
    $("#walletTotalWealth").textContent = formatRp(state.balance + pocketSum);
    $("#wbMain").textContent = formatRp(state.balance);
    $("#wbPockets").textContent = formatRp(pocketSum);
    $("#wbPoints").textContent = `${state.points.toLocaleString("id-ID")} pts`;

    $("#walletCardsList").innerHTML = state.cards.length
      ? state.cards
          .map(
            (c) => `
          <div class="bank-card ${escapeHtml(c.style)}">
            <div>
              <div style="font-size:11.5px; opacity:0.82;">Rekening / Kartu ${escapeHtml(c.bank)}</div>
              <div class="mono" style="font-size:15.5px; font-weight:700; letter-spacing:1px; margin:3px 0;">${escapeHtml(c.number)}</div>
              <div style="font-size:11px; opacity:0.82;">${escapeHtml(c.holder)}</div>
            </div>
            <button class="btn-dark-pill" data-remove-card="${escapeHtml(c.id)}">Hapus</button>
          </div>
        `
          )
          .join("")
      : `<div class="empty-state">Belum ada kartu atau rekening tersimpan.</div>`;

    $("#walletPocketsList").innerHTML = state.pockets.length
      ? state.pockets
          .map((p) => {
            const pct = Math.min(100, Math.round((p.saved / p.target) * 100));
            return `
            <div class="pocket-card">
              <div class="pocket-top">
                <div>
                  <strong style="font-size:13px;">${escapeHtml(p.name)}</strong>
                  <div style="font-size:11px; color:var(--text-muted);">${formatRp(p.saved)} / ${formatRp(p.target)} (${pct}%)</div>
                </div>
                <button class="btn-ghost-sm" style="color:var(--primary-mid);" data-fill-pocket="${escapeHtml(p.id)}">+ Isi</button>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
            </div>
          `;
          })
          .join("")
      : `<div class="empty-state">Belum ada kantong target.</div>`;
  }

  function renderProfile() {
    const parts = state.user.name.trim().split(/\s+/);
    const initials = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || "").join("") || "DK";
    $("#profileAvatar").textContent = initials;
    $("#profileName").textContent = state.user.name;
    $("#profilePhone").textContent = state.user.phone;
    $("#myQrName").textContent = state.user.name;
    $("#myQrPhone").textContent = `${state.user.phone} • DK-884920`;
    $("#switchBio").classList.toggle("on", Boolean(state.user.biometric));
    $("#switchDark").classList.toggle("on", Boolean(state.user.darkMode));
  }

  function drawMyQrCode() {
    const canvas = $("#qrCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const size = 21;
    const cell = Math.floor(canvas.width / size);
    const offset = Math.floor((canvas.width - cell * size) / 2);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#111827";

    const seedStr = `DANA-KAGET:${state.user.phone}:${state.user.name}`;
    let hash = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      hash ^= seedStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          if (border || inner) {
            ctx.fillRect(offset + (c0 + c) * cell, offset + (r0 + r) * cell, cell, cell);
          }
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (inFinder) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 3) % 2 === 0) {
          ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
        }
      }
    }
  }

  function openModal(title, htmlContent) {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = htmlContent;
    $("#modalBackdrop").classList.add("open");
  }

  function closeModal() {
    $("#modalBackdrop").classList.remove("open");
    pendingPinCallback = null;
    pinBuffer = "";
  }

  function requirePin(actionLabel, onSuccess) {
    pendingPinCallback = onSuccess;
    pinBuffer = "";
    openModal(
      "Masukkan PIN Transaksi",
      `
      <p style="text-align:center; font-size:12px; color:var(--text-muted);">
        Konfirmasi untuk <strong>${escapeHtml(actionLabel)}</strong><br/>
        <span style="color:var(--primary-mid); font-weight:600;">PIN saat ini: ${escapeHtml(state.user.pin)}</span>
      </p>
      <div class="pin-dots" id="pinDots">
        ${Array.from({ length: 6 }, () => `<span class="pin-dot"></span>`).join("")}
      </div>
      <div class="keypad" id="pinKeypad">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "Hapus"]
          .map((k) => `<button type="button" class="key-btn" style="${k === "Hapus" ? "font-size:12px;" : ""}" data-key="${k}">${k}</button>`)
          .join("")}
      </div>
    `
    );

    $("#pinKeypad").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-key]");
      if (!btn) return;
      const key = btn.dataset.key;
      if (key === "C") pinBuffer = "";
      else if (key === "Hapus") pinBuffer = pinBuffer.slice(0, -1);
      else if (pinBuffer.length < 6) pinBuffer += key;

      $$("#pinDots .pin-dot").forEach((d, idx) => d.classList.toggle("filled", idx < pinBuffer.length));

      if (pinBuffer.length === 6) {
        if (pinBuffer === state.user.pin) {
          const cb = pendingPinCallback;
          closeModal();
          if (cb) cb();
        } else {
          showToast("PIN salah, silakan coba lagi.");
          pinBuffer = "";
          $$("#pinDots .pin-dot").forEach((d) => d.classList.remove("filled"));
        }
      }
    });
  }

  function recordTransaction({ title, category, type, amount, method }) {
    const tx = {
      id: genTxId(),
      title,
      category,
      type,
      amount,
      method,
      dateGroup: "Hari Ini",
      time: formatNowTime(),
    };
    if (type === "in") state.balance += amount;
    else state.balance -= amount;

    if (type === "out") state.points += Math.max(10, Math.floor(amount / 1000));
    state.transactions.unshift(tx);
    saveState();
    renderAll();
    return tx;
  }

  function openTopUpModal() {
    openModal(
      "Isi Saldo",
      `
      <div class="form-group">
        <label>Metode Isi Saldo</label>
        <select class="form-control" id="topupMethod">
          <option value="Transfer Bank BCA">BCA Virtual Account (Bebas Admin)</option>
          <option value="Transfer Bank Mandiri">Mandiri Virtual Account</option>
          <option value="Kartu Debit Tersimpan">Kartu Debit Tersimpan</option>
          <option value="Gerai Minimarket">Alfamart / Indomaret</option>
        </select>
      </div>
      <div class="form-group">
        <label>Nominal Cepat</label>
        <div class="preset-grid" id="topupPresets">
          ${[50000, 100000, 200000, 500000, 1000000, 2000000]
            .map((v) => `<button type="button" class="preset-btn" data-val="${v}">${formatRp(v)}</button>`)
            .join("")}
        </div>
      </div>
      <div class="form-group">
        <label>Nominal Lainnya (Rp)</label>
        <input type="number" class="form-control" id="topupAmount" value="100000" min="10000" step="5000" />
      </div>
      <button class="btn-primary" id="btnSubmitTopup">Lanjut Isi Saldo</button>
    `
    );

    $("#topupPresets").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-val]");
      if (!btn) return;
      $$("#topupPresets .preset-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      $("#topupAmount").value = btn.dataset.val;
    });

    $("#btnSubmitTopup").addEventListener("click", () => {
      const amount = parseInt($("#topupAmount").value, 10);
      const method = $("#topupMethod").value;
      if (!amount || amount < 10000) return showToast("Minimal isi saldo Rp 10.000");
      closeModal();
      const tx = recordTransaction({
        title: `Isi Saldo via ${method}`,
        category: "topup",
        type: "in",
        amount,
        method,
      });
      showToast(`Isi saldo ${formatRp(amount)} berhasil`);
      openReceiptModal(tx.id);
    });
  }

  function openSendMoneyModal() {
    openModal(
      "Kirim Saldo",
      `
      <div class="form-group">
        <label>Nomor HP atau Rekening Tujuan</label>
        <input type="text" class="form-control" id="sendTarget" value="0813-8877-6655 (Salsabila)" />
      </div>
      <div class="form-group">
        <label>Nominal Kirim (Rp)</label>
        <input type="number" class="form-control" id="sendAmount" value="50000" min="1000" />
      </div>
      <div class="form-group">
        <label>Catatan</label>
        <input type="text" class="form-control" id="sendNote" placeholder="Contoh: Bayar makan siang" />
      </div>
      <button class="btn-primary" id="btnSubmitSend">Kirim Sekarang</button>
    `
    );

    $("#btnSubmitSend").addEventListener("click", () => {
      const target = $("#sendTarget").value.trim();
      const amount = parseInt($("#sendAmount").value, 10);
      if (!target) return showToast("Masukkan tujuan pengiriman");
      if (!amount || amount < 1000) return showToast("Minimal kirim Rp 1.000");
      if (amount > state.balance) return showToast("Saldo tidak mencukupi");

      requirePin(`Kirim ${formatRp(amount)}`, () => {
        const tx = recordTransaction({
          title: `Kirim ke ${target}`,
          category: "transfer",
          type: "out",
          amount,
          method: "Saldo Utama",
        });
        showToast(`Berhasil kirim ${formatRp(amount)}`);
        openReceiptModal(tx.id);
      });
    });
  }

  function openRequestMoneyModal() {
    openModal(
      "Minta Saldo",
      `
      <div class="form-group">
        <label>Nominal Permintaan (Rp)</label>
        <input type="number" class="form-control" id="reqAmount" value="75000" min="1000" />
      </div>
      <div class="form-group">
        <label>Tautan Permintaan</label>
        <input type="text" class="form-control mono" id="reqLink" readonly value="https://danakaget.id/minta/${state.user.phone.replace(/-/g, "")}" />
      </div>
      <button class="btn-primary" id="btnCopyReq">Salin Tautan</button>
    `
    );

    $("#btnCopyReq").addEventListener("click", () => {
      navigator.clipboard?.writeText($("#reqLink").value).catch(() => {});
      closeModal();
      showToast("Tautan permintaan saldo disalin");
    });
  }

  function openCreateKagetModal() {
    openModal(
      "Buat Amplop Dana Kaget",
      `
      <div class="kaget-envelope">
        <div>${SVG.envelopeLg}</div>
        <h4 style="font-size:15px; font-weight:800; margin:6px 0 3px;">Bagikan Saldo Instan</h4>
        <p style="font-size:12px; opacity:0.9;">Saldo dibagikan melalui tautan unik Dana Kaget</p>
      </div>
      <div class="form-group">
        <label>Total Nominal (Rp)</label>
        <input type="number" class="form-control" id="kagetTotal" value="50000" min="5000" />
      </div>
      <div class="form-group">
        <label>Kuota Penerima</label>
        <input type="number" class="form-control" id="kagetCount" value="5" min="1" max="100" />
      </div>
      <div class="form-group">
        <label>Mode Pembagian</label>
        <select class="form-control" id="kagetMode">
          <option value="Acak">Acak (Nominal berbeda tiap penerima)</option>
          <option value="Sama Rata">Sama Rata</option>
        </select>
      </div>
      <button class="btn-accent" id="btnSubmitKaget">Buat Tautan Dana Kaget</button>
    `
    );

    $("#btnSubmitKaget").addEventListener("click", () => {
      const total = parseInt($("#kagetTotal").value, 10);
      const count = parseInt($("#kagetCount").value, 10);
      const mode = $("#kagetMode").value;
      if (!total || total < 5000) return showToast("Minimal total Dana Kaget Rp 5.000");
      if (!count || count < 1) return showToast("Jumlah penerima minimal 1 orang");
      if (total > state.balance) return showToast("Saldo tidak mencukupi");

      requirePin(`Buat Dana Kaget ${formatRp(total)}`, () => {
        const code = "DK" + Math.floor(1000 + Math.random() * 8999);
        const tx = recordTransaction({
          title: `Buat Dana Kaget (${count} org • ${mode})`,
          category: "kaget",
          type: "out",
          amount: total,
          method: `Kode ${code}`,
        });
        openModal(
          "Tautan Dana Kaget Siap",
          `
          <div class="kaget-envelope">
            <div>${SVG.envelopeLg}</div>
            <h4 style="margin:6px 0 3px;">Amplop Berhasil Dibuat</h4>
            <p style="font-size:12px;">Total ${formatRp(total)} untuk ${count} penerima</p>
          </div>
          <div class="form-group">
            <label>Tautan Dana Kaget</label>
            <input type="text" class="form-control mono" id="generatedKagetUrl" readonly value="https://danakaget.id/klaim/${code}" />
          </div>
          <button class="btn-primary" id="btnCopyKagetLink">Salin Tautan &amp; Tutup</button>
        `
        );
        $("#btnCopyKagetLink").addEventListener("click", () => {
          navigator.clipboard?.writeText($("#generatedKagetUrl").value).catch(() => {});
          closeModal();
          showToast(`Tautan ${code} disalin (${tx.id})`);
        });
      });
    });
  }

  function openClaimKagetModal() {
    const reward = [15000, 25000, 35000, 50000][Math.floor(Math.random() * 4)];
    openModal(
      "Klaim Amplop Dana Kaget",
      `
      <div class="kaget-envelope">
        <div>${SVG.envelopeLg}</div>
        <h3 style="font-size:17px; font-weight:800; margin:6px 0 3px;">Amplop Kejutan Tersedia</h3>
        <p style="font-size:12px; opacity:0.92;">Pengirim: Komunitas Dana Kaget</p>
      </div>
      <p style="text-align:center; font-size:12px; color:var(--text-muted); margin-bottom:14px;">
        Buka amplop untuk mencairkan nominal kejutan langsung ke saldo utama.
      </p>
      <button class="btn-accent" id="btnOpenEnvelope">Buka Amplop Sekarang</button>
    `
    );

    $("#btnOpenEnvelope").addEventListener("click", () => {
      const tx = recordTransaction({
        title: "Klaim Amplop Dana Kaget",
        category: "kaget",
        type: "in",
        amount: reward,
        method: "Amplop Kejutan",
      });
      openModal(
        "Klaim Berhasil",
        `
        <div class="kaget-envelope">
          <div style="font-size:12px; opacity:0.9;">Nominal Diterima</div>
          <div class="mono" style="font-size:26px; font-weight:800; margin:6px 0;">+${formatRp(reward)}</div>
          <div class="mono" style="font-size:11px; opacity:0.88;">${escapeHtml(tx.id)}</div>
        </div>
        <button class="btn-primary" id="btnDoneClaim">Selesai</button>
      `
      );
      $("#btnDoneClaim").addEventListener("click", closeModal);
      showToast(`+${formatRp(reward)} masuk ke saldo utama`);
    });
  }

  function openServiceModal(serviceName) {
    const presets = {
      "Pulsa & Data": [15000, 25000, 50000, 100000],
      "Listrik PLN": [20000, 50000, 100000, 200000],
      "Transfer Bank": [50000, 100000, 250000, 500000],
      "Air PDAM": [45000, 85000, 120000, 180000],
      "Voucher Game": [19000, 49000, 99000, 199000],
      "BPJS Kesehatan": [35000, 100000, 150000, 300000],
      "Internet & TV": [150000, 275000, 350000, 450000],
      "Emas & Tabungan": [10000, 50000, 100000, 500000],
    }[serviceName] || [25000, 50000, 100000, 200000];

    openModal(
      serviceName,
      `
      <div class="form-group">
        <label>Nomor Pelanggan / Tujuan</label>
        <input type="text" class="form-control" id="svcTarget" value="${escapeHtml(state.user.phone)}" />
      </div>
      <div class="form-group">
        <label>Pilih Nominal</label>
        <div class="preset-grid" id="svcPresets">
          ${presets
            .map((v, i) => `<button type="button" class="preset-btn ${i === 1 ? "selected" : ""}" data-val="${v}">${formatRp(v)}</button>`)
            .join("")}
        </div>
      </div>
      <div class="form-group">
        <label>Nominal Pembayaran (Rp)</label>
        <input type="number" class="form-control" id="svcAmount" value="${presets[1]}" min="5000" />
      </div>
      <button class="btn-primary" id="btnPayService">Bayar Sekarang</button>
    `
    );

    $("#svcPresets").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-val]");
      if (!btn) return;
      $$("#svcPresets .preset-btn").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      $("#svcAmount").value = btn.dataset.val;
    });

    $("#btnPayService").addEventListener("click", () => {
      const target = $("#svcTarget").value.trim();
      const amount = parseInt($("#svcAmount").value, 10);
      if (!target) return showToast("Masukkan nomor tujuan");
      if (!amount || amount < 5000) return showToast("Nominal tidak valid");
      if (amount > state.balance) return showToast("Saldo tidak mencukupi");

      requirePin(`Bayar ${serviceName}`, () => {
        const tx = recordTransaction({
          title: `${serviceName} (${target})`,
          category: "ppob",
          type: "out",
          amount,
          method: "Saldo Utama",
        });
        showToast(`Pembayaran ${serviceName} berhasil`);
        openReceiptModal(tx.id);
      });
    });
  }

  function openQrisPayModal() {
    openModal(
      "Bayar Merchant QRIS",
      `
      <div class="form-group">
        <label>Nama Merchant</label>
        <input type="text" class="form-control" id="qrisMerchant" value="Kopi Tuku Kemang (QRIS)" />
      </div>
      <div class="form-group">
        <label>Total Tagihan (Rp)</label>
        <input type="number" class="form-control" id="qrisAmount" value="35000" min="1000" />
      </div>
      <div class="form-group" style="display:flex; align-items:center; gap:8px;">
        <input type="checkbox" id="qrisVoucher" checked />
        <label for="qrisVoucher" style="margin:0;">Gunakan Potongan QRIS Rp 5.000 (Min. Rp 25.000)</label>
      </div>
      <button class="btn-primary" id="btnConfirmQris">Bayar dengan QRIS</button>
    `
    );

    $("#btnConfirmQris").addEventListener("click", () => {
      const merchant = $("#qrisMerchant").value.trim() || "Merchant QRIS";
      const amount = parseInt($("#qrisAmount").value, 10);
      if (!amount || amount < 1000) return showToast("Nominal QRIS tidak valid");
      const useVoucher = $("#qrisVoucher").checked && amount >= 25000;
      const finalAmount = useVoucher ? amount - 5000 : amount;
      if (finalAmount > state.balance) return showToast("Saldo tidak mencukupi");

      requirePin(`Bayar QRIS ${formatRp(finalAmount)}`, () => {
        const tx = recordTransaction({
          title: merchant,
          category: "qris",
          type: "out",
          amount: finalAmount,
          method: useVoucher ? "QRIS + Voucher" : "QRIS Saldo Utama",
        });
        showToast(`Pembayaran QRIS ${formatRp(finalAmount)} berhasil`);
        openReceiptModal(tx.id);
      });
    });
  }

  function openReceiptModal(txId) {
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx) return;
    const isPlus = tx.type === "in";
    openModal(
      "Struk Transaksi",
      `
      <div style="text-align:center; margin-bottom:14px;">
        <div>${SVG.checkCircle}</div>
        <div style="font-size:11px; color:var(--success); font-weight:800; letter-spacing:0.6px; margin-top:4px;">TRANSAKSI BERHASIL</div>
        <div class="mono" style="font-size:22px; font-weight:800; margin-top:4px;">${isPlus ? "+" : "-"}${formatRp(tx.amount)}</div>
      </div>
      <div class="receipt-box">
        <div class="receipt-row"><span>ID Transaksi</span><strong class="mono">${escapeHtml(tx.id)}</strong></div>
        <div class="receipt-row"><span>Keterangan</span><strong>${escapeHtml(tx.title)}</strong></div>
        <div class="receipt-row"><span>Metode</span><strong>${escapeHtml(tx.method)}</strong></div>
        <div class="receipt-row"><span>Waktu</span><strong>${escapeHtml(tx.dateGroup)}, ${escapeHtml(tx.time)}</strong></div>
        <div class="receipt-row"><span>Status</span><strong style="color:var(--success);">Selesai</strong></div>
      </div>
      <button class="btn-primary" id="btnCloseReceipt">Tutup Struk</button>
    `
    );
    $("#btnCloseReceipt").addEventListener("click", closeModal);
  }

  function openNotificationsModal() {
    state.notifications.forEach((n) => (n.unread = false));
    saveState();
    updateNotifDot();

    openModal(
      "Notifikasi",
      state.notifications
        .map(
          (n) => `
        <div class="card" style="margin-bottom:10px;">
          <div style="font-weight:700; font-size:13px;">${escapeHtml(n.title)}</div>
          <div style="font-size:12px; color:var(--text-muted); margin:4px 0;">${escapeHtml(n.body)}</div>
          <div style="font-size:10.5px; color:var(--primary-mid); font-weight:700;">${escapeHtml(n.time)}</div>
        </div>
      `
        )
        .join("") + `<button class="btn-secondary" id="btnCloseNotif">Tutup</button>`
    );
    $("#btnCloseNotif").addEventListener("click", closeModal);
  }

  function openAddCardModal() {
    openModal(
      "Tambah Kartu atau Rekening",
      `
      <div class="form-group">
        <label>Nama Bank / Penerbit</label>
        <select class="form-control" id="newCardBank">
          <option value="BRI|bank-bri">Bank BRI</option>
          <option value="BCA|bank-bca">Bank BCA</option>
          <option value="Mandiri|bank-mandiri">Bank Mandiri</option>
          <option value="BNI|bank-custom">Bank BNI</option>
        </select>
      </div>
      <div class="form-group">
        <label>4 Digit Terakhir Rekening / Kartu</label>
        <input type="text" class="form-control mono" id="newCardLast4" maxlength="4" value="7741" />
      </div>
      <button class="btn-primary" id="btnSaveCard">Simpan ke Dompet</button>
    `
    );
    $("#btnSaveCard").addEventListener("click", () => {
      const [bank, style] = $("#newCardBank").value.split("|");
      const last4 = $("#newCardLast4").value.replace(/\D/g, "").slice(-4);
      if (last4.length < 4) return showToast("Masukkan 4 digit angka terakhir");
      state.cards.push({
        id: "c" + Date.now(),
        bank,
        number: `•••• ${last4}`,
        holder: state.user.name,
        style,
      });
      saveState();
      renderWallet();
      closeModal();
      showToast(`Rekening ${bank} ditambahkan`);
    });
  }

  function openAddPocketModal() {
    openModal(
      "Buat Kantong Target",
      `
      <div class="form-group">
        <label>Nama Kantong</label>
        <input type="text" class="form-control" id="pocketName" placeholder="Contoh: Dana Pendidikan" />
      </div>
      <div class="form-group">
        <label>Target Nominal (Rp)</label>
        <input type="number" class="form-control" id="pocketTarget" value="3000000" min="50000" />
      </div>
      <button class="btn-primary" id="btnSavePocket">Buat Kantong</button>
    `
    );
    $("#btnSavePocket").addEventListener("click", () => {
      const name = $("#pocketName").value.trim();
      const target = parseInt($("#pocketTarget").value, 10);
      if (!name) return showToast("Masukkan nama kantong");
      if (!target || target < 50000) return showToast("Target minimal Rp 50.000");
      state.pockets.push({ id: "p" + Date.now(), name, saved: 0, target });
      saveState();
      renderWallet();
      closeModal();
      showToast(`Kantong "${name}" dibuat`);
    });
  }

  function openFillPocketModal(pocketId) {
    const pocket = state.pockets.find((p) => p.id === pocketId);
    if (!pocket) return;
    openModal(
      `Isi Kantong: ${pocket.name}`,
      `
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
        Saldo Utama tersedia: <strong>${formatRp(state.balance)}</strong>
      </p>
      <div class="form-group">
        <label>Nominal Alokasi (Rp)</label>
        <input type="number" class="form-control" id="fillPocketAmount" value="100000" min="10000" />
      </div>
      <button class="btn-primary" id="btnConfirmFillPocket">Pindahkan ke Kantong</button>
    `
    );
    $("#btnConfirmFillPocket").addEventListener("click", () => {
      const amt = parseInt($("#fillPocketAmount").value, 10);
      if (!amt || amt < 10000) return showToast("Minimal alokasi Rp 10.000");
      if (amt > state.balance) return showToast("Saldo utama tidak mencukupi");
      pocket.saved += amt;
      recordTransaction({
        title: `Alokasi Kantong: ${pocket.name}`,
        category: "ppob",
        type: "out",
        amount: amt,
        method: "Transfer Kantong",
      });
      closeModal();
      showToast(`${formatRp(amt)} dipindahkan ke ${pocket.name}`);
    });
  }

  function openEditProfileModal() {
    openModal(
      "Edit Profil",
      `
      <div class="form-group">
        <label>Nama Lengkap</label>
        <input type="text" class="form-control" id="editName" value="${escapeHtml(state.user.name)}" />
      </div>
      <div class="form-group">
        <label>Nomor HP</label>
        <input type="text" class="form-control" id="editPhone" value="${escapeHtml(state.user.phone)}" />
      </div>
      <button class="btn-primary" id="btnSaveProfile">Simpan Perubahan</button>
    `
    );
    $("#btnSaveProfile").addEventListener("click", () => {
      const name = $("#editName").value.trim();
      const phone = $("#editPhone").value.trim();
      if (!name || !phone) return showToast("Nama dan nomor HP wajib diisi");
      state.user.name = name;
      state.user.phone = phone;
      saveState();
      renderAll();
      closeModal();
      showToast("Profil diperbarui");
    });
  }

  function openChangePinModal() {
    openModal(
      "Ubah PIN Transaksi",
      `
      <div class="form-group">
        <label>PIN Lama (Saat ini: ${escapeHtml(state.user.pin)})</label>
        <input type="password" maxlength="6" class="form-control" id="oldPinInput" placeholder="6 digit angka" />
      </div>
      <div class="form-group">
        <label>PIN Baru (6 Digit)</label>
        <input type="password" maxlength="6" class="form-control" id="newPinInput" placeholder="6 digit angka" />
      </div>
      <button class="btn-primary" id="btnSavePin">Simpan PIN Baru</button>
    `
    );
    $("#btnSavePin").addEventListener("click", () => {
      const oldPin = $("#oldPinInput").value.trim();
      const newPin = $("#newPinInput").value.trim();
      if (oldPin !== state.user.pin) return showToast("PIN lama tidak cocok");
      if (!/^\d{6}$/.test(newPin)) return showToast("PIN baru harus 6 digit angka");
      state.user.pin = newPin;
      saveState();
      closeModal();
      showToast("PIN transaksi diperbarui");
    });
  }

  function bindEvents() {
    $$(".nav-item").forEach((item) => {
      item.addEventListener("click", () => switchTab(item.dataset.tab));
    });

    document.addEventListener("click", (e) => {
      const switchEl = e.target.closest("[data-switch]");
      if (switchEl) {
        switchTab(switchEl.dataset.switch);
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (actionEl) {
        const act = actionEl.dataset.action;
        if (act === "topup") openTopUpModal();
        else if (act === "kirim") openSendMoneyModal();
        else if (act === "minta") openRequestMoneyModal();
        else if (act === "buat-kaget") openCreateKagetModal();
        else if (act === "klaim-kaget") openClaimKagetModal();
        return;
      }

      const svcEl = e.target.closest("[data-service]");
      if (svcEl) {
        openServiceModal(svcEl.dataset.service);
        return;
      }

      const txEl = e.target.closest("[data-tx-id]");
      if (txEl) {
        openReceiptModal(txEl.dataset.txId);
        return;
      }

      const rmCard = e.target.closest("[data-remove-card]");
      if (rmCard) {
        state.cards = state.cards.filter((c) => c.id !== rmCard.dataset.removeCard);
        saveState();
        renderWallet();
        showToast("Rekening dihapus dari dompet");
        return;
      }

      const fillPocket = e.target.closest("[data-fill-pocket]");
      if (fillPocket) {
        openFillPocketModal(fillPocket.dataset.fillPocket);
      }
    });

    $("#btnToggleBalance").addEventListener("click", () => {
      state.user.hideBalance = !state.user.hideBalance;
      saveState();
      renderHeaderAndBalance();
    });

    const toggleDark = () => {
      state.user.darkMode = !state.user.darkMode;
      saveState();
      applyTheme();
    };
    $("#btnToggleTheme").addEventListener("click", toggleDark);
    $("#btnToggleDarkMenu").addEventListener("click", toggleDark);

    $("#btnNotif").addEventListener("click", openNotificationsModal);
    $("#btnRefreshApp").addEventListener("click", () => refreshApp(false));
    $("#btnInstallApp").addEventListener("click", openInstallAppModal);
    $("#btnInstallFromProfile").addEventListener("click", openInstallAppModal);
    $("#btnAllServices").addEventListener("click", () => showToast("Semua layanan aktif dan siap digunakan"));

    $("#txFilterChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-filter]");
      if (!chip) return;
      $$("#txFilterChips .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeFilter = chip.dataset.filter;
      renderActivityList();
    });

    $("#txSearchInput").addEventListener("input", (e) => {
      searchQuery = e.target.value;
      renderActivityList();
    });

    $$(".qr-seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".qr-seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const isScan = btn.dataset.qrMode === "scan";
        $("#qrScanPanel").style.display = isScan ? "block" : "none";
        $("#qrMyPanel").style.display = isScan ? "none" : "block";
        if (!isScan) drawMyQrCode();
      });
    });

    $("#btnFlashToggle").addEventListener("click", () => {
      flashOn = !flashOn;
      $("#flashLabel").textContent = flashOn ? "Lampu: Menyala" : "Lampu: Mati";
    });

    $("#btnQrFromGallery").addEventListener("click", () => {
      showToast("Membaca kode QR dari galeri...");
      setTimeout(openQrisPayModal, 420);
    });

    $("#btnSimQrisPay").addEventListener("click", openQrisPayModal);

    $("#btnRefreshPayCode").addEventListener("click", () => {
      const code = Array.from({ length: 3 }, () => Math.floor(1000 + Math.random() * 9000)).join(" ");
      $("#payCodeText").textContent = code;
      payCodeSeconds = 299;
      showToast("Kode bayar diperbarui");
    });

    $("#btnAddCard").addEventListener("click", openAddCardModal);
    $("#btnAddPocket").addEventListener("click", openAddPocketModal);

    $("#btnChangePin").addEventListener("click", openChangePinModal);
    $("#btnEditProfile").addEventListener("click", openEditProfileModal);
    $("#btnToggleBio").addEventListener("click", () => {
      state.user.biometric = !state.user.biometric;
      saveState();
      renderProfile();
      showToast(state.user.biometric ? "Kunci biometrik aktif" : "Kunci biometrik nonaktif");
    });

    $("#btnLimitInfo").addEventListener("click", () => {
      openModal(
        "Limit Akun Terverifikasi",
        `
        <div class="receipt-box">
          <div class="receipt-row"><span>Maksimal Saldo</span><strong class="mono">Rp 20.000.000</strong></div>
          <div class="receipt-row"><span>Transaksi Harian</span><strong class="mono">Rp 40.000.000</strong></div>
          <div class="receipt-row"><span>Gratis Transfer Bank</span><strong>10x / bulan</strong></div>
        </div>
        <button class="btn-primary" id="btnCloseLimit">Tutup</button>
      `
      );
      $("#btnCloseLimit").addEventListener("click", closeModal);
    });

    $("#btnHelpCenter").addEventListener("click", () => {
      openModal(
        "Pusat Bantuan",
        `
        <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:12px;">Layanan pelanggan Dana Kaget tersedia setiap hari:</p>
        <div class="receipt-box">
          <div class="receipt-row"><span>Call Center</span><strong class="mono">1500-445</strong></div>
          <div class="receipt-row"><span>Email</span><strong>bantuan@danakaget.id</strong></div>
          <div class="receipt-row"><span>PIN Bawaan</span><strong class="mono">${escapeHtml(state.user.pin)}</strong></div>
        </div>
        <button class="btn-primary" id="btnCloseHelp">Tutup</button>
      `
      );
      $("#btnCloseHelp").addEventListener("click", closeModal);
    });

    $("#btnResetDemo").addEventListener("click", () => {
      state = structuredClone(DEFAULT_STATE);
      saveState();
      renderAll();
      switchTab("beranda");
      showToast("Data simulasi dikembalikan ke awal");
    });

    $("#modalCloseBtn").addEventListener("click", closeModal);
    $("#modalBackdrop").addEventListener("click", (e) => {
      if (e.target === $("#modalBackdrop")) closeModal();
    });

    setInterval(() => {
      if (payCodeSeconds > 0) payCodeSeconds--;
      else payCodeSeconds = 299;
      const m = String(Math.floor(payCodeSeconds / 60)).padStart(2, "0");
      const s = String(payCodeSeconds % 60).padStart(2, "0");
      const timerEl = $("#payCodeTimer");
      if (timerEl) timerEl.textContent = `${m}:${s}`;
    }, 1000);

    setupPullToRefresh();
  }

  let isRefreshing = false;
  function refreshApp(fromPull = false) {
    if (isRefreshing) return;
    isRefreshing = true;

    const btn = $("#btnRefreshApp");
    const ptr = $("#ptrIndicator");
    const ptrText = $("#ptrText");
    if (btn) btn.classList.add("spinning");
    if (fromPull && ptr) {
      ptr.style.height = "42px";
      ptr.classList.add("visible", "refreshing");
      if (ptrText) ptrText.textContent = "Memperbarui data...";
    }

    if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
      navigator.serviceWorker.getRegistration().then((reg) => reg?.update()).catch(() => {});
    }

    setTimeout(() => {
      state = loadState();
      renderAll();
      drawMyQrCode();

      if (btn) btn.classList.remove("spinning");
      if (ptr) {
        ptr.classList.remove("refreshing", "visible");
        ptr.style.height = "0";
      }
      isRefreshing = false;
      showToast("Data & tampilan diperbarui");
    }, 520);
  }

  function setupPullToRefresh() {
    const scroller = $("#mainScroll");
    const ptr = $("#ptrIndicator");
    const ptrText = $("#ptrText");
    if (!scroller || !ptr) return;

    let startY = 0;
    let pulling = false;
    let pullDist = 0;

    scroller.addEventListener("touchstart", (e) => {
      if (scroller.scrollTop <= 0 && !isRefreshing) {
        startY = e.touches[0].clientY;
        pulling = true;
        pullDist = 0;
      }
    }, { passive: true });

    scroller.addEventListener("touchmove", (e) => {
      if (!pulling || isRefreshing) return;
      const dy = e.touches[0].clientY - startY;
      if (dy > 0 && scroller.scrollTop <= 0) {
        pullDist = Math.min(72, dy * 0.45);
        ptr.style.height = `${pullDist}px`;
        ptr.classList.add("visible");
        if (ptrText) {
          ptrText.textContent = pullDist >= 46 ? "Lepaskan untuk muat ulang" : "Tarik untuk muat ulang";
        }
      } else {
        pulling = false;
        ptr.style.height = "0";
        ptr.classList.remove("visible");
      }
    }, { passive: true });

    scroller.addEventListener("touchend", () => {
      if (!pulling) return;
      pulling = false;
      if (pullDist >= 46) {
        refreshApp(true);
      } else {
        ptr.style.height = "0";
        ptr.classList.remove("visible");
      }
      pullDist = 0;
    });
  }

  function openInstallAppModal() {
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    const isSecure = window.isSecureContext;
    openModal(
      "Pasang Aplikasi di HP",
      `
      <div class="card" style="margin-bottom:12px;">
        <div style="font-weight:800; font-size:13.5px; margin-bottom:4px;">
          ${isStandalone ? "Sudah Berjalan sebagai Aplikasi" : "Mode Browser — Siap Dipasang sebagai Aplikasi"}
        </div>
        <p style="font-size:12px; color:var(--text-muted);">
          ${
            isStandalone
              ? "Dana Kaget sudah terpasang di layar utama perangkat Anda dan mendukung akses offline."
              : "Pasang Dana Kaget ke layar utama HP agar tampil layar penuh tanpa bilah browser seperti aplikasi native."
          }
        </p>
      </div>
      ${
        deferredInstallPrompt
          ? `<button class="btn-primary" id="btnTriggerNativeInstall" style="margin-bottom:12px;">Pasang Sekarang ke Layar Utama</button>`
          : ""
      }
      <div class="receipt-box">
        <div class="receipt-row"><span>Android (Chrome)</span><strong>Menu (⋮) → Tambahkan ke Layar Utama / Install App</strong></div>
        <div class="receipt-row"><span>iPhone (Safari)</span><strong>Tombol Bagikan → Tambah ke Layar Utama</strong></div>
        <div class="receipt-row"><span>Mode Offline (PWA)</span><strong>${isSecure ? "Aktif (HTTPS / Localhost)" : "Gunakan HTTPS / Netlify Drop untuk install WebAPK penuh"}</strong></div>
      </div>
      <button class="btn-secondary" id="btnCloseInstallModal">Mengerti</button>
    `
    );

    const triggerBtn = $("#btnTriggerNativeInstall");
    if (triggerBtn) {
      triggerBtn.addEventListener("click", async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        closeModal();
        showToast(outcome === "accepted" ? "Aplikasi Dana Kaget dipasang!" : "Pemasangan dibatalkan");
      });
    }
    $("#btnCloseInstallModal").addEventListener("click", closeModal);
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  renderAll();
  bindEvents();
})();
