// 1. 获取HTML中的元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d'); 
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const levelElement = document.getElementById('level');
const difficultyLabel = document.getElementById('difficulty-label');
const restartBtn = document.getElementById('restartBtn');
const pauseBtn = document.getElementById('pauseBtn');
const diffBtns = document.querySelectorAll('.diff-btn');
const dpad = document.getElementById('dpad');
const dpadBtns = document.querySelectorAll('.dpad-btn');
const modeRadios = document.querySelectorAll('input[name="controlMode"]');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const finalScoreEl = document.getElementById('finalScore');
const finalLevelEl = document.getElementById('finalLevel');
const gameOverRestartBtn = document.getElementById('gameOverRestartBtn');

// 2. 游戏基础配置参数
const gridSize = 20; // 每个方块/圆点占用的网格大小 (20x20像素)
const tileCount = canvas.width / gridSize; // 画布划分的网格数量 (20x20)

// 难度配置：每个难度有初始速度(毫秒)和每关的加速幅度(毫秒)
const DIFFICULTIES = {
    easy:   { label: '简单', baseSpeed: 200, speedUp: 10, foodPerLevel: 5 },
    normal: { label: '普通', baseSpeed: 150, speedUp: 15, foodPerLevel: 5 },
    hard:   { label: '困难', baseSpeed: 100, speedUp: 20, foodPerLevel: 5 }
};
const MIN_SPEED = 60; // 速度上限（毫秒下限），避免快到无法操作

// 3. 游戏核心变量
let snake = []; // 蛇身数组
let food = { x: 0, y: 0 }; // 食物坐标
let dx = gridSize; // 蛇头X轴速度 (向右)
let dy = 0; // 蛇头Y轴速度
let score = 0;
let level = 1; // 当前关卡
let foodEaten = 0; // 本关已吃的食物数量
let difficulty = 'normal'; // 当前难度
// 读取本地最高分，如果没有则默认为0
let highScore = localStorage.getItem('sakuraSnakeHighScore') || 0; 
let gameInterval;
let gameSpeed = DIFFICULTIES.normal.baseSpeed; // 游戏速度：数字越小，蛇跑得越快(毫秒)

// 手机端触控变量
let controlMode = 'dpad'; // 当前控制模式：'dpad'（虚拟方向键）或 'swipe'（滑动）
let touchStartX = 0;
let touchStartY = 0;
const SWIPE_MIN_DIST = 24; // 判定为滑动的最小位移(像素)

// 暂停状态
let isPaused = false; // 是否处于暂停状态
let isRunning = false; // 游戏是否正在运行（用于区分"开始"和"重新开始"）

// 初始化最高分显示
highScoreElement.innerText = highScore;

// 4. 初始化/重置游戏数据（只准备数据，不启动计时器）
function initGame() {
    // 初始蛇身（3节，位于画布左上角区域）
    snake = [
        { x: 100, y: 100 }, // 蛇头
        { x: 80, y: 100 },  // 蛇身
        { x: 60, y: 100 }   // 蛇尾
    ];
    dx = gridSize; // 默认向右侧移动
    dy = 0;
    score = 0;
    level = 1;
    foodEaten = 0;
    gameSpeed = DIFFICULTIES[difficulty].baseSpeed; // 按所选难度设置初始速度
    scoreElement.innerText = score;
    levelElement.innerText = level;
    difficultyLabel.innerText = DIFFICULTIES[difficulty].label;
    generateFood();
    
    // 清除之前的定时器，防止多次点击开始导致游戏加速
    if (gameInterval) clearInterval(gameInterval);
    
    // 重置运行/暂停状态和按钮
    isRunning = false;
    isPaused = false;
    pauseBtn.disabled = true;
    pauseBtn.innerText = '暂停';
    restartBtn.innerText = '开始';

    // 立即绘制一次，让页面能看到静止的蛇
    draw(); 
}

// 4.1 正式启动游戏（开始计时循环，游戏逻辑从这里才真正运行）
function startGame() {
    isRunning = true;
    isPaused = false;
    pauseBtn.disabled = false;
    pauseBtn.innerText = '暂停';
    restartBtn.innerText = '重新开始';
    // 启动游戏循环，每隔 gameSpeed 毫秒执行一次 update
    gameInterval = setInterval(update, gameSpeed);
}

