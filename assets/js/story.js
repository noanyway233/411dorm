const timelineEvents = [
    {
        date: '2026.09',
        title: '初遇 411',
        desc: '十二个人从709来到同一间寝室,收拾床铺,熟悉新环境,411的故事正式开始',
        tag: '开学'
    },
    {
        date: '2026.11',
        title: '运动会与集体活动',
        desc: '为班级加油、在操场上留下照片,记录属于411的青春瞬间。',
        tag: '活动'
    },
    {
        date: '2026.11.24',
        title: '411网站上线',
        desc: '从静态页面到留言板、社区文章,"青蛙"一点一点把网站做了出来',
        tag: '纪念'
    },
        {
        date: '2026.12.24(平安夜?)',
        title: '411乃至709史上最大批斗会',
        desc: '该会议从最初为班级部分事件进行批判,到规定"411条约",最后再到室内成员之间的互相批判,每一句话都值得纪念',
        tag: '会议'
    },
    {
        date: '2026.12',
        title: '我们的故事继续',
        desc: '时间还在往前走,411的故事也会继续更新',
        tag: '未完待续'
    }
];

function renderTimeline() {
    const timelineEl = document.getElementById('timeline');
    if (!timelineEl) return;

    timelineEl.innerHTML = '';
    timelineEvents.forEach(event => {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        item.innerHTML = `
            <span class="timeline-dot"></span>
            <div class="timeline-card">
                <div class="timeline-date">${event.date}</div>
                <h3 class="timeline-title">${event.title}</h3>
                <p class="timeline-desc">${event.desc}</p>
                ${event.tag ? `<span class="timeline-tag">${event.tag}</span>` : ''}
            </div>
        `;
        timelineEl.appendChild(item);
    });
}

function showPreview(url) {
    const modal = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    if (!modal || !previewImg) return;
    previewImg.src = url;
    modal.classList.add('show');
}

window.onload = () => {
    renderTimeline();
};