const SUPABASE_URL = 'https://hihtkjadjgtljjmdkouw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhpaHRramFkamd0bGpqbWRrb3V3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2OTAxOTAsImV4cCI6MjExMDI2NjE5MH0.WqBgiY2aDQqmKEknRaKSsPFu0kk27-KmmEBkX_91Ec0';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let deviceId = localStorage.getItem('dorm_device_id');
if (!deviceId) {
    deviceId = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString();
    localStorage.setItem('dorm_device_id', deviceId);
}

let likedMessages = JSON.parse(localStorage.getItem('dorm_liked_messages')) || [];
let isAdminMode = false;
let allMessagesCache = []; 
let editingMsgId = null; 

const messageList = document.getElementById('messageList');
const messageInput = document.getElementById('messageInput');
const imageInput = document.getElementById('imageInput');
const submitBtn = document.getElementById('submitBtn');
const statusSpan = document.getElementById('status');
const replyHint = document.getElementById('replyHint');
const replyText = document.getElementById('replyText');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const adminModal = document.getElementById('adminModal');
const adminPasswordInput = document.getElementById('adminPasswordInput');
const adminModeBtn = document.getElementById('adminModeBtn');
const emojiPicker = document.getElementById('emojiPicker');
const editModal = document.getElementById('editModal');
const editEmojiPicker = document.getElementById('editEmojiPicker');
const editContentInput = document.getElementById('editContentInput');
const editContentContainer = document.getElementById('editContentContainer');

let currentReplyId = null;

const emojiList = [
    "Alien.png", "Angry face with horns.gif", "Angry face.png", "Anxious face with sweat.png", "Beaming face with smiling eyes.png", 
    "Clown face.png", "Cold face.png", "Disappointed face.png", "Dotted line face.png", "Drooling face.png", 
    "Exploding head.png", "Expressionless face.png", "Face blowing a kiss.png", "Face exhaling.png", "Face holding back tears.png", 
    "Face in clouds.png", "Face savoring food.png", "Face screaming in fear.png", "Face vomiting.png", "Face with crossed-out eyes.png", 
    "Face with hand over mouth.png", "Face with head-bandage.png", "Face with medical mask.png", "Face with monocle.png", 
    "Face with open eyes and hand over mouth.png", "Face with open mouth.png", "Face with peeking eye.png", "Face with raised eyebrow.png", 
    "Face with rolling eyes.png", "Face with spiral eyes.png", "Face with symbols on mouth.png", "Face with tears of joy.png", 
    "Face with thermometer.png", "Face with tongue.png", "Face without mouth.png", "Fearful face.png", "Ghost.png", "Goblin.png", 
    "Grimacing face.png", "Grinning face with big eyes.png", "Grinning face with smiling eyes.png", "Grinning face with sweat.png", 
    "Grinning face.png", "Grinning squinting face.png", "Head shaking horizontally.png", "Head shaking vertically.png", "Hot face.png", 
    "Kissing face with closed eyes.png", "Kissing face with smiling eyes.png", "Kissing face.png", "Loudly crying face.png", 
    "Lying face.png", "Melting face.png", "Money-mouth face.png", "Nauseated face.png", "Nerd face.png", "Neutral face.png", 
    "Partying face.png", "Pensive face.png", "Pile of poo.png", "Pleading face.png", "Pouting face.png", "Relieved face.png", 
    "Robot.png", "Rolling on the floor laughing.png", "Sad but relieved face.png", "Saluting face.png", "Shaking face.png", 
    "Shushing face.png", "Skull and crossbones.png", "Skull.png", "Sleeping face.png", "Sleepy face.png", "Slightly smiling face.png", 
    "Smiling face with halo.png", "Smiling face with heart-eyes.png", "Smiling face with hearts.png", "Smiling face with horns.gif", 
    "Smiling face with open hands.png", "Smiling face with smiling eyes.png", "Smiling face with sunglasses.png", "Smiling face with tear.png", 
    "Smiling face.png", "Smirking face.png", "Sneezing face.png", "Squinting face with tongue.png", "Star-struck.png", 
    "Thinking face.png", "Tired face.png", "Unamused face.png", "Upside-down face.png", "Waving hand.gif", 
    "Winking face with tongue.png", "Winking face.png", "Woozy face.png", "Zany face.png", "Zipper-mouth face.png"
];

