const SUPABASE_URL = 'https://hihtkjadjgtljmdkouw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhpaHRramFkamd0bGpqbWRrb3V3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ2OTAxOTAsImV4cCI6MjExMDI2NjE5MH0.WqBgiY2aDQqmKEknRaKSsPFu0kk27-KmmEBkX_91Ec0';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let allArticles = []; 

// ================= 视图控制 =================
function showView(viewName) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    document.getElementById('view-' + viewName).classList.add('active');
    window.scrollTo(0, 0);
}

// ================= 获取并渲染列表 =================
async function loadArticles() {
    const listEl = document.getElementById('articleList');
    if(!listEl) return;

    listEl.innerHTML = '<p style="color:var(--text-muted); text-align:center; grid-column: 1/-1;">正在加载文章...</p>';

    try {
        const { data, error } = await supabaseClient
            .from('articles')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        allArticles = data || [];
        filterArticles(); // 初始渲染
    } catch (err) {
        console.error('文章加载失败真实原因:', err);
        // 把真实的错误信息直接显示在屏幕上
        let errorMsg = err.message || '网络连接异常，请检查网络或代理。';
        if (errorMsg.includes('relation "public.articles" does not exist')) {
            errorMsg = '数据库未创建 articles 表，请去 Supabase 运行建表 SQL！';
        } else if (errorMsg.includes('permission denied')) {
            errorMsg = '没有读取权限，请检查 Supabase 的 RLS 策略！';
        } else if (errorMsg.includes('Failed to fetch')) {
            errorMsg = '网络被拦截，请检查网络环境！';
        }
        
        listEl.innerHTML = `
            <div style="color:#d32f2f; text-align:center; grid-column: 1/-1; padding: 40px 20px; background:var(--card-bg); border-radius:16px; border:1px solid var(--border-light);">
                <p style="font-weight:bold; margin-bottom:8px; font-size:18px;">文章加载失败</p>
                <p style="font-size:14px; background:rgba(255,0,0,0.05); padding:12px; border-radius:8px; word-break:break-all;">${errorMsg}</p>
                <button onclick="loadArticles()" style="margin-top:15px; padding:10px 24px; border-radius:30px; border:none; background:var(--primary); color:var(--bg-color); cursor:pointer; font-weight:bold;">重新加载</button>
            </div>
        `;
    }
}

// ================= 搜索与排序 =================
function filterArticles() {
    const keyword = document.getElementById('searchInput').value.toLowerCase();
    const sort = document.getElementById('sortSelect').value;
    const listEl = document.getElementById('articleList');

    // 过滤
    let filtered = allArticles.filter(a => 
        (a.title && a.title.toLowerCase().includes(keyword)) || 
        (a.author && a.author.toLowerCase().includes(keyword))
    );

    // 排序
    if (sort === 'oldest') {
        filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    // 渲染
    if (filtered.length === 0) {
        listEl.innerHTML = '<p style="color:var(--text-muted); text-align:center; grid-column: 1/-1; margin-top: 40px;">暂无文章，点击右下角按钮发布第一篇吧！</p>';
        return;
    }

    listEl.innerHTML = '';
    filtered.forEach(article => {
        const card = document.createElement('div');
        card.className = 'article-card';
        card.onclick = () => openArticle(article.id);
        card.innerHTML = `
            <h3>${escapeHTML(article.title)}</h3>
            <div class="author">${escapeHTML(article.author)}</div>
        `;
        listEl.appendChild(card);
    });
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]));
}

// ================= 查看文章详情 =================
function openArticle(id) {
    const article = allArticles.find(a => a.id === id);
    if (!article) return;

    const dateStr = new Date(article.created_at).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
    
    document.getElementById('detailContent').innerHTML = `
        <h1 class="article-detail-title">${escapeHTML(article.title)}</h1>
        <div class="article-detail-meta">作者: ${escapeHTML(article.author)} | 发布于: ${dateStr}</div>
        <div class="article-detail-body">${article.content}</div>
    `;
    showView('detail');
}

// ================= 富文本编辑器逻辑 =================
// 使用 document.execCommand 快速实现富文本功能
function execCmd(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('articleBody').focus();
}

