/* ================= AN TOÀN TRUY CẬP STORAGE TRÊN SAFARI ================= */
const memoryStore = {};
const SafeStorage = {
  getItem(key) {
    try {
      if (window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      console.warn('Safari chặn localStorage, chuyển qua RAM tạm:', e);
    }
    return memoryStore[key] || null;
  },
  setItem(key, value) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
    } catch (e) {
      console.warn('Safari chặn ghi localStorage:', e);
    }
    memoryStore[key] = String(value);
  },
  removeItem(key) {
    try {
      if (window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (e) {}
    delete memoryStore[key];
  }
};

const DEFAULT_PRODUCTS = [
  {
    id: "sp-01",
    name: "Zip Hoodie Nỉ Dày Phom Rộng Gothic",
    category: "Ao",
    priceKrw: 49000,
    discountPercent: 10,
    imageUrl: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=600&auto=format&fit=crop",
    colors: ["Đen Xước", "Xám Khói", "Be Cát"],
    sizes: ["M", "L", "XL"],
    description: "Chất liệu nỉ bông Hàn Quốc 100% Cotton định lượng 400gsm dày dặn đứng phom."
  },
  {
    id: "sp-02",
    name: "Quần Jean Ống Rộng Rách Gối Unisex",
    category: "Quan",
    priceKrw: 55000,
    discountPercent: 0,
    imageUrl: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=600&auto=format&fit=crop",
    colors: ["Xanh Retro", "Đen Tuyền"],
    sizes: ["S", "M", "L", "XL"],
    description: "Chất liệu denim cotton wash mềm cao cấp, phom suông rộng che khuyết điểm chân."
  },
  {
    id: "sp-03",
    name: "Mũ Beanie Len Dệt Kim Unisex Thêu Logo",
    category: "Mu",
    priceKrw: 22000,
    discountPercent: 0,
    imageUrl: "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?q=80&w=600&auto=format&fit=crop",
    colors: ["Đen Basic", "Xám Chuột", "Kem Nâu"],
    sizes: ["Free Size"],
    description: "Chất len dệt kim co giãn cao cấp, giữ ấm phần đầu cực tốt trong mùa đông Hàn Quốc."
  },
  {
    id: "sp-04",
    name: "Giày Sneaker Chunky Đế Bánh Mì 5cm",
    category: "Giay",
    priceKrw: 68000,
    discountPercent: 15,
    imageUrl: "https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=600&auto=format&fit=crop",
    colors: ["Trắng Sữa", "Đen Phối Bạc"],
    sizes: ["230", "235", "240", "245", "250", "260"],
    description: "Giày sneaker phom Chunky Hàn Quốc với đế đệm khí cao 5cm giúp tôn dáng cực đỉnh."
  }
];

const DEFAULT_SETTINGS = {
  firebaseUrl: "https://minh-anh-shops-default-rtdb.asia-southeast1.firebasedatabase.app/",
  storewideSaleActive: false,
  storewideSalePercent: 10,
  storewideSaleBannerText: "ƯU ĐÃI ĐẶC BIỆT: GIẢM 10% TOÀN BỘ SẢN PHẨM TRÊN WEB!",
  couponCode: "MINHANH10",
  couponPercent: 10,
  adminUser: "admin",
  adminPass: "888888",
  staffUser: "nhanvien",
  staffPass: "111111",
  krwBank: "TOSS BANKING",
  krwAcc: "1002-5292-3995",
  krwName: "LE THI NHUNG",
  vndBank: "VIETTINBANK",
  vndAcc: "105600184723",
  vndName: "LE THI NHUNG",
  paypalEmail: "vietgk360@gmail.com",
  paypalName: "Minh Anh Studio LLC",
  telegramToken: "9037430476:AAGo42Jje8Z033uk0W9TOrtAvGC-7VSmn1U",
  telegramChatId: "1673298807",
  socialFb: "https://www.facebook.com/share/1E6VCgqN2G/?mibextid=wwXIfr",
  socialTiktok: "https://tiktok.com",
  socialKakao: "quangviet",
  socialPhone: "010-8318-6685"
};

let products = [];
let orders = [];
let cart = [];
let settings = { ...DEFAULT_SETTINGS };
let currentCategory = "ALL";
let currentSearchTerm = "";
let currentCurrency = "KRW";
let currentLanguage = "vi";
let activeAdminRole = null;
let selectedDetailProduct = null;
let selectedDetailColor = "";
let selectedDetailSize = "";
let detailQuantity = 1;
let appliedCoupon = null;
let selectedCheckoutCurrencyType = "KRW";
let checkoutUploadedBillBase64 = "";
let currentEditProductImages = [];

const EXCHANGE_RATES = { KRW: 1, VND: 19.5, USD: 0.00075 };

window.addEventListener('DOMContentLoaded', () => {
  try {
    loadLocalSettings();
    loadLocalOrders();
    initLanguagePreference();

    fallbackLocalProducts();
    updateCurrencyDisplay();
    renderProducts();
    renderCart();
    updateSupportWidgetLinks();

    syncDataFromFirebase(false);
  } catch (initErr) {
    console.error('Lỗi khởi động:', initErr);
  }

  if (window.lucide && typeof lucide.createIcons === 'function') {
    lucide.createIcons();
  }
});

function getFirebaseUrl() {
  let url = settings.firebaseUrl || DEFAULT_SETTINGS.firebaseUrl;
  url = url.trim();
  if (!url.endsWith('/')) url += '/';
  return url;
}

// ĐỒNG BỘ HAI CHIỀU - CHỐNG CACHE TRÊN SAFARI VÀ TỰ ĐỘNG CHUYỂN OBJECT SANG ARRAY
async function syncDataFromFirebase(showToast) {
  const icon = document.getElementById('cloudSyncIcon');
  if (icon) icon.classList.add('animate-spin');

  const firebaseUrl = getFirebaseUrl();
  try {
    const timestamp = Date.now();
    const response = await fetch(`${firebaseUrl}products.json?_t=${timestamp}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Accept': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      }
    });

    if (response.ok) {
      const data = await response.json();
      let parsedProducts = [];

      if (data) {
        if (Array.isArray(data)) {
          parsedProducts = data.filter(Boolean);
        } else if (typeof data === 'object') {
          parsedProducts = Object.values(data).filter(Boolean);
        }
      }

      if (parsedProducts.length > 0) {
        products = parsedProducts;
        SafeStorage.setItem('minhanh_products', JSON.stringify(products));
        if (showToast) showCustomToast(`Đã đồng bộ ${products.length} món đồ từ Đám Mây!`, '☁️');
      } else {
        const localCached = SafeStorage.getItem('minhanh_products');
        if (localCached) {
          try {
            const parsed = JSON.parse(localCached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              products = parsed;
              await pushProductsToFirebase(products);
              if (showToast) showCustomToast(`Đã đẩy ${products.length} món từ máy lên Đám Mây!`, '🚀');
            }
          } catch (e) {}
        } else {
          products = [...DEFAULT_PRODUCTS];
          await pushProductsToFirebase(products);
        }
      }
    } else {
      fallbackLocalProducts();
    }
  } catch (err) {
    console.warn('Lỗi kết nối Firebase (dùng bộ nhớ máy):', err);
    fallbackLocalProducts();
  } finally {
    if (icon) icon.classList.remove('animate-spin');
    renderProducts();
    if (activeAdminRole) renderAdminProductTable();
  }
}

function fallbackLocalProducts() {
  const cached = SafeStorage.getItem('minhanh_products');
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) {
        products = parsed;
        return;
      }
    } catch(e) {}
  }
  products = [...DEFAULT_PRODUCTS];
}

async function pushProductsToFirebase(productList) {
  const firebaseUrl = getFirebaseUrl();
  const res = await fetch(`${firebaseUrl}products.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(productList || [])
  });
  if (!res.ok) {
    throw new Error('Máy chủ Firebase từ chối lưu. Vui lòng kiểm tra quyền Rules!');
  }
}

async function forcePushLocalToFirebase() {
  try {
    showCustomToast('Đang khóa dữ liệu lên Google Cloud...', '⏳');
    await pushProductsToFirebase(products);
    showCustomToast(`Đã khóa thành công ${products.length} món hàng lên đám mây! Giờ điện thoại mở ra sẽ thấy ngay 100%!`, '🎉');
  } catch (err) {
    alert('Lỗi khi đẩy lên Firebase: ' + err.message);
  }
}

function calculateProductFinalPriceKrw(product) {
  const basePrice = Number(product.priceKrw) || 0;
  let discount = 0;

  if (product.discountPercent && Number(product.discountPercent) > 0) {
    discount = Number(product.discountPercent);
  } else if (settings.storewideSaleActive && Number(settings.storewideSalePercent) > 0) {
    discount = Number(settings.storewideSalePercent);
  }

  if (discount > 0) {
    return {
      finalPrice: Math.round(basePrice * (100 - discount) / 100),
      oldPrice: basePrice,
      discountPercent: discount
    };
  }
  return { finalPrice: basePrice, oldPrice: null, discountPercent: 0 };
}

function formatCurrency(amountKrw, targetCurrency = currentCurrency) {
  const amt = Number(amountKrw) || 0;
  if (targetCurrency === 'VND') {
    const vnd = Math.round(amt * EXCHANGE_RATES.VND);
    return new Intl.NumberFormat('vi-VN').format(vnd) + ' ₫';
  } else if (targetCurrency === 'USD') {
    const usd = (amt * EXCHANGE_RATES.USD).toFixed(2);
    return '$' + usd;
  }
  return '₩' + new Intl.NumberFormat('ko-KR').format(amt);
}

function changeDisplayCurrency(cur) {
  currentCurrency = cur;
  renderProducts();
  renderCart();
  if (selectedDetailProduct) openProductDetailModal(selectedDetailProduct.id);
}

function updateCurrencyDisplay() {
  const selector = document.getElementById('currencySelector');
  if (selector) selector.value = currentCurrency;
}

function renderProducts() {
  const container = document.getElementById('productListContainer');
  const countInfo = document.getElementById('productCountInfo');
  if (!container) return;

  const safeProducts = Array.isArray(products) ? products : [];

  let filtered = safeProducts.filter(p => {
    if (!p) return false;
    const matchCat = (currentCategory === 'ALL' || p.category === currentCategory);
    const nameStr = (p.name || '').toLowerCase();
    const searchStr = (currentSearchTerm || '').toLowerCase();
    const matchSearch = nameStr.includes(searchStr);
    return matchCat && matchSearch;
  });

  if (countInfo) {
    countInfo.innerText = `Tìm thấy ${filtered.length} món đồ`;
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-16 text-center text-neutral-400">
        <i data-lucide="package-x" class="w-12 h-12 mx-auto mb-2 opacity-50"></i>
        <p class="text-sm">Không tìm thấy món đồ nào trong danh mục này.</p>
      </div>
    `;
    if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(p => {
    const priceInfo = calculateProductFinalPriceKrw(p);
    const hasSale = priceInfo.discountPercent > 0;
    const mainImg = (p.images && p.images.length > 0) ? p.images[0] : (p.imageUrl || 'https://placehold.co/400x500/f4f4f5/71717a?text=Minh+Anh+Shop');
    const pName = p.name || 'Sản phẩm thời trang';
    const pCat = p.category || 'Ao';

    return `
      <div class="group bg-white rounded-2xl sm:rounded-3xl border border-neutral-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col">
        <div class="relative overflow-hidden bg-neutral-100 aspect-[4/5] cursor-pointer" onclick="openProductDetailModal('${p.id}')">
          <img src="${mainImg}" alt="${pName}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" onerror="this.src='https://placehold.co/400x500/f4f4f5/71717a?text=Minh+Anh+Shop'">
          ${hasSale ? `
            <span class="absolute top-2 left-2 bg-rose-600 text-white text-[10px] sm:text-xs font-extrabold px-2 py-0.5 rounded-full shadow">
              -${priceInfo.discountPercent}% SALE
            </span>
          ` : ''}
          <button onclick="event.stopPropagation(); quickAddToCart('${p.id}')" title="Thêm nhanh vào giỏ" class="absolute bottom-2.5 right-2.5 bg-white/95 text-neutral-900 p-2 sm:p-2.5 rounded-full shadow-lg hover:bg-neutral-900 hover:text-white transition active:scale-90">
            <i data-lucide="plus" class="w-4 h-4"></i>
          </button>
        </div>

        <div class="p-3 sm:p-4 flex-1 flex flex-col justify-between">
          <div>
            <span class="text-[9px] uppercase tracking-wider font-bold text-neutral-400 block">${getCategoryBadgeName(pCat)}</span>
            <h3 onclick="openProductDetailModal('${p.id}')" class="text-xs sm:text-sm font-semibold text-neutral-900 line-clamp-2 mt-0.5 hover:text-rose-600 cursor-pointer">
              ${pName}
            </h3>
          </div>

          <div class="mt-2.5 pt-2 border-t border-neutral-100 flex items-baseline justify-between">
            <div>
              <span class="text-xs sm:text-base font-extrabold ${hasSale ? 'text-rose-600' : 'text-neutral-900'}">
                ${formatCurrency(priceInfo.finalPrice)}
              </span>
              ${hasSale ? `
                <span class="text-[10px] sm:text-xs text-neutral-400 line-through ml-1.5 font-normal">
                  ${formatCurrency(priceInfo.oldPrice)}
                </span>
              ` : ''}
            </div>
            <span class="text-[10px] text-neutral-400">${p.sizes ? p.sizes.length + ' phân loại' : ''}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function getCategoryBadgeName(cat) {
  const map = {
    'Ao': 'Áo & Hoodie',
    'Quan': 'Quần & Denim',
    'Set': 'Set Thiết Kế',
    'Mu': 'Mũ & Nón',
    'Giay': 'Giày & Dép',
    'Phukien': 'Phụ Kiện'
  };
  return map[cat] || cat;
}

function filterCategory(cat) {
  currentCategory = cat;
  const titles = {
    'ALL': 'Tất Cả Sản Phẩm',
    'Ao': 'Áo Thun & Áo Hoodie',
    'Quan': 'Quần Denim & Quần Dài',
    'Set': 'Set Quần Áo Thiết Kế',
    'Mu': 'Mũ & Nón Streetwear Seoul',
    'Giay': 'Giày Sneaker & Dép Phong Cách Hàn',
    'Phukien': 'Phụ Kiện Thời Trang & Túi Xách'
  };
  const titleElem = document.getElementById('currentCategoryTitle');
  if (titleElem) titleElem.innerText = titles[cat] || 'Danh Mục Hàng Hóa';

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-neutral-900', 'text-white');
    btn.classList.add('text-neutral-600');
  });
  const activeNav = document.getElementById(`nav-${cat}`);
  if (activeNav) {
    activeNav.classList.add('bg-neutral-900', 'text-white');
    activeNav.classList.remove('text-neutral-600');
  }

  renderProducts();
}

function handleSearch(val) {
  currentSearchTerm = (val || '').trim();
  renderProducts();
}

function openProductDetailModal(id) {
  const p = products.find(x => x && x.id === id);
  if (!p) return;

  selectedDetailProduct = p;
  detailQuantity = 1;
  selectedDetailColor = p.colors && p.colors.length > 0 ? p.colors[0] : "Tiêu chuẩn";
  selectedDetailSize = p.sizes && p.sizes.length > 0 ? p.sizes[0] : "Free Size";

  const imageList = (p.images && p.images.length > 0) ? p.images : [p.imageUrl || 'https://placehold.co/400x500/f4f4f5/71717a?text=Minh+Anh+Shop'];

  document.getElementById('detailProductName').innerText = p.name || '';
  document.getElementById('detailProductCategory').innerText = getCategoryBadgeName(p.category || 'Ao');
  document.getElementById('detailProductImage').src = imageList[0];
  document.getElementById('detailQuantityDisplay').innerText = detailQuantity;

  const thumbContainer = document.getElementById('detailThumbnailsContainer');
  if (thumbContainer) {
    if (imageList.length > 1) {
      thumbContainer.innerHTML = imageList.map((imgSrc, i) => `
        <img src="${imgSrc}" onclick="switchDetailMainImage('${imgSrc}', this)" class="detail-thumb w-14 h-14 object-cover rounded-xl border-2 ${i === 0 ? 'border-neutral-900' : 'border-transparent opacity-60'} cursor-pointer hover:opacity-100 transition shrink-0">
      `).join('');
      thumbContainer.classList.remove('hidden');
    } else {
      thumbContainer.innerHTML = '';
      thumbContainer.classList.add('hidden');
    }
  }

  const priceInfo = calculateProductFinalPriceKrw(p);
  const priceElem = document.getElementById('detailProductPrice');
  const oldPriceElem = document.getElementById('detailProductOldPrice');
  const badgeElem = document.getElementById('detailProductSaleBadge');

  priceElem.innerText = formatCurrency(priceInfo.finalPrice);
  if (priceInfo.discountPercent > 0) {
    priceElem.classList.add('text-rose-600');
    oldPriceElem.classList.remove('hidden');
    oldPriceElem.innerText = formatCurrency(priceInfo.oldPrice);
    badgeElem.classList.remove('hidden');
    badgeElem.innerText = `-${priceInfo.discountPercent}% SALE`;
  } else {
    priceElem.classList.remove('text-rose-600');
    oldPriceElem.classList.add('hidden');
    badgeElem.classList.add('hidden');
  }

  const colorContainer = document.getElementById('detailColorOptions');
  colorContainer.innerHTML = (p.colors || ['Màu mặc định']).map(c => `
    <button type="button" onclick="selectDetailColor('${c}')" class="detail-color-btn text-xs px-3 py-1.5 rounded-xl border ${c === selectedDetailColor ? 'border-neutral-900 bg-neutral-900 text-white font-bold' : 'border-neutral-300 text-neutral-700 hover:border-neutral-500'}">
      ${c}
    </button>
  `).join('');

  const sizeContainer = document.getElementById('detailSizeOptions');
  sizeContainer.innerHTML = (p.sizes || ['Free Size']).map(s => `
    <button type="button" onclick="selectDetailSize('${s}')" class="detail-size-btn text-xs px-3 py-1.5 rounded-xl border ${s === selectedDetailSize ? 'border-neutral-900 bg-neutral-900 text-white font-bold' : 'border-neutral-300 text-neutral-700 hover:border-neutral-500'}">
      ${s}
    </button>
  `).join('');

  const descElem = document.getElementById('detailProductDescription');
  const descBox = document.getElementById('detailProductDescBox');
  if (descElem && descBox) {
    if (p.description && p.description.trim()) {
      descElem.innerText = p.description.trim();
      descBox.classList.remove('hidden');
    } else {
      descElem.innerText = 'Chưa có mô tả chi tiết cho món hàng này.';
    }
  }

  document.getElementById('productDetailModal').classList.remove('hidden');
  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function switchDetailMainImage(imgSrc, el) {
  document.getElementById('detailProductImage').src = imgSrc;
  document.querySelectorAll('.detail-thumb').forEach(thumb => {
    thumb.classList.remove('border-neutral-900');
    thumb.classList.add('border-transparent', 'opacity-60');
  });
  el.classList.add('border-neutral-900');
  el.classList.remove('border-transparent', 'opacity-60');
}

function closeProductDetailModal() {
  document.getElementById('productDetailModal').classList.add('hidden');
}

function selectDetailColor(c) {
  selectedDetailColor = c;
  document.querySelectorAll('.detail-color-btn').forEach(btn => {
    if (btn.innerText.trim() === c) {
      btn.className = 'detail-color-btn text-xs px-3 py-1.5 rounded-xl border border-neutral-900 bg-neutral-900 text-white font-bold';
    } else {
      btn.className = 'detail-color-btn text-xs px-3 py-1.5 rounded-xl border border-neutral-300 text-neutral-700 hover:border-neutral-500';
    }
  });
}

function selectDetailSize(s) {
  selectedDetailSize = s;
  document.querySelectorAll('.detail-size-btn').forEach(btn => {
    if (btn.innerText.trim() === s) {
      btn.className = 'detail-size-btn text-xs px-3 py-1.5 rounded-xl border border-neutral-900 bg-neutral-900 text-white font-bold';
    } else {
      btn.className = 'detail-size-btn text-xs px-3 py-1.5 rounded-xl border border-neutral-300 text-neutral-700 hover:border-neutral-500';
    }
  });
}

function adjustDetailQty(delta) {
  detailQuantity = Math.max(1, detailQuantity + delta);
  document.getElementById('detailQuantityDisplay').innerText = detailQuantity;
}

function quickAddToCart(id) {
  const p = products.find(x => x && x.id === id);
  if (!p) return;
  const color = p.colors && p.colors.length > 0 ? p.colors[0] : 'Tiêu chuẩn';
  const size = p.sizes && p.sizes.length > 0 ? p.sizes[0] : 'Free Size';
  addItemToCart(p, color, size, 1);
  showCustomToast(`Đã thêm "${p.name}" vào giỏ!`, '🛍️');
}

function addToCartFromDetailModal() {
  if (!selectedDetailProduct) return;
  addItemToCart(selectedDetailProduct, selectedDetailColor, selectedDetailSize, detailQuantity);
  closeProductDetailModal();
  toggleCartDrawer(true);
  showCustomToast(`Đã thêm ${detailQuantity} món vào giỏ!`, '🛍️');
}

function addItemToCart(product, color, size, qty) {
  const priceInfo = calculateProductFinalPriceKrw(product);
  const existingIndex = cart.findIndex(item => item.id === product.id && item.color === color && item.size === size);
  const mainImg = (product.images && product.images.length > 0) ? product.images[0] : (product.imageUrl || '');

  if (existingIndex > -1) {
    cart[existingIndex].quantity += qty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      category: product.category,
      priceKrw: priceInfo.finalPrice,
      imageUrl: mainImg,
      color: color,
      size: size,
      quantity: qty
    });
  }
  renderCart();
}