// ================= 基础容错与初始化 =================
// 防止 null 导致后续 replace 报错
function escapeHTML(str) { 
    if (str === null || str === undefined) return ''; 
    return str.toString().replace(/[&<>"']/g, match => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[match])); 
}
function linkify(text) { 
    if (!text) return '';
    return escapeHTML(text).replace(/(https?:\/\/[^\s]+)/g, url => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`); 
}

function initEmojiPicker(pickerElement, targetInput) {
    if (!pickerElement) return;
    emojiList.forEach(imgName => {
        const img = document.createElement('img');
        img.src = `assets/emoji/${encodeURIComponent(imgName)}`;
        img.loading = "lazy";
        img.onclick = (e) => {
            e.stopPropagation();
            insertCustomEmoji(targetInput, imgName);
            pickerElement.style.display = 'none';
            checkSubmitState();
        };
        pickerElement.appendChild(img);
    });
}
initEmojiPicker(emojiPicker, messageInput);
initEmojiPicker(editEmojiPicker, editContentInput);

function checkSubmitState() {
    const content = getEditorContent(messageInput);
    submitBtn.disabled = (content === ''); 
}
messageInput.addEventListener('input', checkSubmitState);

imageInput.addEventListener('change', async function(e) {
    const files = e.target.files;
    if (files.length === 0) return;
    statusSpan.textContent = '图片上传中...';
    statusSpan.style.color = '#0066cc';

    for(let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 2 * 1024 * 1024) { alert(`第 ${i+1} 张图片不能超过 2MB 哦！`); continue; }
        try {
            const filePath = `${Date.now()}-${i}-${file.name}`;
            const { error: uploadError } = await supabaseClient.storage.from('message-images').upload(filePath, file);
            if (uploadError) throw uploadError;
            const { data: urlData } = supabaseClient.storage.from('message-images').getPublicUrl(filePath);
            messageInput.focus();
            document.execCommand('insertHTML', false, `<img src="${urlData.publicUrl}" class="inline-photo" onclick="showPreview('${urlData.publicUrl}')">`);
        } catch (err) { console.error(err); alert('图片上传失败'); }
    }
    statusSpan.textContent = '';
    imageInput.value = ''; 
    checkSubmitState(); 
});

function insertCustomEmoji(targetInput, imgName) {
    targetInput.focus();
    const sel = window.getSelection();
    if (sel.getRangeAt && sel.rangeCount) {
        const range = sel.getRangeAt(0);
        if (!targetInput.contains(range.commonAncestorContainer)) {
            targetInput.innerHTML += `<img src="assets/emoji/${encodeURIComponent(imgName)}" class="inline-emoji" data-name="${imgName}">`;
            return;
        }
        range.deleteContents();
        const img = document.createElement('img');
        img.src = `assets/emoji/${encodeURIComponent(imgName)}`;
        img.className = 'inline-emoji';
        img.dataset.name = imgName;
        const textNode = document.createTextNode('\u200B');
        range.insertNode(img);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
    } else {
        targetInput.innerHTML += `<img src="assets/emoji/${encodeURIComponent(imgName)}" class="inline-emoji" data-name="${imgName}">`;
    }
}

function getEditorContent(element) {
    if (!element) element = messageInput;
    let text = '';
    function traverse(node) {
        if (node.nodeType === 3) text += node.nodeValue;
        else if (node.nodeName === 'IMG') {
            if (node.classList.contains('inline-emoji')) text += `[e:${node.dataset.name || node.getAttribute('data-name')}]`;
            else text += `[img:${node.getAttribute('src')}]`;
        } else if (node.nodeName === 'BR') text += '\n';
        else if (node.nodeType === 1) {
            const isBlock = window.getComputedStyle(node).display === 'block';
            if (isBlock && text.length > 0 && !text.endsWith('\n')) text += '\n';
            for (let child of node.childNodes) traverse(child);
            if (isBlock && !text.endsWith('\n')) text += '\n';
        }
    }
    for (let child of element.childNodes) traverse(child);
    return text.replace(/\u200B/g, '').trim();
}

function parseContent(text) {
    if (!text) return '';
    let html = text.replace(/\[img:(.*?)\]/g, (match, url) => `<img src="${url}" class="inline-photo" onclick="showPreview('${url}')">`);
    html = html.replace(/\[e:(.*?)\]/g, (match, imgName) => {
        if (emojiList.includes(imgName)) return `<img src="assets/emoji/${encodeURIComponent(imgName)}" class="inline-emoji" alt="${imgName}" data-name="${imgName}">`;
        return match;
    });
    return html;
}

function formatRelativeTime(dateString) {
    if (!dateString) return '未知时间';
    const date = new Date(dateString);
    const diffMs = new Date() - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    const timeSuffix = ` ${h}:${m}`;
    if (diffMin < 1) return '刚刚';
    if (diffMin < 60) return `${diffMin}分钟前`;
    if (diffHour < 24) return `${diffHour}小时前`;
    if (diffDay < 30) return `${diffDay}天前`;
    return date.toLocaleDateString('zh-CN') + timeSuffix;
}

setInterval(() => {
    document.querySelectorAll('.message-time').forEach(el => {
        const originalTime = el.getAttribute('data-time');
        if (originalTime) el.textContent = formatRelativeTime(originalTime);
    });
}, 60000);

function createMessageHTML(msg, isReply = false) {
    if (!msg) return '';
    const isOwner = msg.device_id === deviceId;
    const timeStr = formatRelativeTime(msg.created_at);
    let safeContent = parseContent(linkify(msg.content || ''));
    const avatarHtml = generateAvatar(msg.device_id || 'anonymous', msg.avatar_letter, msg.avatar_color);
    
    const isLiked = likedMessages.includes(msg.id);
    const likeBtnText = isLiked ? '已赞' : `赞 ${msg.likes || 0}`;
    const mainMsgId = isReply ? msg.parent_id : msg.id;
    const safeContentAttr = escapeHTML(msg.content || '').replace(/\n/g, ' ').replace(/"/g, '&quot;');
    const authorName = escapeHTML(msg.author || '匿名用户');

    let actionHtml = '';
    if (isAdminMode) {
        actionHtml = `<button onclick="deleteMessageAdmin(${msg.id})">删除</button><button onclick="openEditModal(${msg.id})">修改</button>`;
    } else {
        actionHtml = `<button onclick="toggleLike(${msg.id})">${likeBtnText}</button><button onclick="prepareReply(${mainMsgId}, '${authorName}')">回复</button><button onclick="copyMessage(this)" data-content="${safeContentAttr}">复制</button>`;
        if (isOwner) actionHtml += `<button onclick="deleteMessageUser(${msg.id})">删除</button>`;
    }

    let legacyImageHtml = '';
    if (msg.image_url) {
        msg.image_url.split(',').forEach(url => {
            if(url.trim()) legacyImageHtml += `<div><img src="${url}" class="inline-photo" onclick="showPreview('${url}')" style="max-height: 250px;" /></div>`;
        });
    }

    return `
        ${avatarHtml}
        <div class="message-body">
            <div class="message-info">
                <div class="author-wrap">
                    <span class="message-author">${authorName}</span>
                    <span class="message-time" data-time="${msg.created_at}">${timeStr}</span>
                </div>
                <div class="action-btns">${actionHtml}</div>
            </div>
            <div class="message-content">${safeContent}</div>
            ${legacyImageHtml}
        </div>
    `;
}

function renderSkeleton() {
    let skeletonHtml = '';
    for(let i = 0; i < 3; i++) {
        skeletonHtml += `<div class="skeleton-item"><div class="skeleton-avatar"></div><div class="skeleton-body"><div class="skeleton-text" style="width: 30%;"></div><div class="skeleton-text" style="width: 80%;"></div><div class="skeleton-text" style="width: 60%;"></div></div></div>`;
    }
    messageList.innerHTML = skeletonHtml;
}

// 替换原有的 generateAvatar 函数
function generateAvatar(uid, customLetter, customColor) {
    if (!uid) uid = 'anonymous_' + Math.random(); // 防止空ID算出同样的哈希
    
    const colors = ['#e57373', '#ba68c8', '#7986cb', '#4fc3f7', '#4db6ac', '#aed581', '#ffb74d', '#a1887f'];
    let hash = 0;
    for (let i = 0; i < uid.length; i++) hash = uid.charCodeAt(i) + ((hash << 5) - hash);
    
    const bgColor = customColor || colors[Math.abs(hash) % colors.length];
    
    let letter = customLetter;
    // 🌟 核心修复：如果没有字母，或者字母等于“匿”，或者为空，强制生成随机大写字母或数字
    if (!letter || letter === '匿' || letter.trim() === '') {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        letter = chars[Math.abs(hash) % chars.length]; 
    }
    
    return `<div class="avatar" style="background-color: ${bgColor};">${letter}</div>`;
}

// 🚀 核心修改：移除分页和超时，一次性加载所有
async function loadMessages() {
    renderSkeleton();
    // 隐藏“加载更多”按钮（如果有的话）
    if(loadMoreBtn) loadMoreBtn.style.display = 'none';

    try {
        // 1. 查出所有主留言（去掉了 .range(0, limit)）
        const { data: mainMessages, error } = await supabaseClient
            .from('messages')
            .select('*')
            .is('parent_id', null)
            .order('created_at', { ascending: false });

        if (error) throw error;
        
        if (!mainMessages || mainMessages.length === 0) {
            messageList.innerHTML = '<p style="text-align:center; color:#999; padding: 40px 0;">这里静悄悄的，快来发布第一条留言吧！</p>';
            allMessagesCache = []; 
            return;
        }

        // 2. 查出这些主留言下的所有回复
        let replies = [];
        const msgIds = mainMessages.map(m => m.id);
        const { data: replyData, error: replyError } = await supabaseClient
            .from('messages')
            .select('*')
            .in('parent_id', msgIds)
            .order('created_at', { ascending: true });
        
        if (replyError) throw replyError;
        replies = replyData || [];

        allMessagesCache = [...mainMessages, ...replies];
        messageList.innerHTML = ''; 
        
        // 3. 渲染
        mainMessages.forEach((msg, index) => {
            const item = document.createElement('div');
            item.className = 'message-item';
            item.style.animationDelay = `${index * 0.05}s`; 
            item.innerHTML = createMessageHTML(msg, false);
            
            const childReplies = replies.filter(r => r.parent_id === msg.id);
            if (childReplies.length > 0) {
                let repliesHtml = `<div class="replies-container">`;
                childReplies.forEach(reply => { repliesHtml += `<div class="reply-item">${createMessageHTML(reply, true)}</div>`; });
                repliesHtml += `</div>`;
                item.querySelector('.message-body').insertAdjacentHTML('beforeend', repliesHtml);
            }
            messageList.appendChild(item);
        });
    } catch (error) {
        // 这里打印出真实的报错对象，方便你按 F12 查看
        console.error('加载失败真实原因:', error);
        
        let errMsg = '加载失败。';
        // 这里把真实的错误信息展示在页面上
        if (error.message) errMsg += ` 错误信息：${error.message}`;
        
        messageList.innerHTML = `<p style="text-align:center; color:#d32f2f; padding: 40px 0;">${errMsg}</p>`;
    }
}

// ================= 终端 & 游戏逻辑 =================
let terminalState = 'NORMAL'; 

function toggleTerminal() {
    const drawer = document.getElementById('terminalDrawer');
    drawer.classList.toggle('open');
    if(drawer.classList.contains('open')) document.getElementById('terminalInput').focus();
}

function handleTerminalCommand(event) {
    if (event.key === 'Enter') {
        const input = document.getElementById('terminalInput');
        const cmd = input.value.trim();
        if (!cmd) return;
        
        const out = document.getElementById('terminalOutput');
        out.innerHTML += `<div style="color:#fff;">&gt; ${cmd}</div>`;

        if (terminalState === 'WAIT_PASSWORD') {
            if (cmd === '2013723Qaz') {
                out.innerHTML += `<div style="color:#00ff00;">[成功] 密码正确，管理员权限已激活。</div>`;
                isAdminMode = true;
                adminModeBtn.textContent = '退出终端管理';
                adminModeBtn.style.color = '#111';
                loadMessages();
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
                <div><span style="color:#00ff00;">web_MC</span> : 启动OpusMC网页版</div>
                <div><span style="color:#00ff00;">matrix</span> : 触发代码雨特效</div>
                <div><span style="color:#00ff00;">theme dark/light</span> : 切换深/浅色模式</div>
                <div><span style="color:#00ff00;">whoami</span> : 查看当前身份信息</div>
                <div><span style="color:#00ff00;">date</span> : 查看当前时间</div>
                <div><span style="color:#00ff00;">logout</span> : 退出管理员模式</div>
                <div><span style="color:#00ff00;">clear</span> : 清空终端屏幕</div>
                <div style="margin-bottom:8px;"></div>
            `;
        } else if (cmd === 'Admin') {
            terminalState = 'WAIT_PASSWORD';
            out.innerHTML += `<div style="color:#ffaa00;">[系统] 请输入管理员密码：</div>`;
        } else if (cmd === 'logout') {
            isAdminMode = false;
            adminModeBtn.textContent = '终端';
            adminModeBtn.style.color = '#888';
            loadMessages();
            out.innerHTML += `<div style="color:#ffaa00;">[系统] 已退出管理员模式。</div>`;
        } else if (cmd === 'web_game1') {
            out.innerHTML += `<div style="color:#00ff00;">[启动] 正在打开合成2048...</div>`;
            open2048Game();
            toggleTerminal();
        } else if (cmd === 'web_game2') {
            out.innerHTML += `<div style="color:#00ff00;">[启动] 正在打开贪吃蛇...</div>`;
            openSnakeGame();
            toggleTerminal();
        } else if (cmd === 'web_MC') {
            out.innerHTML += `<div style="color:#00ff00;">[启动] 正在连接 OpusMC...</div>`;
            openMCGame();
            toggleTerminal();
        } else if (cmd === 'matrix') {
            out.innerHTML += `<div style="color:#00ff00;">[特效] Wake up, Neo...</div>`;
            toggleTerminal();
            triggerMatrixEffect();
        } else if (cmd === 'date') {
            out.innerHTML += `<div style="color:#00ff00;">当前时间: ${new Date().toLocaleString()}</div>`;
        } else if (cmd === 'whoami') {
            let role = isAdminMode ? '管理员 (Admin)' : '普通访客 (Guest)';
            let dev = deviceId.substring(0, 8) + '...';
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
}

function triggerMatrixEffect() {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:99999;opacity:0.8;';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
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

    setTimeout(() => { clearInterval(interval); canvas.remove(); }, 5000);
}

function closeGame() {
    document.getElementById('gameContainer').classList.remove('open');
    document.getElementById('gameBody').innerHTML = '';
}

// 2048
let b2048 = [];
let s2048 = 0;
let isGameOver = false;

function open2048Game() {
    document.getElementById('gameContainer').classList.add('open');
    document.getElementById('gameTitle').textContent = '合成 2048';
    document.getElementById('gameBody').innerHTML = `
        <div id="game2048-board"></div>
        <div style="margin-top: 20px; display:flex; gap:20px; align-items:center;">
            <button onclick="init2048()" style="padding: 10px 20px; border-radius: 8px; border: none; background: #8f7a66; color: #fff; cursor: pointer; font-weight:bold;">重新开始</button>
            <span style="font-size:18px; font-weight:bold; color:#776e65;">分数: <span id="score2048">0</span></span>
        </div>
    `;
    init2048();
}

function init2048() {
    b2048 = Array(4).fill(null).map(() => Array(4).fill(0));
    s2048 = 0;
    isGameOver = false;
    addRandomTile2048(); addRandomTile2048(); render2048();
}

function addRandomTile2048() {
    let empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (b2048[r][c] === 0) empty.push({ r, c });
    if (empty.length > 0) {
        let { r, c } = empty[Math.floor(Math.random() * empty.length)];
        b2048[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
}

function render2048() {
    const boardEl = document.getElementById('game2048-board');
    if (!boardEl) return;
    boardEl.innerHTML = '';
    const colors = { 0:'#cdc1b4', 2:'#eee4da', 4:'#ede0c8', 8:'#f2b179', 16:'#f59563', 32:'#f67c5f', 64:'#f65e3b', 128:'#edcf72', 256:'#edcc61', 512:'#edc850', 1024:'#edc53f', 2048:'#edc22e' };
    const textColors = { 2:'#776e65', 4:'#776e65' };

    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            let val = b2048[r][c];
            let cell = document.createElement('div');
            cell.style.cssText = `background:${colors[val] || '#3c3a32'}; color:${textColors[val] || '#f9f6f2'}; font-size:${val >= 1024 ? '20px' : '28px'};`;
            cell.textContent = val === 0 ? '' : val;
            boardEl.appendChild(cell);
        }
    }
    document.getElementById('score2048').textContent = s2048;
}

function move2048(dir) {
    if (isGameOver) return;
    let oldBoard = JSON.parse(JSON.stringify(b2048));
    let rotations = { left: 0, up: 1, right: 2, down: 3 };
    for (let i = 0; i < rotations[dir]; i++) b2048 = rotateRight2048(b2048);

    for (let r = 0; r < 4; r++) {
        let row = b2048[r].filter(v => v !== 0);
        for (let i = 0; i < row.length - 1; i++) {
            if (row[i] === row[i + 1]) { row[i] *= 2; s2048 += row[i]; row.splice(i + 1, 1); }
        }
        while (row.length < 4) row.push(0);
        b2048[r] = row;
    }

    for (let i = 0; i < (4 - rotations[dir]) % 4; i++) b2048 = rotateRight2048(b2048);

    if (JSON.stringify(b2048) !== JSON.stringify(oldBoard)) {
        addRandomTile2048(); render2048();
    }
}

function rotateRight2048(matrix) {
    let res = Array(4).fill(null).map(() => Array(4).fill(0));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) res[c][3 - r] = matrix[r][c];
    return res;
}

// 贪吃蛇
let snakeInterval;
let snakeCanvas, snakeCtx, snake, snakeDir, snakeFood, snakeScore;

function openSnakeGame() {
    document.getElementById('gameContainer').classList.add('open');
    document.getElementById('gameTitle').textContent = '极简贪吃蛇';
    document.getElementById('gameBody').innerHTML = `
        <canvas id="snakeCanvas" width="300" height="300" style="background:#111; border-radius:12px; touch-action:none;"></canvas>
        <div style="margin-top:15px; display:flex; justify-content:space-between; width:100%; max-width:300px; font-weight:bold;">
            <span>分数: <span id="snakeScore">0</span></span>
            <button onclick="initSnakeGame()" style="padding: 5px 15px; border-radius: 8px; border: none; background: #333; color: #fff; cursor: pointer;">重新开始</button>
        </div>
        <div style="margin-top:10px; color:#888; font-size:12px;">使用方向键或滑动屏幕控制</div>
    `;
    initSnakeGame();
}

function initSnakeGame() {
    if (snakeInterval) clearInterval(snakeInterval);
    snakeCanvas = document.getElementById('snakeCanvas');
    snakeCtx = snakeCanvas.getContext('2d');
    snake = [{x: 10, y: 10}];
    snakeDir = 'RIGHT';
    snakeScore = 0;
    document.getElementById('snakeScore').textContent = snakeScore;
    generateSnakeFood();
    
    snakeInterval = setInterval(updateSnake, 150);
}

function generateSnakeFood() {
    snakeFood = { x: Math.floor(Math.random() * 15), y: Math.floor(Math.random() * 15) };
    if (snake.some(s => s.x === snakeFood.x && s.y === snakeFood.y)) generateSnakeFood();
}

function updateSnake() {
    if (!snakeCtx) return;
    let head = { ...snake[0] };
    if (snakeDir === 'UP') head.y--;
    if (snakeDir === 'DOWN') head.y++;
    if (snakeDir === 'LEFT') head.x--;
    if (snakeDir === 'RIGHT') head.x++;

    if (head.x < 0 || head.x >= 15 || head.y < 0 || head.y >= 15 || snake.some(s => s.x === head.x && s.y === head.y)) {
        clearInterval(snakeInterval);
        snakeCtx.fillStyle = 'rgba(0,0,0,0.7)'; snakeCtx.fillRect(0,0,300,300);
        snakeCtx.fillStyle = '#ff4444'; snakeCtx.font = '24px sans-serif'; snakeCtx.textAlign = 'center';
        snakeCtx.fillText('游戏结束', 150, 150);
        return;
    }

    snake.unshift(head);

    if (head.x === snakeFood.x && head.y === snakeFood.y) {
        snakeScore += 10;
        document.getElementById('snakeScore').textContent = snakeScore;
        generateSnakeFood();
    } else {
        snake.pop();
    }

    snakeCtx.fillStyle = '#111'; snakeCtx.fillRect(0, 0, 300, 300);
    snakeCtx.fillStyle = '#ff4444'; snakeCtx.fillRect(snakeFood.x * 20, snakeFood.y * 20, 18, 18);
    snakeCtx.fillStyle = '#00ff00';
    snake.forEach(s => snakeCtx.fillRect(s.x * 20, s.y * 20, 18, 18));
}

document.addEventListener('keydown', (e) => {
    if (!document.getElementById('gameContainer').classList.contains('open')) return;
    const title = document.getElementById('gameTitle').textContent;
    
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
    if (!document.getElementById('gameContainer').classList.contains('open')) return;
    touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
});
document.addEventListener('touchend', (e) => {
    if (!document.getElementById('gameContainer').classList.contains('open')) return;
    let dx = e.changedTouches[0].clientX - touchX;
    let dy = e.changedTouches[0].clientY - touchY;
    const title = document.getElementById('gameTitle').textContent;

    if (title === '合成 2048') {
        if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
            if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0) move2048('right'); else move2048('left'); } 
            else { if (dy > 0) move2048('down'); else move2048('up'); }
        }
    } else if (title === '极简贪吃蛇') {
        if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
            if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0 && snakeDir !== 'LEFT') snakeDir = 'RIGHT'; else if (dx < 0 && snakeDir !== 'RIGHT') snakeDir = 'LEFT'; } 
            else { if (dy > 0 && snakeDir !== 'UP') snakeDir = 'DOWN'; else if (dy < 0 && snakeDir !== 'DOWN') snakeDir = 'UP'; }
        }
    }
});

