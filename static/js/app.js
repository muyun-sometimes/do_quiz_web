// ========== 常量 ==========
const STORAGE_KEY = 'quiz_data';
const PROGRESS_KEY = 'quiz_progress';
const WRONG_KEY = 'wrong_questions';
const WRONG_EXPLANATIONS_KEY = 'wrong_explanations';
const DOUBT_KEY = 'doubt_questions';
const DOUBT_EXPLANATIONS_KEY = 'doubt_explanations';
const CHAT_KEY = 'chat_history';
const COMPLETED_KEY = 'completed_questions';
const PAGE_STATE_KEY = 'current_page';

// ========== 全局状态 ==========
let allQuestions = [];
let questions = [];
let currentIndex = 0;

// 核心：状态对象全部以题目 id 为 key
let userAnswers = {};    // id -> 用户答案字符串
let answered = {};       // id -> true/false
let correctMap = {};     // id -> true/false

let currentType = 'choice';
let totalQuestions = 0;
let isWrongBookMode = false;
let isDoubtBookMode = false;
let wrongFilter = 'all';

// ---------- 洗牌工具 ----------
function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function shuffleOptions(question) {
    if (question.type !== 'choice' || !question.options || question.options.length < 2) return question;
    const opts = [...question.options];
    let correctText = question.correctText;
    if (!correctText) {
        const idx = question.answer ? question.answer.charCodeAt(0) - 65 : 0;
        correctText = opts[idx] || '';
    }
    const shuffled = shuffleArray(opts);
    const newIndex = shuffled.indexOf(correctText);
    if (newIndex !== -1) {
        const newLetter = String.fromCharCode(65 + newIndex);
        question.answer = newLetter;
        question.correctText = correctText;
    }
    question.options = shuffled;
    return question;
}

// ---------- 页面状态管理 ----------
function setPageState(state) {
    localStorage.setItem(PAGE_STATE_KEY, state);
}
function getPageState() {
    return localStorage.getItem(PAGE_STATE_KEY) || 'menu';
}

// ---------- 已完成题目管理 ----------
function getCompletedQuestions() {
    try { return JSON.parse(localStorage.getItem(COMPLETED_KEY) || '[]'); } catch { return []; }
}
function saveCompletedQuestions(ids) {
    localStorage.setItem(COMPLETED_KEY, JSON.stringify(ids));
}
function addCompletedQuestion(id) {
    const ids = getCompletedQuestions();
    if (!ids.includes(id)) {
        ids.push(id);
        saveCompletedQuestions(ids);
    }
}
function clearCompletedQuestions() {
    localStorage.removeItem(COMPLETED_KEY);
}
function isCompleted(id) {
    return getCompletedQuestions().includes(id);
}

// ---------- 对话历史 ----------
function getChatHistory() {
    try { return JSON.parse(localStorage.getItem(CHAT_KEY) || '{}'); } catch { return {}; }
}
function saveChatHistory(history) {
    localStorage.setItem(CHAT_KEY, JSON.stringify(history));
}
function getChatKey(q) {
    return `${q.id}_${q.type}`;
}
function loadChatMessages(q) {
    const history = getChatHistory();
    const key = getChatKey(q);
    return history[key] || [];
}
function saveChatMessage(q, role, content) {
    const history = getChatHistory();
    const key = getChatKey(q);
    if (!history[key]) history[key] = [];
    history[key].push({ role, content });
    saveChatHistory(history);
}

// ---------- 错题本 ----------
function getWrongList() {
    try { return JSON.parse(localStorage.getItem(WRONG_KEY) || '[]'); } catch { return []; }
}
function saveWrongList(list) {
    localStorage.setItem(WRONG_KEY, JSON.stringify(list));
}
function getWrongExplanations() {
    try { return JSON.parse(localStorage.getItem(WRONG_EXPLANATIONS_KEY) || '{}'); } catch { return {}; }
}
function saveWrongExplanations(id, explanation) {
    const exps = getWrongExplanations();
    exps[id] = explanation;
    localStorage.setItem(WRONG_EXPLANATIONS_KEY, JSON.stringify(exps));
}
function getWrongQuestionObjects() {
    const ids = getWrongList();
    const exps = getWrongExplanations();
    return ids.map(id => {
        const q = allQuestions.find(q => q.id === id);
        if (!q) return null;
        return exps[id] ? { ...q, explanation: exps[id] } : q;
    }).filter(q => q !== null);
}
function toggleWrongMark() {
    const q = questions[currentIndex];
    if (!q) return;
    const id = q.id;
    const list = getWrongList();
    const idx = list.indexOf(id);
    if (idx >= 0) {
        list.splice(idx, 1);
        document.getElementById('toggle-wrong').textContent = '☆';
        document.getElementById('toggle-wrong').classList.remove('active');
    } else {
        list.push(id);
        document.getElementById('toggle-wrong').textContent = '⭐';
        document.getElementById('toggle-wrong').classList.add('active');
        if (q.explanation) saveWrongExplanations(id, q.explanation);
    }
    saveWrongList(list);
    updateWrongCount();
    updateCard();
}
function isWrong(id) {
    return getWrongList().includes(id);
}
function updateWrongCount() {
    document.getElementById('wrong-count').textContent = getWrongList().length;
}

