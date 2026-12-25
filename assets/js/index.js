const members = [
    { name: "彭皮晏", role: "室长", letter: "彭" }, { name: "青蛙", role: "室长", letter: "青" },
    { name: "曾一般", role: "?!萧炎!?", letter: "曾" }, { name: "杨填文", role: "成员", letter: "杨" },
    { name: "汪汪", role: "成员", letter: "汪" }, { name: "杨博俊", role: "成员", letter: "杨" },
    { name: "嘉铭罗", role: "成员", letter: "嘉" }, { name: "胡坤坤", role: "成员", letter: "胡" },
    { name: "吴鸡鸡", role: "成员", letter: "吴" }, { name: "郑一铭", role: "成员", letter: "郑" },
    { name: "曾舜希", role: "成员", letter: "曾" }, { name: "谢敏·豪", role: "成员", letter: "谢" }
];

const colors = ['#e57373', '#ba68c8', '#7986cb', '#4fc3f7', '#4db6ac', '#aed581', '#ffb74d', '#a1887f'];
const grid = document.getElementById('memberGrid');

members.forEach((member, index) => {
    const bgColor = colors[index % colors.length];
    const card = document.createElement('div');
    card.className = 'member-card';
    card.innerHTML = `
        <div class="member-avatar" style="background-color: ${bgColor};">${member.letter}</div>
        <div class="member-info"><h4>${member.name}</h4><span>${member.role}</span></div>
    `;
    grid.appendChild(card);
});