function openMCGame() {
    document.getElementById('gameContainer').classList.add('open');
    document.getElementById('gameTitle').textContent = 'OpusMC 网页版';
    document.getElementById('gameBody').innerHTML = `
        <iframe src="web_mc/game/index.html" style="width: 100%; height: 500px; border: none; border-radius: 8px;" allowfullscreen></iframe>
    `;
}

// 剩余常规逻辑
function toggleEmojiPicker(event) { if (event) event.stopPropagation(); emojiPicker.style.display = emojiPicker.style.display === 'grid' ? 'none' : 'grid'; }
function toggleEditEmojiPicker(event) { if (event) event.stopPropagation(); editEmojiPicker.style.display = editEmojiPicker.style.display === 'grid' ? 'none' : 'grid'; }
document.addEventListener('click', () => { emojiPicker.style.display = 'none'; editEmojiPicker.style.display = 'none'; });
emojiPicker.addEventListener('click', e => e.stopPropagation()); editEmojiPicker.addEventListener('click', e => e.stopPropagation());

function toggleAdminMode() { 
    if (isAdminMode) {
        isAdminMode = false;
        adminModeBtn.textContent = '终端';
        adminModeBtn.style.color = '#888';
        loadMessages();
    } else {
        toggleTerminal(); 
    }
}
adminModeBtn.onclick = toggleAdminMode; 