// 4.2 暂停/继续游戏
function togglePause() {
    if (!isRunning) return; // 未开始则不能暂停

    if (isPaused) {
        // 继续：重新启动计时器
        isPaused = false;
        pauseBtn.innerText = '暂停';
        gameInterval = setInterval(update, gameSpeed);
    } else {
        // 暂停：停止计时器
        isPaused = true;
        pauseBtn.innerText = '继续';
        clearInterval(gameInterval);
    }
}

// 4.2 升级：速度加快、关卡数+1，并刷新计时器
function levelUp() {
    level += 1;
    foodEaten = 0;
    levelElement.innerText = level;

    // 根据难度逐关加速，但不低于速度上限
    gameSpeed = Math.max(MIN_SPEED, DIFFICULTIES[difficulty].baseSpeed - (level - 1) * DIFFICULTIES[difficulty].speedUp);

    // 重置计时器，让新速度立即生效
    clearInterval(gameInterval);
    gameInterval = setInterval(update, gameSpeed);
}

// 5. 生成随机食物（防止生成在蛇身上）
function generateFood() {
    food = {
        x: Math.floor(Math.random() * tileCount) * gridSize,
        y: Math.floor(Math.random() * tileCount) * gridSize
    };
    // 遍历蛇身，如果食物和蛇身重合，就递归重新生成
    for (let i = 0; i < snake.length; i++) {
        if (food.x === snake[i].x && food.y === snake[i].y) {
            generateFood();
            return;
        }
    }
}

// 6. 绘制游戏画面（核心：粉色系圆润画风 + 动态颜色渐变）
function draw() {
    // 清空画布（底色与CSS保持一致）
    ctx.fillStyle = '#fdf5f6'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制蛇
    snake.forEach((segment, index) => {
        // --- 动态颜色渐变核心逻辑 ---
        // 计算当前节点在整条蛇中的位置比例 (0 是头，1 是尾)
        // 使用 Math.max(1, snake.length - 1) 防止蛇只有1节时除以0报错
        const ratio = index / Math.max(1, snake.length - 1);

        // 起始颜色(蛇头)：深玫瑰粉 (RGB: 216, 27, 96)
        // 结束颜色(蛇尾)：极浅樱花粉 (RGB: 252, 228, 236)
        const startR = 216, startG = 27, startB = 96;
        const endR = 252, endG = 228, endB = 236;

        // 根据比例计算当前圆点的RGB值
        const r = Math.round(startR + (endR - startR) * ratio);
        const g = Math.round(startG + (endG - startG) * ratio);
        const b = Math.round(startB + (endB - startB) * ratio);

        // 应用计算出的颜色
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        
        // 绘制圆点
        ctx.beginPath();
        ctx.arc(segment.x + (gridSize - 2) / 2, segment.y + (gridSize - 2) / 2, (gridSize - 2) / 2, 0, Math.PI * 2);
        ctx.fill();
    });

    // 绘制食物 (亮黄色圆点)
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.arc(food.x + (gridSize - 2) / 2, food.y + (gridSize - 2) / 2, (gridSize - 2) / 2, 0, Math.PI * 2);
    ctx.fill();
}

// 7. 核心更新逻辑
function update() {
    // 计算新蛇头坐标
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // 【撞墙判定】 (保留：越界则游戏结束)
    if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) {
        gameOver();
        return;
    }

    // 【撞自己判定】 (已删除：现在蛇可以穿过自己的身体)

    // 移动：将新蛇头插入数组最前面
    snake.unshift(head);

    // 吃食物判定
    if (head.x === food.x && head.y === food.y) {
        score += 10; // 吃一个加10分
        scoreElement.innerText = score;
        foodEaten += 1;
        generateFood(); // 重新生成食物（不删除尾巴，蛇变长）

        // 吃满一定数量后升级
        if (foodEaten >= DIFFICULTIES[difficulty].foodPerLevel) {
            levelUp();
        }
    } else {
        // 没吃到食物，去掉尾巴，保持长度不变
        snake.pop();
    }

    // 调用绘制函数重新渲染画面
    draw();
}

