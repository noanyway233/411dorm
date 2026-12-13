const SUPABASE_URL = 'https://supabase-gfxqofwv-kong.sealoshzh.site';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlzcyI6InN1cGFiYXNlIiwiaWF0IjoxNzg0NTkyMDAwLCJleHAiOjQxMDI0NDQ4MDB9.AACKaOqHFbTNdQ84xmtRME5htFfJcobgsjJpM_6w44s';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let allArticles = []; 
let isAdminMode = false;

function showView(viewName) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    document.getElementById('view-' + viewName).classList.add('active');
    window.scrollTo(0, 0);
}
async function loadArticles() {
    const listEl = document.getElementById('articleList');
    if(!listEl) return;
    listEl.innerHTML = '<p style="color:var(--text-muted); text-align:center; grid-column: 1/-1;">正在加载文章...</p>';

    try {
        const { data, error } = await supabaseClient.from('articles').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        allArticles = data || [];
        filterArticles(); 
    } catch (err) {
        console.error('文章加载失败:', err);
        listEl.innerHTML = `<div style="color:#d32f2f; text-align:center; grid-column: 1/-1; padding: 40px 20px;"><p style="font-weight:bold;">加载失败</p><p>${err.message}</p><button onclick="loadArticles()" style="margin-top:15px; padding:10px 24px; border-radius:30px; border:none; background:var(--primary); color:#fff; cursor:pointer;">重新加载</button></div>`;
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m]));
}
function filterArticles() {
    const keyword = document.getElementById('searchInput').value.toLowerCase();
    const sort = document.getElementById('sortSelect').value;
    const listEl = document.getElementById('articleList');

    let filtered = allArticles.filter(a => (a.title && a.title.toLowerCase().includes(keyword)) || (a.author && a.author.toLowerCase().includes(keyword)));
    if (sort === 'oldest') filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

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
            <button class="delete-article-btn" onclick="deleteArticle(event, ${article.id})">✕</button>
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
        await supabaseClient.from('articles').delete().eq('id', id);
        await loadArticles();
    } catch (err) { alert('删除失败: ' + err.message); }
}
function toggleArticleAdmin() {
    const btn = document.getElementById('adminToggleBtn');
    if (isAdminMode) {
        isAdminMode = false;
        document.body.classList.remove('admin-mode');
        btn.textContent = '管理员';
        btn.style.color = 'var(--text-muted)';
        btn.style.borderColor = 'var(--border-light)';
    } else {
        const pwd = prompt('请输入管理员密码：');
        if (pwd === '2013723Qaz') {
            isAdminMode = true;
            document.body.classList.add('admin-mode');
            btn.textContent = '退出管理';
            btn.style.color = '#d32f2f';
            btn.style.borderColor = '#d32f2f';
        } else if (pwd !== null) alert('密码错误！');
    }
}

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
}function execCmd(command, value = null) { document.execCommand(command, false, value); document.getElementById('articleBody').focus(); }
function insertTable() { document.execCommand('insertHTML', false, `<table style="width:100%; border-collapse:collapse; margin:10px 0; border:1px solid #ccc;"><tr><td style="border:1px solid #ccc; padding:8px;">表头1</td><td style="border:1px solid #ccc; padding:8px;">表头2</td></tr><tr><td style="border:1px solid #ccc; padding:8px;">内容1</td><td style="border:1px solid #ccc; padding:8px;">内容2</td></tr></table><p><br></p>`); }
function insertTOC() { document.execCommand('insertHTML', false, `<div style="border:1px solid #ddd; padding:15px; background:#f9f9f9; border-radius:8px; margin-bottom:20px; color:#333;"><b style="display:block; margin-bottom:10px; text-align:center;">目录 [隐藏]</b><ul style="margin:0; padding-left:20px; line-height:1.8;"><li>1 简介</li><li>2 内容</li><li>3 总结</li></ul></div><p><br></p>`); }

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
    } catch (err) { alert('图片上传失败'); }
    input.value = '';
}
const emojiList = ["Alien.png", "Angry face with horns.gif", "Angry face.png", "Anxious face with sweat.png", "Beaming face with smiling eyes.png", "Clown face.png", "Cold face.png", "Disappointed face.png", "Dotted line face.png", "Drooling face.png", "Exploding head.png", "Expressionless face.png", "Face blowing a kiss.png", "Face exhaling.png", "Face holding back tears.png", "Face in clouds.png", "Face savoring food.png", "Face screaming in fear.png", "Face vomiting.png", "Face with crossed-out eyes.png", "Face with hand over mouth.png", "Face with head-bandage.png", "Face with medical mask.png", "Face with monocle.png", "Face with open eyes and hand over mouth.png", "Face with open mouth.png", "Face with peeking eye.png", "Face with raised eyebrow.png", "Face with rolling eyes.png", "Face with spiral eyes.png", "Face with symbols on mouth.png", "Face with tears of joy.png", "Face with thermometer.png", "Face with tongue.png", "Face without mouth.png", "Fearful face.png", "Ghost.png", "Goblin.png", "Grimacing face.png", "Grinning face with big eyes.png", "Grinning face with smiling eyes.png", "Grinning face with sweat.png", "Grinning face.png", "Grinning squinting face.png", "Head shaking horizontally.png", "Head shaking vertically.png", "Hot face.png", "Kissing face with closed eyes.png", "Kissing face with smiling eyes.png", "Kissing face.png", "Loudly crying face.png", "Lying face.png", "Melting face.png", "Money-mouth face.png", "Nauseated face.png", "Nerd face.png", "Neutral face.png", "Partying face.png", "Pensive face.png", "Pile of poo.png", "Pleading face.png", "Pouting face.png", "Relieved face.png", "Robot.png", "Rolling on the floor laughing.png", "Sad but relieved face.png", "Saluting face.png", "Shaking face.png", "Shushing face.png", "Skull and crossbones.png", "Skull.png", "Sleeping face.png", "Sleepy face.png", "Slightly smiling face.png", "Smiling face with halo.png", "Smiling face with heart-eyes.png", "Smiling face with hearts.png", "Smiling face with horns.gif", "Smiling face with open hands.png", "Smiling face with smiling eyes.png", "Smiling face with sunglasses.png", "Smiling face with tear.png", "Smiling face.png", "Smirking face.png", "Sneezing face.png", "Squinting face with tongue.png", "Star-struck.png", "Thinking face.png", "Tired face.png", "Unamused face.png", "Upside-down face.png", "Waving hand.gif", "Winking face with tongue.png", "Winking face.png", "Woozy face.png", "Zany face.png", "Zipper-mouth face.png"];

