// FASLLARGA QARAB AVTOMATIK DIZAYN VA EFFEKTLAR
document.addEventListener("DOMContentLoaded", function () {
    const oy = new Date().getMonth() + 1; // 1 dan 12 gacha oylar
    const banner = document.querySelector(".hero-banner");
    const sarlavha = banner ? banner.querySelector("h1") : null;

    let fasl = "";
    let belgilar = [];
    let rang = "";
    let tabrik = "";

    // 1. QISH (Dekabr, Yanvar, Fevral)
    if (oy === 12 || oy === 1 || oy === 2) {
        fasl = "qish";
        belgilar = ["❄️", "❅", "🎄", "✨"];
        rang = "linear-gradient(120deg, #1e3c72, #2a5298)";
        tabrik = "❄️ Qishki issiq chegirmalar va Yangi yil dasturxoni uchun sara salatlar!";
    } 
    // 2. BAHOR (Mart, Aprel, May)
    else if (oy === 3 || oy === 4 || oy === 5) {
        fasl = "bahor";
        belgilar = ["🌸", "🌷", "🌿", "🦋"];
        rang = "linear-gradient(120deg, #11998e, #38ef7d)";
        tabrik = "🌸 Bahoriy yangi ko'katlardan tayyorlangan vitaminli salatlar!";
    } 
    // 3. YOZ (Iyun, Iyul, Avgust)
    else if (oy === 6 || oy === 7 || oy === 8) {
        fasl = "yoz";
        belgilar = ["☀️", "🍋", "🍉", "🌿"];
        rang = "linear-gradient(120deg, #f7971e, #ffd200)";
        tabrik = "☀️ Yozgi issiq kunlar uchun muzdek va yengil salatlar!";
    } 
    // 4. KUZ (Sentabr, Oktabr, Noyabr)
    else {
        fasl = "kuz";
        belgilar = ["🍂", "🍁", "🌾", "🎃"];
        rang = "linear-gradient(120deg, #d38312, #a83279)";
        tabrik = "🍁 Kuzgi mo'l-ko'l hosil va tabiiy sabzavotlardan mazali salatlar!";
    }

    // Banner rangini va matnini faslga moslash
    if (banner) {
        banner.style.background = rang;
        if (sarlavha) {
            sarlavha.innerHTML = tabrik;
        }
    }

    // Ekranda yengil uchib turuvchi fasl elementlarini yaratish (saytni qotirmaydi)
    const konteyner = document.createElement("div");
    konteyner.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:9999; overflow:hidden;";
    document.body.appendChild(konteyner);

    function elementYaratish() {
        const el = document.createElement("div");
        el.innerText = belgilar[Math.floor(Math.random() * belgilar.length)];
        el.style.position = "absolute";
        el.style.left = Math.random() * 100 + "vw";
        el.style.top = "-30px";
        el.style.fontSize = (Math.random() * 14 + 14) + "px";
        el.style.opacity = Math.random() * 0.6 + 0.4;
        el.style.transition = "transform 7s linear, top 7s linear";
        konteyner.appendChild(el);

        setTimeout(() => {
            el.style.top = "105vh";
            el.style.transform = `translateX(${Math.random() * 60 - 30}px) rotate(${Math.random() * 360}deg)`;
        }, 50);

        setTimeout(() => {
            el.remove();
        }, 7100);
    }

    // Har 700 millisekundda 1 ta element tushadi (telefonni qizdirmaydi)
    setInterval(elementYaratish, 700);
});
