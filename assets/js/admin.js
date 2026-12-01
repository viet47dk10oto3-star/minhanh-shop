const firebaseConfig = {
  apiKey: "AIzaSyCaKsPEES9wS4PkhUsnbzXozct1hCmwvtA",
  authDomain: "minh-anh-shops.firebaseapp.com",
  databaseURL: "https://minh-anh-shops-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "minh-anh-shops",
  storageBucket: "minh-anh-shops.firebasestorage.app",
  messagingSenderId: "836633249475",
  appId: "1:836633249475:web:61dc5d115ac0a36a060476"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.database();

let currentProducts = [];
let currentOrders = [];

// Kiểm tra phiên đăng nhập
auth.onAuthStateChanged((user) => {
  const loginScreen = document.getElementById('loginScreen');
  const dashboardScreen = document.getElementById('dashboardScreen');
  const emailDisplay = document.getElementById('currentAdminEmailDisplay');

  if (user) {
    loginScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    if (emailDisplay) emailDisplay.innerText = user.email;
    loadAdminData();
  } else {
    dashboardScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
  }

  if (window.lucide && typeof lucide.createIcons === 'function') {
    lucide.createIcons();
  }
});

// Xử lý gửi Form đăng nhập
async function handleFirebaseLogin(e) {
  e.preventDefault();
  const email = document.getElementById('authEmail').value.trim();
  const pass = document.getElementById('authPass').value.trim();
  const errBox = document.getElementById('authErrorMsg');
  const btn = document.getElementById('btnLoginSubmit');

  errBox.classList.add('hidden');
  btn.disabled = true;
  btn.innerText = 'Đang xác thực...';

  try {
    await auth.signInWithEmailAndPassword(email, pass);
 } catch (error) {
    errBox.classList.remove('hidden');
    errBox.innerText = `Lỗi [${error.code}]: ${error.message}`;
    console.error("Lỗi chi tiết:", error);
  } finally {
    btn.disabled = false;
    btn.innerText = 'Đăng Nhập Firebase';
  }
}

function handleFirebaseLogout() {
  auth.signOut().then(() => {
    window.location.reload();
  });
}

// Lấy dữ liệu Realtime Database sau khi auth thành công
function loadAdminData() {
  db.ref('products').on('value', (snapshot) => {
    const data = snapshot.val();
    currentProducts = data ? (Array.isArray(data) ? data.filter(Boolean) : Object.values(data).filter(Boolean)) : [];
    renderProductTable();
  });

  db.ref('orders').on('value', (snapshot) => {
    const data = snapshot.val();
    currentOrders = data ? (Array.isArray(data) ? data.filter(Boolean) : Object.values(data).filter(Boolean)) : [];
    renderOrders();
  });
}

function renderProductTable() {
  const tbody = document.getElementById('adminProductTableBody');
  if (!tbody) return;

  if (currentProducts.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-neutral-400">Chưa có sản phẩm nào.</td></tr>`;
    return;
  }

  tbody.innerHTML = currentProducts.map(p => {
    const finalPrice = p.discountPercent > 0 ? Math.round(p.priceKrw * (100 - p.discountPercent) / 100) : p.priceKrw;
    return `
      <tr class="hover:bg-neutral-50">
        <td class="p-3"><img src="${p.imageUrl || ''}" class="w-10 h-10 object-cover rounded-lg bg-neutral-200"></td>
        <td class="p-3 font-semibold text-neutral-900">${p.name}</td>
        <td class="p-3 text-neutral-500">${p.category}</td>
        <td class="p-3 font-mono">₩${new Intl.NumberFormat('ko-KR').format(p.priceKrw)}</td>
        <td class="p-3">${p.discountPercent > 0 ? `<span class="bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-bold">-${p.discountPercent}%</span>` : '<span class="text-neutral-400">0%</span>'}</td>
        <td class="p-3 font-bold text-neutral-900 font-mono">₩${new Intl.NumberFormat('ko-KR').format(finalPrice)}</td>
        <td class="p-3 text-right">
          <button onclick="deleteProduct('${p.id}')" class="text-neutral-400 hover:text-rose-600 p-1">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function renderOrders() {
  const container = document.getElementById('adminOrdersContainer');
  if (!container) return;

  if (currentOrders.length === 0) {
    container.innerHTML = `<div class="bg-white p-8 rounded-2xl border text-center text-neutral-400">Chưa có đơn hàng nào.</div>`;
    return;
  }

  container.innerHTML = currentOrders.map(o => `
    <div class="bg-white border border-neutral-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div class="space-y-1 text-xs">
        <div class="font-mono font-bold text-neutral-900">${o.id} - <span class="text-neutral-400">${o.date}</span></div>
        <div>Khách: <strong>${o.customerName}</strong> (${o.customerPhone})</div>
        <div class="text-neutral-500">${o.shippingAddress}</div>
        <div class="font-bold text-rose-600">Tổng: ₩${new Intl.NumberFormat('ko-KR').format(o.totalKrw)}</div>
      </div>
      <div>
        ${o.billImage ? `<a href="${o.billImage}" target="_blank" class="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-semibold">Xem Ảnh Bill</a>` : ''}
      </div>
    </div>
  `).join('');
}

async function deleteProduct(id) {
  if (!confirm('Bạn có chắc muốn xóa sản phẩm này khỏi Cloud?')) return;
  const updated = currentProducts.filter(p => p.id !== id);
  await db.ref('products').set(updated);
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.remove('bg-neutral-100', 'text-neutral-900', 'shadow-sm');
    b.classList.add('text-neutral-600');
  });

  const tab = document.getElementById(`tab-${tabId}`);
  const btn = document.getElementById(`tabBtn-${tabId}`);
  if (tab) tab.classList.remove('hidden');
  if (btn) {
    btn.classList.add('bg-neutral-100', 'text-neutral-900', 'shadow-sm');
    btn.classList.remove('text-neutral-600');
  }
}
