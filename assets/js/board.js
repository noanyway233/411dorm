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
const adminModal = document.getElementById('adminModal');
const adminPasswordInput = document.getElementById('adminPasswordInput');
const adminModeBtn = document.getElementById('adminModeBtn');
const emojiPicker = document.getElementById('emojiPicker');
const editModal = document.getElementById('editModal');
const editEmojiPicker = document.getElementById('editEmojiPicker');
const editContentInput = document.getElementById('editContentInput');
const editContentContainer = document.getElementById('editContentContainer');
const editImageInput = document.getElementById('editImageInput');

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

function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return str.toString().replace(/[&<>"']/g, match => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[match]));
}

function linkify(text) {
    if (!text) return '';
    return escapeHTML(text).replace(/(https?:\/\/[^\s]+)/g, url => {
        const cleanUrl = url.replace(/[)\],.;!?]+$/, '');
        const tail = url.slice(cleanUrl.length);
        return `<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer">${cleanUrl}</a>${tail}`;
    });
}

function parseContent(text) {
    if (!text) return '';
    const placeholders = [];
    let html = text;

    html = html.replace(/\[img:(.*?)\]/g, (match, url) => {
        const idx = placeholders.length;
        const safeUrl = escapeHTML(url.trim());
        placeholders.push(`<img src="${safeUrl}" class="inline-photo" onclick="showPreview(this.src)">`);
        return `@@DORM_IMG_PLACEHOLDER_${idx}@@`;
    });

    html = html.replace(/\[e:(.*?)\]/g, (match, imgName) => {
        if (emojiList.includes(imgName)) {
            const idx = placeholders.length;
            placeholders.push(`<img src="assets/emoji/${encodeURIComponent(imgName)}" class="inline-emoji" alt="${imgName}" data-name="${imgName}">`);
            return `@@DORM_IMG_PLACEHOLDER_${idx}@@`;
        }
        return match;
    });

    html = linkify(html);
    html = html.replace(/@@DORM_IMG_PLACEHOLDER_(\d+)@@/g, (match, idx) => placeholders[Number(idx)] || '');
    return html;
}

