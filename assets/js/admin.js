// Cấu hình Firebase với API Key mới ngày 02/12/2026
const firebaseConfig = {
  apiKey: "AIzaSyDP410xJbQxM7u00Y7hK6qW9z17t0w8x9A", // Khóa ngày Dec 2, 2026 từ Google Cloud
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

let currentProducts = {};
let currentOrders = {};

// Theo dõi trạng thái đăng nhập
auth.onAuthStateChanged(user => {
  const loginScreen = document.getElementById('loginScreen');
  const dashboardScreen = document.getElementById('dashboardScreen');
  const emailDisplay = document.getElementById('currentAdminEmailDisplay');

  if (user) {
    if (loginScreen) loginScreen.classList.add('hidden');
    if (dashboardScreen) dashboardScreen.classList.remove('hidden');
    if (emailDisplay) emailDisplay.innerText = user.email;
    initAdminData();
  } else {
    if (dashboardScreen) dashboardScreen.classList.add('hidden');
    if (loginScreen) loginScreen.classList.remove('hidden');
  }

  if (window.lucide && typeof lucide.createIcons === 'function') {
    lucide.createIcons();
  }
});

// Xử lý đăng nhập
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
  } finally {
    btn.disabled = false;
    btn.innerText = 'Đăng Nhập Firebase';
  }
}

// Xử lý đăng xuất
function handleFirebaseLogout() {
  auth.signOut();
}