function openEditModal(msgId) {
    const msg = allMessagesCache.find(m => m.id === msgId); if (!msg) return;
    editingMsgId = msgId; document.getElementById('editTypeSelect').value = 'content';
    editContentInput.innerHTML = parseContent(linkify(msg.content || '')).replace(/\n/g, '<br>');
    document.getElementById('editTimeInput').value = new Date(msg.created_at).toISOString().slice(0, 16);
    document.getElementById('editLetterInput').value = msg.avatar_letter || '';
    document.getElementById('editColorInput').value = msg.avatar_color || '';
    handleEditTypeChange(); editModal.classList.add('show');
}
function closeEditModal() { editModal.classList.remove('show'); editingMsgId = null; }
function handleEditTypeChange() {
    const type = document.getElementById('editTypeSelect').value;
    editContentContainer.style.display = type === 'content' ? 'block' : 'none';
    document.getElementById('editTimeInput').style.display = type === 'time' ? 'block' : 'none';
    document.getElementById('editLetterInput').style.display = type === 'letter' ? 'block' : 'none';
    document.getElementById('editColorInput').style.display = type === 'color' ? 'block' : 'none';
}
async function saveEdit() {
    if (!editingMsgId) return;
    const type = document.getElementById('editTypeSelect').value;
    let updateData = {};
    if (type === 'content') updateData = { content: getEditorContent(editContentInput) };
    if (type === 'time') updateData = { created_at: new Date(document.getElementById('editTimeInput').value).toISOString() };
    if (type === 'letter') updateData = { avatar_letter: document.getElementById('editLetterInput').value.trim() };
    if (type === 'color') updateData = { avatar_color: document.getElementById('editColorInput').value.trim() };
    try {
        await supabaseClient.from('messages').update(updateData).eq('id', editingMsgId);
        closeEditModal(); loadMessages();
    } catch (error) { alert('修改失败：' + error.message); }
}