function formatRelativeTime(dateString) {
    if (!dateString) return '未知时间';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '未知时间';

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

function generateAvatar(uid, customLetter, customColor) {
    if (!uid) uid = 'anonymous';
    const colors = ['#e57373', '#ba68c8', '#7986cb', '#4fc3f7', '#4db6ac', '#aed581', '#ffb74d', '#a1887f'];
    let hash = 0;
    for (let i = 0; i < uid.length; i++) hash = uid.charCodeAt(i) + ((hash << 5) - hash);

    const bgColor = customColor || colors[Math.abs(hash) % colors.length];
    let letter = customLetter;
    if (!letter || letter === '匿' || String(letter).trim() === '') {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        letter = chars[Math.abs(hash) % chars.length];
    }
    return `<div class="avatar" style="background-color:${bgColor};">${escapeHTML(letter)}</div>`;
}

function createMessageHTML(msg, isReply = false) {
    if (!msg) return '';
    const isOwner = msg.device_id === deviceId;
    const timeStr = formatRelativeTime(msg.created_at);
    const safeContent = parseContent(msg.content || '');
    const avatarHtml = generateAvatar(msg.device_id, msg.avatar_letter, msg.avatar_color);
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
            if (url.trim()) legacyImageHtml += `<div><img src="${url}" class="inline-photo" onclick="showPreview('${url}')" style="max-height:250px;" /></div>`;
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
    for (let i = 0; i < 3; i++) {
        skeletonHtml += `
            <div class="skeleton-item">
                <div class="skeleton-avatar"></div>
                <div class="skeleton-body">
                    <div class="skeleton-text" style="width:30%;"></div>
                    <div class="skeleton-text" style="width:82%;"></div>
                    <div class="skeleton-text" style="width:60%; margin-bottom:0;"></div>
                </div>
            </div>
        `;
    }
    messageList.innerHTML = skeletonHtml;
}

async function loadMessages() {
    renderSkeleton();

    try {
        const { data: mainMessages, error } = await supabaseClient
            .from('messages')
            .select('*')
            .is('parent_id', null)
            .order('created_at', { ascending: false });

        if (error) throw error;

        const safeMain = mainMessages || [];
        if (safeMain.length === 0) {
            messageList.innerHTML = '<p style="text-align:center; color:#999; padding:40px 0;">这里静悄悄的，快来发布第一条留言吧！</p>';
            allMessagesCache = [];
            return;
        }

        let replies = [];
        const msgIds = safeMain.map(m => m.id);
        const { data: replyData, error: replyError } = await supabaseClient
            .from('messages')
            .select('*')
            .in('parent_id', msgIds)
            .order('created_at', { ascending: true });

        if (replyError) throw replyError;
        replies = replyData || [];

        allMessagesCache = [...safeMain, ...replies];
        messageList.innerHTML = '';

        safeMain.forEach((msg, index) => {
            const item = document.createElement('div');
            item.className = 'message-item';
            item.style.animationDelay = `${index * 0.05}s`;
            item.innerHTML = createMessageHTML(msg, false);

            const childReplies = replies.filter(r => r.parent_id === msg.id);
            if (childReplies.length > 0) {
                let repliesHtml = `<div class="replies-container">`;
                childReplies.forEach(reply => {
                    repliesHtml += `<div class="reply-item">${createMessageHTML(reply, true)}</div>`;
                });
                repliesHtml += `</div>`;
                const body = item.querySelector('.message-body');
                if (body) body.insertAdjacentHTML('beforeend', repliesHtml);
            }
            messageList.appendChild(item);
        });
    } catch (error) {
        console.error('加载数据或渲染失败:', error);
        messageList.innerHTML = `
            <div style="text-align:center; padding:40px 0;">
                <p style="color:#d32f2f; font-weight:bold; margin-bottom:10px;">加载失败</p>
                <p style="color:#666; font-size:13px; background:rgba(255,255,255,0.1); padding:12px; border-radius:8px; word-break:break-all; border:1px solid #ffcccc;">${escapeHTML(error.message || String(error))}</p>
                <button onclick="loadMessages()" style="margin-top:20px; padding:10px 24px; border-radius:30px; border:none; background:var(--primary); color:var(--bg-color); cursor:pointer; font-weight:bold;">重新加载</button>
            </div>
        `;
    }
}

function loadMore() { }

function checkSubmitState() {
    if (!submitBtn || !messageInput) return;
    const content = getEditorContent(messageInput);
    submitBtn.disabled = (content === '');
}

function getEditorContent(element) {
    if (!element) element = messageInput;
    let text = '';

    function traverse(node) {
        if (node.nodeType === 3) {
            text += node.nodeValue;
        } else if (node.nodeName === 'IMG') {
            if (node.classList.contains('inline-emoji')) {
                text += `[e:${node.dataset.name || node.getAttribute('data-name')}]`;
            } else {
                text += `[img:${node.getAttribute('src')}]`;
            }
        } else if (node.nodeName === 'BR') {
            text += '\n';
        } else if (node.nodeType === 1) {
            const isBlock = window.getComputedStyle(node).display === 'block';
            if (isBlock && text.length > 0 && !text.endsWith('\n')) text += '\n';
            for (const child of node.childNodes) traverse(child);
            if (isBlock && !text.endsWith('\n')) text += '\n';
        }
    }

    for (const child of element.childNodes) traverse(child);
    return text.replace(/\u200B/g, '').trim();
}

function insertCustomEmoji(targetInput, imgName) {
    if (!targetInput) return;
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

/* 表情包骨架屏初始化 */
function initEmojiPicker(pickerElement, targetInput) {
    if (!pickerElement || !targetInput) return;
    pickerElement.innerHTML = '';

    emojiList.forEach(imgName => {
        const wrap = document.createElement('div');
        wrap.className = 'emoji-item';

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = imgName;
        img.src = `assets/emoji/${encodeURIComponent(imgName)}`;

        img.onload = () => {
            wrap.classList.add('loaded');
            wrap.classList.remove('error');
        };
        img.onerror = () => {
            wrap.classList.remove('loaded');
            wrap.classList.add('error');
            wrap.innerHTML = `<span class="emoji-fallback">失败</span>`;
        };

        wrap.onclick = (e) => {
            e.stopPropagation();
            insertCustomEmoji(targetInput, imgName);
            pickerElement.style.display = 'none';
            checkSubmitState();
        };

        wrap.appendChild(img);
        pickerElement.appendChild(wrap);
    });
}

initEmojiPicker(emojiPicker, messageInput);
initEmojiPicker(editEmojiPicker, editContentInput);

function toggleEmojiPicker(event) {
    if (event) event.stopPropagation();
    if (!emojiPicker) return;
    emojiPicker.style.display = emojiPicker.style.display === 'grid' ? 'none' : 'grid';
}

function toggleEditEmojiPicker(event) {
    if (event) event.stopPropagation();
    if (!editEmojiPicker) return;
    editEmojiPicker.style.display = editEmojiPicker.style.display === 'grid' ? 'none' : 'grid';
}

document.addEventListener('click', () => {
    if (emojiPicker) emojiPicker.style.display = 'none';
    if (editEmojiPicker) editEmojiPicker.style.display = 'none';
});

if (emojiPicker) emojiPicker.addEventListener('click', e => e.stopPropagation());
if (editEmojiPicker) editEmojiPicker.addEventListener('click', e => e.stopPropagation());

if (messageInput) messageInput.addEventListener('input', checkSubmitState);

/* 上传进度条 */
function ensureUploadProgressUI() {
    let wrap = document.getElementById('uploadProgressWrap');
    if (wrap) return wrap;

    const composer = document.querySelector('.composer');
    if (!composer) return null;

    wrap = document.createElement('div');
    wrap.id = 'uploadProgressWrap';
    wrap.className = 'upload-progress-wrap';
    wrap.innerHTML = `
        <div class="upload-progress-track">
            <div class="upload-progress-bar" id="uploadProgressBar"></div>
        </div>
        <div class="upload-progress-text">
            <span id="uploadProgressLabel">准备上传...</span>
            <span id="uploadProgressPercent">0%</span>
        </div>
    `;
    composer.appendChild(wrap);
    return wrap;
}

function setUploadProgress(percent, label) {
    const wrap = ensureUploadProgressUI();
    if (!wrap) return;
    const bar = document.getElementById('uploadProgressBar');
    const pct = document.getElementById('uploadProgressPercent');
    const lab = document.getElementById('uploadProgressLabel');
    const safe = Math.max(0, Math.min(100, Math.round(percent)));
    if (bar) bar.style.width = safe + '%';
    if (pct) pct.textContent = safe + '%';
    if (lab && label) lab.textContent = label;
    wrap.style.display = 'block';
}

function hideUploadProgress(delay = 500) {
    const wrap = document.getElementById('uploadProgressWrap');
    if (!wrap) return;
    setTimeout(() => {
        wrap.style.display = 'none';
        const bar = document.getElementById('uploadProgressBar');
        const pct = document.getElementById('uploadProgressPercent');
        if (bar) bar.style.width = '0%';
        if (pct) pct.textContent = '0%';
    }, delay);
}

/* 用 XHR 上传到 Supabase，拿到真实进度 */
function uploadToSupabaseWithProgress(file, filePath) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const url = `${SUPABASE_URL}/storage/v1/object/message-images/${encodeURIComponent(filePath)}`;

        xhr.open('POST', url, true);
        xhr.setRequestHeader('Authorization', `Bearer ${SUPABASE_ANON_KEY}`);
        xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
        xhr.setRequestHeader('x-upsert', 'true');
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

        xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
                const percent = Math.round((e.loaded / e.total) * 100);
                setUploadProgress(percent, `正在上传 ${file.name}`);
            }
        };

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                setUploadProgress(100, '上传完成');
                resolve(JSON.parse(xhr.responseText || '{}'));
            } else {
                reject(new Error(`上传失败 (${xhr.status})：${xhr.responseText || ''}`));
            }
        };

        xhr.onerror = () => reject(new Error('网络错误，上传失败'));
        xhr.send(file);
    });
}