// ---------- 标记本 ----------
function getDoubtList() {
    try { return JSON.parse(localStorage.getItem(DOUBT_KEY) || '[]'); } catch { return []; }
}
function saveDoubtList(list) {
    localStorage.setItem(DOUBT_KEY, JSON.stringify(list));
}
function getDoubtExplanations() {
    try { return JSON.parse(localStorage.getItem(DOUBT_EXPLANATIONS_KEY) || '{}'); } catch { return {}; }
}
function saveDoubtExplanations(id, explanation) {
    const exps = getDoubtExplanations();
    exps[id] = explanation;
    localStorage.setItem(DOUBT_EXPLANATIONS_KEY, JSON.stringify(exps));
}
function getDoubtQuestionObjects() {
    const ids = getDoubtList();
    const exps = getDoubtExplanations();
    return ids.map(id => {
        const q = allQuestions.find(q => q.id === id);
        if (!q) return null;
        return exps[id] ? { ...q, explanation: exps[id] } : q;
    }).filter(q => q !== null);
}
function toggleDoubtMark() {
    const q = questions[currentIndex];
    if (!q) return;
    const id = q.id;
    const list = getDoubtList();
    const idx = list.indexOf(id);
    if (idx >= 0) {
        list.splice(idx, 1);
        document.getElementById('toggle-doubt').textContent = '⚪';
        document.getElementById('toggle-doubt').classList.remove('active');
    } else {
        list.push(id);
        document.getElementById('toggle-doubt').textContent = '🔵';
        document.getElementById('toggle-doubt').classList.add('active');
        if (q.explanation) saveDoubtExplanations(id, q.explanation);
    }
    saveDoubtList(list);
    updateDoubtCount();
    updateCard();
}
function isDoubt(id) {
    return getDoubtList().includes(id);
}
function updateDoubtCount() {
    document.getElementById('doubt-count').textContent = getDoubtList().length;
}

// ---------- 错题本筛选 ----------
function filterWrongQuestions(type) {
    wrongFilter = type;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === type);
    });
    const wrongObjects = getWrongQuestionObjects();
    let filtered = wrongObjects;
    if (type !== 'all') {
        filtered = wrongObjects.filter(q => q.type === type);
    }
    if (filtered.length === 0) {
        alert(`当前筛选（${type}）没有错题，切换到全部查看。`);
        wrongFilter = 'all';
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === 'all');
        });
        filtered = wrongObjects;
    }
    questions = filtered;
    totalQuestions = questions.length;
    currentIndex = 0;
    userAnswers = {};
    answered = {};
    correctMap = {};
    localStorage.removeItem('wrong_progress');
    renderCard();
    showQuestion(0);
    updateScore();
}

// ---------- 进入错题本 ----------
function openWrongBook() {
    const wrongObjects = getWrongQuestionObjects();
    if (wrongObjects.length === 0) { alert('错题本为空'); return; }
    document.getElementById('wrong-filter').style.display = 'flex';
    wrongFilter = 'all';
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === 'all');
    });
    isWrongBookMode = true;
    isDoubtBookMode = false;
    questions = wrongObjects;
    totalQuestions = questions.length;
    currentType = 'wrong';
    const saved = localStorage.getItem('wrong_progress');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            userAnswers = data.userAnswers || {};
            answered = data.answered || {};
            correctMap = data.correctMap || {};
            currentIndex = data.currentIndex || 0;
            if (currentIndex >= totalQuestions) currentIndex = 0;
        } catch(e) {}
    } else {
        userAnswers = {}; answered = {}; correctMap = {}; currentIndex = 0;
    }
    document.getElementById('menu').classList.remove('active');
    document.getElementById('quiz').classList.add('active');
    setPageState('quiz');
    renderCard();
    showQuestion(currentIndex);
    updateScore();
}
function saveWrongProgress() {
    if (!isWrongBookMode) return;
    localStorage.setItem('wrong_progress', JSON.stringify({
        currentIndex, userAnswers, answered, correctMap
    }));
}

