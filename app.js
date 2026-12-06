// INISIALISASI DATA AWAL (LOCALSTORAGE)
const defaultUsers = [
  { id: 1, nama: "Dewi Sabti Mulyani", username: "admin", password: "123456", role: "Admin", status: "Aktif" },
  { id: 2, nama: "Sinta Kasir", username: "kasir", password: "123456", role: "Kasir", status: "Aktif" },
  { id: 3, nama: "Ibu Dewi (Owner)", username: "pemilik", password: "123456", role: "Pemilik", status: "Aktif" }
];

const defaultItems = [
  { id: 1, kode: "DFB-001", nama: "Pashmina Silk Premium Pink", kategori: "Hijab & Aksesoris", harga: 45000, stok: 25 },
  { id: 2, kode: "DFB-002", nama: "Blouse Wanita Korean Style", kategori: "Fashion Wanita", harga: 125000, stok: 15 },
  { id: 3, kode: "DFB-003", nama: "Serum Brightening Glow 30ml", kategori: "Skincare", harga: 85000, stok: 18 },
  { id: 4, kode: "DFB-004", nama: "Lip Velvet Matte Rose", kategori: "Kosmetik & Beauty", harga: 55000, stok: 30 },
  { id: 5, kode: "DFB-005", nama: "Cardigan Rajut Pastel", kategori: "Fashion Wanita", harga: 110000, stok: 8 }
];

const defaultSales = [
  {
    noTrx: "TRX-1001",
    tanggal: "10 Nov 2026 09:30",
    kasir: "Sinta Kasir",
    total: 100000,
    bayar: 100000,
    kembali: 0,
    items: [
      { kode: "DFB-001", nama: "Pashmina Silk Premium Pink", harga: 45000, qty: 1 },
      { kode: "DFB-004", nama: "Lip Velvet Matte Rose", harga: 55000, qty: 1 }
    ]
  }
];

if (!localStorage.getItem("dfb_users")) localStorage.setItem("dfb_users", JSON.stringify(defaultUsers));
if (!localStorage.getItem("dfb_items")) localStorage.setItem("dfb_items", JSON.stringify(defaultItems));
if (!localStorage.getItem("dfb_sales")) localStorage.setItem("dfb_sales", JSON.stringify(defaultSales));
if (!localStorage.getItem("dfb_returns")) localStorage.setItem("dfb_returns", JSON.stringify([]));

let currentUser = JSON.parse(sessionStorage.getItem("dfb_current_user"));
let cart = [];
let selectedTrxForReturn = null;

const formatRp = (num) => "Rp" + Number(num).toLocaleString("id-ID");

// AUTHENTICATION
function toggleAuth(mode) {
  document.getElementById("login-form").classList.toggle("hidden", mode === "register");
  document.getElementById("register-form").classList.toggle("hidden", mode === "login");
}

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const u = document.getElementById("login-username").value.trim();
  const p = document.getElementById("login-password").value;
  const users = JSON.parse(localStorage.getItem("dfb_users"));
  const found = users.find((x) => x.username === u && x.password === p);

  if (!found) return alert("Username atau password salah!");
  if (found.status !== "Aktif") return alert("Akun Anda masih berstatus MENUNGGU validasi Admin.");

  sessionStorage.setItem("dfb_current_user", JSON.stringify(found));
  currentUser = found;
  initApp();
});

document.getElementById("register-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const nama = document.getElementById("reg-nama").value.trim();
  const username = document.getElementById("reg-username").value.trim();
  const role = document.getElementById("reg-role").value;
  const password = document.getElementById("reg-password").value;

  const users = JSON.parse(localStorage.getItem("dfb_users"));
  if (users.some((x) => x.username === username)) return alert("Username sudah terdaftar!");

  users.push({ id: Date.now(), nama, username, password, role, status: "Menunggu" });
  localStorage.setItem("dfb_users", JSON.stringify(users));
  alert("Pendaftaran berhasil! Silakan tunggu persetujuan Admin sebelum login.");
  e.target.reset();
  toggleAuth("login");
});