function initEmojiPicker() {
    const picker = document.getElementById('emojiPicker');
    if (!picker) return;
    emojiList.forEach(imgName => {
        const img = document.createElement('img');
        img.src = `assets/emoji/${encodeURIComponent(imgName)}`;
        img.style.cssText = "width: 100%; height: 40px; object-fit: contain; cursor: pointer; border-radius: 6px;";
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
document.addEventListener('click', () => {
    const picker = document.getElementById('emojiPicker');
    if(picker) picker.style.display = 'none';
});

async function publishArticle() {
    const author = document.getElementById('articleAuthor').value.trim();
    const title = document.getElementById('articleTitle').value.trim();
    const content = document.getElementById('articleBody').innerHTML.trim();

    if (!author) return alert('作者昵称不能为空！');
    if (!title) return alert('文章标题不能为空！');
    if (!content || content === '<br>' || content === '<p><br></p>') return alert('文章正文不能为空！');

    const btn = document.querySelector('.publish-btn');
    btn.textContent = '发布中...'; btn.disabled = true;

    try {
        await supabaseClient.from('articles').insert([{ author: author, title: title, content: content }]);
        document.getElementById('articleAuthor').value = '';
        document.getElementById('articleTitle').value = '';
        document.getElementById('articleBody').innerHTML = '';
        await loadArticles(); showView('list'); alert('发布成功！');
    } catch (err) { alert('发布失败：' + (err.message || '未知错误')); } 
    finally { btn.textContent = '发布'; btn.disabled = false; }
}

window.onload = () => { if (document.getElementById('view-list')) loadArticles(); };
