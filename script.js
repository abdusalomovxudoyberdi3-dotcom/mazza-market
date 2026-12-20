let adminRuxsat = false;
let adminEmail = '';

window.onload = function () {
    salatlarniChiqarish();
    foydalanuvchiMalumotlariniChiqarish();
};

async function foydalanuvchiMalumotlariniChiqarish() {
    try {
        let response = await fetch('/api/me');
        if (response.status === 401) {
            window.location.replace('/');
            return;
        }
        if (!response.ok) throw new Error('Foydalanuvchi ma’lumotini olish muvaffaqiyatsiz tugadi.');

        let user = await response.json();
        document.getElementById('user-name').textContent = user.name;
        adminRuxsat = user.isAdmin === true;
        adminEmail = user.email || '';
        document.getElementById('admin-nav').hidden = !adminRuxsat;
        izohlarniChiqarish();
        xabarlarniChiqarish();
        if (document.getElementById('izohIsm')) document.getElementById('izohIsm').value = user.name;
        if (document.getElementById('mijozIsmi')) document.getElementById('mijozIsmi').value = user.name;
    } catch (error) {
        document.getElementById('user-name').textContent = error.message;
    }
}

async function foydalanuvchiChiqish() {
    try {
        let response = await fetch('/api/logout', { method: 'POST' });
        if (!response.ok) throw new Error('Hisobdan chiqishda xatolik yuz berdi.');
        window.location.replace('/');
    } catch (error) {
        alert(error.message);
    }
}

// HEADER TUGMALARI BOSILGANDA ALOHIDA SAHIFA OCHISH
function bolimOchish(bolimId, tugma) {
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
    let kerakliBolim = document.getElementById(bolimId);
    if (kerakliBolim) {
        kerakliBolim.classList.add('active');
    }

    if (tugma) {
        document.querySelectorAll('.menu-btn').forEach(btn => btn.classList.remove('active'));
        tugma.classList.add('active');
    }
}

// HTMLDAGI SALATLARGA TEGMAYDI, FAQAT ADMIN QO'SHGAN YANGILARINI QO'SHADI
function salatlarniChiqarish() {
    let salatlar = JSON.parse(localStorage.getItem('mazza_yangi_salatlar')) || [];
    let joy = document.getElementById('mahsulotlarRoyxati');
    if (!joy) return;

    document.querySelectorAll('.js-added').forEach(el => el.remove());

    salatlar.forEach((item, index) => {
        let ochirishTugmasi = adminRuxsat 
            ? `<button class="delete-btn" onclick="salatOchirish(${index})">🗑 O'chirish</button>` 
            : "";

        joy.innerHTML += `
            <div class="product-card js-added">
                <img src="${item.rasm}" alt="${item.nomi}">
                <div class="card-body">
                    <h3>${item.nomi}</h3>
                    <p>${item.tavsif}</p>
                    <div class="price">${item.narxi}</div>
                    <button class="action-btn bg-yashil" onclick="buyurtmagaOtish('${item.nomi}')">Buyurtma berish</button>
                    ${ochirishTugmasi}
                </div>
            </div>
        `;
    });
}

// BUYURTMA TUGMASI BOSILGANDA ALOQA BO'LIMIGA O'TISH
function buyurtmagaOtish(salatNomi) {
    let xabarJoyi = document.getElementById('mijozXabar');
    if (xabarJoyi) {
        xabarJoyi.value = "Buyurtma: " + salatNomi + " — ";
    }
    let aloqaTugma = document.querySelector('.m-pushti');
    bolimOchish('aloqa', aloqaTugma);
}

// ADMIN PANEL ORQALI YANGI SALAT QO'SHISH
function mahsulotQoshish() {
    let nomi = document.getElementById('yangiNomi').value.trim();
    let narxi = document.getElementById('yangiNarxi').value.trim();
    let rasm = document.getElementById('yangiRasm').value.trim() || "rasim1.jpg";
    let tavsif = document.getElementById('yangiTavsif').value.trim();

    if (!nomi || !narxi) {
        alert("Salat nomi va narxini kiriting!");
        return;
    }

    let salatlar = JSON.parse(localStorage.getItem('mazza_yangi_salatlar')) || [];
    salatlar.unshift({ nomi, narxi, rasm, tavsif });
    localStorage.setItem('mazza_yangi_salatlar', JSON.stringify(salatlar));

    document.getElementById('yangiNomi').value = "";
    document.getElementById('yangiNarxi').value = "";
    document.getElementById('yangiRasm').value = "";
    document.getElementById('yangiTavsif').value = "";

    alert("Yangi salat saytga qo'shildi!");
    salatlarniChiqarish();
}

// SALATNI O'CHIRISH (FAQAT ADMIN UCHUN)
function salatOchirish(index) {
    let salatlar = JSON.parse(localStorage.getItem('mazza_yangi_salatlar')) || [];
    salatlar.splice(index, 1);
    localStorage.setItem('mazza_yangi_salatlar', JSON.stringify(salatlar));
    salatlarniChiqarish();
}