function renderCart() {
  const list = document.getElementById('cartItemsList');
  const badge = document.getElementById('cartCountBadge');
  const subtotalElem = document.getElementById('cartSubtotalText');
  const grandTotalElem = document.getElementById('cartGrandTotalText');
  const discountRow = document.getElementById('cartDiscountRow');
  const discountAmountElem = document.getElementById('cartDiscountAmountText');

  const totalItems = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  if (badge) badge.innerText = totalItems;

  if (!list) return;

  if (cart.length === 0) {
    list.innerHTML = `
      <div class="py-16 text-center text-neutral-400">
        <i data-lucide="shopping-bag" class="w-12 h-12 mx-auto mb-2 opacity-40"></i>
        <p class="text-xs">Giỏ hàng của bạn đang trống</p>
      </div>
    `;
    if (subtotalElem) subtotalElem.innerText = formatCurrency(0);
    if (grandTotalElem) grandTotalElem.innerText = formatCurrency(0);
    if (discountRow) discountRow.classList.add('hidden');
    if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
    return;
  }

  list.innerHTML = cart.map((item, index) => `
    <div class="flex items-center space-x-3 bg-neutral-50 p-2.5 rounded-2xl border border-neutral-100">
      <img src="${item.imageUrl}" class="w-14 h-14 object-cover rounded-xl bg-neutral-200 shrink-0">
      <div class="flex-1 min-w-0">
        <h4 class="text-xs font-semibold text-neutral-900 truncate">${item.name}</h4>
        <div class="text-[10px] text-neutral-500 mt-0.5">${item.color} • ${item.size}</div>
        <div class="text-xs font-bold text-neutral-900 mt-1">${formatCurrency(item.priceKrw)}</div>
      </div>
      <div class="flex flex-col items-end space-y-1">
        <button onclick="removeCartItem(${index})" class="text-neutral-400 hover:text-rose-600">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
        <div class="flex items-center border border-neutral-200 rounded-lg bg-white overflow-hidden text-xs">
          <button onclick="updateCartItemQty(${index}, -1)" class="px-2 py-0.5 hover:bg-neutral-100">-</button>
          <span class="px-1.5 font-bold">${item.quantity}</span>
          <button onclick="updateCartItemQty(${index}, 1)" class="px-2 py-0.5 hover:bg-neutral-100">+</button>
        </div>
      </div>
    </div>
  `).join('');

  const subtotalKrw = cart.reduce((sum, item) => sum + (item.priceKrw * item.quantity), 0);
  let discountKrw = 0;

  if (appliedCoupon) {
    discountKrw = Math.round(subtotalKrw * (appliedCoupon.percent / 100));
    discountRow.classList.remove('hidden');
    discountAmountElem.innerText = `-${formatCurrency(discountKrw)}`;
  } else {
    discountRow.classList.add('hidden');
  }

  const grandTotalKrw = Math.max(0, subtotalKrw - discountKrw);
  if (subtotalElem) subtotalElem.innerText = formatCurrency(subtotalKrw);
  if (grandTotalElem) grandTotalElem.innerText = formatCurrency(grandTotalKrw);

  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function updateCartItemQty(index, delta) {
  if (!cart[index]) return;
  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }
  renderCart();
}

