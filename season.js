document.addEventListener("DOMContentLoaded", function () {
    const oy = new Date().getMonth() + 1;
    const banner = document.querySelector(".hero-banner");
    const sarlavha = banner ? banner.querySelector("h1") : null;
    let belgilar = [], rang = "", tabrik = "";

    if (oy === 12 || oy === 1 || oy === 2) {
        belgilar = ["❄️", "❅", "🎄", "✨"];
        rang = "linear-gradient(120deg, #1e3c72, #2a5298)";
        tabrik = "❄️ Qishki issiq chegirmalar va Yangi yil dasturxoni uchun sara salatlar!";
    } else if (oy === 3 || oy === 4 || oy === 5) {
        belgilar = ["🌸", "🌷", "🌿", "🦋"];
        rang = "linear-gradient(120deg, #11998e, #38ef7d)";
        tabrik = "🌸 Bahoriy yangi ko'katlardan tayyorlangan vitaminli salatlar!";
    } else if (oy === 6 || oy === 7 || oy === 8) {
        belgilar = ["☀️", "🍋", "🍉", "🌿"];
        rang = "linear-gradient(120deg, #f7971e, #ffd200)";
        tabrik = "☀️ Yozgi issiq kunlar uchun muzdek va yengil salatlar!";
    } else {
        belgilar = ["🍂", "🍁", "🌾", "🎃"];
        rang = "linear-gradient(120deg, #d38312, #a83279)";
        tabrik = "🍁 Kuzgi mo'l-ko'l hosil va tabiiy sabzavotlardan mazali salatlar!";
    }

    if (banner) {
        banner.style.background = rang;
        if (sarlavha) sarlavha.innerHTML = tabrik;
    }

    const konteyner = document.createElement("div");
    konteyner.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:9999; overflow:hidden;";
    document.body.appendChild(konteyner);

    setInterval(function () {
        const el = document.createElement("div");
        el.innerText = belgilar[Math.floor(Math.random() * belgilar.length)];
        el.style.cssText = `position:absolute; left:${Math.random() * 100}vw; top:-30px; font-size:${Math.random() * 14 + 14}px; opacity:${Math.random() * 0.6 + 0.4}; transition:transform 7s linear, top 7s linear;`;
        konteyner.appendChild(el);
        setTimeout(() => { el.style.top = "105vh"; el.style.transform = `translateX(${Math.random() * 60 - 30}px) rotate(360deg)`; }, 50);
        setTimeout(() => el.remove(), 7100);
    }, 700);
});
