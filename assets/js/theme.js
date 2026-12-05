// 初始化主题
function initTheme() {
    if (localStorage.getItem('dorm_theme') === 'dark') {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
}

// 监听 storage 事件，实现多标签页主题同步
window.addEventListener('storage', (e) => {
    if (e.key === 'dorm_theme') {
        initTheme();
    }
});

// 立即执行一次
initTheme();