function removeCartItem(index) {
  cart.splice(index, 1);
  renderCart();
}

function toggleCartDrawer(open) {
  const drawer = document.getElementById('cartDrawerPanel');
  const backdrop = document.getElementById('cartDrawerBackdrop');
  if (open) {
    backdrop.classList.remove('hidden');
    drawer.classList.remove('translate-x-full');
  } else {
    drawer.classList.add('translate-x-full');
    backdrop.classList.add('hidden');
  }
}

function applyCouponCode() {
  const code = document.getElementById('couponCodeInput').value.trim().toUpperCase();
  const msg = document.getElementById('couponMessageText');
  msg.classList.remove('hidden');

  if (code === (settings.couponCode || '').toUpperCase() && settings.couponPercent > 0) {
    appliedCoupon = { code: code, percent: settings.couponPercent };
    msg.className = 'text-[10px] mt-1 font-semibold text-emerald-600';
    msg.innerText = `Áp dụng thành công mã ${code}: Giảm ${settings.couponPercent}%!`;
    renderCart();
  } else {
    appliedCoupon = null;
    msg.className = 'text-[10px] mt-1 font-semibold text-rose-600';
    msg.innerText = 'Mã giảm giá không hợp lệ hoặc đã hết hạn!';
    renderCart();
  }
}

