const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1';
const APPWRITE_PROJECT_ID = '6b26918a0016483c14ae';
const DATABASE_ID = '6b2694ef001252632337';
const TABLE_ID = 'articles';
const BUCKET_ID = '6b26519500104ba0539e';

const { Client, TablesDB, Databases, Storage, ID, Query } = Appwrite;

const client = new Client()
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID);

const tablesDB = TablesDB ? new TablesDB(client) : null;
const databases = Databases ? new Databases(client) : null;
const storage = Storage ? new Storage(client) : null;

let allArticles = [];
let isAdminMode = false;

function showView(viewName) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    const target = document.getElementById('view-' + viewName);
    if (target) target.classList.add('active');
    window.scrollTo(0, 0);
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[m]));
}

async function loadArticles() {
    const listEl = document.getElementById('articleList');
    if (!listEl) return;

    listEl.innerHTML = '<p style="color:var(--text-muted); text-align:center; grid-column:1/-1;">正在加载文章...</p>';

    try {
        let rows = [];

        if (tablesDB) {
            const result = await tablesDB.listRows({
                databaseId: DATABASE_ID,
                tableId: TABLE_ID,
                queries: [Query.orderDesc('$createdAt'), Query.limit(100)]
            });
            rows = result.rows || result.documents || [];
        } else if (databases) {
            const result = await databases.listDocuments(
                DATABASE_ID,
                TABLE_ID,
                [Query.orderDesc('$createdAt'), Query.limit(100)]
            );
            rows = result.documents || [];
        } else {
            throw new Error('Appwrite SDK 未正确加载');
        }

        allArticles = rows.map(row => ({
            id: row.$id,
            author: row.author || '',
            title: row.title || '',
            content: row.content || '',
            created_at: row.$createdAt || new Date().toISOString()
        }));

        filterArticles();
    } catch (err) {
        console.error('文章加载失败:', err);
        listEl.innerHTML = `
            <div style="color:#d32f2f; text-align:center; grid-column:1/-1; padding:40px 20px; background:var(--card-bg); border-radius:16px; border:1px solid var(--border-light);">
                <p style="font-weight:bold; margin-bottom:8px; font-size:18px;">文章加载失败</p>
                <p style="font-size:14px; background:rgba(255,0,0,0.05); padding:12px; border-radius:8px; word-break:break-all;">${escapeHTML(err.message || '请检查 Appwrite 权限和 Hostname 配置')}</p>
                <button onclick="loadArticles()" style="margin-top:15px; padding:10px 24px; border-radius:30px; border:none; background:var(--primary); color:var(--bg-color); cursor:pointer; font-weight:bold;">重新加载</button>
            </div>
        `;
    }
}

function filterArticles() {
    const keyword = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const sort = document.getElementById('sortSelect')?.value || 'newest';
    const listEl = document.getElementById('articleList');
    if (!listEl) return;

    let filtered = allArticles.filter(a =>
        (a.title && a.title.toLowerCase().includes(keyword)) ||
        (a.author && a.author.toLowerCase().includes(keyword))
    );

    filtered.sort((a, b) => {
        const ta = new Date(a.created_at).getTime();
        const tb = new Date(b.created_at).getTime();
        return sort === 'oldest' ? ta - tb : tb - ta;
    });

    if (filtered.length === 0) {
        listEl.innerHTML = '<p style="color:var(--text-muted); text-align:center; grid-column:1/-1; margin-top:40px;">暂无文章，点击右下角按钮发布第一篇吧！</p>';
        return;
    }

    listEl.innerHTML = '';
    filtered.forEach(article => {
        const card = document.createElement('div');
        card.className = 'article-card';
        card.onclick = () => openArticle(article.id);
        card.innerHTML = `
            <button class="delete-article-btn" onclick="deleteArticle(event, '${article.id}')" title="删除文章">✕</button>
            <h3>${escapeHTML(article.title)}</h3>
            <div class="author">${escapeHTML(article.author)}</div>
        `;
        listEl.appendChild(card);
    });
}

async function deleteArticle(event, id) {
    event.stopPropagation();
    if (!confirm('确定要删除这篇文章吗？')) return;

    try {
        if (tablesDB) {
            await tablesDB.deleteRow({
                databaseId: DATABASE_ID,
                tableId: TABLE_ID,
                rowId: id
            });
        } else if (databases) {
            await databases.deleteDocument(DATABASE_ID, TABLE_ID, id);
        }
        await loadArticles();
    } catch (err) {
        console.error('删除失败:', err);
        alert('删除失败：' + (err.message || '请检查 DELETE 权限'));
    }
}

function openArticle(id) {
    const article = allArticles.find(a => String(a.id) === String(id));
    if (!article) return;

    const dateStr = new Date(article.created_at).toLocaleDateString('zh-CN', {
        year: 'numeric', month: 'long', day: 'numeric'
    });

    document.getElementById('detailContent').innerHTML = `
        <h1 class="article-detail-title">${escapeHTML(article.title)}</h1>
        <div class="article-detail-meta">作者: ${escapeHTML(article.author)} | 发布于: ${dateStr}</div>
        <div class="article-detail-body">${article.content}</div>
    `;
    showView('detail');
}

