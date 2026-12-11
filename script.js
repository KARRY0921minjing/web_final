// 1. 获取HTML中的元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d'); 
const scoreElement = document.getElementById('score');
const highScoreElement = document.getElementById('high-score');
const restartBtn = document.getElementById('restartBtn');

// 2. 游戏基础配置参数
const gridSize = 20; // 每个方块/圆点占用的网格大小 (20x20像素)
const tileCount = canvas.width / gridSize; // 画布划分的网格数量 (20x20)

// 3. 游戏核心变量
let snake = []; // 蛇身数组
let food = { x: 0, y: 0 }; // 食物坐标
let dx = gridSize; // 蛇头X轴速度 (向右)
let dy = 0; // 蛇头Y轴速度
let score = 0;
// 读取本地最高分，如果没有则默认为0
let highScore = localStorage.getItem('sakuraSnakeHighScore') || 0; 
let gameInterval;
let gameSpeed = 150; // 游戏速度：数字越小，蛇跑得越快(毫秒)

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
    scoreElement.innerText = score;
    generateFood();
    
    // 清除之前的定时器，防止多次点击开始导致游戏加速
    if (gameInterval) clearInterval(gameInterval);
    
    // 立即绘制一次，让页面能看到静止的蛇
    draw(); 
}

// 4.1 正式启动游戏（开始计时循环，游戏逻辑从这里才真正运行）
function startGame() {
    // 启动游戏循环，每隔 gameSpeed 毫秒执行一次 update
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
        generateFood(); // 重新生成食物（不删除尾巴，蛇变长）
    } else {
        // 没吃到食物，去掉尾巴，保持长度不变
        snake.pop();
    }

    // 调用绘制函数重新渲染画面
    draw();
}

// 8. 键盘控制逻辑
document.addEventListener('keydown', (e) => {
    // 防止直接反向（比如正在往右走时，不能直接按左键）
    if (e.key === 'ArrowUp' && dy !== gridSize) {
        dx = 0; dy = -gridSize;
    } else if (e.key === 'ArrowDown' && dy !== -gridSize) {
        dx = 0; dy = gridSize;
    } else if (e.key === 'ArrowLeft' && dx !== gridSize) {
        dx = -gridSize; dy = 0;
    } else if (e.key === 'ArrowRight' && dx !== -gridSize) {
        dx = gridSize; dy = 0;
    }
});

// 9. 游戏结束处理
function gameOver() {
    clearInterval(gameInterval); // 停止游戏循环
    
    // 更新最高分并存入本地存储 localStorage
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('sakuraSnakeHighScore', highScore);
        highScoreElement.innerText = highScore;
    }

    // 延迟100毫秒弹出提示，让玩家反应过来
    setTimeout(() => {
        alert('游戏结束！🌸\n你的得分是: ' + score);
    }, 100);
}

// 10. 绑定开始按钮（点击后才正式启动游戏）
restartBtn.addEventListener('click', () => {
    initGame();   // 重置游戏数据并绘制静止画面
    startGame();  // 启动计时循环，游戏正式开始
});

// 页面加载时：只初始化数据并绘制静止画面，不启动计时器、不开始游戏
initGame();