function openCheckoutModal() {
  if (cart.length === 0) {
    showCustomToast('Giỏ hàng chưa có sản phẩm!', '⚠️');
    return;
  }
  toggleCartDrawer(false);
  selectCheckoutCurrency(currentCurrency || 'KRW');
  document.getElementById('checkoutModal').classList.remove('hidden');
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal').classList.add('hidden');
}

function selectCheckoutCurrency(cur) {
  selectedCheckoutCurrencyType = cur;
  document.querySelectorAll('.chk-cur-btn').forEach(btn => {
    btn.className = 'chk-cur-btn border-2 border-neutral-200 bg-white text-neutral-700 rounded-xl p-2 text-center transition';
  });

  const activeBtn = document.getElementById(`chkCur-${cur}`);
  if (activeBtn) {
    activeBtn.className = 'chk-cur-btn border-2 border-neutral-900 bg-neutral-900 text-white rounded-xl p-2 text-center transition';
  }

  renderPaymentInstructions();
}

function getCartFinalTotalKrw() {
  const subtotal = cart.reduce((sum, item) => sum + (item.priceKrw * item.quantity), 0);
  let discount = 0;
  if (appliedCoupon) discount = Math.round(subtotal * (appliedCoupon.percent / 100));
  return Math.max(0, subtotal - discount);
}