// 插入表格
function insertTable() {
    const tableHTML = `
        <table style="width:100%; border-collapse:collapse; margin:10px 0; border:1px solid #ccc;">
            <tr><td style="border:1px solid #ccc; padding:8px;">表头1</td><td style="border:1px solid #ccc; padding:8px;">表头2</td></tr>
            <tr><td style="border:1px solid #ccc; padding:8px;">内容1</td><td style="border:1px solid #ccc; padding:8px;">内容2</td></tr>
        </table><p><br></p>
    `;
    document.execCommand('insertHTML', false, tableHTML);
}

// 插入简单的目录占位符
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

// 插入图片
async function uploadArticleImage(input) {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return alert('图片不能超过 2MB');

    const editor = document.getElementById('articleBody');
    editor.focus();
    
    try {
        const filePath = `articles/${Date.now()}-${file.name}`;
        const { error } = await supabaseClient.storage.from('message-images').upload(filePath, file);
        if (error) throw error;
        const { data } = supabaseClient.storage.from('message-images').getPublicUrl(filePath);
        
        document.execCommand('insertHTML', false, `<img src="${data.publicUrl}" style="max-width:100%; border-radius:8px; margin:10px 0;">`);
    } catch (err) {
        console.error(err);
        alert('图片上传失败');
    }
    input.value = '';
}

// ================= 表情包逻辑 =================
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
    emojiList.forEach(imgName => {
        const img = document.createElement('img');
        img.src = `assets/emoji/${encodeURIComponent(imgName)}`;
        img.loading = "lazy";
        img.style.cssText = "width: 100%; height: 40px; object-fit: contain; cursor: pointer; border-radius: 6px; transition: transform 0.2s;";
        
        // 悬停放大效果
        img.onmouseover = () => img.style.transform = 'scale(1.1)';
        img.onmouseout = () => img.style.transform = 'scale(1)';
        
        img.onclick = (e) => {
            e.stopPropagation();
            const editor = document.getElementById('articleBody');
            editor.focus();
            document.execCommand('insertHTML', false, `<img src="assets/emoji/${encodeURIComponent(imgName)}" style="width: 1.5em; height: 1.5em; vertical-align: middle; margin: 0 2px;">`);
            picker.style.display = 'none';
        };
        picker.appendChild(img);
    });
}
initEmojiPicker();

function toggleEmojiPicker(event) {
    if(event) event.stopPropagation();
    const picker = document.getElementById('emojiPicker');
    picker.style.display = picker.style.display === 'grid' ? 'none' : 'grid';
}

// 全局点击关闭表情面板
document.addEventListener('click', () => {
    const picker = document.getElementById('emojiPicker');
    if(picker) picker.style.display = 'none';
});

// ================= 发布文章 =================
async function publishArticle() {
    const author = document.getElementById('articleAuthor').value.trim();
    const title = document.getElementById('articleTitle').value.trim();
    const content = document.getElementById('articleBody').innerHTML.trim();

    if (!author) return alert('作者昵称不能为空！');
    if (!title) return alert('文章标题不能为空！');
    // 如果只敲了空格或换行，视为空
    if (!content || content === '<br>' || content === '<p><br></p>') return alert('文章正文不能为空！');

    const btn = document.querySelector('.publish-btn');
    btn.textContent = '发布中...';
    btn.disabled = true;

    try {
        const { error } = await supabaseClient.from('articles').insert([
            { author: author, title: title, content: content }
        ]);
        if (error) throw error;

        // 清空表单
        document.getElementById('articleAuthor').value = '';
        document.getElementById('articleTitle').value = '';
        document.getElementById('articleBody').innerHTML = '';
        
        // 重新加载并返回列表
        await loadArticles();
        showView('list');
        alert('发布成功！');

    } catch (err) {
        console.error('发布失败详情:', err);
        alert('发布失败，请检查网络或数据库权限！\n错误信息: ' + (err.message || '未知错误'));
    } finally {
        btn.textContent = '发布';
        btn.disabled = false;
    }
}

// ================= 初始化 =================
window.onload = () => {
    if (document.getElementById('view-list')) {
        loadArticles();
    }
};