async function uploadFilesToEditor(input, editorEl) {
    const files = Array.from(input.files || []);
    if (!files.length || !editorEl) return;

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 10 * 1024 * 1024) {
            alert(`第 ${i + 1} 张图片不能超过 10MB 哦！`);
            continue;
        }

        try {
            setUploadProgress(0, `准备上传 ${file.name}`);
            const filePath = `${Date.now()}-${i}-${file.name}`;
            await uploadToSupabaseWithProgress(file, filePath);

            const { data: urlData } = supabaseClient.storage
                .from('message-images')
                .getPublicUrl(filePath);

            editorEl.focus();
            document.execCommand(
                'insertHTML',
                false,
                `<img src="${urlData.publicUrl}" class="inline-photo" onclick="showPreview(this.src)">`
            );
        } catch (err) {
            console.error(err);
            alert('图片上传失败：' + err.message);
        }
    }

    input.value = '';
    hideUploadProgress();
    checkSubmitState();
}

if (imageInput) {
    imageInput.addEventListener('change', function () {
        uploadFilesToEditor(imageInput, messageInput);
    });
}

if (editImageInput) {
    editImageInput.addEventListener('change', function () {
        uploadFilesToEditor(editImageInput, editContentInput);
    });
}

function removeEditImages() {
    if (!editContentInput) return;
    editContentInput.querySelectorAll('img.inline-photo').forEach(img => img.remove());
}