function execCmd(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('articleBody')?.focus();
}

function insertTable() {
    const tableHTML = `
        <table style="width:100%; border-collapse:collapse; margin:10px 0; border:1px solid #ccc;">
            <tr><td style="border:1px solid #ccc; padding:8px;">表头1</td><td style="border:1px solid #ccc; padding:8px;">表头2</td></tr>
            <tr><td style="border:1px solid #ccc; padding:8px;">内容1</td><td style="border:1px solid #ccc; padding:8px;">内容2</td></tr>
        </table><p><br></p>
    `;
    document.execCommand('insertHTML', false, tableHTML);
}

function insertTOC() {
    const tocHTML = `
        <div style="border:1px solid #ddd; padding:15px; background:#f9f9f9; border-radius:8px; margin-bottom:20px; color:#333;">
            <b style="display:block; margin-bottom:10px; text-align:center;">目录 [隐藏]</b>
            <ul style="margin:0; padding-left:20px; line-height:1.8;">
                <li>1 简介</li>
                <li>2 详细内容</li>
                <li>3 总结</li>
            </ul>
        </div><p><br></p>
    `;
    document.execCommand('insertHTML', false, tocHTML);
}

function isBucketMissingError(err) {
    const msg = String(err?.message || err || '').toLowerCase();
    return msg.includes('bucket') && (msg.includes('not found') || msg.includes('could not be found') || msg.includes('404'));
}

async function uploadFileToAppwrite(file) {
    if (!storage) throw new Error('Storage SDK 未初始化');
    const fileId = ID.unique();
    let uploaded;

    try {
        uploaded = await storage.createFile({
            bucketId: BUCKET_ID,
            fileId,
            file
        });
    } catch (err1) {
        try {
            uploaded = await storage.createFile(BUCKET_ID, fileId, file);
        } catch (err2) {
            throw err2 || err1;
        }
    }

    const realFileId = uploaded?.$id || fileId;
    let urlObj;

    try {
        urlObj = storage.getFileView({
            bucketId: BUCKET_ID,
            fileId: realFileId
        });
    } catch (err1) {
        try {
            urlObj = storage.getFileView(BUCKET_ID, realFileId);
        } catch (err2) {
            urlObj = storage.getFileDownload(BUCKET_ID, realFileId);
        }
    }

    const url = typeof urlObj === 'string'
        ? urlObj
        : (urlObj?.href || urlObj?.toString?.() || '');

    if (!url || url === '[object Object]') throw new Error('无法获取图片访问地址');
    return url;
}

function insertCompressedBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('读取图片失败'));
        reader.onload = function(e) {
            const img = new Image();
            img.onerror = () => reject(new Error('解析图片失败'));
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const maxWidth = 420;
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                let quality = 0.65;
                let base64 = canvas.toDataURL('image/jpeg', quality);

                while (base64.length > 13500 && quality > 0.2) {
                    quality -= 0.1;
                    base64 = canvas.toDataURL('image/jpeg', quality);
                }

                while (base64.length > 13500 && canvas.width > 160) {
                    const newWidth = Math.round(canvas.width * 0.8);
                    const newHeight = Math.round(canvas.height * 0.8);
                    canvas.width = newWidth;
                    canvas.height = newHeight;
                    const c2 = canvas.getContext('2d');
                    c2.drawImage(img, 0, 0, newWidth, newHeight);
                    base64 = canvas.toDataURL('image/jpeg', 0.5);
                }

                if (base64.length > 15000) return reject(new Error('图片压缩后仍过大'));

                const editor = document.getElementById('articleBody');
                if (!editor) return reject(new Error('编辑器不存在'));
                editor.focus();
                document.execCommand('insertHTML', false, `<img src="${base64}" style="max-width:100%; border-radius:8px; margin:10px 0;">`);
                resolve();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

async function uploadArticleImage(input) {
    const files = Array.from(input.files || []);
    if (!files.length) return;

    const editor = document.getElementById('articleBody');
    if (!editor) return;

    const btn = document.querySelector('.publish-btn');
    const oldBtnText = btn ? btn.textContent : '';
    if (btn) {
        btn.disabled = true;
        btn.textContent = '上传图片中...';
    }

    for (const file of files) {
        if (!file.type || !file.type.startsWith('image/')) {
            alert(`文件 ${file.name} 不是图片`);
            continue;
        }

        if (file.size > 40 * 1024 * 1024) {
            alert(`图片 ${file.name} 超过 40MB，请压缩后再上传`);
            continue;
        }

        try {
            editor.focus();
            const url = await uploadFileToAppwrite(file);
            document.execCommand('insertHTML', false, `<img src="${url}" style="max-width:100%; border-radius:8px; margin:10px 0;">`);
        } catch (err) {
            console.error('图片上传失败:', err);
            if (isBucketMissingError(err)) {
                alert(`未找到存储桶 "${BUCKET_ID}"，已尝试压缩为小图插入。\n请在 Appwrite 控制台 Storage 创建 ID 为 ${BUCKET_ID} 的 Bucket，并给 Any 角色 Read、Create 权限。`);
                try {
                    await insertCompressedBase64(file);
                } catch (fallbackErr) {
                    alert('图片压缩失败：' + fallbackErr.message);
                }
            } else {
                alert('图片上传失败：' + (err.message || '请检查 Storage 权限与 BUCKET_ID'));
            }
        }
    }

    input.value = '';
    if (btn) {
        btn.disabled = false;
        btn.textContent = oldBtnText || '发布';
    }
}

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

function initEmojiPicker() {
    const picker = document.getElementById('emojiPicker');
    if (!picker) return;

    picker.innerHTML = '';
    emojiList.forEach(imgName => {
        const img = document.createElement('img');
        img.src = `assets/emoji/${encodeURIComponent(imgName)}`;
        img.loading = 'lazy';
        img.alt = imgName;
        img.onclick = (e) => {
            e.stopPropagation();
            const editor = document.getElementById('articleBody');
            if (!editor) return;
            editor.focus();
            document.execCommand('insertHTML', false, `<img src="assets/emoji/${encodeURIComponent(imgName)}" style="width:1.5em; height:1.5em; vertical-align:middle; margin:0 2px;" data-name="${imgName}">`);
            picker.style.display = 'none';
        };
        picker.appendChild(img);
    });
}
initEmojiPicker();

function toggleEmojiPicker(event) {
    if (event) event.stopPropagation();
    const picker = document.getElementById('emojiPicker');
    if (!picker) return;
    picker.style.display = picker.style.display === 'grid' ? 'none' : 'grid';
}

document.addEventListener('click', () => {
    const picker = document.getElementById('emojiPicker');
    if (picker) picker.style.display = 'none';
});

(async function bindEmojiPickerStopPropagation() {
    const picker = document.getElementById('emojiPicker');
    if (picker) picker.addEventListener('click', e => e.stopPropagation());
})();

async function publishArticle() {
    const author = document.getElementById('articleAuthor').value.trim();
    const title = document.getElementById('articleTitle').value.trim();
    const content = document.getElementById('articleBody').innerHTML.trim();

    if (!author) return alert('作者昵称不能为空！');
    if (!title) return alert('文章标题不能为空！');
    if (!content || content === '<br>' || content === '<p><br></p>') return alert('文章正文不能为空！');

    if (content.length > 16300) {
        return alert('正文内容过长（Appwrite 单列上限 16383 字符），请删减文字或减少图片数量。');
    }

    const btn = document.querySelector('.publish-btn');
    btn.textContent = '发布中...';
    btn.disabled = true;

    const payload = { author, title, content };

    try {
        if (tablesDB) {
            try {
                await tablesDB.createRow({
                    databaseId: DATABASE_ID,
                    tableId: TABLE_ID,
                    rowId: ID.unique(),
                    rowData: payload
                });
            } catch (err1) {
                const msg = String(err1?.message || '').toLowerCase();
                if (msg.includes('rowdata') || msg.includes('data')) {
                    await tablesDB.createRow({
                        databaseId: DATABASE_ID,
                        tableId: TABLE_ID,
                        rowId: ID.unique(),
                        data: payload
                    });
                } else {
                    throw err1;
                }
            }
        } else if (databases) {
            await databases.createDocument(DATABASE_ID, TABLE_ID, ID.unique(), payload);
        } else {
            throw new Error('Appwrite SDK 未正确加载');
        }

        document.getElementById('articleAuthor').value = '';
        document.getElementById('articleTitle').value = '';
        document.getElementById('articleBody').innerHTML = '';

        await loadArticles();
        showView('list');
        alert('发布成功！');
    } catch (err) {
        console.error('发布失败:', err);
        alert('发布失败：' + (err.message || '请检查 Appwrite 权限和字段状态'));
    } finally {
        btn.textContent = '发布';
        btn.disabled = false;
    }
}

window.TerminalContext = {
    getAdmin: () => isAdminMode,
    setAdmin: (flag) => {
        isAdminMode = flag;
        document.body.classList.toggle('admin-mode', flag);

        const btn = document.getElementById('adminToggleBtn');
        if (btn) {
            btn.textContent = flag ? '退出终端管理' : '终端';
            btn.style.color = flag ? '#d32f2f' : 'var(--text-muted)';
            btn.style.borderColor = flag ? '#d32f2f' : 'var(--border-light)';
        }
        filterArticles();
    }
};

if (localStorage.getItem('dorm_theme') === 'dark') {
    document.body.classList.add('dark-mode');
}

window.onload = () => {
    if (document.getElementById('view-list')) {
        loadArticles();
    }
};