function matnniXafsizChiqish(qiymat) {
    let element = document.createElement('span');
    element.textContent = String(qiymat);
    return element.innerHTML;
}

// IZOH QO'SHISH
async function izohQoshish() {
    let ism = document.getElementById('izohIsm').value.trim();
    let matn = document.getElementById('izohMatn').value.trim();

    if (!ism || !matn) {
        alert("Ismingiz va izohingizni yozing!");
        return;
    }

    try {
        let response = await fetch('/api/comments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ism, matn })
        });
        let data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Izohni saqlab bo‘lmadi.');
        document.getElementById('izohMatn').value = "";
        await izohlarniChiqarish();
    } catch (error) {
        alert(error.message);
    }
}

async function izohlarniChiqarish() {
    let royxat = document.getElementById('izohlarRoyxati');
    if (!royxat) return;
    try {
        let response = await fetch('/api/comments');
        if (!response.ok) throw new Error('Izohlarni yuklab bo‘lmadi.');
        let izohlar = await response.json();
        royxat.innerHTML = "";
        izohlar.forEach(item => {
            let ochirish = adminRuxsat
                ? `<button class="delete-btn" onclick="izohniOchirish(${item.id})">🗑 O'chirish</button>`
                : "";
            royxat.innerHTML += `<div class="item-card"><strong>${matnniXafsizChiqish(item.ism)}:</strong><p style="margin-top:4px;">${matnniXafsizChiqish(item.matn)}</p>${ochirish}</div>`;
        });
    } catch (error) {
        royxat.textContent = error.message;
    }
}

async function izohniOchirish(id) {
    if (!adminRuxsat) return;
    if (!confirm("Bu izohni o'chirishni xohlaysizmi?")) return;
    let response = await fetch('/api/admin/comments/' + id, { method: 'DELETE' });
    let data = await response.json();
    if (!response.ok) {
        alert(data.error || 'Izohni o‘chirib bo‘lmadi.');
        return;
    }
    await izohlarniChiqarish();
}

// XABAR / BUYURTMA YUBORISH
async function xabarYuborish() {
    let ism = document.getElementById('mijozIsmi').value.trim();
    let tel = document.getElementById('mijozTel').value.trim();
    let xabar = document.getElementById('mijozXabar').value.trim();

    if (!ism || !tel) {
        alert("Ismingiz va telefon raqamingizni kiriting!");
        return;
    }

    try {
        let response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ism, tel, xabar })
        });
        let data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Buyurtmani saqlab bo‘lmadi.');
        alert("Buyurtmangiz qabul qilindi! Tez orada aloqaga chiqamiz.");
        document.getElementById('mijozTel').value = "";
        document.getElementById('mijozXabar').value = "";
        await xabarlarniChiqarish();
    } catch (error) {
        alert(error.message);
    }
}

async function xabarlarniChiqarish() {
    if (!adminRuxsat) return;
    let joy = document.getElementById('kelganXabarlar');
    if (!joy) return;
    try {
        let response = await fetch('/api/admin/orders');
        if (!response.ok) throw new Error('Buyurtmalarni yuklab bo‘lmadi.');
        let xabarlar = await response.json();
        if (xabarlar.length === 0) {
            joy.innerHTML = "Hozircha buyurtmalar yo'q.";
            return;
        }
        joy.innerHTML = "";
        xabarlar.forEach(item => {
            joy.innerHTML += `
                <div class="item-card" style="border-left-color: #7000ff;">
                    <strong>${matnniXafsizChiqish(item.ism)}</strong> — ${matnniXafsizChiqish(item.tel)} <br>
                    <small style="color:#666;">${matnniXafsizChiqish(item.vaqt)}</small>
                    <p style="margin-top:6px;">${matnniXafsizChiqish(item.xabar)}</p>
                    <button class="delete-btn" onclick="xabarniOchirish(${item.id})">🗑 O'chirish</button>
                </div>`;
        });
    } catch (error) {
        joy.textContent = error.message;
    }
}

async function xabarniOchirish(id) {
    if (!adminRuxsat) return;
    if (!confirm("Bu buyurtmani o'chirishni xohlaysizmi?")) return;
    let response = await fetch('/api/admin/orders/' + id, { method: 'DELETE' });
    let data = await response.json();
    if (!response.ok) {
        alert(data.error || 'Buyurtmani o‘chirib bo‘lmadi.');
        return;
    }
    await xabarlarniChiqarish();
}

function adminOchish() {
    if (!adminRuxsat) return;
    salatlarniChiqarish();
    xabarlarniChiqarish();
    let adminTugma = document.getElementById('admin-nav');
    bolimOchish('admin', adminTugma);
}
