// Cấu hình Firebase với API Key mới ngày 02/12/2026
const firebaseConfig = {
  apiKey: "AIzaSyCaKSpEES9wS4PkhUsnbzXozct1hCmwvtA", // Khóa ngày Dec 2, 2026 từ Google Cloud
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

// 1. HIỂN THỊ CẢ GIÁ KRW VÀ USD TRÊN DANH SÁCH BẢNG
function loadAdminProducts() {
  const tbody = document.getElementById('productTableBody');
  db.ref('products').on('value', snapshot => {
    currentProducts = snapshot.val() || {};
    tbody.innerHTML = '';
    const keys = Object.keys(currentProducts);

    if (keys.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-gray-400">Chưa có sản phẩm nào trên Firebase</td></tr>';
      return;
    }

    keys.forEach(key => {
      const p = currentProducts[key];
      const img = (Array.isArray(p.images) && p.images[0]) || p.image || 'https://via.placeholder.com/60';
      
      const rawPrice = Number(p.price || p.priceKrw || p.price_krw || p.originalPrice || 0);
      const discount = Number(p.discount || p.discountPercent || 0);
      
      let finalPrice = Number(p.salePrice || p.finalPrice || 0);
      if (!finalPrice || finalPrice === 0) {
        finalPrice = discount > 0 ? Math.round(rawPrice * (100 - discount) / 100) : rawPrice;
      }

      // Đọc giá USD
      const priceUsd = Number(p.priceUsd || p.price_usd || 0);
      const usdDisplay = priceUsd > 0 ? `<div class="text-[11px] text-emerald-600 font-medium mt-0.5">$${priceUsd.toFixed(2)}</div>` : '';

      const tr = document.createElement('tr');
      tr.className = 'hover:bg-gray-50/80 transition';
      tr.innerHTML = `
        <td class="py-3 px-4"><img src="${img}" class="w-10 h-10 object-cover rounded-lg border border-gray-200"></td>
        <td class="py-3 px-4 font-semibold text-gray-900">${p.name || ''}</td>
        <td class="py-3 px-4 text-gray-500">${p.category || 'Áo'}</td>
        <td class="py-3 px-4 text-gray-500 font-medium line-through">₩${rawPrice.toLocaleString()}</td>
        <td class="py-3 px-4 text-emerald-600 font-semibold">${discount}%</td>
        <td class="py-3 px-4">
          <div class="font-bold text-gray-900">₩${finalPrice.toLocaleString()}</div>
          ${usdDisplay}
        </td>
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

// Biến lưu trữ mảng ảnh Base64 của sản phẩm đang mở
let currentUploadedImages = [];

// 1. HÀM XỬ LÝ CHỌN VÀ NÉN ẢNH TRỰC TIẾP TỪ THIẾT BỊ
async function handleImageUpload(e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  const statusText = document.getElementById('uploadStatusText');
  statusText.innerText = `Đang xử lý ${files.length} ảnh...`;

  for (const file of files) {
    try {
      const base64 = await readFileAndCompress(file);
      currentUploadedImages.push(base64);
    } catch (err) {
      console.error("Lỗi đọc ảnh:", err);
    }
  }

  statusText.innerText = `Đã nạp ${currentUploadedImages.length} ảnh`;
  renderImagePreviews();
  e.target.value = ''; // Reset input để có thể chọn tiếp
}

// Hàm nén ảnh tự động trước khi lưu lên database
function readFileAndCompress(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 900;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}

// 2. HIỂN THỊ DANH SÁCH ẢNH XEM TRƯỚC VÀ NÚT XÓA ẢNH
function renderImagePreviews() {
  const container = document.getElementById('imagePreviewContainer');
  if (!currentUploadedImages || currentUploadedImages.length === 0) {
    container.innerHTML = '<span class="text-[11px] text-gray-400 italic mx-auto">Chưa có ảnh nào được tải lên</span>';
    return;
  }

  container.innerHTML = '';
  currentUploadedImages.forEach((imgSrc, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'relative group w-14 h-14 rounded-lg border border-gray-200 overflow-hidden bg-gray-100 flex-shrink-0';
    wrap.innerHTML = `
      <img src="${imgSrc}" class="w-full h-full object-cover">
      <span class="absolute bottom-0 right-0 bg-black/70 text-white text-[9px] px-1 rounded-tl">${idx === 0 ? 'Đại diện' : idx + 1}</span>
      <button type="button" onclick="removeImageAt(${idx})" class="absolute top-0 right-0 bg-red-600/80 text-white w-4 h-4 flex items-center justify-center text-[10px] rounded-bl hover:bg-red-700">✕</button>
    `;
    container.appendChild(wrap);
  });
}

// Xóa ảnh lẻ trong danh sách đã chọn
function removeImageAt(index) {
  currentUploadedImages.splice(index, 1);
  const statusText = document.getElementById('uploadStatusText');
  statusText.innerText = currentUploadedImages.length > 0 ? `Còn ${currentUploadedImages.length} ảnh` : 'Chưa có ảnh nào';
  renderImagePreviews();
}
// Biến lưu tỷ giá USD -> KRW (mặc định 1400 nếu chưa load kịp API)
let usdToKrwRate = 1400;

// Lấy tỷ giá trực tiếp từ hệ thống cài đặt hoặc API
async function initExchangeRate() {
  try {
    const snap = await db.ref('settings/payment/usdRate').once('value');
    if (snap.exists() && Number(snap.val()) > 0) {
      usdToKrwRate = Number(snap.val());
    } else {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      const data = await res.json();
      if (data && data.rates && data.rates.KRW) {
        usdToKrwRate = Math.round(data.rates.KRW);
      }
    }
  } catch (e) {
    usdToKrwRate = 1400;
  }

  const rateEl = document.getElementById('displayRateText');
  if (rateEl) {
    rateEl.innerText = `1 USD ≈ ${usdToKrwRate.toLocaleString()} KRW`;
  }
}
initExchangeRate();

// Khi gõ USD -> Tự động tính ra KRW
function convertUsdToKrw() {
  const usdVal = parseFloat(document.getElementById('prodPriceUsd').value);
  const krwInput = document.getElementById('prodPrice');
  if (!isNaN(usdVal) && usdVal > 0) {
    const calculatedKrw = Math.round((usdVal * usdToKrwRate) / 1000) * 1000;
    krwInput.value = calculatedKrw;
  } else if (isNaN(usdVal) || usdVal === 0) {
    krwInput.value = '';
  }
}

// Khi sửa trực tiếp KRW -> Tự cập nhật ngược lại số USD
function convertKrwToUsd() {
  const krwVal = parseFloat(document.getElementById('prodPrice').value);
  const usdInput = document.getElementById('prodPriceUsd');
  if (!isNaN(krwVal) && krwVal > 0) {
    usdInput.value = (krwVal / usdToKrwRate).toFixed(2);
  }
}
// 3. MỞ MODAL THÊM SẢN PHẨM MỚI (LÀM TRẮNG TẤT CẢ CÁC TRƯỜNG)
function openProductModal() {
  document.getElementById('modalTitle').innerText = 'Thêm Sản Phẩm Mới';
  document.getElementById('prodEditKey').value = '';
  document.getElementById('prodName').value = '';
  document.getElementById('prodCategory').value = 'Set';
  document.getElementById('prodPrice').value = '';
  document.getElementById('prodPriceUsd').value = '';
  document.getElementById('prodDiscount').value = '0';
  document.getElementById('prodSizes').value = 'S, M, L';
  document.getElementById('prodColors').value = '';
  document.getElementById('prodSortOrder').value = '0';
  document.getElementById('prodDesc').value = '';
  document.getElementById('uploadStatusText').innerText = 'Chưa chọn ảnh nào (chọn được nhiều ảnh)';
  
  currentUploadedImages = [];
  renderImagePreviews();
  document.getElementById('productModal').classList.remove('hidden');
}
// HÀM ĐÓNG MODAL SẢN PHẨM
function closeProductModal() {
  const modal = document.getElementById('productModal');
  if (modal) {
    modal.classList.add('hidden');
  }
}
// 4. MỞ MODAL CHỈNH SỬA SẢN PHẨM (NẠP ĐẦY ĐỦ SIZE, MÀU, ẢNH, MÔ TẢ)
function editProduct(key) {
  const p = currentProducts[key];
  if (!p) return;
  document.getElementById('modalTitle').innerText = 'Chỉnh Sửa Sản Phẩm';
  document.getElementById('prodEditKey').value = key;
  document.getElementById('prodName').value = p.name || '';
  document.getElementById('prodCategory').value = p.category || 'Set';
  document.getElementById('prodPrice').value = p.price || p.priceKrw || p.price_krw || '';
  document.getElementById('prodPriceUsd').value = p.priceUsd || p.price_usd || '';
  document.getElementById('prodDiscount').value = p.discount || p.discountPercent || 0;
  
  const sizes = Array.isArray(p.sizes) ? p.sizes.join(', ') : (p.sizes || p.size || 'S, M, L');
  const colors = Array.isArray(p.colors) ? p.colors.join(', ') : (p.colors || p.color || '');
  document.getElementById('prodSizes').value = sizes;
  document.getElementById('prodColors').value = colors;
  document.getElementById('prodSortOrder').value = p.sortOrder || 0;
  document.getElementById('prodDesc').value = p.description || '';

  // Nạp lại danh sách ảnh cũ
  if (Array.isArray(p.images) && p.images.length > 0) {
    currentUploadedImages = [...p.images];
  } else if (p.image) {
    currentUploadedImages = [p.image];
  } else {
    currentUploadedImages = [];
  }

  document.getElementById('uploadStatusText').innerText = `Đang có ${currentUploadedImages.length} ảnh`;
  renderImagePreviews();
  document.getElementById('productModal').classList.remove('hidden');
}

// 5. LƯU SẢN PHẨM LÊN FIREBASE REALTIME DATABASE
async function handleProductSubmit(e) {
  e.preventDefault();
  const key = document.getElementById('prodEditKey').value;

  if (currentUploadedImages.length === 0) {
    alert('Vui lòng chọn ít nhất 1 ảnh cho sản phẩm!');
    return;
  }

  const rawSizes = document.getElementById('prodSizes').value.split(',').map(s => s.trim()).filter(Boolean);
  const rawColors = document.getElementById('prodColors').value.split(',').map(s => s.trim()).filter(Boolean);

  const inputPrice = Number(document.getElementById('prodPrice').value) || 0;
  const inputPriceUsd = Number(document.getElementById('prodPriceUsd').value) || 0;
  const inputDiscount = Number(document.getElementById('prodDiscount').value) || 0;
  const calculatedSale = inputDiscount > 0 ? Math.round(inputPrice * (100 - inputDiscount) / 100) : inputPrice;

  const productData = {
    name: document.getElementById('prodName').value.trim(),
    category: document.getElementById('prodCategory').value,
    price: inputPrice,
    priceKrw: inputPrice,
    priceUsd: inputPriceUsd,
    discount: inputDiscount,
    discountPercent: inputDiscount,
    salePrice: calculatedSale,
    sizes: rawSizes.length > 0 ? rawSizes : ['Freesize'],
    colors: rawColors,
    sortOrder: Number(document.getElementById('prodSortOrder').value) || 0,
    images: currentUploadedImages,
    image: currentUploadedImages[0] || '',
    description: document.getElementById('prodDesc').value.trim(),
    updatedAt: firebase.database.ServerValue.TIMESTAMP
  };

  const btn = document.getElementById('btnSaveProd');
  btn.disabled = true;
  btn.innerText = 'Đang lưu...';

  try {
    if (key) {
      await db.ref(`products/${key}`).update(productData);
    } else {
      await db.ref('products').push(productData);
    }
    closeProductModal();
  } catch (err) {
    alert('Lỗi lưu sản phẩm: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = 'Lưu Lên Đám Mây';
  }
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
    document.getElementById('cfgKrBankName').value = p.cfgKrBankName || '';
    document.getElementById('cfgKrBankNum').value = p.cfgKrBankNum || '';
    document.getElementById('cfgKrBankHolder').value = p.cfgKrBankHolder || '';
    document.getElementById('cfgVnBankName').value = p.cfgVnBankName || '';
    document.getElementById('cfgVnBankNum').value = p.cfgVnBankNum || '';
    document.getElementById('cfgVnBankHolder').value = p.cfgVnBankHolder || '';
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