// Chuyển Tab điều khiển
function switchTab(tabName) {
  document.querySelectorAll('.tab-pane').forEach(el => el.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

  const targetPane = document.getElementById(`pane-${tabName}`);
  const targetBtn = document.getElementById(`tab-${tabName}`);
  if (targetPane) targetPane.classList.remove('hidden');
  if (targetBtn) targetBtn.classList.add('active');

  if (window.lucide && typeof lucide.createIcons === 'function') {
    lucide.createIcons();
  }
}

// Nạp dữ liệu ban đầu
function initAdminData() {
  loadAdminProducts();
  loadAdminOrders();
  loadStoreSettings();
  loadPaymentSettings();
  loadSocialSettings();
}

// 1. QUẢN LÝ SẢN PHẨM
function loadAdminProducts() {
  const tbody = document.getElementById('productTableBody');
  db.ref('products').on('value', snapshot => {
    currentProducts = snapshot.val() || {};
    tbody.innerHTML = '';
    const keys = Object.keys(currentProducts);

    if (keys.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-gray-400">Chưa có sản phẩm nào</td></tr>';
      return;
    }

    keys.forEach(key => {
      const p = currentProducts[key];
      const img = (Array.isArray(p.images) && p.images[0]) || p.image || 'https://via.placeholder.com/60';
      const discount = Number(p.discount) || 0;
      const finalPrice = discount > 0 ? Math.round(p.price * (100 - discount) / 100) : p.price;

      const tr = document.createElement('tr');
      tr.className = 'hover:bg-gray-50/80 transition';
      tr.innerHTML = `
        <td class="py-3 px-4"><img src="${img}" class="w-10 h-10 object-cover rounded-lg border border-gray-200"></td>
        <td class="py-3 px-4 font-semibold text-gray-900">${p.name || ''}</td>
        <td class="py-3 px-4 text-gray-500">${p.category || ''}</td>
        <td class="py-3 px-4 text-gray-500 font-medium">₩${Number(p.price || 0).toLocaleString()}</td>
        <td class="py-3 px-4 text-emerald-600 font-semibold">${discount}%</td>
        <td class="py-3 px-4 font-bold text-gray-900">₩${Number(finalPrice).toLocaleString()}</td>
        <td class="py-3 px-4 text-center">
          <div class="flex items-center justify-center gap-2">
            <button onclick="editProduct('${key}')" class="p-1.5 text-blue-600 hover:bg-blue-50 rounded"><i data-lucide="edit-3" class="w-4 h-4"></i></button>
            <button onclick="deleteProduct('${key}')" class="p-1.5 text-red-500 hover:bg-red-50 rounded"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    if (window.lucide && typeof lucide.createIcons === 'function') {
      lucide.createIcons();
    }
  });
}

function openProductModal() {
  document.getElementById('modalTitle').innerText = 'Thêm Sản Phẩm Mới';
  document.getElementById('prodEditKey').value = '';
  document.getElementById('prodName').value = '';
  document.getElementById('prodCategory').value = 'Set';
  document.getElementById('prodPrice').value = '';
  document.getElementById('prodDiscount').value = '0';
  document.getElementById('prodSortOrder').value = '0';
  document.getElementById('prodImages').value = '';
  document.getElementById('prodDesc').value = '';
  document.getElementById('productModal').classList.remove('hidden');
}

function closeProductModal() {
  document.getElementById('productModal').classList.add('hidden');
}

function editProduct(key) {
  const p = currentProducts[key];
  if (!p) return;
  document.getElementById('modalTitle').innerText = 'Chỉnh Sửa Sản Phẩm';
  document.getElementById('prodEditKey').value = key;
  document.getElementById('prodName').value = p.name || '';
  document.getElementById('prodCategory').value = p.category || 'Set';
  document.getElementById('prodPrice').value = p.price || '';
  document.getElementById('prodDiscount').value = p.discount || 0;
  document.getElementById('prodSortOrder').value = p.sortOrder || 0;
  
  const imgs = Array.isArray(p.images) ? p.images.join('\n') : (p.image || '');
  document.getElementById('prodImages').value = imgs;
  document.getElementById('prodDesc').value = p.description || '';
  document.getElementById('productModal').classList.remove('hidden');
}

async function handleProductSubmit(e) {
  e.preventDefault();
  const key = document.getElementById('prodEditKey').value;
  const rawImages = document.getElementById('prodImages').value.trim().split('\n').map(s => s.trim()).filter(Boolean);

  const productData = {
    name: document.getElementById('prodName').value.trim(),
    category: document.getElementById('prodCategory').value,
    price: Number(document.getElementById('prodPrice').value),
    discount: Number(document.getElementById('prodDiscount').value) || 0,
    sortOrder: Number(document.getElementById('prodSortOrder').value) || 0,
    images: rawImages,
    image: rawImages[0] || '',
    description: document.getElementById('prodDesc').value.trim(),
    updatedAt: firebase.database.ServerValue.TIMESTAMP
  };

  if (key) {
    await db.ref(`products/${key}`).update(productData);
  } else {
    await db.ref('products').push(productData);
  }
  closeProductModal();
}

async function deleteProduct(key) {
  if (confirm('Xác nhận xóa món này khỏi hệ thống đám mây?')) {
    await db.ref(`products/${key}`).remove();
  }
}

// 2. QUẢN LÝ ĐƠN HÀNG
function loadAdminOrders() {
  const tbody = document.getElementById('ordersTableBody');
  db.ref('orders').on('value', snapshot => {
    currentOrders = snapshot.val() || {};
    tbody.innerHTML = '';
    const keys = Object.keys(currentOrders);

    if (keys.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="py-6 text-center text-gray-400">Chưa có đơn hàng nào</td></tr>';
      return;
    }

    keys.forEach(key => {
      const o = currentOrders[key];
      const billImg = o.billImage ? `<a href="${o.billImage}" target="_blank"><img src="${o.billImage}" class="w-9 h-9 object-cover rounded border border-gray-300 hover:scale-105 transition"></a>` : '<span class="text-gray-300">Không</span>';
      
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-gray-50/80 transition';
      tr.innerHTML = `
        <td class="py-3 px-4 font-mono font-bold text-gray-800">${key.slice(-6)}</td>
        <td class="py-3 px-4 font-semibold">${o.customerName || 'Khách vãng lai'}</td>
        <td class="py-3 px-4 text-gray-500">${o.customerPhone || ''}<br><span class="text-[11px]">${o.shippingAddress || ''}</span></td>
        <td class="py-3 px-4 font-bold">₩${Number(o.totalKrw || 0).toLocaleString()}</td>
        <td class="py-3 px-4 uppercase text-[11px] font-semibold text-gray-600">${o.paymentMethod || 'Chuyển khoản'}</td>
        <td class="py-3 px-4">${billImg}</td>
        <td class="py-3 px-4 font-semibold ${o.status === 'Đã duyệt' ? 'text-emerald-600' : 'text-amber-600'}">${o.status || 'Chờ duyệt'}</td>
        <td class="py-3 px-4 text-center">
          <button onclick="approveOrder('${key}')" class="px-2 py-1 bg-black text-white text-[11px] font-semibold rounded hover:bg-gray-800">Duyệt Đơn</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  });
}

async function approveOrder(key) {
  await db.ref(`orders/${key}`).update({ status: 'Đã duyệt' });
}

// 3. CÀI ĐẶT CỬA HÀNG & KHUYẾN MÃI
function loadStoreSettings() {
  db.ref('settings/store').once('value', snapshot => {
    const s = snapshot.val() || {};
    document.getElementById('cfgStoreName').value = s.storeName || 'MINH ANH CLOTHING';
    document.getElementById('cfgStoreDiscount').value = s.globalDiscount || 0;
    document.getElementById('cfgFreeshipLimit').value = s.freeshipLimit || 50000;
    document.getElementById('cfgBannerText').value = s.bannerText || 'Miễn phí giao hàng nội địa Hàn Quốc cho đơn từ 50,000₩';
  });
}

async function saveStoreSettings(e) {
  e.preventDefault();
  await db.ref('settings/store').update({
    storeName: document.getElementById('cfgStoreName').value.trim(),
    globalDiscount: Number(document.getElementById('cfgStoreDiscount').value) || 0,
    freeshipLimit: Number(document.getElementById('cfgFreeshipLimit').value) || 50000,
    bannerText: document.getElementById('cfgBannerText').value.trim()
  });
  alert('Đã cập nhật cài đặt cửa hàng!');
}

// 4. CÀI ĐẶT THANH TOÁN & TỶ GIÁ
function loadPaymentSettings() {
  db.ref('settings/payment').once('value', snapshot => {
    const p = snapshot.val() || {};
    document.getElementById('cfgKrBankName').value = p.krBankName || '';
    document.getElementById('cfgKrBankNum').value = p.krBankNum || '';
    document.getElementById('cfgKrBankHolder').value = p.krBankHolder || '';
    document.getElementById('cfgVnBankName').value = p.vnBankName || '';
    document.getElementById('cfgVnBankNum').value = p.vnBankNum || '';
    document.getElementById('cfgVnBankHolder').value = p.vnBankHolder || '';
    document.getElementById('cfgPaypalEmail').value = p.paypalEmail || '';
    document.getElementById('cfgAutoRate').checked = p.autoRate !== false;
  });
}

async function savePaymentSettings(e) {
  e.preventDefault();
  await db.ref('settings/payment').update({
    krBankName: document.getElementById('cfgKrBankName').value.trim(),
    krBankNum: document.getElementById('cfgKrBankNum').value.trim(),
    krBankHolder: document.getElementById('cfgKrBankHolder').value.trim(),
    vnBankName: document.getElementById('cfgVnBankName').value.trim(),
    vnBankNum: document.getElementById('cfgVnBankNum').value.trim(),
    vnBankHolder: document.getElementById('cfgVnBankHolder').value.trim(),
    paypalEmail: document.getElementById('cfgPaypalEmail').value.trim(),
    autoRate: document.getElementById('cfgAutoRate').checked
  });
  alert('Đã lưu cấu hình tài khoản thanh toán!');
}

// 5. CÀI ĐẶT MẠNG XÃ HỘI & BẢO MẬT
function loadSocialSettings() {
  db.ref('settings/security').once('value', snapshot => {
    const s = snapshot.val() || {};
    document.getElementById('cfgFacebookUrl').value = s.facebookUrl || '';
    document.getElementById('cfgTiktokUrl').value = s.tiktokUrl || '';
    document.getElementById('cfgStaffPin').value = s.staffPin || '';
  });
}

async function saveSocialAndSecurity(e) {
  e.preventDefault();
  await db.ref('settings/security').update({
    facebookUrl: document.getElementById('cfgFacebookUrl').value.trim(),
    tiktokUrl: document.getElementById('cfgTiktokUrl').value.trim(),
    staffPin: document.getElementById('cfgStaffPin').value.trim()
  });
  alert('Đã lưu cài đặt mạng xã hội & mã PIN!');
}
