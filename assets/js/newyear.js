(function () {
    const lines = [
        '2026 的最后一页,就这么翻过去了',
        '有些话还没来得及说,有些人已经走远',
        '旧年不送,新年不迎,只是站在时间的渡口,看它俩交接',
        '这一年,我们都有没能抵达的地方',
        '但那些遗憾,也会在某个夜里,轻轻亮一下'
    ];

    const linesEl = document.getElementById('nyLines');
    const particlesEl = document.getElementById('nyParticles');

    if (particlesEl) {
        const count = window.innerWidth < 640 ? 22 : 42;
        for (let i = 0; i < count; i++) {
            const span = document.createElement('span');
            span.style.left = Math.random() * 100 + '%';
            span.style.top = Math.random() * 100 + '%';
            span.style.animationDuration = (8 + Math.random() * 14) + 's';
            span.style.animationDelay = (Math.random() * 8) + 's';
            span.style.opacity = 0.15 + Math.random() * 0.45;
            particlesEl.appendChild(span);
        }
    }

    if (linesEl) {
        linesEl.innerHTML = '';
        lines.forEach((text, index) => {
            const p = document.createElement('p');
            p.className = 'ny-line';
            p.textContent = text;
            p.style.animationDelay = `${1.8 + index * 0.9}s`;
            linesEl.appendChild(p);

            setTimeout(() => {
                p.classList.add('active');
            }, (1800 + index * 900 + 600));
        });
    }

    window.enterSite = function () {
        try {
            localStorage.setItem('newyear2027_shown', '1');
        } catch (e) {}
        window.location.href = 'index.html';
    };
})();