// INIT APP & NAVIGATION
function initApp() {
  if (!currentUser) return;
  document.getElementById("auth-wrapper").classList.add("hidden");
  document.getElementById("app-wrapper").classList.remove("hidden");

  document.getElementById("user-greeting").innerHTML = `Halo, <b>${currentUser.nama}</b>`;
  document.getElementById("user-role-badge").textContent = currentUser.role;

  const menusByRole = {
    Admin: [
      { id: "dashboard", label: "Dashboard" },
      { id: "barang", label: "Data Barang" },
      { id: "pengguna", label: "Data Pengguna" },
      { id: "penjualan", label: "Data Penjualan" },
      { id: "data-retur", label: "Data Retur" }
    ],
    Kasir: [
      { id: "dashboard", label: "Dashboard" },
      { id: "barang", label: "Lihat Stok Barang" },
      { id: "transaksi", label: "Transaksi Kasir" },
      { id: "pengajuan-retur", label: "Pengajuan Retur" }
    ],
    Pemilik: [
      { id: "dashboard", label: "Dashboard" },
      { id: "laporan", label: "Laporan Penjualan & Stok" }
    ]
  };

  const nav = document.getElementById("sidebar-menu");
  nav.innerHTML = "";
  menusByRole[currentUser.role].forEach((m) => {
    const btn = document.createElement("button");
    btn.className = "menu-item";
    btn.id = "menu-" + m.id;
    btn.textContent = m.label;
    btn.onclick = () => navigate(m.id);
    nav.appendChild(btn);
  });

  navigate("dashboard");
}

function navigate(pageId) {
  document.querySelectorAll(".page-section").forEach((s) => s.classList.add("hidden"));
  document.querySelectorAll(".menu-item").forEach((b) => b.classList.remove("active"));

  const target = document.getElementById("page-" + pageId);
  if (target) target.classList.remove("hidden");
  const activeBtn = document.getElementById("menu-" + pageId);
  if (activeBtn) activeBtn.classList.add("active");

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "barang") renderBarang();
  if (pageId === "pengguna") renderPengguna();
  if (pageId === "transaksi") renderTransaksiPage();
  if (pageId === "data-retur") renderDataRetur();
  if (pageId === "penjualan") renderPenjualan();
  if (pageId === "laporan") renderLaporan();
}

// DASHBOARD
function renderDashboard() {
  const items = JSON.parse(localStorage.getItem("dfb_items"));
  const sales = JSON.parse(localStorage.getItem("dfb_sales"));
  const returns = JSON.parse(localStorage.getItem("dfb_returns"));
  const totalOmzet = sales.reduce((acc, s) => acc + s.total, 0);

  document.getElementById("welcome-text").innerHTML = `Selamat datang kembali, <b>${currentUser.nama}</b> (${currentUser.role}) di Sistem POS Dewi Fashion & Beauty Store.`;
  document.getElementById("dashboard-stats").innerHTML = `
    <div class="stat-card"><span>Total Penjualan</span><h3>${formatRp(totalOmzet)}</h3></div>
    <div class="stat-card"><span>Jumlah Transaksi</span><h3>${sales.length}</h3></div>
    <div class="stat-card"><span>Jenis Produk</span><h3>${items.length}</h3></div>
    <div class="stat-card"><span>Pengajuan Retur</span><h3>${returns.length}</h3></div>
  `;
}