function verifyAdminLogin() {
    if (adminPasswordInput && adminPasswordInput.value === '2013723Qaz') {
        isAdminMode = true;
        if (adminModeBtn) {
            adminModeBtn.textContent = '退出终端管理';
            adminModeBtn.style.color = 'var(--text-main)';
        }
        closeAdminModal();
        loadMessages();
    } else {
        alert('密码错误！');
        if (adminPasswordInput) {
            adminPasswordInput.value = '';
            adminPasswordInput.focus();
        }
    }
}

function closeAdminModal() {
    if (adminModal) adminModal.classList.remove('show');
}

function openEditModal(msgId) {
    const msg = allMessagesCache.find(m => m.id === msgId);
    if (!msg) return;

    editingMsgId = msgId;
    const typeSelect = document.getElementById('editTypeSelect');
    if (typeSelect) typeSelect.value = 'content';

    if (editContentInput) {
        editContentInput.innerHTML = parseContent(msg.content || '').replace(/\n/g, '<br>');
        editContentInput.querySelectorAll('img.inline-photo').forEach(img => {
            img.removeAttribute('onclick');
            img.style.maxWidth = '100%';
            img.style.maxHeight = '200px';
            img.style.borderRadius = '8px';
            img.style.margin = '8px 0';
        });
    }

    const timeInput = document.getElementById('editTimeInput');
    if (timeInput && msg.created_at) timeInput.value = new Date(msg.created_at).toISOString().slice(0, 16);

    const letterInput = document.getElementById('editLetterInput');
    if (letterInput) letterInput.value = msg.avatar_letter || '';

    const colorInput = document.getElementById('editColorInput');
    if (colorInput) colorInput.value = msg.avatar_color || '';

    if (editEmojiPicker) editEmojiPicker.style.display = 'none';
    handleEditTypeChange();
    if (editModal) editModal.classList.add('show');
}

function closeEditModal() {
    if (editModal) editModal.classList.remove('show');
    editingMsgId = null;
}

function handleEditTypeChange() {
    const typeSelect = document.getElementById('editTypeSelect');
    if (!typeSelect) return;

    const type = typeSelect.value;
    if (editContentContainer) editContentContainer.style.display = type === 'content' ? 'block' : 'none';

    const timeInput = document.getElementById('editTimeInput');
    if (timeInput) timeInput.style.display = type === 'time' ? 'block' : 'none';

    const letterInput = document.getElementById('editLetterInput');
    if (letterInput) letterInput.style.display = type === 'letter' ? 'block' : 'none';

    const colorInput = document.getElementById('editColorInput');
    if (colorInput) colorInput.style.display = type === 'color' ? 'block' : 'none';
}

async function saveEdit() {
    if (!editingMsgId) return;
    const typeSelect = document.getElementById('editTypeSelect');
    const type = typeSelect ? typeSelect.value : 'content';
    let updateData = {};

    if (type === 'content') {
        updateData = { content: getEditorContent(editContentInput) };
    } else if (type === 'time') {
        const val = document.getElementById('editTimeInput')?.value;
        if (!val) return alert('时间不能为空');
        updateData = { created_at: new Date(val).toISOString() };
    } else if (type === 'letter') {
        const val = document.getElementById('editLetterInput')?.value.trim();
        if (!val) return alert('字母不能为空');
        updateData = { avatar_letter: val };
    } else if (type === 'color') {
        const val = document.getElementById('editColorInput')?.value.trim();
        if (!val) return alert('颜色不能为空');
        updateData = { avatar_color: val };
    }

    try {
        const { error } = await supabaseClient.from('messages').update(updateData).eq('id', editingMsgId);
        if (error) throw error;
        closeEditModal();
        loadMessages();
    } catch (error) {
        alert('修改失败：' + error.message);
    }
}