async function deleteMessageUser(msgId) {
    if (!confirm('确定要删除这条留言吗？')) return;
    try { await supabaseClient.from('messages').delete().eq('id', msgId).eq('device_id', deviceId); loadMessages(); } catch (error) { alert('删除失败'); }
}
async function deleteMessageAdmin(msgId) {
    if (!confirm('管理员确认删除？')) return;
    try { await supabaseClient.from('messages').delete().eq('id', msgId); loadMessages(); } catch (error) { alert('删除失败'); }
}

// 去除加载更多逻辑
function loadMore() { }

function prepareReply(mainId, authorName) { currentReplyId = mainId; replyText.textContent = `正在回复 @${authorName}：`; replyHint.style.display = 'flex'; messageInput.focus(); }
function cancelReply() { currentReplyId = null; replyHint.style.display = 'none'; }

async function postMessage() {
    const content = getEditorContent(messageInput); if (!content) return;
    submitBtn.disabled = true; submitBtn.textContent = '发表中';
    try {
        const insertData = { content: content, author: '匿名用户', device_id: deviceId };
        if (currentReplyId) insertData.parent_id = currentReplyId;
        await supabaseClient.from('messages').insert([insertData]);
        messageInput.innerHTML = ''; statusSpan.textContent = '成功'; statusSpan.style.color = '#2e7d32';
        cancelReply(); await loadMessages();
    } catch (error) { statusSpan.textContent = '失败'; statusSpan.style.color = '#d32f2f'; }
    finally { submitBtn.textContent = '发表'; checkSubmitState(); }
}

async function toggleLike(msgId) {
    const isLiked = likedMessages.includes(msgId);
    try {
        if (isLiked) { await supabaseClient.rpc('decrement_likes', { msg_id: msgId }); likedMessages = likedMessages.filter(id => id !== msgId); }
        else { await supabaseClient.rpc('increment_likes', { msg_id: msgId }); likedMessages.push(msgId); }
        localStorage.setItem('dorm_liked_messages', JSON.stringify(likedMessages));
        await loadMessages(); 
    } catch (error) { console.error(error); }
}

async function copyMessage(btnElement) {
    try { await navigator.clipboard.writeText(btnElement.getAttribute('data-content')); btnElement.textContent = '已复制'; setTimeout(() => btnElement.textContent = '复制', 2000); } 
    catch (err) { alert('复制失败'); }
}

function showPreview(url) { document.getElementById('previewImg').src = url; document.getElementById('imagePreview').classList.add('show'); }

// 主题初始化
if(localStorage.getItem('dorm_theme') === 'dark') { document.body.classList.add('dark-mode'); }

window.onload = () => { loadMessages(); checkSubmitState(); };
