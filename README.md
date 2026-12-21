# Mazza Market

Sayt Node.js serveri orqali ishlaydi. Ro‘yxatdan o‘tgan Google foydalanuvchilari uchun `/app` ochiladi; `/index.html` fayli to‘g‘ridan-to‘g‘ri serverdan berilmaydi.

## Ishga tushirish

1. Node.js 20 yoki yangiroq versiyasini o‘rnating.
2. `npm start` buyrug‘ini ishga tushiring.
3. Brauzerda `http://localhost:3000` manzilini oching.

VS Code Live Server (`127.0.0.1:5500`) orqali ochmang: u Node.js API va Google sessiyasini ishlatmaydi. Saytni `server.js` xizmat qiladigan `http://localhost:3000` orqali oching.

GitHub Pages faqat statik fayllarni taqdim etadi; u `server.js` yoki `/api/*` endpointlarini ishga tushirmaydi. Shu sababli kirish, izohlar va buyurtmalar GitHub Pages’da ishlamaydi. Bu funksiyalar uchun Node.js serverini qo‘llaydigan hostingdan foydalaning.

Server hozir siz bergan Google Client ID’dan foydalanadi. Boshqa ID kerak bo‘lsa, `GOOGLE_CLIENT_ID` muhit o‘zgaruvchisini belgilang.

Google Cloud Console’dagi OAuth 2.0 Client ID sozlamalarida ishlatiladigan manzillarni **Authorized JavaScript origins** qismiga qo‘shing (mahalliy sinov uchun `http://localhost:3000`, joylashtirilgan sayt uchun esa uning HTTPS domeni).

Foydalanuvchilar serverdagi `data/users.json` faylida saqlanadi. Server faqat ruxsat berilgan statik fayllarni taqdim etadi, shu sababli ma’lumotlar fayli web orqali ochilmaydi. Ishlab chiqarish muhitida HTTPS ishlating va foydalanuvchilar faylini muntazam zaxiralang.

Izohlar `data/comments.json`, buyurtmalar esa `data/orders.json` faylida saqlanadi. Faqat `abdusalomovxudoyberdi3@gmail.com` Google hisobiga admin navigatsiyasi va o‘chirish amallari ochiladi.