// ---------- 进入标记本 ----------
function openDoubtBook() {
    const doubtObjects = getDoubtQuestionObjects();
    if (doubtObjects.length === 0) { alert('标记本为空'); return; }
    document.getElementById('wrong-filter').style.display = 'none';
    isDoubtBookMode = true;
    isWrongBookMode = false;
    questions = doubtObjects;
    totalQuestions = questions.length;
    currentType = 'doubt';
    const saved = localStorage.getItem('doubt_progress');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            userAnswers = data.userAnswers || {};
            answered = data.answered || {};
            correctMap = data.correctMap || {};
            currentIndex = data.currentIndex || 0;
            if (currentIndex >= totalQuestions) currentIndex = 0;
        } catch(e) {}
    } else {
        userAnswers = {}; answered = {}; correctMap = {}; currentIndex = 0;
    }
    document.getElementById('menu').classList.remove('active');
    document.getElementById('quiz').classList.add('active');
    setPageState('quiz');
    renderCard();
    showQuestion(currentIndex);
    updateScore();
}
function saveDoubtProgress() {
    if (!isDoubtBookMode) return;
    localStorage.setItem('doubt_progress', JSON.stringify({
        currentIndex, userAnswers, answered, correctMap
    }));
}

// ---------- 题库管理 ----------
function loadQuestionsFromStorage() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            const data = JSON.parse(stored);
            if (data && data.questions && data.questions.length > 0) {
                return data.questions;
            }
        } catch (e) {}
    }
    return null;
}
function saveQuestionsToStorage(questions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ questions }));
}
function loadProgress() {
    const stored = localStorage.getItem(PROGRESS_KEY);
    if (stored) {
        try {
            return JSON.parse(stored);
        } catch (e) {}
    }
    return null;
}
function saveProgress() {
    if (isWrongBookMode || isDoubtBookMode) return;
    const data = {
        currentType: currentType,
        currentIndex: currentIndex,
        userAnswers: userAnswers,
        answered: answered,
        correctMap: correctMap
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
}

// ========== 标准化题目 ==========
function normalizeQuestion(q) {
    if (q.type === 'choice' && q.options && q.options.length > 0) {
        const opts = q.options;
        let correctText = q.answer;
        if (/^[A-D]$/.test(correctText)) {
            const idx = correctText.charCodeAt(0) - 65;
            if (idx < opts.length) {
                correctText = opts[idx];
            }
        }
        q.correctText = correctText;
        if (!/^[A-D]$/.test(q.answer)) {
            const idx = opts.indexOf(correctText);
            if (idx !== -1) {
                q.answer = String.fromCharCode(65 + idx);
            } else {
                q.answer = 'A';
            }
        }
    }
    if (q.type === 'judge') {
        let correctText = q.answer;
        if (typeof correctText === 'boolean') {
            correctText = correctText ? '正确' : '错误';
        } else if (typeof correctText === 'string') {
            const lower = correctText.trim().toLowerCase();
            if (['正确', 'true', '1', '是', 't', 'y'].includes(lower)) {
                correctText = '正确';
            } else {
                correctText = '错误';
            }
        } else {
            correctText = '错误';
        }
        q.correctText = correctText;
        q.answer = (correctText === '正确') ? 'A' : 'B';
    }
    if (q.type === 'fill') {
        q.correctText = String(q.answer);
    }
    return q;
}

// ========== 从服务器加载题库 ==========
async function loadQuestionsFromServer() {
    const types = ['choice', 'judge', 'fill'];
    let combined = [];
    for (const t of types) {
        const resp = await fetch(`/api/questions?type=${t}&_=${Date.now()}`);
        const data = await resp.json();
        combined = combined.concat(data);
    }
    combined.forEach((q, idx) => q.id = idx + 1);
    combined = combined.map(normalizeQuestion);
    allQuestions = combined;
    saveQuestionsToStorage(allQuestions);
    console.log('✅ 题库已从服务器更新，共', allQuestions.length, '题');
}

// ========== 初始化 ==========
async function initializeApp() {
    try {
        await loadQuestionsFromServer();
        try {
            const versionResp = await fetch('/api/version');
            const { version } = await versionResp.json();
            localStorage.setItem('quiz_version', version);
        } catch (e) {
            console.log('版本接口未启用，跳过');
        }
    } catch (e) {
        console.warn('⚠️ 强制加载失败，尝试使用缓存', e);
        const cached = loadQuestionsFromStorage();
        if (cached && cached.length > 0) {
            allQuestions = cached.map(normalizeQuestion);
        } else {
            document.getElementById('count-choice').textContent = '加载失败';
            document.getElementById('count-judge').textContent = '加载失败';
            document.getElementById('count-fill').textContent = '加载失败';
            return;
        }
    }

    document.getElementById('menu').classList.add('active');
    document.getElementById('quiz').classList.remove('active');
    setPageState('menu');
    updateMenuCounts();
    updateWrongCount();
    updateDoubtCount();
    questions = [];
    totalQuestions = 0;
    userAnswers = {};
    answered = {};
    correctMap = {};
    renderCard();
    updateScore();
}

function updateMenuCounts() {
    if (!allQuestions || allQuestions.length === 0) {
        document.getElementById('count-choice').textContent = '0道';
        document.getElementById('count-judge').textContent = '0道';
        document.getElementById('count-fill').textContent = '0道';
        return;
    }
    const completed = getCompletedQuestions();
    const counts = {
        'choice': allQuestions.filter(q => q.type === 'choice').length,
        'judge': allQuestions.filter(q => q.type === 'judge').length,
        'fill': allQuestions.filter(q => q.type === 'fill').length
    };
    const completedCounts = {
        'choice': allQuestions.filter(q => q.type === 'choice' && completed.includes(q.id)).length,
        'judge': allQuestions.filter(q => q.type === 'judge' && completed.includes(q.id)).length,
        'fill': allQuestions.filter(q => q.type === 'fill' && completed.includes(q.id)).length
    };
    document.getElementById('count-choice').textContent = (counts.choice - completedCounts.choice) + '道';
    document.getElementById('count-judge').textContent = (counts.judge - completedCounts.judge) + '道';
    document.getElementById('count-fill').textContent = (counts.fill - completedCounts.fill) + '道';
}

// ========== 启动刷题（包含乱序） ==========
function startQuiz(type) {
    if (!allQuestions || allQuestions.length === 0) {
        alert('题库尚未加载，请检查网络后刷新页面');
        return;
    }
    isWrongBookMode = false;
    isDoubtBookMode = false;
    document.getElementById('wrong-filter').style.display = 'none';
    currentType = type;

    let filtered = allQuestions.filter(q => q.type === type);
    if (filtered.length === 0) {
        alert('该题型暂无题目');
        return;
    }

    // 整体洗牌
    let shuffled = shuffleArray([...filtered]);

    // 选项洗牌
    shuffled = shuffled.map(q => {
        if (q.type === 'choice') {
            const cloned = { ...q, options: [...q.options] };
            return shuffleOptions(cloned);
        }
        return { ...q };
    });

    questions = shuffled;
    totalQuestions = questions.length;

    const saved = loadProgress();
    if (saved && saved.currentType === type) {
        userAnswers = saved.userAnswers || {};
        answered = saved.answered || {};
        correctMap = saved.correctMap || {};
        currentIndex = saved.currentIndex || 0;
        if (currentIndex >= totalQuestions) currentIndex = 0;

        const validIds = new Set(questions.map(q => q.id));
        for (let key of Object.keys(answered)) {
            if (!validIds.has(Number(key))) {
                delete answered[key];
                delete userAnswers[key];
                delete correctMap[key];
            }
        }
        console.log(`📌 恢复进度：第 ${currentIndex + 1}/${totalQuestions} 题`);
    } else {
        userAnswers = {};
        answered = {};
        correctMap = {};
        currentIndex = 0;
    }

    document.getElementById('menu').classList.remove('active');
    document.getElementById('quiz').classList.add('active');
    setPageState('quiz');
    renderCard();
    showQuestion(currentIndex);
    updateScore();
    saveProgress();
}

// ---------- 更新选项样式（红绿标记） ----------
function updateOptionsStyle(index) {
    const q = questions[index];
    if (!q) return;
    const qid = q.id;
    if (!answered[qid]) return;

    if (q.type === 'choice') {
        const btns = document.querySelectorAll('#options button');
        btns.forEach((btn, idx) => {
            btn.classList.remove('selected', 'correct', 'wrong');
            btn.style.background = '';
            btn.style.borderColor = '';
        });

        const userAnswer = userAnswers[qid];
        const isCorrect = correctMap[qid];
        const correctLetter = q.answer;
        const correctIdx = correctLetter.charCodeAt(0) - 65;
        const userIdx = userAnswer ? userAnswer.charCodeAt(0) - 65 : -1;

        btns.forEach((btn, idx) => {
            if (isCorrect) {
                if (idx === userIdx) {
                    btn.classList.add('selected', 'correct');
                    btn.style.background = '#d4edda';
                    btn.style.borderColor = '#28a745';
                }
            } else {
                if (idx === userIdx) {
                    btn.classList.add('selected', 'wrong');
                    btn.style.background = '#fce4ec';
                    btn.style.borderColor = '#dc3545';
                }
                if (idx === correctIdx) {
                    btn.classList.add('correct');
                    btn.style.background = '#d4edda';
                    btn.style.borderColor = '#28a745';
                }
            }
        });
    } else if (q.type === 'judge') {
        const btns = document.querySelectorAll('.judge-btn');
        btns.forEach(btn => {
            btn.classList.remove('selected', 'correct', 'wrong');
            btn.style.background = '';
            btn.style.borderColor = '';
        });

        const userAnswer = userAnswers[qid];
        const isCorrect = correctMap[qid];
        const correctLetter = q.answer;

        btns.forEach(btn => {
            const value = btn.dataset.value;
            if (isCorrect) {
                if (value === userAnswer) {
                    btn.classList.add('selected', 'correct');
                    btn.style.background = '#d4edda';
                    btn.style.borderColor = '#28a745';
                }
            } else {
                if (value === userAnswer) {
                    btn.classList.add('selected', 'wrong');
                    btn.style.background = '#fce4ec';
                    btn.style.borderColor = '#dc3545';
                }
                if (value === correctLetter) {
                    btn.classList.add('correct');
                    btn.style.background = '#d4edda';
                    btn.style.borderColor = '#28a745';
                }
            }
        });
    }
}

// ---------- 显示题目 ----------
function showQuestion(index) {
    currentIndex = index;
    const q = questions[index];
    if (!q) return;
    const qid = q.id;

    // 恢复聊天记录
    const messagesDiv = document.getElementById('chat-messages');
    messagesDiv.innerHTML = '';
    const history = loadChatMessages(q);
    if (history.length > 0) {
        history.forEach(msg => {
            const div = document.createElement('div');
            div.className = msg.role === 'user' ? 'user-msg' : 'ai-msg';
            div.textContent = (msg.role === 'user' ? '🧑‍💻 ' : '🤖 ') + msg.content;
            messagesDiv.appendChild(div);
        });
    } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'chat-placeholder';
        placeholder.textContent = '可输入你的疑问，AI 将结合本题为你解答。';
        messagesDiv.appendChild(placeholder);
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    // 显示题目
    const questionEl = document.getElementById('question-text');
    questionEl.innerHTML = '';
    let displayText = q.question;
    const hasNewline = displayText.includes('\n') || displayText.includes('\\n');
    if (hasNewline) {
        displayText = displayText.replace(/\\n/g, '\n');
        const pre = document.createElement('pre');
        pre.textContent = displayText;
        pre.style.whiteSpace = 'pre-wrap';
        pre.style.wordBreak = 'break-word';
        pre.style.fontFamily = 'Consolas, "Courier New", monospace';
        pre.style.margin = '0';
        pre.style.padding = '0';
        pre.style.background = 'transparent';
        pre.style.border = 'none';
        questionEl.appendChild(pre);
    } else {
        questionEl.textContent = displayText;
    }

    document.getElementById('progress').textContent = `第 ${index+1}/${totalQuestions} 题`;
    document.getElementById('status').textContent = '';
    document.getElementById('explanation-box').style.display = 'none';
    document.getElementById('explanation-box').textContent = '';

    // 更新标记按钮
    const starBtn = document.getElementById('toggle-wrong');
    if (isWrong(qid)) {
        starBtn.textContent = '⭐';
        starBtn.classList.add('active');
    } else {
        starBtn.textContent = '☆';
        starBtn.classList.remove('active');
    }
    const doubtBtn = document.getElementById('toggle-doubt');
    if (isDoubt(qid)) {
        doubtBtn.textContent = '🔵';
        doubtBtn.classList.add('active');
    } else {
        doubtBtn.textContent = '⚪';
        doubtBtn.classList.remove('active');
    }

    // 选项区域
    const optionsDiv = document.getElementById('options');
    const judgeDiv = document.getElementById('judge-options');
    const fillDiv = document.getElementById('fill-area');
    optionsDiv.innerHTML = '';
    optionsDiv.style.display = 'none';
    judgeDiv.style.display = 'none';
    fillDiv.style.display = 'none';

    if (q.type === 'choice') {
        optionsDiv.style.display = 'flex';
        q.options.forEach((opt, i) => {
            const btn = document.createElement('button');
            const letter = String.fromCharCode(65 + i);
            btn.textContent = `${letter}. ${opt}`;
            btn.dataset.index = i;
            btn.onclick = () => submitChoice(i);
            optionsDiv.appendChild(btn);
        });
        if (answered[qid]) {
            updateOptionsStyle(index);
        }
    } else if (q.type === 'judge') {
        judgeDiv.style.display = 'flex';
        document.querySelectorAll('.judge-btn').forEach(btn => {
            btn.classList.remove('selected', 'correct', 'wrong');
            btn.style.background = '';
            btn.style.borderColor = '';
        });
        if (answered[qid]) {
            updateOptionsStyle(index);
        }
    } else if (q.type === 'fill') {
        fillDiv.style.display = 'flex';
        document.getElementById('fill-input').value = answered[qid] ? (userAnswers[qid] || '') : '';
    }

    updateCard();
    updateScore();
    saveProgress();
}

// ---------- 提交答案 ----------
async function submitChoice(index) {
    if (answered[questions[currentIndex].id]) return;
    const btns = document.querySelectorAll('#options button');
    btns.forEach((btn, idx) => {
        btn.classList.remove('selected', 'wrong', 'correct');
        if (idx === index) btn.classList.add('selected');
    });
    const letter = String.fromCharCode(65 + index);
    await submitAnswer(letter);
}

async function submitJudge(value) {
    if (answered[questions[currentIndex].id]) return;
    const btns = document.querySelectorAll('.judge-btn');
    btns.forEach(btn => btn.classList.remove('selected', 'wrong', 'correct'));
    btns.forEach(btn => {
        if (btn.dataset.value === value) btn.classList.add('selected');
    });
    await submitAnswer(value);
}

async function submitFill() {
    if (answered[questions[currentIndex].id]) return;
    const val = document.getElementById('fill-input').value.trim();
    if (!val) { alert('请输入答案'); return; }
    await submitAnswer(val);
}

async function submitAnswer(userAns) {
    const q = questions[currentIndex];
    const qid = q.id;

    const payload = {
        id: q.id,
        answer: userAns,
        correct_letter: q.answer
    };
    const resp = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await resp.json();

    userAnswers[qid] = userAns;
    answered[qid] = true;
    correctMap[qid] = data.correct;

    if (!isWrongBookMode && !isDoubtBookMode) {
        addCompletedQuestion(qid);
        updateMenuCounts();
    }

    const status = document.getElementById('status');
    const explBox = document.getElementById('explanation-box');

    if (data.correct) {
        status.textContent = '✅ 回答正确！';
        status.style.color = '#28a745';
        explBox.style.display = 'none';
        updateOptionsStyle(currentIndex);
        updateCard();
        updateScore();
        saveProgress();

        if (currentIndex >= totalQuestions - 1) {
            setTimeout(() => {
                alert('🎉 恭喜你完成了所有题目！');
                goBack();
            }, 600);
            return;
        }

        const delay = 600;
        setTimeout(() => {
            if (currentIndex < totalQuestions - 1) {
                showQuestion(currentIndex + 1);
            }
        }, delay);
        return;
    }

    // 回答错误
    if (!isWrongBookMode && !isWrong(qid)) {
        const list = getWrongList();
        list.push(qid);
        saveWrongList(list);
        document.getElementById('toggle-wrong').textContent = '⭐';
        document.getElementById('toggle-wrong').classList.add('active');
        updateWrongCount();
        updateCard();
    }

    status.textContent = '❌ 回答错误';
    status.style.color = '#dc3545';

    let correctDisplay = '';
    if (q.type === 'choice') {
        correctDisplay = q.answer + '.';
    } else if (q.type === 'judge') {
        correctDisplay = (q.answer === 'A') ? '正确.' : '错误.';
    } else {
        correctDisplay = (q.correctText || q.answer) + '.';
    }
    const correctHeader = `正确答案：${correctDisplay}`;

    const updateExplanation = (explanation) => {
        let fullContent = '';
        if (explanation && explanation.includes('正确答案')) {
            fullContent = explanation;
        } else {
            fullContent = correctHeader + '\n解析：\n' + (explanation || '无详细解析');
        }
        q.explanation = fullContent;
        const target = allQuestions.find(item => item.id === qid);
        if (target) target.explanation = fullContent;
        if (isWrong(qid)) saveWrongExplanations(qid, fullContent);
        if (isDoubt(qid)) saveDoubtExplanations(qid, fullContent);
        explBox.textContent = fullContent;
        explBox.style.display = 'block';
        updateOptionsStyle(currentIndex);
    };

    if (data.explanation) {
        updateExplanation(data.explanation);
    } else {
        explBox.textContent = '🤖 正在获取 AI 解析...';
        explBox.style.display = 'block';
        try {
            const aiResp = await fetch('/api/explain', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: qid })
            });
            const aiData = await aiResp.json();
            if (aiData.explanation) {
                updateExplanation(aiData.explanation);
            } else {
                updateExplanation(aiData.error || '获取 AI 解析失败');
            }
        } catch (e) {
            updateExplanation('AI 解析请求失败：' + e.message);
        }
    }

    updateCard();
    updateScore();
    saveProgress();
    refreshCurrentButtons();
}