function renderPaymentInstructions() {
  const card = document.getElementById('paymentInstructionsCard');
  const totalDisplay = document.getElementById('checkoutTotalPayDisplay');
  const totalKrw = getCartFinalTotalKrw();

  totalDisplay.innerText = formatCurrency(totalKrw, selectedCheckoutCurrencyType);

  if (selectedCheckoutCurrencyType === 'KRW') {
    card.innerHTML = `
      <div class="flex items-center space-x-2 text-neutral-900 font-bold">
        <i data-lucide="building" class="w-4 h-4 text-rose-600"></i>
        <span>Chuyển Khoản Ngân Hàng Hàn Quốc (계좌이체):</span>
      </div>
      <div class="bg-white p-2.5 rounded-xl border border-amber-200 text-xs space-y-1 font-mono">
        <div>Ngân Hàng: <strong class="text-neutral-900">${settings.krwBank}</strong></div>
        <div>Số Tài Khoản: <strong class="text-rose-600 text-sm">${settings.krwAcc}</strong></div>
        <div>Chủ Tài Khoản: <strong>${settings.krwName}</strong></div>
      </div>
      <p class="text-[10px] text-neutral-500">Chuyển đúng số tiền <strong>₩${new Intl.NumberFormat('ko-KR').format(totalKrw)}</strong> rồi tải ảnh biên lai bên dưới.</p>
    `;
  } else if (selectedCheckoutCurrencyType === 'VND') {
    const totalVnd = Math.round(totalKrw * EXCHANGE_RATES.VND);
    const qrUrl = `https://img.vietqr.io/image/${settings.vndBank}-${settings.vndAcc}-compact2.png?amount=${totalVnd}&addInfo=MINHANH%20ORDER`;
    card.innerHTML = `
      <div class="flex items-center space-x-2 text-neutral-900 font-bold">
        <i data-lucide="qr-code" class="w-4 h-4 text-emerald-600"></i>
        <span>Quét Mã VietQR (Thanh toán Việt Nam):</span>
      </div>
      <div class="bg-white p-2.5 rounded-xl border border-amber-200 text-center space-y-2">
        <img src="${qrUrl}" alt="VietQR" class="max-h-44 mx-auto rounded-lg shadow-sm">
        <div class="text-[11px] font-mono">STK: <strong>${settings.vndAcc}</strong> (${settings.vndBank}) • ${settings.vndName}</div>
        <div class="text-xs font-bold text-emerald-700">Số tiền: ${new Intl.NumberFormat('vi-VN').format(totalVnd)} ₫</div>
      </div>
    `;
  } else {
    const totalUsd = (totalKrw * EXCHANGE_RATES.USD).toFixed(2);
    card.innerHTML = `
      <div class="flex items-center space-x-2 text-neutral-900 font-bold">
        <i data-lucide="globe" class="w-4 h-4 text-blue-600"></i>
        <span>Thanh toán Quốc tế qua PayPal:</span>
      </div>
      <div class="bg-white p-2.5 rounded-xl border border-amber-200 text-xs space-y-1">
        <div>Email PayPal: <strong class="text-blue-600 font-mono">${settings.paypalEmail}</strong></div>
        <div>Người thụ hưởng: <strong>${settings.paypalName}</strong></div>
        <div class="text-xs font-bold text-neutral-900 pt-1">Số tiền: $${totalUsd} USD</div>
      </div>
    `;
  }
  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function handleBillFileSelected(e) {
  const file = e.target.files[0];
  if (!file) return;

  compressImage(file, 600, 0.7, (base64) => {
    checkoutUploadedBillBase64 = base64;
    document.getElementById('billPreviewImage').src = base64;
    document.getElementById('billPreviewContainer').classList.remove('hidden');
  });
}

function removeSelectedBill() {
  checkoutUploadedBillBase64 = "";
  document.getElementById('billFileInput').value = "";
  document.getElementById('billPreviewContainer').classList.add('hidden');
}

async function submitCustomerOrder() {
  const name = document.getElementById('chkCustName').value.trim();
  const phone = document.getElementById('chkCustPhone').value.trim();
  const zip = document.getElementById('chkCustZip').value.trim();
  const city = document.getElementById('chkCustCity').value;
  const address = document.getElementById('chkCustAddress').value.trim();

  if (!name || !phone || !zip || !address) {
    showCustomToast('Vui lòng điền đủ thông tin giao hàng tại Hàn!', '⚠️');
    return;
  }

  if (!checkoutUploadedBillBase64) {
    showCustomToast('Vui lòng tải ảnh chụp bill chuyển khoản!', '⚠️');
    return;
  }

  const totalKrw = getCartFinalTotalKrw();
  const orderId = 'MA-' + Math.floor(100000 + Math.random() * 900000);

  const orderData = {
    id: orderId,
    date: new Date().toLocaleString('vi-VN'),
    customerName: name,
    customerPhone: phone,
    shippingAddress: `[${zip}] ${city}, ${address}`,
    currency: selectedCheckoutCurrencyType,
    totalKrw: totalKrw,
    items: [...cart],
    billImage: checkoutUploadedBillBase64,
    status: "Chờ xác nhận"
  };

  orders.unshift(orderData);
    SafeStorage.setItem('minhanh_orders', JSON.stringify(orders));

    // Đẩy đơn lên Firebase Realtime Database để Admin nhận được
    if (typeof db !== 'undefined') {
      try {
        await db.ref('orders').push(orderData);
      } catch (e) {
        console.error("Lỗi đẩy đơn lên Firebase:", e);
      }
    }

    // Bắn tin nhắn và bill về Telegram
    sendOrderToTelegram(orderData);

    cart = [];
    appliedCoupon = null;
    checkoutUploadedBillBase64 = "";
    if (typeof saveCart === 'function') saveCart();
    renderCart();
    closeCheckoutModal();

    showCustomToast(`Đặt hàng thành công! Mã đơn: ${orderId}`, '🎉');
}
async function sendOrderToTelegram(order) {
  if (!settings.telegramToken || !settings.telegramChatId) return;

  const itemSummary = (order.items || []).map(i => `• ${i.name} (${i.color || 'Màu chuẩn'}, ${i.size || 'F'}) x${i.quantity}`).join('\n');
  const caption = 
    `🛍 <b>ĐƠN HÀNG MỚI: #${order.id}</b>\n` +
    `👤 Khách: ${order.customerName} (${order.customerPhone})\n` +
    `📍 Đ/C: ${order.shippingAddress}\n` +
    `💰 Tổng tiền: <b>${Number(order.totalKrw || order.totalAmount || order.totalPrice || order.total || 0).toLocaleString()} ${order.currency || 'KRW'}</b>\n` +
    `💳 Thanh toán: ${order.paymentMethod || 'Chuyển khoản'}\n` +
    `📝 Ghi chú: ${order.note || 'Không có'}\n\n` +
    `📦 <b>Sản phẩm:</b>\n${itemSummary}`;

  try {
    if (order.billImage && order.billImage.startsWith('data:image')) {
      // Chuyển Base64 sang Blob tương thích mọi thiết bị
      const byteString = atob(order.billImage.split(',')[1]);
      const mimeString = order.billImage.split(',')[0].split(':')[1].split(';')[0];
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: mimeString });

      const formData = new FormData();
      formData.append('chat_id', settings.telegramChatId);
      formData.append('caption', caption);
      formData.append('parse_mode', 'HTML');
      formData.append('photo', blob, 'bill.jpg');

      await fetch(`https://api.telegram.org/bot${settings.telegramToken}/sendPhoto`, {
        method: 'POST',
        body: formData
      });
    } else {
      // Nếu không có bill, gửi tin nhắn chữ
      await fetch(`https://api.telegram.org/bot${settings.telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: settings.telegramChatId,
          text: caption,
          parse_mode: 'HTML'
        })
      });
    }
  } catch (err) {
    console.warn('Lỗi gửi Telegram:', err);
  }
}

function openLoginModal() {
  document.getElementById('loginErrorMessage').classList.add('hidden');
  document.getElementById('loginUsernameInput').value = '';
  document.getElementById('loginPasswordInput').value = '';
  document.getElementById('loginModal').classList.remove('hidden');
}

function closeLoginModal() {
  document.getElementById('loginModal').classList.add('hidden');
}

function handleAdminLogin(e) {
  e.preventDefault();
  const user = document.getElementById('loginUsernameInput').value.trim();
  const pass = document.getElementById('loginPasswordInput').value.trim();
  const err = document.getElementById('loginErrorMessage');

  if (user === settings.adminUser && pass === settings.adminPass) {
    activeAdminRole = 'admin';
    closeLoginModal();
    openAdminDashboard();
    showCustomToast('Đăng nhập thành công với quyền Chủ Shop!', '👑');
  } else if (user === settings.staffUser && pass === settings.staffPass) {
    activeAdminRole = 'staff';
    closeLoginModal();
    openAdminDashboard();
    showCustomToast('Đăng nhập thành công với quyền Nhân Viên!', '🏷️');
  } else {
    err.innerText = 'Tài khoản hoặc mật khẩu không chính xác!';
    err.classList.remove('hidden');
  }
}

function openAdminDashboard() {
  const modal = document.getElementById('adminDashboardModal');
  const badge = document.getElementById('adminRoleBadge');
  
  if (activeAdminRole === 'admin') {
    badge.innerText = 'CHỦ SHOP (TOÀN QUYỀN)';
    badge.className = 'bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase';
    document.querySelectorAll('.owner-only-feature').forEach(el => el.classList.remove('hidden'));
  } else {
    badge.innerText = 'NHÂN VIÊN (DUYỆT ĐƠN)';
    badge.className = 'bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase';
    document.querySelectorAll('.owner-only-feature').forEach(el => el.classList.add('hidden'));
  }

  switchAdminTab(activeAdminRole === 'staff' ? 'orders' : 'products');
  renderAdminProductTable();
  renderAdminOrders();
  populateSettingsInputs();
  modal.classList.remove('hidden');
  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function logoutAdmin() {
  activeAdminRole = null;
  document.getElementById('adminDashboardModal').classList.add('hidden');
  showCustomToast('Đã đăng xuất khỏi trang quản trị!', '🔒');
}

function switchAdminTab(tab) {
  document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.add('hidden'));
  document.querySelectorAll('.admin-tab-btn').forEach(b => {
    b.classList.remove('bg-white', 'text-neutral-900', 'shadow-sm');
    b.classList.add('text-neutral-600');
  });

  const targetContent = document.getElementById(`adminTab-${tab}`);
  const targetBtn = document.getElementById(`adminTabBtn-${tab}`);
  if (targetContent) targetContent.classList.remove('hidden');
  if (targetBtn) {
    targetBtn.classList.add('bg-white', 'text-neutral-900', 'shadow-sm');
    targetBtn.classList.remove('text-neutral-600');
  }
}

function renderAdminProductTable() {
  const tbody = document.getElementById('adminProductTableBody');
  if (!tbody) return;

  tbody.innerHTML = products.map((p) => {
    const priceInfo = calculateProductFinalPriceKrw(p);
    const hasSale = priceInfo.discountPercent > 0;
    const mainImg = (p.images && p.images.length > 0) ? p.images[0] : (p.imageUrl || '');
    const totalImgs = (p.images && p.images.length > 0) ? p.images.length : (p.imageUrl ? 1 : 0);

    return `
      <tr class="hover:bg-neutral-50">
        <td class="p-3">
          <div class="relative w-10 h-10">
            <img src="${mainImg}" class="w-10 h-10 object-cover rounded-lg bg-neutral-200" onerror="this.src='https://placehold.co/400x500/f4f4f5/71717a?text=Minh+Anh+Shop'">
            ${totalImgs > 1 ? `<span class="absolute -top-1 -right-1 bg-neutral-900 text-white text-[9px] px-1 rounded font-bold">${totalImgs}</span>` : ''}
          </div>
        </td>
        <td class="p-3 font-semibold text-neutral-900">${p.name}</td>
        <td class="p-3 text-neutral-500">${getCategoryBadgeName(p.category)}</td>
        <td class="p-3 font-mono">₩${new Intl.NumberFormat('ko-KR').format(p.priceKrw)}</td>
        <td class="p-3">
          ${hasSale ? `<span class="bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-bold">-${priceInfo.discountPercent}%</span>` : '<span class="text-neutral-400">Không</span>'}
        </td>
        <td class="p-3 font-bold text-neutral-900 font-mono">
          ₩${new Intl.NumberFormat('ko-KR').format(priceInfo.finalPrice)}
        </td>
        <td class="p-3 text-right space-x-1">
          <button onclick="openProductEditModal('${p.id}')" class="p-1 text-neutral-600 hover:text-neutral-900">
            <i data-lucide="edit-3" class="w-4 h-4"></i>
          </button>
          ${activeAdminRole === 'admin' ? `
            <button onclick="deleteProduct('${p.id}')" class="p-1 text-neutral-400 hover:text-rose-600">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          ` : ''}
        </td>
      </tr>
    `;
  }).join('');

  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function openProductEditModal(id) {
  const title = document.getElementById('productEditModalTitle');
  const idInput = document.getElementById('editProductId');
  const nameInput = document.getElementById('editProductName');
  const catInput = document.getElementById('editProductCategory');
  const priceInput = document.getElementById('editProductPrice');
  const discountInput = document.getElementById('editProductDiscountPercent');
  const colorsInput = document.getElementById('editProductColors');
  const sizesInput = document.getElementById('editProductSizes');
  const descInput = document.getElementById('editProductDescription');

  currentEditProductImages = [];

  if (id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    title.innerText = 'Chỉnh Sửa Sản Phẩm';
    idInput.value = p.id;
    nameInput.value = p.name;
    catInput.value = p.category;
    priceInput.value = p.priceKrw;
    discountInput.value = p.discountPercent || 0;
    colorsInput.value = p.colors ? p.colors.join(', ') : '';
    sizesInput.value = p.sizes ? p.sizes.join(', ') : '';
    if (descInput) descInput.value = p.description || '';
    
    if (p.images && Array.isArray(p.images) && p.images.length > 0) {
      currentEditProductImages = [...p.images];
    } else if (p.imageUrl) {
      currentEditProductImages = [p.imageUrl];
    }
  } else {
    title.innerText = 'Thêm Món Hàng Mới (Áo, Mũ, Giày...)';
    idInput.value = '';
    nameInput.value = '';
    priceInput.value = '';
    discountInput.value = '0';
    colorsInput.value = 'Đen, Trắng, Be';
    sizesInput.value = 'S, M, L, XL';
    if (descInput) descInput.value = '';
  }

  renderEditImagesGallery();
  updateEditDiscountPreview();
  document.getElementById('productEditModal').classList.remove('hidden');
  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function closeProductEditModal() {
  document.getElementById('productEditModal').classList.add('hidden');
}

function updateEditDiscountPreview() {
  const price = Number(document.getElementById('editProductPrice').value) || 0;
  const discount = Number(document.getElementById('editProductDiscountPercent').value) || 0;
  const previewElem = document.getElementById('editProductSalePreviewPrice');
  if (discount > 0 && price > 0) {
    const finalP = Math.round(price * (100 - discount) / 100);
    previewElem.innerText = `Giá sau giảm: ₩${new Intl.NumberFormat('ko-KR').format(finalP)} (-${discount}%)`;
  } else {
    previewElem.innerText = `Giá sau giảm: ₩${new Intl.NumberFormat('ko-KR').format(price)}`;
  }
}

function handleMultipleProductFiles(e) {
  const files = Array.from(e.target.files);
  if (!files.length) return;

  let processed = 0;
  files.forEach(file => {
    compressImage(file, 600, 0.6, (base64) => {
      currentEditProductImages.push(base64);
      processed++;
      if (processed === files.length) {
        renderEditImagesGallery();
      }
    });
  });

  e.target.value = '';
}

function renderEditImagesGallery() {
  const gallery = document.getElementById('editImagesGalleryPreview');
  const badge = document.getElementById('editImageCountBadge');
  if (badge) badge.innerText = `${currentEditProductImages.length} ảnh`;

  if (!gallery) return;

  gallery.innerHTML = currentEditProductImages.map((imgSrc, idx) => `
    <div class="relative group aspect-square rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100 shadow-sm">
      <img src="${imgSrc}" class="w-full h-full object-cover">
      <span class="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1 rounded font-bold">${idx === 0 ? 'Đại diện' : `#${idx+1}`}</span>
      <button type="button" onclick="removeImageFromEdit(${idx})" class="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-full shadow hover:bg-rose-700 transition">
        <i data-lucide="x" class="w-3 h-3"></i>
      </button>
    </div>
  `).join('');

  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function removeImageFromEdit(idx) {
  currentEditProductImages.splice(idx, 1);
  renderEditImagesGallery();
}

async function handleSaveProduct(e) {
  e.preventDefault();
  const saveBtn = document.getElementById('btnSubmitSaveProduct');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerText = 'Đang đẩy lên đám mây...';
  }

  const id = document.getElementById('editProductId').value;
  const name = document.getElementById('editProductName').value.trim();
  const category = document.getElementById('editProductCategory').value;
  const priceKrw = Number(document.getElementById('editProductPrice').value) || 0;
  const discountPercent = Number(document.getElementById('editProductDiscountPercent').value) || 0;
  const colors = document.getElementById('editProductColors').value.split(',').map(s => s.trim()).filter(Boolean);
  const sizes = document.getElementById('editProductSizes').value.split(',').map(s => s.trim()).filter(Boolean);
  const description = document.getElementById('editProductDescription') ? document.getElementById('editProductDescription').value.trim() : '';

  if (currentEditProductImages.length === 0) {
    showCustomToast('Vui lòng chọn ít nhất 1 ảnh sản phẩm!', '⚠️');
    if (saveBtn) { saveBtn.disabled = false; saveBtn.innerText = 'Lưu Sản Phẩm'; }
    return;
  }

  const mainImageUrl = currentEditProductImages[0];
  const allImages = [...currentEditProductImages];

  let updatedList = [...products];

  if (id) {
    const index = updatedList.findIndex(p => p.id === id);
    if (index > -1) {
      updatedList[index] = { 
        ...updatedList[index], 
        name, 
        category, 
        priceKrw, 
        discountPercent, 
        imageUrl: mainImageUrl, 
        images: allImages,
        colors, 
        sizes,
        description
      };
    }
  } else {
    const newProduct = {
      id: 'sp-' + Date.now(),
      name, 
      category, 
      priceKrw, 
      discountPercent, 
      imageUrl: mainImageUrl, 
      images: allImages,
      colors, 
      sizes,
      description
    };
    updatedList.unshift(newProduct);
  }

  try {
    await pushProductsToFirebase(updatedList);
    products = updatedList;
    SafeStorage.setItem('minhanh_products', JSON.stringify(products));

    closeProductEditModal();
    renderAdminProductTable();
    renderProducts();
    showCustomToast('Đã lưu và khóa lên Đám Mây! Mọi thiết bị sẽ thấy ngay!', '☁️');
  } catch (err) {
    alert('Lỗi lưu trữ: ' + err.message);
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerText = 'Lưu & Đẩy Lên Đám Mây';
    }
  }
}

async function deleteProduct(id) {
  const p = products.find(item => item && item.id === id);
  const name = p ? `"${p.name}"` : 'món hàng này';

  if (!confirm(`Bạn có chắc muốn XÓA VĨNH VIỄN ${name} khỏi kho và đám mây không?`)) {
    return;
  }

  const updatedList = products.filter(item => item && item.id !== id);

  try {
    await pushProductsToFirebase(updatedList);
    products = updatedList;
    SafeStorage.setItem('minhanh_products', JSON.stringify(products));

    renderAdminProductTable();
    renderProducts();
    showCustomToast(`Đã xóa vĩnh viễn ${name} khỏi đám mây!`, '🗑️');
  } catch (err) {
    alert('Lỗi xóa sản phẩm: ' + err.message);
  }
}

function renderAdminOrders() {
  const container = document.getElementById('adminOrdersContainer');
  const badge = document.getElementById('adminOrderCountBadge');
  if (badge) badge.innerText = orders.length;

  if (!container) return;

  if (orders.length === 0) {
    container.innerHTML = `
      <div class="py-12 text-center text-neutral-400">
        <i data-lucide="inbox" class="w-10 h-10 mx-auto mb-2 opacity-50"></i>
        <p class="text-xs">Chưa có đơn hàng nào.</p>
      </div>
    `;
    if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
    return;
  }

  container.innerHTML = orders.map((o, index) => `
    <div class="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div class="space-y-1 text-xs">
        <div class="flex items-center space-x-2">
          <span class="font-mono font-bold text-neutral-900">${o.id}</span>
          <span class="text-[10px] text-neutral-400">${o.date}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${o.status === 'Đã duyệt' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
            ${o.status}
          </span>
        </div>
        <div>Khách hàng: <strong>${o.customerName}</strong> (${o.customerPhone})</div>
        <div class="text-neutral-500">Đ/C Hàn: ${o.shippingAddress}</div>
        <div class="font-bold text-neutral-900 font-mono">Tổng bill: ${formatCurrency(o.totalKrw, o.currency)}</div>
      </div>

      <div class="flex items-center space-x-2">
        ${o.billImage ? `
          <button onclick="viewOrderBill('${o.billImage}')" class="px-3 py-1.5 bg-neutral-200 hover:bg-neutral-300 rounded-xl text-xs font-semibold flex items-center space-x-1">
            <i data-lucide="image" class="w-3.5 h-3.5"></i>
            <span>Xem Bill</span>
          </button>
        ` : ''}
        <button onclick="toggleOrderStatus(${index})" class="px-3 py-1.5 ${o.status === 'Đã duyệt' ? 'bg-neutral-300 text-neutral-700' : 'bg-emerald-600 text-white'} rounded-xl text-xs font-bold shadow-sm">
          ${o.status === 'Đã duyệt' ? 'Hủy Duyệt' : 'Duyệt Đơn Hàng'}
        </button>
      </div>
    </div>
  `).join('');

  if (window.lucide && typeof lucide.createIcons === 'function') lucide.createIcons();
}

function toggleOrderStatus(index) {
  if (!orders[index]) return;
  orders[index].status = orders[index].status === 'Đã duyệt' ? 'Chờ xác nhận' : 'Đã duyệt';
  SafeStorage.setItem('minhanh_orders', JSON.stringify(orders));
  renderAdminOrders();
  showCustomToast('Đã cập nhật trạng thái đơn hàng!', '✅');
}

function viewOrderBill(imgUrl) {
  const w = window.open("");
  if (w) {
    w.document.write(`<img src="${imgUrl}" style="max-width:100%; display:block; margin:20px auto; border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,0.2);">`);
  }
}

function clearAllOrders() {
  if (!confirm('Xóa toàn bộ lịch sử đơn hàng?')) return;
  orders = [];
  SafeStorage.setItem('minhanh_orders', JSON.stringify(orders));
  renderAdminOrders();
}

function populateSettingsInputs() {
  document.getElementById('storeSaleActiveToggle').checked = settings.storewideSaleActive;
  document.getElementById('storeSalePercentInput').value = settings.storewideSalePercent;
  document.getElementById('storeSaleBannerTextInput').value = settings.storewideSaleBannerText;
  document.getElementById('couponCodeSettingInput').value = settings.couponCode;
  document.getElementById('couponPercentSettingInput').value = settings.couponPercent;

  document.getElementById('settingFirebaseUrlInput').value = settings.firebaseUrl;
  document.getElementById('settingKrwBankName').value = settings.krwBank;
  document.getElementById('settingKrwAccountNum').value = settings.krwAcc;
  document.getElementById('settingKrwAccountHolder').value = settings.krwName;
  document.getElementById('settingVndBankName').value = settings.vndBank;
  document.getElementById('settingVndAccountNum').value = settings.vndAcc;
  document.getElementById('settingVndAccountHolder').value = settings.vndName;
  document.getElementById('settingPaypalEmail').value = settings.paypalEmail;
  document.getElementById('settingPaypalHolder').value = settings.paypalName;
  document.getElementById('settingTelegramToken').value = settings.telegramToken;
  document.getElementById('settingTelegramChatId').value = settings.telegramChatId;
  document.getElementById('settingSocialFb').value = settings.socialFb;
  document.getElementById('settingSocialTiktok').value = settings.socialTiktok;
  document.getElementById('settingSocialKakao').value = settings.socialKakao;
  document.getElementById('settingSocialPhone').value = settings.socialPhone;
}

function saveDiscountSettings() {
  settings.storewideSaleActive = document.getElementById('storeSaleActiveToggle').checked;
  settings.storewideSalePercent = Number(document.getElementById('storeSalePercentInput').value) || 0;
  settings.storewideSaleBannerText = document.getElementById('storeSaleBannerTextInput').value.trim();
  settings.couponCode = document.getElementById('couponCodeSettingInput').value.trim().toUpperCase();
  settings.couponPercent = Number(document.getElementById('couponPercentSettingInput').value) || 0;

  saveLocalSettings();
  updateBannerDisplay();
  renderProducts();
  showCustomToast('Đã lưu cấu hình khuyến mãi & sự kiện!', '🏷️');
}

function saveAllStoreSettings() {
  settings.firebaseUrl = document.getElementById('settingFirebaseUrlInput').value.trim();
  settings.krwBank = document.getElementById('settingKrwBankName').value.trim();
  settings.krwAcc = document.getElementById('settingKrwAccountNum').value.trim();
  settings.krwName = document.getElementById('settingKrwAccountHolder').value.trim();
  settings.vndBank = document.getElementById('settingVndBankName').value.trim();
  settings.vndAcc = document.getElementById('settingVndAccountNum').value.trim();
  settings.vndName = document.getElementById('settingVndAccountHolder').value.trim();
  settings.paypalEmail = document.getElementById('settingPaypalEmail').value.trim();
  settings.paypalName = document.getElementById('settingPaypalHolder').value.trim();
  settings.telegramToken = document.getElementById('settingTelegramToken').value.trim();
  settings.telegramChatId = document.getElementById('settingTelegramChatId').value.trim();
  settings.socialFb = document.getElementById('settingSocialFb').value.trim();
  settings.socialTiktok = document.getElementById('settingSocialTiktok').value.trim();
  settings.socialKakao = document.getElementById('settingSocialKakao').value.trim();
  settings.socialPhone = document.getElementById('settingSocialPhone').value.trim();

  saveLocalSettings();
  updateSupportWidgetLinks();
  showCustomToast('Đã lưu toàn bộ cấu hình hệ thống!', '💾');
}

function loadLocalSettings() {
  const stored = SafeStorage.getItem('minhanh_settings');
  if (stored) {
    try { settings = { ...DEFAULT_SETTINGS, ...JSON.parse(stored) }; } catch (e) {}
  }
  updateBannerDisplay();
}

function saveLocalSettings() {
  SafeStorage.setItem('minhanh_settings', JSON.stringify(settings));
}

function loadLocalOrders() {
  const stored = SafeStorage.getItem('minhanh_orders');
  if (stored) {
    try { orders = JSON.parse(stored); } catch (e) { orders = []; }
  }
}

function updateBannerDisplay() {
  const banner = document.getElementById('storewideSaleBanner');
  const text = document.getElementById('storewideSaleText');
  if (settings.storewideSaleActive) {
    banner.classList.remove('hidden');
    if (text) text.innerText = settings.storewideSaleBannerText || `Ưu đãi giảm ${settings.storewideSalePercent}% toàn bộ cửa hàng!`;
  } else {
    banner.classList.add('hidden');
  }
}

function updateSupportWidgetLinks() {
  const fb = settings.socialFb || "https://facebook.com";
  const tt = settings.socialTiktok || "https://tiktok.com";
  const phone = settings.socialPhone || "010-8888-9999";
  const kakao = settings.socialKakao || "minhanh99";

  const btnFb = document.getElementById('btnWidgetFb');
  const btnTt = document.getElementById('btnWidgetTiktok');
  const btnPh = document.getElementById('btnWidgetPhone');
  const txtKa = document.getElementById('widgetKakaoId');
  const consultFb = document.getElementById('btnDetailConsultFb');

  if (btnFb) btnFb.href = fb;
  if (btnTt) btnTt.href = tt;
  if (btnPh) btnPh.href = `tel:${phone.replace(/[^0-9]/g, '')}`;
  if (txtKa) txtKa.innerText = kakao;
  if (consultFb) consultFb.href = fb;

  const fFb = document.getElementById('footerFbLink');
  const fTt = document.getElementById('footerTiktokLink');
  const fKa = document.getElementById('footerKakaoText');
  const fPh = document.getElementById('footerPhoneText');

  if (fFb) fFb.href = fb;
  if (fTt) fTt.href = tt;
  if (fKa) fKa.innerText = kakao;
  if (fPh) fPh.innerText = phone;
}

function toggleSupportBox() {
  const box = document.getElementById('supportPopupBox');
  box.classList.toggle('hidden');
}

function openSupportWidget() {
  const box = document.getElementById('supportPopupBox');
  box.classList.remove('hidden');
}

function copyKakaoId() {
  const text = settings.socialKakao || 'minhanh99';
  const temp = document.createElement('textarea');
  temp.value = text;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand('copy');
  document.body.removeChild(temp);
  showCustomToast(`Đã sao chép KakaoTalk ID: ${text}`, '📋');
}

function openSizeGuideModal() {
  document.getElementById('sizeGuideModal').classList.remove('hidden');
}

function closeSizeGuideModal() {
  document.getElementById('sizeGuideModal').classList.add('hidden');
}

function showCustomToast(msg, icon = '✨') {
  const box = document.getElementById('toastNotificationBox');
  document.getElementById('toastMessage').innerText = msg;
  document.getElementById('toastIcon').innerText = icon;
  box.classList.remove('translate-y-[-150%]');
  setTimeout(() => {
    box.classList.add('translate-y-[-150%]');
  }, 3000);
}

async function testTelegramConnection() {
  const token = document.getElementById('settingTelegramToken').value.trim();
  const chatId = document.getElementById('settingTelegramChatId').value.trim();

  if (!token || !chatId) {
    showCustomToast('Vui lòng nhập Token và Chat ID trước!', '⚠️');
    return;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: '🔔 TEST KẾT NỐI MINH ANH CLOTHING THÀNH CÔNG!\nWebsite đã liên kết với bot của bạn.'
      })
    });
    if (res.ok) {
      showCustomToast('Tin nhắn kiểm tra đã gửi tới Telegram!', '🚀');
    } else {
      showCustomToast('Gửi thất bại! Hãy kiểm tra Token và bấm /start với bot.', '❌');
    }
  } catch (e) {
    showCustomToast('Không thể kết nối máy chủ Telegram!', '❌');
  }
}

function compressImage(file, maxWidth, quality, callback) {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = function(event) {
    const img = new Image();
    img.src = event.target.result;
    img.onload = function() {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      callback(canvas.toDataURL('image/jpeg', quality));
    };
  };
}

const TRANSLATIONS = {
  vi: {
    topBar: "Hỗ trợ giao hàng toàn Hàn Quốc • Đổi size miễn phí trong 3 ngày",
    cartText: "Giỏ hàng",
    all: "Tất cả",
    ao: "Áo & Hoodie",
    quan: "Quần & Denim",
    set: "Set Thiết Kế"
  },
  ko: {
    topBar: "한국 전지역 무료배송 • 3일 이내 무료 사이즈 교환",
    cartText: "장바구니",
    all: "전체상품",
    ao: "상의 & 후드",
    quan: "바지 & 데님",
    set: "셋업 & 세트"
  },
  en: {
    topBar: "Korea Nationwide Delivery • Free Size Exchange within 3 Days",
    cartText: "Cart",
    all: "All Items",
    ao: "Tops & Hoodies",
    quan: "Pants & Denim",
    set: "Co-ord Sets"
  }
};

function initLanguagePreference() {
  const saved = SafeStorage.getItem('minhanh_lang') || 'vi';
  changeLanguage(saved);
}

function changeLanguage(lang) {
  currentLanguage = lang;
  SafeStorage.setItem('minhanh_lang', lang);

  ['vi', 'ko', 'en'].forEach(l => {
    const btn = document.getElementById(`langBtn-${l}`);
    if (btn) {
      if (l === lang) {
        btn.className = 'px-1 text-[10px] font-bold text-white';
      } else {
        btn.className = 'px-1 text-[10px] text-neutral-400 hover:text-white';
      }
    }
  });

  const t = TRANSLATIONS[lang] || TRANSLATIONS.vi;
  const topBar = document.getElementById('topBarMessage');
  const cartText = document.getElementById('cartBtnText');
  if (topBar) topBar.innerText = t.topBar;
  if (cartText) cartText.innerText = t.cartText;

  const navAll = document.getElementById('nav-ALL');
  const navAo = document.getElementById('nav-Ao');
  const navQuan = document.getElementById('nav-Quan');
  const navSet = document.getElementById('nav-Set');
  if (navAll) navAll.innerText = t.all;
  if (navAo) navAo.innerText = t.ao;
  if (navQuan) navQuan.innerText = t.quan;
  if (navSet) navSet.innerText = t.set;
}