// DATA BARANG
function renderBarang() {
  const isAdmin = currentUser.role === "Admin";
  document.getElementById("form-barang-box").classList.toggle("hidden", !isAdmin);
  document.getElementById("th-aksi-barang").classList.toggle("hidden", !isAdmin);

  const keyword = document.getElementById("search-barang").value.toLowerCase();
  const items = JSON.parse(localStorage.getItem("dfb_items")).filter(
    (i) => i.nama.toLowerCase().includes(keyword) || i.kode.toLowerCase().includes(keyword) || i.kategori.toLowerCase().includes(keyword)
  );

  const tbody = document.getElementById("tbody-barang");
  tbody.innerHTML = items.map((item, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${item.kode}</td>
      <td>${item.nama}</td>
      <td>${item.kategori}</td>
      <td>${formatRp(item.harga)}</td>
      <td><b>${item.stok}</b></td>
      <td class="${isAdmin ? "" : "hidden"}">
        <button class="btn btn-danger" onclick="hapusBarang(${item.id})">Hapus</button>
      </td>
    </tr>
  `).join("");
}

document.getElementById("barang-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const items = JSON.parse(localStorage.getItem("dfb_items"));
  items.push({
    id: Date.now(),
    kode: document.getElementById("brg-kode").value.trim(),
    nama: document.getElementById("brg-nama").value.trim(),
    kategori: document.getElementById("brg-kategori").value,
    harga: Number(document.getElementById("brg-harga").value),
    stok: Number(document.getElementById("brg-stok").value)
  });
  localStorage.setItem("dfb_items", JSON.stringify(items));
  e.target.reset();
  renderBarang();
});

function hapusBarang(id) {
  if (!confirm("Hapus produk ini?")) return;
  const items = JSON.parse(localStorage.getItem("dfb_items")).filter((i) => i.id !== id);
  localStorage.setItem("dfb_items", JSON.stringify(items));
  renderBarang();
}

// DATA PENGGUNA
function renderPengguna() {
  const users = JSON.parse(localStorage.getItem("dfb_users"));
  document.getElementById("tbody-pengguna").innerHTML = users.map((u, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${u.nama}</td>
      <td>${u.username}</td>
      <td>${u.role}</td>
      <td><span class="badge badge-${u.status.toLowerCase()}">${u.status}</span></td>
      <td>
        ${u.status === "Menunggu" ? `<button class="btn btn-success" onclick="validasiUser(${u.id}, 'Aktif')">Setujui</button>` : ""}
        ${u.username !== "admin" ? `<button class="btn btn-danger" onclick="hapusUser(${u.id})">Hapus</button>` : "Akun Utama"}
      </td>
    </tr>
  `).join("");
}

function validasiUser(id, status) {
  const users = JSON.parse(localStorage.getItem("dfb_users")).map((u) => (u.id === id ? { ...u, status } : u));
  localStorage.setItem("dfb_users", JSON.stringify(users));
  renderPengguna();
}

function hapusUser(id) {
  const users = JSON.parse(localStorage.getItem("dfb_users")).filter((u) => u.id !== id);
  localStorage.setItem("dfb_users", JSON.stringify(users));
  renderPengguna();
}

// TRANSAKSI KASIR
function renderTransaksiPage() {
  const items = JSON.parse(localStorage.getItem("dfb_items"));
  document.getElementById("pos-select-barang").innerHTML = items.map(
    (i) => `<option value="${i.kode}">${i.kode} - ${i.nama} (${formatRp(i.harga)} | Stok: ${i.stok})</option>`
  ).join("");
  renderCart();
}

function addToCart() {
  const kode = document.getElementById("pos-select-barang").value;
  const qty = Number(document.getElementById("pos-qty").value);
  const items = JSON.parse(localStorage.getItem("dfb_items"));
  const product = items.find((i) => i.kode === kode);

  if (!product || qty <= 0) return;
  const existing = cart.find((c) => c.kode === kode);
  const totalQty = (existing ? existing.qty : 0) + qty;
  if (totalQty > product.stok) return alert("Stok tidak mencukupi!");

  if (existing) existing.qty += qty;
  else cart.push({ kode: product.kode, nama: product.nama, harga: product.harga, qty });

  renderCart();
}

function renderCart() {
  const tbody = document.getElementById("tbody-cart");
  tbody.innerHTML = cart.map((c, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${c.nama}</td>
      <td>${formatRp(c.harga)}</td>
      <td>${c.qty}</td>
      <td>${formatRp(c.harga * c.qty)}</td>
      <td><button class="btn btn-danger" onclick="removeCart(${idx})">X</button></td>
    </tr>
  `).join("");

  const totalItem = cart.reduce((a, b) => a + b.qty, 0);
  const totalHarga = cart.reduce((a, b) => a + b.harga * b.qty, 0);
  document.getElementById("pos-total-item").textContent = totalItem;
  document.getElementById("pos-total-harga").textContent = formatRp(totalHarga);
  hitungKembalian();
}

function removeCart(idx) {
  cart.splice(idx, 1);
  renderCart();
}

function hitungKembalian() {
  const totalHarga = cart.reduce((a, b) => a + b.harga * b.qty, 0);
  const bayar = Number(document.getElementById("pos-bayar").value || 0);
  const kembali = bayar - totalHarga;
  document.getElementById("pos-kembalian").textContent = formatRp(kembali > 0 ? kembali : 0);
}

function prosesTransaksi() {
  if (cart.length === 0) return alert("Keranjang belanja masih kosong!");
  const total = cart.reduce((a, b) => a + b.harga * b.qty, 0);
  const bayar = Number(document.getElementById("pos-bayar").value || 0);
  if (bayar < total) return alert("Nominal uang bayar kurang dari total belanja!");

  // Kurangi stok
  const items = JSON.parse(localStorage.getItem("dfb_items"));
  cart.forEach((c) => {
    const prod = items.find((i) => i.kode === c.kode);
    if (prod) prod.stok -= c.qty;
  });
  localStorage.setItem("dfb_items", JSON.stringify(items));

  // Simpan penjualan
  const sales = JSON.parse(localStorage.getItem("dfb_sales"));
  const trxData = {
    noTrx: "TRX-" + (1001 + sales.length),
    tanggal: new Date().toLocaleString("id-ID"),
    kasir: currentUser.nama,
    total,
    bayar,
    kembali: bayar - total,
    items: [...cart]
  };
  sales.push(trxData);
  localStorage.setItem("dfb_sales", JSON.stringify(sales));

  cart = [];
  document.getElementById("pos-bayar").value = "";
  tampilkanStruk(trxData);
}

function tampilkanStruk(trx) {
  navigate("struk");
  document.getElementById("struk-detail").innerHTML = `
    <div class="struk-line"><span>No. Trx:</span><span>${trx.noTrx}</span></div>
    <div class="struk-line"><span>Tanggal:</span><span>${trx.tanggal}</span></div>
    <div class="struk-line"><span>Kasir:</span><span>${trx.kasir}</span></div>
    <hr />
    ${trx.items.map((i) => `
      <div>${i.nama}</div>
      <div class="struk-line"><span>${i.qty} x ${formatRp(i.harga)}</span><span>${formatRp(i.qty * i.harga)}</span></div>
    `).join("")}
    <hr />
    <div class="struk-line"><b>TOTAL</b><b>${formatRp(trx.total)}</b></div>
    <div class="struk-line"><span>Bayar</span><span>${formatRp(trx.bayar)}</span></div>
    <div class="struk-line"><span>Kembali</span><span>${formatRp(trx.kembali)}</span></div>
  `;
}

// RETUR BARANG
function cariTransaksiRetur() {
  const noTrx = document.getElementById("retur-cari-trx").value.trim().toUpperCase();
  const sales = JSON.parse(localStorage.getItem("dfb_sales"));
  const found = sales.find((s) => s.noTrx === noTrx);

  if (!found) return alert("Nomor transaksi tidak ditemukan! (Contoh: TRX-1001)");
  selectedTrxForReturn = found;
  document.getElementById("retur-form-area").classList.remove("hidden");
  document.getElementById("retur-trx-info").innerHTML = `Transaksi ditemukan: <b>${found.noTrx}</b> (${found.tanggal})`;
  document.getElementById("retur-select-item").innerHTML = found.items.map(
    (i) => `<option value="${i.kode}">${i.nama} (Dibeli: ${i.qty})</option>`
  ).join("");
}

function submitRetur() {
  if (!selectedTrxForReturn) return;
  const kode = document.getElementById("retur-select-item").value;
  const qty = Number(document.getElementById("retur-qty").value);
  const alasan = document.getElementById("retur-alasan").value;

  const itemOrig = selectedTrxForReturn.items.find((i) => i.kode === kode);
  const returns = JSON.parse(localStorage.getItem("dfb_returns"));
  const sudahDiretur = returns
    .filter((r) => r.noTrx === selectedTrxForReturn.noTrx && r.kode === kode && r.status !== "Ditolak")
    .reduce((a, b) => a + b.qty, 0);

  if (qty <= 0 || qty > (itemOrig.qty - sudahDiretur)) {
    return alert(`Jumlah retur melebihi sisa item yang dapat diretur (Maks: ${itemOrig.qty - sudahDiretur})!`);
  }

  returns.push({
    noRetur: "RTR-" + (2001 + returns.length),
    tanggal: new Date().toLocaleString("id-ID"),
    noTrx: selectedTrxForReturn.noTrx,
    kode,
    namaBarang: itemOrig.nama,
    qty,
    alasan,
    status: "Menunggu"
  });
  localStorage.setItem("dfb_returns", JSON.stringify(returns));
  alert("Pengajuan retur berhasil dikirim! Menunggu persetujuan Admin.");
  document.getElementById("retur-form-area").classList.add("hidden");
}

function renderDataRetur() {
  const returns = JSON.parse(localStorage.getItem("dfb_returns"));
  document.getElementById("tbody-retur").innerHTML = returns.map((r, idx) => `
    <tr>
      <td>${r.noRetur}</td>
      <td>${r.tanggal}</td>
      <td>${r.noTrx}</td>
      <td>${r.namaBarang}</td>
      <td>${r.qty}</td>
      <td>${r.alasan}</td>
      <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
      <td>
        ${r.status === "Menunggu" ? `
          <button class="btn btn-success" onclick="prosesRetur(${idx}, 'Disetujui')">Setujui</button>
          <button class="btn btn-danger" onclick="prosesRetur(${idx}, 'Ditolak')">Tolak</button>
        ` : "-"}
      </td>
    </tr>
  `).join("");
}

function prosesRetur(idx, status) {
  const returns = JSON.parse(localStorage.getItem("dfb_returns"));
  const r = returns[idx];
  r.status = status;

  if (status === "Disetujui") {
    const items = JSON.parse(localStorage.getItem("dfb_items"));
    const prod = items.find((i) => i.kode === r.kode);
    if (prod) prod.stok += r.qty;
    localStorage.setItem("dfb_items", JSON.stringify(items));
  }

  localStorage.setItem("dfb_returns", JSON.stringify(returns));
  renderDataRetur();
}

// DATA PENJUALAN & LAPORAN
function renderPenjualan() {
  const sales = JSON.parse(localStorage.getItem("dfb_sales"));
  document.getElementById("tbody-penjualan").innerHTML = sales.map((s, idx) => `
    <tr>
      <td>${idx + 1}</td>
      <td>${s.noTrx}</td>
      <td>${s.tanggal}</td>
      <td>${s.kasir}</td>
      <td>${formatRp(s.total)}</td>
      <td><button class="btn btn-primary" onclick='tampilkanStruk(${JSON.stringify(s)})'>Struk</button></td>
    </tr>
  `).join("");
}

function renderLaporan() {
  const sales = JSON.parse(localStorage.getItem("dfb_sales"));
  const items = JSON.parse(localStorage.getItem("dfb_items"));

  document.getElementById("tbody-laporan-jual").innerHTML = sales.map((s) => `
    <tr>
      <td>${s.noTrx}</td>
      <td>${s.tanggal}</td>
      <td>${s.kasir}</td>
      <td>${formatRp(s.total)}</td>
    </tr>
  `).join("");

  document.getElementById("tbody-laporan-stok").innerHTML = items.map((i) => `
    <tr>
      <td>${i.kode}</td>
      <td>${i.nama}</td>
      <td>${i.kategori}</td>
      <td>${formatRp(i.harga)}</td>
      <td><b>${i.stok}</b></td>
      <td><span class="badge ${i.stok <= 10 ? "badge-menipis" : "badge-aktif"}">${i.stok <= 10 ? "Menipis" : "Aman"}</span></td>
    </tr>
  `).join("");
}

function exportCSV() {
  const sales = JSON.parse(localStorage.getItem("dfb_sales"));
  let csv = "No Transaksi,Tanggal,Kasir,Total\n";
  sales.forEach((s) => { csv += `${s.noTrx},"${s.tanggal}",${s.kasir},${s.total}\n`; });
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Laporan_Penjualan_Dewi_Fashion.csv";
  a.click();
}

// LOGOUT
function openLogoutModal() { document.getElementById("logout-modal").classList.remove("hidden"); }
function closeLogoutModal() { document.getElementById("logout-modal").classList.add("hidden"); }
function confirmLogout() {
  sessionStorage.removeItem("dfb_current_user");
  location.reload();
}

// AUTO LOGIN JIKA SUDAH ADA SESI
if (currentUser) initApp();