// ---------- AI 对话 ----------
async function sendChat() {
    const input = document.getElementById('chat-input');
    const question = input.value.trim();
    if (!question) return;
    const q = questions[currentIndex];
    if (!q) return;

    const messagesDiv = document.getElementById('chat-messages');
    const placeholder = messagesDiv.querySelector('.chat-placeholder');
    if (placeholder) placeholder.remove();

    const userMsg = document.createElement('div');
    userMsg.className = 'user-msg';
    userMsg.textContent = '🧑‍💻 ' + question;
    messagesDiv.appendChild(userMsg);
    input.value = '';
    saveChatMessage(q, 'user', question);

    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'ai-msg';
    loadingMsg.textContent = '🤖 思考中...';
    messagesDiv.appendChild(loadingMsg);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;

    try {
        const resp = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: q.id, question: question })
        });
        const data = await resp.json();
        loadingMsg.remove();
        if (data.reply) {
            const aiMsg = document.createElement('div');
            aiMsg.className = 'ai-msg';
            aiMsg.textContent = '🤖 ' + data.reply;
            messagesDiv.appendChild(aiMsg);
            saveChatMessage(q, 'ai', data.reply);
        } else {
            const errMsg = document.createElement('div');
            errMsg.className = 'ai-msg';
            errMsg.textContent = '❌ ' + (data.error || '请求失败');
            messagesDiv.appendChild(errMsg);
            saveChatMessage(q, 'ai', '错误：' + (data.error || '请求失败'));
        }
    } catch (e) {
        loadingMsg.textContent = '❌ 请求异常：' + e.message;
        saveChatMessage(q, 'ai', '异常：' + e.message);
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// ---------- 辅助函数 ----------
function refreshCurrentButtons() {
    if (answered[questions[currentIndex].id]) {
        updateOptionsStyle(currentIndex);
    }
}

function renderCard() {
    const container = document.getElementById('card-container');
    container.innerHTML = '';
    const total = totalQuestions;
    let btnSize = 30;
    let fontSize = 11;
    if (total > 300) { btnSize = 26; fontSize = 10; }
    if (total > 500) { btnSize = 22; fontSize = 9; }
    if (total > 700) { btnSize = 18; fontSize = 8; }
    for (let i = 0; i < total; i++) {
        const btn = document.createElement('button');
        btn.className = 'card-btn';
        btn.textContent = i + 1;
        btn.dataset.index = i;
        btn.onclick = () => showQuestion(i);
        btn.style.width = btnSize + 'px';
        btn.style.height = btnSize + 'px';
        btn.style.fontSize = fontSize + 'px';
        container.appendChild(btn);
    }
    updateCard();
}

function updateCard() {
    const btns = document.querySelectorAll('.card-btn');
    btns.forEach((btn, idx) => {
        btn.className = 'card-btn';
        if (idx === currentIndex) btn.classList.add('current');
        const qid = questions[idx].id;
        if (answered[qid]) {
            if (correctMap[qid]) btn.classList.add('correct');
            else btn.classList.add('wrong');
        }
        if (isWrong(qid)) btn.classList.add('wrong-mark');
        if (isDoubt(qid)) btn.classList.add('doubt-mark');
    });
}

function updateScore() {
    let correct = 0, answeredCount = 0;
    for (let i = 0; i < totalQuestions; i++) {
        const qid = questions[i].id;
        if (answered[qid]) {
            answeredCount++;
            if (correctMap[qid] === true) correct++;
        }
    }
    document.getElementById('score').textContent = `已答: ${answeredCount}/${totalQuestions}`;
}

function prevQuestion() {
    if (currentIndex > 0) showQuestion(currentIndex - 1);
}
function nextQuestion() {
    if (currentIndex < totalQuestions - 1) showQuestion(currentIndex + 1);
}

function goBack() {
    document.getElementById('wrong-filter').style.display = 'none';
    if (isWrongBookMode) {
        isWrongBookMode = false;
        document.getElementById('quiz').classList.remove('active');
        document.getElementById('menu').classList.add('active');
        updateWrongCount();
        localStorage.removeItem('wrong_progress');
        setPageState('menu');
        updateMenuCounts();
        return;
    }
    if (isDoubtBookMode) {
        isDoubtBookMode = false;
        document.getElementById('quiz').classList.remove('active');
        document.getElementById('menu').classList.add('active');
        updateDoubtCount();
        localStorage.removeItem('doubt_progress');
        setPageState('menu');
        updateMenuCounts();
        return;
    }

    saveProgress();
    document.getElementById('quiz').classList.remove('active');
    document.getElementById('menu').classList.add('active');
    setPageState('menu');
    updateMenuCounts();
}

function resetAll() {
    if (confirm('确定要重置所有进度吗？')) {
        userAnswers = {}; answered = {}; correctMap = {};
        localStorage.removeItem(PROGRESS_KEY);
        clearCompletedQuestions();

        localStorage.removeItem(WRONG_KEY);
        localStorage.removeItem(WRONG_EXPLANATIONS_KEY);
        localStorage.removeItem(DOUBT_KEY);
        localStorage.removeItem(DOUBT_EXPLANATIONS_KEY);
        localStorage.removeItem('wrong_progress');
        localStorage.removeItem('doubt_progress');

        localStorage.removeItem(CHAT_KEY);

        questions = [];
        totalQuestions = 0;
        renderCard();
        updateScore();
        document.getElementById('quiz').classList.remove('active');
        document.getElementById('menu').classList.add('active');
        setPageState('menu');
        updateMenuCounts();
        updateWrongCount();
        updateDoubtCount();

        isWrongBookMode = false;
        isDoubtBookMode = false;

        alert('所有进度已重置，错题本和标记本已清空！');
    }
}

async function refreshQuestions() {
    if (!confirm('确定要从服务器重新加载最新题库吗？当前进度将被保留。')) return;
    try {
        await loadQuestionsFromServer();
        try {
            const versionResp = await fetch('/api/version');
            const { version } = await versionResp.json();
            localStorage.setItem('quiz_version', version);
        } catch (e) {}
        updateMenuCounts();
        alert(`题库已更新！共 ${allQuestions.length} 道题。`);
        if (document.getElementById('quiz').classList.contains('active')) {
            goBack();
        }
    } catch (e) {
        alert('刷新题库失败：' + e.message);
    }
}

async function loadAIConfig() {
    try {
        const resp = await fetch('/api/config');
        const config = await resp.json();
        document.getElementById('ai-toggle').checked = config.ai_enabled || false;
        const keyPlaceholder = config.deepseek_api_key || '输入 API Key';
        document.getElementById('api-key-input').placeholder = keyPlaceholder;
        document.getElementById('ai-status').textContent = config.ai_enabled ? '✅ AI 已启用' : '⚪ AI 未启用';
    } catch (e) {
        console.log('加载 AI 配置失败');
    }
}
async function toggleAI() {
    const enabled = document.getElementById('ai-toggle').checked;
    try {
        await fetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ai_enabled: enabled })
        });
        document.getElementById('ai-status').textContent = enabled ? '✅ AI 已启用' : '⚪ AI 未启用';
    } catch (e) {
        alert('切换 AI 状态失败');
    }
}
async function saveApiKey() {
    const key = document.getElementById('api-key-input').value.trim();
    if (!key) { alert('请输入 API Key'); return; }
    try {
        await fetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deepseek_api_key: key })
        });
        document.getElementById('api-key-input').value = '';
        document.getElementById('api-key-input').placeholder = key.slice(0, 6) + '****' + key.slice(-4);
        document.getElementById('ai-status').textContent = '✅ API Key 已保存';
    } catch (e) {
        alert('保存 API Key 失败');
    }
}

