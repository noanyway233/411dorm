(function () {
    let terminalState = 'NORMAL';
    let snakeInterval;
    let snakeCanvas, snakeCtx, snake, snakeDir, snakeFood, snakeScore;

    function terminalEscape(str) {
        return String(str || '').replace(/[&<>"']/g, m => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        }[m]));
    }

    function getTerminalContext() {
        return window.TerminalContext || {};
    }

    function terminalSetAdmin(flag) {
        const ctx = getTerminalContext();
        if (typeof ctx.setAdmin === 'function') ctx.setAdmin(flag);
    }

    function toggleTerminal() {
        const drawer = document.getElementById('terminalDrawer');
        if (!drawer) return;
        drawer.classList.toggle('open');
        if (drawer.classList.contains('open')) {
            const input = document.getElementById('terminalInput');
            if (input) input.focus();
        }
    }

    function handleTerminalButtonClick() {
        const ctx = getTerminalContext();
        const isAdmin = typeof ctx.getAdmin === 'function' ? ctx.getAdmin() : false;
        if (isAdmin) {
            terminalSetAdmin(false);
        } else {
            toggleTerminal();
        }
    }

    function handleTerminalCommand(event) {
        if (event.key !== 'Enter') return;

        const input = document.getElementById('terminalInput');
        const out = document.getElementById('terminalOutput');
        if (!input || !out) return;

        const cmd = input.value.trim();
        if (!cmd) return;

        out.innerHTML += `<div style="color:#fff;">&gt; ${terminalEscape(cmd)}</div>`;

        if (terminalState === 'WAIT_PASSWORD') {
            if (cmd === '2013723Qaz') {
                out.innerHTML += `<div style="color:#00ff00;">[成功] 密码正确，管理员权限已激活。</div>`;
                terminalSetAdmin(true);
            } else {
                out.innerHTML += `<div style="color:#ff4444;">[错误] 密码错误，操作已取消。</div>`;
            }
            terminalState = 'NORMAL';
            input.value = '';
            out.scrollTop = out.scrollHeight;
            return;
        }

        if (cmd === 'help') {
            out.innerHTML += `
                <div style="color:#00ffff; margin-top:8px;">=== 指令列表 ===</div>
                <div><span style="color:#00ff00;">help</span> : 查看此帮助菜单</div>
                <div><span style="color:#00ff00;">Admin</span> : 进入管理员验证</div>
                <div><span style="color:#00ff00;">web_game1</span> : 启动合成2048</div>
                <div><span style="color:#00ff00;">web_game2</span> : 启动极简贪吃蛇</div>
                <div><span style="color:#00ff00;">web_MC</span> : 启动本地 OpusMC 网页版</div>
                <div><span style="color:#00ff00;">matrix</span> : 触发代码雨特效</div>
                <div><span style="color:#00ff00;">theme dark/light</span> : 切换深/浅色模式</div>
                <div><span style="color:#00ff00;">whoami</span> : 查看当前身份信息</div>
                <div><span style="color:#00ff00;">date</span> : 查看当前时间</div>
                <div><span style="color:#00ff00;">logout</span> : 退出管理员模式</div>
                <div><span style="color:#00ff00;">clear</span> : 清空终端屏幕</div>
            `;
        } else if (cmd === 'Admin') {
            terminalState = 'WAIT_PASSWORD';
            out.innerHTML += `<div style="color:#ffaa00;">[系统] 请输入管理员密码：</div>`;
        } else if (cmd === 'logout') {
            terminalSetAdmin(false);
            out.innerHTML += `<div style="color:#ffaa00;">[系统] 已退出管理员模式。</div>`;
        } else if (cmd === 'web_game1') {
            out.innerHTML += `<div style="color:#00ff00;">[启动] 正在打开合成 2048...</div>`;
            open2048Game();
            toggleTerminal();
        } else if (cmd === 'web_game2') {
            out.innerHTML += `<div style="color:#00ff00;">[启动] 正在打开贪吃蛇...</div>`;
            openSnakeGame();
            toggleTerminal();
        } else if (cmd === 'web_MC') {
            out.innerHTML += `<div style="color:#00ff00;">[启动] 正在加载本地 OpusMC...</div>`;
            openMCGame();
            toggleTerminal();
        } else if (cmd === 'matrix') {
            out.innerHTML += `<div style="color:#00ff00;">[特效] Wake up, Neo...</div>`;
            toggleTerminal();
            triggerMatrixEffect();
        } else if (cmd === 'date') {
            out.innerHTML += `<div style="color:#00ff00;">当前时间: ${new Date().toLocaleString()}</div>`;
        } else if (cmd === 'whoami') {
            const isAdmin = typeof getTerminalContext().getAdmin === 'function' ? getTerminalContext().getAdmin() : false;
            const deviceId = localStorage.getItem('dorm_device_id') || '';
            const role = isAdmin ? '管理员 (Admin)' : '普通访客 (Guest)';
            const dev = deviceId.substring(0, 8) + '...';
            out.innerHTML += `<div style="color:#00ff00;">角色: ${role}<br>设备ID: ${dev}</div>`;
        } else if (cmd === 'theme dark') {
            document.body.classList.add('dark-mode');
            localStorage.setItem('dorm_theme', 'dark');
            out.innerHTML += `<div style="color:#00ff00;">[系统] 已切换至夜间模式。</div>`;
        } else if (cmd === 'theme light') {
            document.body.classList.remove('dark-mode');
            localStorage.setItem('dorm_theme', 'light');
            out.innerHTML += `<div style="color:#00ff00;">[系统] 已恢复日间模式。</div>`;
        } else if (cmd === 'clear') {
            out.innerHTML = '';
        } else {
            out.innerHTML += `<div style="color:#ff4444;">[错误] 未知指令，输入 'help' 查看所有命令。</div>`;
        }

        input.value = '';
        out.scrollTop = out.scrollHeight;
    }

    function triggerMatrixEffect() {
        const canvas = document.createElement('canvas');
        canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:99999;opacity:0.8;';
        document.body.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*';
        const fontSize = 16;
        const columns = canvas.width / fontSize;
        const drops = Array(Math.floor(columns)).fill(1);

        const interval = setInterval(() => {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#0F0';
            ctx.font = fontSize + 'px monospace';

            for (let i = 0; i < drops.length; i++) {
                const text = letters[Math.floor(Math.random() * letters.length)];
                ctx.fillText(text, i * fontSize, drops[i] * fontSize);
                if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
                drops[i]++;
            }
        }, 33);

        setTimeout(() => {
            clearInterval(interval);
            canvas.remove();
        }, 5000);
    }

    function closeGame() {
        const gameContainer = document.getElementById('gameContainer');
        const gameBody = document.getElementById('gameBody');
        if (gameContainer) gameContainer.classList.remove('open');
        if (gameBody) gameBody.innerHTML = '';
    }

    let b2048 = [];
    let s2048 = 0;
    let isGameOver = false;

    function init2048() {
        b2048 = Array(4).fill(null).map(() => Array(4).fill(0));
        s2048 = 0;
        isGameOver = false;
        addRandomTile2048();
        addRandomTile2048();
        render2048();
    }

    function addRandomTile2048() {
        const empty = [];
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                if (b2048[r][c] === 0) empty.push({ r, c });
            }
        }
        if (empty.length > 0) {
            const { r, c } = empty[Math.floor(Math.random() * empty.length)];
            b2048[r][c] = Math.random() < 0.9 ? 2 : 4;
        }
    }

    function render2048() {
        const boardEl = document.getElementById('game2048-board');
        if (!boardEl) return;
        boardEl.innerHTML = '';

        const colors = {
            0:'#cdc1b4', 2:'#eee4da', 4:'#ede0c8', 8:'#f2b179', 16:'#f59563',
            32:'#f67c5f', 64:'#f65e3b', 128:'#edcf72', 256:'#edcc61',
            512:'#edc850', 1024:'#edc53f', 2048:'#edc22e'
        };
        const textColors = { 2:'#776e65', 4:'#776e65' };

        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                const val = b2048[r][c];
                const cell = document.createElement('div');
                cell.style.cssText = `background:${colors[val] || '#3c3a32'}; color:${textColors[val] || '#f9f6f2'}; font-size:${val >= 1024 ? '20px' : '28px'};`;
                cell.textContent = val === 0 ? '' : val;
                boardEl.appendChild(cell);
            }
        }
        const scoreEl = document.getElementById('score2048');
        if (scoreEl) scoreEl.textContent = s2048;
    }

    function rotateRight2048(matrix) {
        const res = Array(4).fill(null).map(() => Array(4).fill(0));
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 4; c++) {
                res[c][3 - r] = matrix[r][c];
            }
        }
        return res;
    }

    function move2048(dir) {
        if (isGameOver) return;
        const oldBoard = JSON.parse(JSON.stringify(b2048));
        const rotations = { left: 0, up: 1, right: 2, down: 3 };

        for (let i = 0; i < rotations[dir]; i++) b2048 = rotateRight2048(b2048);

        for (let r = 0; r < 4; r++) {
            let row = b2048[r].filter(v => v !== 0);
            for (let i = 0; i < row.length - 1; i++) {
                if (row[i] === row[i + 1]) {
                    row[i] *= 2;
                    s2048 += row[i];
                    row.splice(i + 1, 1);
                }
            }
            while (row.length < 4) row.push(0);
            b2048[r] = row;
        }

        for (let i = 0; i < (4 - rotations[dir]) % 4; i++) b2048 = rotateRight2048(b2048);

        if (JSON.stringify(b2048) !== JSON.stringify(oldBoard)) {
            addRandomTile2048();
            render2048();
        }
    }

    function open2048Game() {
        const gameContainer = document.getElementById('gameContainer');
        const gameTitle = document.getElementById('gameTitle');
        const gameBody = document.getElementById('gameBody');
        if (!gameContainer || !gameBody) return;

        gameContainer.classList.add('open');
        if (gameTitle) gameTitle.textContent = '合成 2048';

        gameBody.innerHTML = `
            <div id="game2048-board"></div>
            <div style="margin-top:20px; display:flex; gap:20px; align-items:center;">
                <button onclick="init2048()" style="padding:10px 20px; border-radius:8px; border:none; background:#8f7a66; color:#fff; cursor:pointer; font-weight:bold;">重新开始</button>
                <span style="font-size:18px; font-weight:bold; color:#776e65;">分数: <span id="score2048">0</span></span>
            </div>
        `;
        init2048();
    }

    function initSnakeGame() {
        if (snakeInterval) clearInterval(snakeInterval);
        snakeCanvas = document.getElementById('snakeCanvas');
        if (!snakeCanvas) return;
        snakeCtx = snakeCanvas.getContext('2d');

        snake = [{ x: 10, y: 10 }];
        snakeDir = 'RIGHT';
        snakeScore = 0;

        const scoreEl = document.getElementById('snakeScore');
        if (scoreEl) scoreEl.textContent = snakeScore;

        generateSnakeFood();
        snakeInterval = setInterval(updateSnake, 150);
    }

    function generateSnakeFood() {
        snakeFood = {
            x: Math.floor(Math.random() * 15),
            y: Math.floor(Math.random() * 15)
        };
        if (snake.some(s => s.x === snakeFood.x && s.y === snakeFood.y)) generateSnakeFood();
    }

    function updateSnake() {
        if (!snakeCtx) return;

        const head = { ...snake[0] };
        if (snakeDir === 'UP') head.y--;
        if (snakeDir === 'DOWN') head.y++;
        if (snakeDir === 'LEFT') head.x--;
        if (snakeDir === 'RIGHT') head.x++;

        if (head.x < 0 || head.x >= 15 || head.y < 0 || head.y >= 15 ||
            snake.some(s => s.x === head.x && s.y === head.y)) {
            clearInterval(snakeInterval);
            snakeCtx.fillStyle = 'rgba(0,0,0,0.7)';
            snakeCtx.fillRect(0, 0, 300, 300);
            snakeCtx.fillStyle = '#ff4444';
            snakeCtx.font = '24px sans-serif';
            snakeCtx.textAlign = 'center';
            snakeCtx.fillText('游戏结束', 150, 150);
            return;
        }

        snake.unshift(head);

        if (head.x === snakeFood.x && head.y === snakeFood.y) {
            snakeScore += 10;
            const scoreEl = document.getElementById('snakeScore');
            if (scoreEl) scoreEl.textContent = snakeScore;
            generateSnakeFood();
        } else {
            snake.pop();
        }

        snakeCtx.fillStyle = '#111';
        snakeCtx.fillRect(0, 0, 300, 300);
        snakeCtx.fillStyle = '#ff4444';
        snakeCtx.fillRect(snakeFood.x * 20, snakeFood.y * 20, 18, 18);
        snakeCtx.fillStyle = '#00ff00';
        snake.forEach(s => snakeCtx.fillRect(s.x * 20, s.y * 20, 18, 18));
    }

    function openSnakeGame() {
        const gameContainer = document.getElementById('gameContainer');
        const gameTitle = document.getElementById('gameTitle');
        const gameBody = document.getElementById('gameBody');
        if (!gameContainer || !gameBody) return;

        gameContainer.classList.add('open');
        if (gameTitle) gameTitle.textContent = '极简贪吃蛇';

        gameBody.innerHTML = `
            <canvas id="snakeCanvas" width="300" height="300" style="background:#111; border-radius:12px; touch-action:none;"></canvas>
            <div style="margin-top:15px; display:flex; justify-content:space-between; width:100%; max-width:300px; font-weight:bold;">
                <span>分数: <span id="snakeScore">0</span></span>
                <button onclick="initSnakeGame()" style="padding:5px 15px; border-radius:8px; border:none; background:#333; color:#fff; cursor:pointer;">重新开始</button>
            </div>
            <div style="margin-top:10px; color:#888; font-size:12px;">使用方向键或滑动屏幕控制</div>
        `;
        initSnakeGame();
    }

    function openMCGame() {
        const gameContainer = document.getElementById('gameContainer');
        const gameTitle = document.getElementById('gameTitle');
        const gameBody = document.getElementById('gameBody');
        if (!gameContainer || !gameBody) return;

        gameContainer.classList.add('open');
        if (gameTitle) gameTitle.textContent = 'OpusMC 网页版';
        gameBody.innerHTML = `<iframe src="web_mc/game/index.html" style="width:100%; height:500px; border:none; border-radius:8px;" allowfullscreen></iframe>`;
    }

    document.addEventListener('keydown', (e) => {
        const gameContainer = document.getElementById('gameContainer');
        const gameTitle = document.getElementById('gameTitle');
        if (!gameContainer || !gameContainer.classList.contains('open') || !gameTitle) return;

        const title = gameTitle.textContent;
        if (title === '合成 2048') {
            if (e.key === 'ArrowUp') { e.preventDefault(); move2048('up'); }
            if (e.key === 'ArrowDown') { e.preventDefault(); move2048('down'); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); move2048('left'); }
            if (e.key === 'ArrowRight') { e.preventDefault(); move2048('right'); }
        } else if (title === '极简贪吃蛇') {
            if (e.key === 'ArrowUp' && snakeDir !== 'DOWN') snakeDir = 'UP';
            if (e.key === 'ArrowDown' && snakeDir !== 'UP') snakeDir = 'DOWN';
            if (e.key === 'ArrowLeft' && snakeDir !== 'RIGHT') snakeDir = 'LEFT';
            if (e.key === 'ArrowRight' && snakeDir !== 'LEFT') snakeDir = 'RIGHT';
        }
    });

    let touchX = 0, touchY = 0;

    document.addEventListener('touchstart', (e) => {
        const gameContainer = document.getElementById('gameContainer');
        if (!gameContainer || !gameContainer.classList.contains('open')) return;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
    });

    document.addEventListener('touchend', (e) => {
        const gameContainer = document.getElementById('gameContainer');
        const gameTitle = document.getElementById('gameTitle');
        if (!gameContainer || !gameContainer.classList.contains('open') || !gameTitle) return;

        const dx = e.changedTouches[0].clientX - touchX;
        const dy = e.changedTouches[0].clientY - touchY;
        const title = gameTitle.textContent;

        if (title === '合成 2048') {
            if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
                if (Math.abs(dx) > Math.abs(dy)) {
                    if (dx > 0) move2048('right'); else move2048('left');
                } else {
                    if (dy > 0) move2048('down'); else move2048('up');
                }
            }
        } else if (title === '极简贪吃蛇') {
            if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
                if (Math.abs(dx) > Math.abs(dy)) {
                    if (dx > 0 && snakeDir !== 'LEFT') snakeDir = 'RIGHT';
                    else if (dx < 0 && snakeDir !== 'RIGHT') snakeDir = 'LEFT';
                } else {
                    if (dy > 0 && snakeDir !== 'UP') snakeDir = 'DOWN';
                    else if (dy < 0 && snakeDir !== 'DOWN') snakeDir = 'UP';
                }
            }
        }
    });

    window.toggleTerminal = toggleTerminal;
    window.handleTerminalButtonClick = handleTerminalButtonClick;
    window.handleTerminalCommand = handleTerminalCommand;
    window.init2048 = init2048;
    window.initSnakeGame = initSnakeGame;
    window.closeGame = closeGame;
    window.triggerMatrixEffect = triggerMatrixEffect;
})();