async function deleteMessageUser(msgId) {
    if (!confirm('确定要删除这条留言吗？')) return;
    try {
        const { error, count } = await supabaseClient
            .from('messages')
            .delete({ count: 'exact' })
            .eq('id', msgId)
            .eq('device_id', deviceId);
        if (error) throw error;
        if (count === 0) alert('删除失败：您不是发布者或留言已不存在。');
        else loadMessages();
    } catch (error) {
        alert('删除失败：' + error.message);
    }
}

async function deleteMessageAdmin(msgId) {
    if (!confirm('管理员确认删除？')) return;
    try {
        const { error } = await supabaseClient.from('messages').delete().eq('id', msgId);
        if (error) throw error;
        loadMessages();
    } catch (error) {
        alert('删除失败：' + error.message);
    }
}

function prepareReply(mainId, authorName) {
    currentReplyId = mainId;
    if (replyText) replyText.textContent = `正在回复 @${authorName}：`;
    if (replyHint) replyHint.style.display = 'flex';
    messageInput?.focus();
}

function cancelReply() {
    currentReplyId = null;
    if (replyHint) replyHint.style.display = 'none';
}

async function postMessage() {
    const content = getEditorContent(messageInput);
    if (!content) return;

    submitBtn.disabled = true;
    submitBtn.textContent = '发表中...';
    if (statusSpan) statusSpan.textContent = '';

    try {
        const insertData = {
            content,
            author: '匿名用户',
            device_id: deviceId
        };
        if (currentReplyId) insertData.parent_id = currentReplyId;

        const { error } = await supabaseClient.from('messages').insert([insertData]);
        if (error) throw error;

        messageInput.innerHTML = '';
        if (statusSpan) {
            statusSpan.textContent = '发表成功！';
            statusSpan.style.color = '#2e7d32';
        }
        cancelReply();
        await loadMessages();
    } catch (error) {
        console.error('发表失败:', error);
        if (statusSpan) {
            statusSpan.textContent = '发表失败，请重试。';
            statusSpan.style.color = '#d32f2f';
        }
    } finally {
        submitBtn.textContent = '发表';
        checkSubmitState();
    }
}

async function toggleLike(msgId) {
    const isLiked = likedMessages.includes(msgId);
    try {
        if (isLiked) {
            await supabaseClient.rpc('decrement_likes', { msg_id: msgId });
            likedMessages = likedMessages.filter(id => id !== msgId);
        } else {
            await supabaseClient.rpc('increment_likes', { msg_id: msgId });
            likedMessages.push(msgId);
        }
        localStorage.setItem('dorm_liked_messages', JSON.stringify(likedMessages));
        await loadMessages();
    } catch (error) {
        console.error('点赞操作失败:', error);
    }
}

async function copyMessage(btnElement) {
    try {
        await navigator.clipboard.writeText(btnElement.getAttribute('data-content'));
        btnElement.textContent = '已复制';
        setTimeout(() => btnElement.textContent = '复制', 2000);
    } catch (err) {
        alert('复制失败，请手动选中复制。');
    }
}

function showPreview(url) {
    const previewModal = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    if (!previewModal || !previewImg) return;
    previewImg.src = url;
    previewModal.classList.add('show');
}

window.TerminalContext = {
    getAdmin: () => isAdminMode,
    setAdmin: (flag) => {
        isAdminMode = flag;
        if (adminModeBtn) {
            adminModeBtn.textContent = flag ? '退出终端管理' : '终端';
            adminModeBtn.style.color = flag ? 'var(--text-main)' : 'var(--text-muted)';
        }
        loadMessages();
    }
};

if (localStorage.getItem('dorm_theme') === 'dark') {
    document.body.classList.add('dark-mode');
}

window.onload = () => {
    loadMessages();
    checkSubmitState();
};