// ---------- 导入题库 ----------
function openUploadModal() {
    document.getElementById('uploadModal').style.display = 'flex';
    document.getElementById('uploadStatus').textContent = '';
    document.getElementById('fileInput').value = '';
}

function closeUploadModal() {
    document.getElementById('uploadModal').style.display = 'none';
}

async function uploadFile() {
    const fileInput = document.getElementById('fileInput');
    const statusDiv = document.getElementById('uploadStatus');
    const file = fileInput.files[0];
    if (!file) {
        statusDiv.textContent = '⚠️ 请选择一个文件';
        statusDiv.style.color = 'orange';
        return;
    }
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['docx', 'pdf', 'doc'].includes(ext)) {
        statusDiv.textContent = '⚠️ 仅支持 .docx、.doc 和 .pdf 格式';
        statusDiv.style.color = 'orange';
        return;
    }

    statusDiv.textContent = '⏳ 上传中，请稍候...';
    statusDiv.style.color = '#333';

    const formData = new FormData();
    formData.append('file', file);

    try {
        const resp = await fetch('/api/upload_questions', {
            method: 'POST',
            body: formData
        });
        const data = await resp.json();
        if (data.success) {
            statusDiv.textContent = `✅ ${data.message}`;
            statusDiv.style.color = 'green';
            localStorage.removeItem('quiz_data');
            setTimeout(() => {
                location.reload();
            }, 1500);
        } else {
            statusDiv.textContent = `❌ ${data.error}`;
            statusDiv.style.color = 'red';
        }
    } catch (e) {
        statusDiv.textContent = `❌ 请求失败：${e.message}`;
        statusDiv.style.color = 'red';
    }
}

// ---------- 键盘快捷键 ----------
document.addEventListener('keydown', function(event) {
    if (!document.getElementById('quiz').classList.contains('active')) return;
    const tag = event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const key = event.key;

    if (key === 'Enter') {
        event.preventDefault();
        if (currentIndex < totalQuestions - 1) {
            nextQuestion();
        }
        return;
    }
    if (key === 'ArrowLeft') {
        event.preventDefault();
        if (currentIndex > 0) {
            prevQuestion();
        }
        return;
    }
    if (key === 'ArrowRight') {
        event.preventDefault();
        if (currentIndex < totalQuestions - 1) {
            nextQuestion();
        }
        return;
    }

    const num = parseInt(key);
    if (num >= 1 && num <= 4) {
        const q = questions[currentIndex];
        if (!q) return;
        if (q.type === 'choice') {
            event.preventDefault();
            submitChoice(num - 1);
        } else if (q.type === 'judge') {
            if (num === 1) {
                event.preventDefault();
                submitJudge('A');
            } else if (num === 2) {
                event.preventDefault();
                submitJudge('B');
            }
        }
    }
});

// ---------- 初始化 ----------
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    loadAIConfig();
    updateWrongCount();
    updateDoubtCount();
});