// 8. 方向控制：统一的转向函数（键盘、虚拟键、滑动都调用它）
function setDirection(dir) {
    // 防止直接反向（比如正在往右走时，不能直接按左键）
    if (dir === 'up' && dy !== gridSize) {
        dx = 0; dy = -gridSize;
    } else if (dir === 'down' && dy !== -gridSize) {
        dx = 0; dy = gridSize;
    } else if (dir === 'left' && dx !== gridSize) {
        dx = -gridSize; dy = 0;
    } else if (dir === 'right' && dx !== -gridSize) {
        dx = gridSize; dy = 0;
    }
}

// 8.1 键盘控制逻辑（电脑端，保留不变）
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') setDirection('up');
    else if (e.key === 'ArrowDown') setDirection('down');
    else if (e.key === 'ArrowLeft') setDirection('left');
    else if (e.key === 'ArrowRight') setDirection('right');
});

// 8.2 虚拟十字键控制（手机端）
// 说明：移动端(含微信 WebView)统一用 click 事件最可靠，不依赖 touchstart/preventDefault
dpadBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        if (controlMode === 'dpad') {
            setDirection(btn.dataset.dir);
        }
    });
});

// 8.3 滑动控制（手机端备选模式，作用在画布上）
// 说明：只监听 touchstart/touchend 计算位移，不做 preventDefault，避免微信 WebView 拦截
canvas.addEventListener('touchstart', (e) => {
    if (controlMode !== 'swipe') return;
    const touch = e.touches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
    if (controlMode !== 'swipe') return;
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartX;
    const deltaY = touch.clientY - touchStartY;

    // 位移太小，忽略（防止误触）
    if (Math.abs(deltaX) < SWIPE_MIN_DIST && Math.abs(deltaY) < SWIPE_MIN_DIST) return;

    // 以位移较大的方向为准
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        setDirection(deltaX > 0 ? 'right' : 'left');
    } else {
        setDirection(deltaY > 0 ? 'down' : 'up');
    }
});

// 8.4 切换控制模式
modeRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
        controlMode = radio.value;
        // 滑动模式下隐藏虚拟十字键，方向键模式下显示
        dpad.style.display = (controlMode === 'dpad') ? 'grid' : 'none';
    });
});

// 9. 游戏结束处理
function gameOver() {
    clearInterval(gameInterval); // 停止游戏循环

    // 重置运行/暂停状态和按钮
    isRunning = false;
    isPaused = false;
    pauseBtn.disabled = true;
    pauseBtn.innerText = '暂停';
    restartBtn.innerText = '开始';
    
    // 更新最高分并存入本地存储 localStorage
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('sakuraSnakeHighScore', highScore);
        highScoreElement.innerText = highScore;
    }

    // 延迟100毫秒弹出自定义结束提示框，让玩家反应过来
    setTimeout(() => {
        finalScoreEl.innerText = score;
        finalLevelEl.innerText = level;
        gameOverOverlay.classList.add('show');
    }, 100);
}

// 10. 绑定开始按钮（点击后才正式启动游戏）
restartBtn.addEventListener('click', () => {
    gameOverOverlay.classList.remove('show'); // 若结束弹窗还开着，先关闭
    initGame();   // 重置游戏数据并绘制静止画面
    startGame();  // 启动计时循环，游戏正式开始
});

// 10.1 绑定暂停/继续按钮
pauseBtn.addEventListener('click', () => {
    togglePause();
});

// 10.2 绑定"再来一局"按钮（关闭弹窗并重新开始）
gameOverRestartBtn.addEventListener('click', () => {
    gameOverOverlay.classList.remove('show');
    initGame();
    startGame();
});

// 11. 绑定难度选择按钮
diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
        // 高亮当前选中的难度
        diffBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        // 记录所选难度，并立即刷新当前难度的初始数据（画面保持静止）
        difficulty = btn.dataset.diff;
        initGame();
    });
});

// 页面加载时：只初始化数据并绘制静止画面，不启动计时器、不开始游戏
initGame();