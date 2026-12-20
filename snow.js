(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999';
    document.body.appendChild(canvas);

    const context = canvas.getContext('2d');
    if (!context) return;

    let width = 0;
    let height = 0;
    let flakes = [];

    function resize() {
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * pixelRatio);
        canvas.height = Math.floor(height * pixelRatio);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        const wanted = Math.min(160, Math.max(55, Math.floor(width * height / 12000)));
        if (flakes.length > wanted) flakes.length = wanted;
        while (flakes.length < wanted) flakes.push(makeFlake(true));
    }

    function makeFlake(anywhere) {
        return {
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : -20,
            radius: Math.random() * 2.8 + 1,
            speed: Math.random() * 1.25 + 0.35,
            drift: (Math.random() - 0.5) * 0.55,
            opacity: Math.random() * 0.55 + 0.35
        };
    }

    function draw() {
        context.clearRect(0, 0, width, height);
        for (const flake of flakes) {
            context.beginPath();
            context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            context.fillStyle = 'rgba(255,255,255,' + flake.opacity + ')';
            context.shadowColor = 'rgba(0,80,160,0.35)';
            context.shadowBlur = 3;
            context.fill();

            flake.y += flake.speed;
            flake.x += flake.drift + Math.sin(flake.y * 0.012) * 0.12;
            if (flake.y > height + 10 || flake.x < -15 || flake.x > width + 15) {
                Object.assign(flake, makeFlake(false));
            }
        }
        requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    resize();
    draw();
})();
