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
let currentLimit = 5; 

// ...（省略 emojiList 数组）...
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

function initEmojiPicker(pickerElement, targetInput) {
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
    let html = text.replace(/\[img:(.*?)\]/g, (match, url) => `<img src="${url}" class="inline-photo" onclick="showPreview('${url}')">`);
    html = html.replace(/\[e:(.*?)\]/g, (match, imgName) => {
        if (emojiList.includes(imgName)) return `<img src="assets/emoji/${encodeURIComponent(imgName)}" class="inline-emoji" alt="${imgName}" data-name="${imgName}">`;
        return match;
    });
    return html;
}

function formatRelativeTime(dateString) {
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
    const isOwner = msg.device_id === deviceId;
    const timeStr = formatRelativeTime(msg.created_at);
    let safeContent = parseContent(linkify(msg.content));
    const avatarHtml = generateAvatar(msg.device_id, msg.avatar_letter, msg.avatar_color);
    
    const isLiked = likedMessages.includes(msg.id);
    const likeBtnText = isLiked ? '已赞' : `赞 ${msg.likes || 0}`;
    const mainMsgId = isReply ? msg.parent_id : msg.id;
    const safeContentAttr = escapeHTML(msg.content).replace(/\n/g, ' ').replace(/"/g, '&quot;');

    let actionHtml = '';
    if (isAdminMode) {
        actionHtml = `<button onclick="deleteMessageAdmin(${msg.id})">删除</button><button onclick="openEditModal(${msg.id})">修改</button>`;
    } else {
        actionHtml = `<button onclick="toggleLike(${msg.id})">${likeBtnText}</button><button onclick="prepareReply(${mainMsgId}, '${escapeHTML(msg.author)}')">回复</button><button onclick="copyMessage(this)" data-content="${safeContentAttr}">复制</button>`;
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
                    <span class="message-author">${escapeHTML(msg.author)}</span>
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

function escapeHTML(str) { return str.replace(/[&<>"']/g, match => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[match])); }
function linkify(text) { return escapeHTML(text).replace(/(https?:\/\/[^\s]+)/g, url => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`); }
function generateAvatar(uid, customLetter, customColor) {
    const colors = ['#e57373', '#ba68c8', '#7986cb', '#4fc3f7', '#4db6ac', '#aed581', '#ffb74d', '#a1887f'];
    let hash = 0;
    for (let i = 0; i < (uid || 'anonymous').length; i++) hash = uid.charCodeAt(i) + ((hash << 5) - hash);
    return `<div class="avatar" style="background-color: ${customColor || colors[Math.abs(hash) % colors.length]};">${customLetter || '匿'}</div>`;
}

async function loadMessages(isLoadMore = false) {
    if (!isLoadMore) { renderSkeleton(); currentLimit = 5; } 
    else { loadMoreBtn.textContent = '加载中...'; loadMoreBtn.disabled = true; }

    try {
        // 增加超时处理，防止网络卡死导致一直白屏
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('网络超时')), 8000));
        const fetchPromise = supabaseClient.from('messages').select('*').is('parent_id', null).order('created_at', { ascending: false }).range(0, currentLimit - 1);
        
        const { data: mainMessages, error } = await Promise.race([fetchPromise, timeoutPromise]);
        
        if (error) throw error;
        
        loadMoreBtn.style.display = mainMessages.length < currentLimit ? 'none' : 'block';
        if (mainMessages.length === 0 && !isLoadMore) {
            messageList.innerHTML = '<p style="text-align:center; color:#999; padding: 40px 0;">这里静悄悄的，快来发布第一条留言吧！</p>';
            allMessagesCache = []; return;
        }

        let replies = [];
        if (mainMessages.length > 0) {
            const msgIds = mainMessages.map(m => m.id);
            const { data: replyData, error: replyError } = await supabaseClient.from('messages').select('*').in('parent_id', msgIds).order('created_at', { ascending: true });
            if (replyError) throw replyError;
            replies = replyData;
        }

        allMessagesCache = [...mainMessages, ...replies];
        messageList.innerHTML = ''; 
        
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
        console.error(error);
        // 判断错误类型给出提示
        let errMsg = '加载失败，请刷新重试。';
        if (error.message === '网络超时') errMsg = '连接超时，请检查网络或代理设置。';
        if (error.code === '42P01') errMsg = '数据表不存在，请检查数据库结构。';
        if (error.code === '42501') errMsg = '权限不足，请检查 RLS 策略。';
        
        messageList.innerHTML = `<p style="text-align:center; color:#d32f2f; padding: 40px 0;">${errMsg}</p>`;
    } finally { loadMoreBtn.textContent = '加载更多'; loadMoreBtn.disabled = false; }
}

// ================= 终端 & 交互逻辑 =================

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
                adminModeBtn.style.color = 'var(--text-main)';
                loadMessages(true);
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
            adminModeBtn.style.color = 'var(--text-muted)';
            loadMessages(true);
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
            localStorage.setItem('dorm_theme', 'dark');
            initTheme(); // 公共脚本里的方法
            out.innerHTML += `<div style="color:#00ff00;">[系统] 已切换至夜间模式。</div>`;
        } else if (cmd === 'theme light') {
            localStorage.setItem('dorm_theme', 'light');
            initTheme();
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

// 以下保持原有游戏、弹窗、增删改查逻辑不变
// ... (此处省略 2048、贪吃蛇、MC 的代码，与之前完全一致)
// ... (此处省略 修改、删除、发布留言的代码，与之前完全一致)

// 补充缺失的小函数
function closeGame() {
    document.getElementById('gameContainer').classList.remove('open');
    document.getElementById('gameBody').innerHTML = '';
}
function toggleEmojiPicker(event) { if (event) event.stopPropagation(); emojiPicker.style.display = emojiPicker.style.display === 'grid' ? 'none' : 'grid'; }
function toggleEditEmojiPicker(event) { if (event) event.stopPropagation(); editEmojiPicker.style.display = editEmojiPicker.style.display === 'grid' ? 'none' : 'grid'; }
document.addEventListener('click', () => { emojiPicker.style.display = 'none'; editEmojiPicker.style.display = 'none'; });
emojiPicker.addEventListener('click', e => e.stopPropagation()); editEmojiPicker.addEventListener('click', e => e.stopPropagation());
function toggleAdminMode() { if (isAdminMode) { isAdminMode = false; adminModeBtn.textContent = '终端'; adminModeBtn.style.color = 'var(--text-muted)'; loadMessages(true); } else { toggleTerminal(); } }
adminModeBtn.onclick = toggleAdminMode; 
function openEditModal(msgId) {
    const msg = allMessagesCache.find(m => m.id === msgId); if (!msg) return;
    editingMsgId = msgId; document.getElementById('editTypeSelect').value = 'content';
    editContentInput.innerHTML = parseContent(linkify(msg.content)).replace(/\n/g, '<br>');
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
        closeEditModal(); loadMessages(true);
    } catch (error) { alert('修改失败：' + error.message); }
}
async function deleteMessageUser(msgId) {
    if (!confirm('确定要删除这条留言吗？')) return;
    try { await supabaseClient.from('messages').delete().eq('id', msgId).eq('device_id', deviceId); loadMessages(true); } catch (error) { alert('删除失败'); }
}
async function deleteMessageAdmin(msgId) {
    if (!confirm('管理员确认删除？')) return;
    try { await supabaseClient.from('messages').delete().eq('id', msgId); loadMessages(true); } catch (error) { alert('删除失败'); }
}
function loadMore() { currentLimit += 5; loadMessages(true); }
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
        cancelReply(); await loadMessages(false);
    } catch (error) { statusSpan.textContent = '失败'; statusSpan.style.color = '#d32f2f'; }
    finally { submitBtn.textContent = '发表'; checkSubmitState(); }
}
async function toggleLike(msgId) {
    const isLiked = likedMessages.includes(msgId);
    try {
        if (isLiked) { await supabaseClient.rpc('decrement_likes', { msg_id: msgId }); likedMessages = likedMessages.filter(id => id !== msgId); }
        else { await supabaseClient.rpc('increment_likes', { msg_id: msgId }); likedMessages.push(msgId); }
        localStorage.setItem('dorm_liked_messages', JSON.stringify(likedMessages));
        await loadMessages(true); 
    } catch (error) { console.error(error); }
}
async function copyMessage(btnElement) {
    try { await navigator.clipboard.writeText(btnElement.getAttribute('data-content')); btnElement.textContent = '已复制'; setTimeout(() => btnElement.textContent = '复制', 2000); } 
    catch (err) { alert('复制失败'); }
}
function showPreview(url) { document.getElementById('previewImg').src = url; document.getElementById('imagePreview').classList.add('show'); }

window.onload = () => { loadMessages(false); checkSubmitState(); };