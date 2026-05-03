// 真正的3D俄罗斯方块游戏
// 游戏常量
const BOARD_WIDTH = 4;   // X轴方向
const BOARD_HEIGHT = 8;  // Y轴方向（高度，下落方向）
const BOARD_DEPTH = 4;   // Z轴方向（深度）
const BLOCK_SIZE = 1;
const GRID_SIZE = 1.2;

// 游戏状态
let scene, camera, renderer;
let nextScene, nextCamera, nextRenderer;
let gameBoard = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let lines = 0;
let level = 1;
let gameInterval;
let isGameRunning = false;
let isPaused = false;
let cameraAngle = 0;
let cameraDistance = 15;
let cameraHeight = 10;

// 相机视角吸附到90度倍数
// 0° = 相机在Z轴正方向（前方），看向Z轴负方向
// 90° = 相机在X轴正方向（右方），看向X轴负方向
// 180° = 相机在Z轴负方向（后方），看向Z轴正方向
// 270° = 相机在X轴负方向（左方），看向X轴正方向
let snappedCameraAngle = 0; // 吸附后的角度（0, 90, 180, 270度）

// 视角名称映射
const VIEW_NAMES = {
    0: '前方',
    90: '右方',
    180: '后方',
    270: '左方'
};

// 更新视角显示
function updateViewDisplay() {
    const viewName = VIEW_NAMES[snappedCameraAngle] || '前方';
    
    // 更新开始界面的视角显示
    const startViewElement = document.getElementById('current-view');
    if (startViewElement) {
        startViewElement.textContent = viewName;
    }
    
    // 更新游戏界面的视角显示
    const gameViewElement = document.getElementById('current-view-game');
    if (gameViewElement) {
        gameViewElement.textContent = viewName;
    }
}

// 真正的3D方块形状定义
// 每个形状是一个3D数组 [y][z][x]，1表示有方块，0表示没有
// 这些形状是真正的3D几何体，不是2D形状的简单延伸
const SHAPES = [
    // 1. 3D长条 (I-3D) - 4个方块连成一条线，可以是X、Y或Z轴方向
    // 默认沿Y轴方向
    [
        [[1]],
        [[1]],
        [[1]],
        [[1]]
    ],
    
    // 2. 3D L形 (L-3D) - 3个方块在Y轴，1个在Z轴方向延伸
    [
        [[1, 0]],
        [[1, 0]],
        [[1, 1]]
    ],
    
    // 3. 3D J形 (J-3D) - 3个方块在Y轴，1个在-Z轴方向延伸
    [
        [[0, 1]],
        [[0, 1]],
        [[1, 1]]
    ],
    
    // 4. 3D方块 (O-3D) - 2x2x1的立方体
    [
        [[1, 1],
         [1, 1]]
    ],
    
    // 5. 3D T形 (T-3D) - 中心在Y轴，X轴方向有两个延伸
    [
        [[1, 1, 1]],
        [[0, 1, 0]]
    ],
    
    // 6. 3D Z形 (Z-3D) - 斜向排列的3D形状
    [
        [[1, 1, 0]],
        [[0, 1, 1]]
    ],
    
    // 7. 3D S形 (S-3D) - 与Z形相反的斜向排列
    [
        [[0, 1, 1]],
        [[1, 1, 0]]
    ],
    
    // 8. 3D角形 (Corner-3D) - 2x2x2的角，缺少一个方块
    [
        [[1, 1],
         [1, 0]],
        [[1, 0],
         [0, 0]]
    ],
    
    // 9. 3D台阶形 (Step-3D) - 三层台阶形状
    [
        [[1]],
        [[1, 1]],
        [[1, 1, 1]]
    ],
    
    // 10. 3D十字形 (Cross-3D) - 中心加四个方向
    [
        [[0, 1, 0],
         [1, 1, 1],
         [0, 1, 0]]
    ]
];

// 方块颜色
const COLORS = [
    0x00ffff, // 青色 - I-3D
    0xffa500, // 橙色 - L-3D
    0x0000ff, // 蓝色 - J-3D
    0xffff00, // 黄色 - O-3D
    0x800080, // 紫色 - T-3D
    0xff0000, // 红色 - Z-3D
    0x00ff00, // 绿色 - S-3D
    0xff69b4, // 粉色 - Corner-3D
    0x00ced1, // 深青色 - Step-3D
    0xffd700  // 金色 - Cross-3D
];

// DOM 元素
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const resumeButton = document.getElementById('resume-button');
const pauseOverlay = document.getElementById('pause-overlay');
const scoreElement = document.getElementById('score');
const linesElement = document.getElementById('lines');
const levelElement = document.getElementById('level');
const finalScoreElement = document.getElementById('final-score');
const finalLinesElement = document.getElementById('final-lines');
const finalLevelElement = document.getElementById('final-level');

// 初始化游戏
function init() {
    initBoard();
    initThreeJS();
    initNextPiecePreview();
    setupEventListeners();
    
    // 初始化视角显示
    updateViewDisplay();
}

// 初始化棋盘
function initBoard() {
    gameBoard = [];
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        gameBoard[y] = [];
        for (let x = 0; x < BOARD_WIDTH; x++) {
            gameBoard[y][x] = [];
            for (let z = 0; z < BOARD_DEPTH; z++) {
                gameBoard[y][x][z] = null;
            }
        }
    }
}

// 初始化 Three.js 场景
function initThreeJS() {
    // 创建场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    
    // 创建相机
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    updateCameraPosition();
    
    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth * 0.6, window.innerHeight * 0.8);
    renderer.shadowMap.enabled = true;
    
    // 添加到DOM
    const gameContainer = document.getElementById('game-container');
    gameContainer.appendChild(renderer.domElement);
    
    // 添加灯光
    addLights();
    
    // 添加棋盘网格
    createBoardGrid();
    
    // 添加坐标轴指示器（帮助玩家理解3D方向）
    addAxisIndicators();
    
    // 窗口大小调整
    window.addEventListener('resize', onWindowResize);
    
    // 开始渲染循环
    animate();
}

// 添加坐标轴指示器
function addAxisIndicators() {
    const axisLength = 2;
    
    // X轴 - 红色（左右方向）
    const xGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(axisLength, 0, 0)
    ]);
    const xMaterial = new THREE.LineBasicMaterial({ color: 0xff0000, linewidth: 2 });
    const xAxis = new THREE.Line(xGeometry, xMaterial);
    xAxis.position.set(-axisLength - 1, BOARD_HEIGHT * GRID_SIZE, -axisLength - 1);
    scene.add(xAxis);
    
    // Y轴 - 绿色（上下方向）
    const yGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, axisLength, 0)
    ]);
    const yMaterial = new THREE.LineBasicMaterial({ color: 0x00ff00, linewidth: 2 });
    const yAxis = new THREE.Line(yGeometry, yMaterial);
    yAxis.position.set(-axisLength - 1, BOARD_HEIGHT * GRID_SIZE, -axisLength - 1);
    scene.add(yAxis);
    
    // Z轴 - 蓝色（前后方向）
    const zGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, axisLength)
    ]);
    const zMaterial = new THREE.LineBasicMaterial({ color: 0x0000ff, linewidth: 2 });
    const zAxis = new THREE.Line(zGeometry, zMaterial);
    zAxis.position.set(-axisLength - 1, BOARD_HEIGHT * GRID_SIZE, -axisLength - 1);
    scene.add(zAxis);
}

// 初始化下一个方块预览
function initNextPiecePreview() {
    nextScene = new THREE.Scene();
    nextScene.background = new THREE.Color(0x16213e);
    
    nextCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    nextCamera.position.set(5, 5, 5);
    nextCamera.lookAt(0, 0, 0);
    
    nextRenderer = new THREE.WebGLRenderer({ antialias: true });
    nextRenderer.setSize(150, 150);
    
    const nextContainer = document.getElementById('next-container');
    nextContainer.appendChild(nextRenderer.domElement);
    
    // 添加灯光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    nextScene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    nextScene.add(directionalLight);
}

// 添加灯光
function addLights() {
    // 环境光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    
    // 方向光
    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight1.position.set(10, 20, 10);
    directionalLight1.castShadow = true;
    directionalLight1.shadow.mapSize.width = 1024;
    directionalLight1.shadow.mapSize.height = 1024;
    scene.add(directionalLight1);
    
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
    directionalLight2.position.set(-10, 10, -10);
    scene.add(directionalLight2);
    
    // 点光源
    const pointLight = new THREE.PointLight(0x4fc3f7, 0.5, 50);
    pointLight.position.set(0, 15, 0);
    scene.add(pointLight);
}

// 创建棋盘网格
function createBoardGrid() {
    // 创建地面网格
    const groundGeometry = new THREE.BoxGeometry(
        BOARD_WIDTH * GRID_SIZE, 
        0.1, 
        BOARD_DEPTH * GRID_SIZE
    );
    const groundMaterial = new THREE.MeshPhongMaterial({ 
        color: 0x2c3e50,
        transparent: true,
        opacity: 0.8
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.position.set(
        (BOARD_WIDTH - 1) * GRID_SIZE / 2, 
        -0.05, 
        (BOARD_DEPTH - 1) * GRID_SIZE / 2
    );
    ground.receiveShadow = true;
    scene.add(ground);
    
    // 创建网格线
    const gridMaterial = new THREE.LineBasicMaterial({ 
        color: 0x5dade2,
        transparent: true,
        opacity: 0.5
    });
    
    // X 方向网格线（地面）
    for (let x = 0; x <= BOARD_WIDTH; x++) {
        const points = [];
        for (let z = 0; z <= BOARD_DEPTH; z++) {
            points.push(new THREE.Vector3(
                (x - 0.5) * GRID_SIZE,
                0,
                (z - 0.5) * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, gridMaterial);
        scene.add(line);
    }
    
    // Z 方向网格线（地面）
    for (let z = 0; z <= BOARD_DEPTH; z++) {
        const points = [];
        for (let x = 0; x <= BOARD_WIDTH; x++) {
            points.push(new THREE.Vector3(
                (x - 0.5) * GRID_SIZE,
                0,
                (z - 0.5) * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, gridMaterial);
        scene.add(line);
    }
    
    // 创建墙壁网格
    createWallGrids();
}

// 创建墙壁网格
function createWallGrids() {
    const wallMaterial = new THREE.LineBasicMaterial({ 
        color: 0x5dade2,
        transparent: true,
        opacity: 0.3
    });
    
    // 前墙 (z=0)
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
        const points = [];
        for (let x = 0; x <= BOARD_WIDTH; x++) {
            points.push(new THREE.Vector3(
                (x - 0.5) * GRID_SIZE,
                y * GRID_SIZE,
                -0.5 * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, wallMaterial);
        scene.add(line);
    }
    
    for (let x = 0; x <= BOARD_WIDTH; x++) {
        const points = [];
        for (let y = 0; y <= BOARD_HEIGHT; y++) {
            points.push(new THREE.Vector3(
                (x - 0.5) * GRID_SIZE,
                y * GRID_SIZE,
                -0.5 * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, wallMaterial);
        scene.add(line);
    }
    
    // 后墙 (z=BOARD_DEPTH)
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
        const points = [];
        for (let x = 0; x <= BOARD_WIDTH; x++) {
            points.push(new THREE.Vector3(
                (x - 0.5) * GRID_SIZE,
                y * GRID_SIZE,
                (BOARD_DEPTH - 0.5) * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, wallMaterial);
        scene.add(line);
    }
    
    for (let x = 0; x <= BOARD_WIDTH; x++) {
        const points = [];
        for (let y = 0; y <= BOARD_HEIGHT; y++) {
            points.push(new THREE.Vector3(
                (x - 0.5) * GRID_SIZE,
                y * GRID_SIZE,
                (BOARD_DEPTH - 0.5) * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, wallMaterial);
        scene.add(line);
    }
    
    // 左墙 (x=0)
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
        const points = [];
        for (let z = 0; z <= BOARD_DEPTH; z++) {
            points.push(new THREE.Vector3(
                -0.5 * GRID_SIZE,
                y * GRID_SIZE,
                (z - 0.5) * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, wallMaterial);
        scene.add(line);
    }
    
    // 右墙 (x=BOARD_WIDTH)
    for (let y = 0; y <= BOARD_HEIGHT; y++) {
        const points = [];
        for (let z = 0; z <= BOARD_DEPTH; z++) {
            points.push(new THREE.Vector3(
                (BOARD_WIDTH - 0.5) * GRID_SIZE,
                y * GRID_SIZE,
                (z - 0.5) * GRID_SIZE
            ));
        }
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, wallMaterial);
        scene.add(line);
    }
}

// 更新相机位置
function updateCameraPosition() {
    const centerX = (BOARD_WIDTH - 1) * GRID_SIZE / 2;
    const centerZ = (BOARD_DEPTH - 1) * GRID_SIZE / 2;
    const centerY = BOARD_HEIGHT * GRID_SIZE / 3;
    
    camera.position.x = centerX + Math.cos(cameraAngle) * cameraDistance;
    camera.position.z = centerZ + Math.sin(cameraAngle) * cameraDistance;
    camera.position.y = centerY + cameraHeight;
    
    camera.lookAt(centerX, centerY, centerZ);
}

// 窗口大小调整
function onWindowResize() {
    const gameContainer = document.getElementById('game-container');
    camera.aspect = (window.innerWidth * 0.6) / (window.innerHeight * 0.8);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth * 0.6, window.innerHeight * 0.8);
}

// 设置事件监听
function setupEventListeners() {
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', restartGame);
    resumeButton.addEventListener('click', togglePause);
    
    // 键盘事件
    document.addEventListener('keydown', handleKeyDown);
    
    // 鼠标控制相机旋转 - 吸附到90度倍数
    let isMouseDown = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let accumulatedDeltaX = 0;
    
    renderer.domElement.addEventListener('mousedown', (e) => {
        isMouseDown = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        accumulatedDeltaX = 0;
    });
    
    document.addEventListener('mousemove', (e) => {
        if (isMouseDown) {
            const deltaX = e.clientX - lastMouseX;
            const deltaY = e.clientY - lastMouseY;
            
            accumulatedDeltaX += deltaX;
            
            // 检测是否应该切换视角（需要拖动一定距离）
            const snapThreshold = 50; // 拖动50像素切换一个视角
            
            if (Math.abs(accumulatedDeltaX) >= snapThreshold) {
                // 计算应该切换多少个90度
                const snapSteps = Math.floor(accumulatedDeltaX / snapThreshold);
                
                // 更新吸附角度
                snappedCameraAngle = (snappedCameraAngle - snapSteps * 90 + 360) % 360;
                
                // 转换为弧度
                cameraAngle = snappedCameraAngle * Math.PI / 180;
                
                // 重置累积量，保留余数
                accumulatedDeltaX = accumulatedDeltaX % snapThreshold;
                
                updateCameraPosition();
                
                // 更新视角显示
                updateViewDisplay();
            }
            
            // 高度调整
            cameraHeight = Math.max(5, Math.min(20, cameraHeight - deltaY * 0.05));
            
            updateCameraPosition();
            
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
        }
    });
    
    document.addEventListener('mouseup', () => {
        isMouseDown = false;
    });
    
    // 鼠标滚轮控制相机距离
    renderer.domElement.addEventListener('wheel', (e) => {
        cameraDistance += e.deltaY * 0.01;
        cameraDistance = Math.max(10, Math.min(30, cameraDistance));
        updateCameraPosition();
    });
}

// 根据当前相机视角计算方向键对应的实际移动方向
// 返回 {dx, dz}，其中 dx 是X轴移动量，dz 是Z轴移动量
function getMovementDirection(key) {
    // 视角说明：
    // 0° = 相机在Z轴正方向（前方），看向Z轴负方向
    // 90° = 相机在X轴正方向（右方），看向X轴负方向
    // 180° = 相机在Z轴负方向（后方），看向Z轴正方向
    // 270° = 相机在X轴负方向（左方），看向X轴正方向
    
    // 方向说明：
    // 左/右箭头 = 屏幕上的左右方向
    // 上/下箭头 = 屏幕上的前后方向（上=远离玩家，下=靠近玩家）
    
    switch(snappedCameraAngle) {
        case 0: // 默认视角：从Z轴正方向看
            if (key === 'ArrowLeft') return {dx: -1, dz: 0};   // 左 → X-
            if (key === 'ArrowRight') return {dx: 1, dz: 0};   // 右 → X+
            if (key === 'ArrowUp') return {dx: 0, dz: -1};     // 上（远离）→ Z-
            if (key === 'ArrowDown') return {dx: 0, dz: 1};    // 下（靠近）→ Z+
            break;
            
        case 90: // 从X轴正方向看（从右边看）
            // 此时屏幕上的左右对应Z轴方向
            // 屏幕上的前后对应X轴方向
            if (key === 'ArrowLeft') return {dx: 0, dz: 1};    // 左 → Z+
            if (key === 'ArrowRight') return {dx: 0, dz: -1};  // 右 → Z-
            if (key === 'ArrowUp') return {dx: -1, dz: 0};     // 上（远离）→ X-
            if (key === 'ArrowDown') return {dx: 1, dz: 0};    // 下（靠近）→ X+
            break;
            
        case 180: // 从Z轴负方向看（从后面看）
            // 左右方向反转
            if (key === 'ArrowLeft') return {dx: 1, dz: 0};    // 左 → X+（反转）
            if (key === 'ArrowRight') return {dx: -1, dz: 0};  // 右 → X-（反转）
            if (key === 'ArrowUp') return {dx: 0, dz: 1};      // 上（远离）→ Z+
            if (key === 'ArrowDown') return {dx: 0, dz: -1};   // 下（靠近）→ Z-
            break;
            
        case 270: // 从X轴负方向看（从左边看）
            if (key === 'ArrowLeft') return {dx: 0, dz: -1};   // 左 → Z-
            if (key === 'ArrowRight') return {dx: 0, dz: 1};   // 右 → Z+
            if (key === 'ArrowUp') return {dx: 1, dz: 0};      // 上（远离）→ X+
            if (key === 'ArrowDown') return {dx: -1, dz: 0};   // 下（靠近）→ X-
            break;
    }
    
    return {dx: 0, dz: 0};
}

// 处理键盘事件 - 符合玩家直觉的键位设计
function handleKeyDown(e) {
    if (!isGameRunning || isPaused) {
        if (e.key === 'p' || e.key === 'P') {
            togglePause();
        }
        return;
    }
    
    // 方向键移动 - 基于当前相机视角
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || 
        e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        
        const movement = getMovementDirection(e.key);
        if (movement.dx !== 0 || movement.dz !== 0) {
            movePiece(movement.dx, 0, movement.dz);
        }
        return;
    }
    
    switch(e.key) {
            
        // 旋转控制 - 三个轴的旋转
        case 'q':
        case 'Q':
            // Q - 绕Y轴逆时针旋转（俯视视角逆时针）
            rotatePiece('Y', -1);
            break;
        case 'e':
        case 'E':
            // E - 绕Y轴顺时针旋转（俯视视角顺时针）
            rotatePiece('Y', 1);
            break;
        case 'w':
        case 'W':
            // W - 绕X轴旋转（上下翻转）
            rotatePiece('X', 1);
            break;
        case 's':
        case 'S':
            // S - 绕X轴反向旋转
            rotatePiece('X', -1);
            break;
        case 'a':
        case 'A':
            // A - 绕Z轴旋转（左右翻转）
            rotatePiece('Z', 1);
            break;
        case 'd':
        case 'D':
            // D - 绕Z轴反向旋转
            rotatePiece('Z', -1);
            break;
            
        // 游戏控制
        case ' ':
            // 空格键 - 快速下落
            hardDrop();
            break;
        case 'p':
        case 'P':
            // P - 暂停/继续
            togglePause();
            break;
        default:
            break;
    }
}

// 开始游戏
function startGame() {
    showScreen('game');
    resetGame();
    isGameRunning = true;
    isPaused = false;
    
    // 生成第一个方块
    nextPiece = generateRandomPiece();
    spawnPiece();
    
    // 开始游戏循环
    startGameLoop();
}

// 重置游戏
function resetGame() {
    // 清除场景中的所有方块
    clearScene();
    
    // 重置游戏状态
    initBoard();
    score = 0;
    lines = 0;
    level = 1;
    currentPiece = null;
    nextPiece = null;
    
    // 更新UI
    updateUI();
}

// 清除场景中的方块
function clearScene() {
    // 清除棋盘上的方块
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            for (let z = 0; z < BOARD_DEPTH; z++) {
                if (gameBoard[y][x][z]) {
                    scene.remove(gameBoard[y][x][z].mesh);
                    gameBoard[y][x][z] = null;
                }
            }
        }
    }
    
    // 清除当前方块
    if (currentPiece) {
        currentPiece.blocks.forEach(block => {
            if (block.mesh) {
                scene.remove(block.mesh);
            }
        });
        currentPiece = null;
    }
}

// 显示指定屏幕
function showScreen(screenName) {
    // 隐藏所有屏幕
    startScreen.classList.remove('active');
    gameScreen.classList.remove('active');
    gameoverScreen.classList.remove('active');
    
    // 显示指定屏幕
    switch(screenName) {
        case 'start':
            startScreen.classList.add('active');
            break;
        case 'game':
            gameScreen.classList.add('active');
            break;
        case 'gameover':
            gameoverScreen.classList.add('active');
            break;
    }
}

// 生成随机方块
function generateRandomPiece() {
    const shapeIndex = Math.floor(Math.random() * SHAPES.length);
    const shape = JSON.parse(JSON.stringify(SHAPES[shapeIndex])); // 深拷贝
    const color = COLORS[shapeIndex];
    
    // 获取形状的尺寸
    const shapeHeight = shape.length;
    const shapeDepth = shape[0].length;
    const shapeWidth = shape[0][0].length;
    
    return {
        shape: shape,
        color: color,
        shapeIndex: shapeIndex,
        shapeWidth: shapeWidth,
        shapeHeight: shapeHeight,
        shapeDepth: shapeDepth,
        x: Math.floor(BOARD_WIDTH / 2) - Math.floor(shapeWidth / 2),
        y: BOARD_HEIGHT - shapeHeight, // 从顶部生成
        z: Math.floor(BOARD_DEPTH / 2) - Math.floor(shapeDepth / 2),
        blocks: []
    };
}

// 生成方块
function spawnPiece() {
    currentPiece = nextPiece;
    nextPiece = generateRandomPiece();
    
    // 检查是否可以生成新方块
    if (checkCollision(currentPiece)) {
        gameOver();
        return;
    }
    
    // 创建方块网格
    createPieceMesh(currentPiece);
    
    // 更新下一个方块预览
    updateNextPiecePreview();
}

// 创建方块网格
function createPieceMesh(piece) {
    piece.blocks = [];
    
    const shape = piece.shape;
    
    for (let y = 0; y < shape.length; y++) {
        for (let z = 0; z < shape[y].length; z++) {
            for (let x = 0; x < shape[y][z].length; x++) {
                if (shape[y][z][x]) {
                    const blockGeometry = new THREE.BoxGeometry(BLOCK_SIZE * 0.9, BLOCK_SIZE * 0.9, BLOCK_SIZE * 0.9);
                    const blockMaterial = new THREE.MeshPhongMaterial({ 
                        color: piece.color,
                        shininess: 100,
                        specular: 0x333333
                    });
                    const blockMesh = new THREE.Mesh(blockGeometry, blockMaterial);
                    blockMesh.castShadow = true;
                    blockMesh.receiveShadow = true;
                    
                    // 设置位置
                    blockMesh.position.set(
                        (piece.x + x) * GRID_SIZE,
                        (piece.y + y) * GRID_SIZE + GRID_SIZE / 2,
                        (piece.z + z) * GRID_SIZE
                    );
                    
                    scene.add(blockMesh);
                    
                    piece.blocks.push({
                        x: x,
                        y: y,
                        z: z,
                        mesh: blockMesh
                    });
                }
            }
        }
    }
}

// 更新下一个方块预览
function updateNextPiecePreview() {
    // 清除之前的预览
    nextScene.children = nextScene.children.filter(child => 
        child instanceof THREE.AmbientLight || 
        child instanceof THREE.DirectionalLight
    );
    
    if (!nextPiece) return;
    
    const shape = nextPiece.shape;
    
    // 计算中心位置
    const shapeHeight = shape.length;
    const shapeDepth = shape[0].length;
    const shapeWidth = shape[0][0].length;
    
    const centerX = shapeWidth / 2 * GRID_SIZE;
    const centerY = shapeHeight / 2 * GRID_SIZE;
    const centerZ = shapeDepth / 2 * GRID_SIZE;
    
    for (let y = 0; y < shape.length; y++) {
        for (let z = 0; z < shape[y].length; z++) {
            for (let x = 0; x < shape[y][z].length; x++) {
                if (shape[y][z][x]) {
                    const blockGeometry = new THREE.BoxGeometry(BLOCK_SIZE * 0.9, BLOCK_SIZE * 0.9, BLOCK_SIZE * 0.9);
                    const blockMaterial = new THREE.MeshPhongMaterial({ 
                        color: nextPiece.color,
                        shininess: 100,
                        specular: 0x333333
                    });
                    const blockMesh = new THREE.Mesh(blockGeometry, blockMaterial);
                    
                    // 设置位置（居中）
                    blockMesh.position.set(
                        x * GRID_SIZE - centerX,
                        y * GRID_SIZE - centerY,
                        z * GRID_SIZE - centerZ
                    );
                    
                    nextScene.add(blockMesh);
                }
            }
        }
    }
    
    // 渲染预览
    nextRenderer.render(nextScene, nextCamera);
}

// 移动方块
function movePiece(dx, dy, dz) {
    if (!currentPiece) return false;
    
    // 保存当前位置
    const oldX = currentPiece.x;
    const oldY = currentPiece.y;
    const oldZ = currentPiece.z;
    
    // 尝试移动
    currentPiece.x += dx;
    currentPiece.y += dy;
    currentPiece.z += dz;
    
    // 检查碰撞
    if (checkCollision(currentPiece)) {
        // 恢复原位置
        currentPiece.x = oldX;
        currentPiece.y = oldY;
        currentPiece.z = oldZ;
        
        // 如果是向下移动导致的碰撞，则锁定方块
        if (dy < 0) {
            lockPiece();
            return false;
        }
        return false;
    }
    
    // 更新方块位置
    updatePiecePosition();
    return true;
}

// 更新方块位置
function updatePiecePosition() {
    if (!currentPiece) return;
    
    currentPiece.blocks.forEach(block => {
        block.mesh.position.set(
            (currentPiece.x + block.x) * GRID_SIZE,
            (currentPiece.y + block.y) * GRID_SIZE + GRID_SIZE / 2,
            (currentPiece.z + block.z) * GRID_SIZE
        );
    });
}

// 检查碰撞
function checkCollision(piece) {
    const shape = piece.shape;
    
    for (let y = 0; y < shape.length; y++) {
        for (let z = 0; z < shape[y].length; z++) {
            for (let x = 0; x < shape[y][z].length; x++) {
                if (shape[y][z][x]) {
                    const boardX = piece.x + x;
                    const boardY = piece.y + y;
                    const boardZ = piece.z + z;
                    
                    // 检查边界
                    if (boardX < 0 || boardX >= BOARD_WIDTH || 
                        boardY < 0 || 
                        boardZ < 0 || boardZ >= BOARD_DEPTH) {
                        return true;
                    }
                    
                    // 检查是否与已放置的方块碰撞
                    if (boardY < BOARD_HEIGHT && gameBoard[boardY][boardX][boardZ]) {
                        return true;
                    }
                }
            }
        }
    }
    
    return false;
}

// 旋转方块 - 真正的3D旋转，支持绕X、Y、Z轴旋转
function rotatePiece(axis, direction) {
    if (!currentPiece) return;
    
    // 保存当前形状和尺寸
    const oldShape = currentPiece.shape;
    const oldWidth = currentPiece.shapeWidth;
    const oldHeight = currentPiece.shapeHeight;
    const oldDepth = currentPiece.shapeDepth;
    
    // 保存当前位置用于计算偏移
    const oldX = currentPiece.x;
    const oldY = currentPiece.y;
    const oldZ = currentPiece.z;
    
    // 执行旋转
    const rotationResult = rotateShape3D(currentPiece.shape, axis, direction);
    currentPiece.shape = rotationResult.shape;
    currentPiece.shapeWidth = rotationResult.width;
    currentPiece.shapeHeight = rotationResult.height;
    currentPiece.shapeDepth = rotationResult.depth;
    
    // 计算旋转后的位置偏移，使旋转围绕中心进行
    // 计算中心点偏移
    const centerOffsetX = Math.floor((oldWidth - currentPiece.shapeWidth) / 2);
    const centerOffsetY = Math.floor((oldHeight - currentPiece.shapeHeight) / 2);
    const centerOffsetZ = Math.floor((oldDepth - currentPiece.shapeDepth) / 2);
    
    // 应用偏移
    currentPiece.x += centerOffsetX;
    currentPiece.y += centerOffsetY;
    currentPiece.z += centerOffsetZ;
    
    // 检查碰撞
    if (checkCollision(currentPiece)) {
        // 尝试墙踢（Wall Kick）- 在旋转后自动调整位置避免碰撞
        const wallKickOffsets = [
            {dx: 0, dz: 0},
            {dx: 1, dz: 0},
            {dx: -1, dz: 0},
            {dx: 0, dz: 1},
            {dx: 0, dz: -1},
            {dx: 1, dz: 1},
            {dx: 1, dz: -1},
            {dx: -1, dz: 1},
            {dx: -1, dz: -1}
        ];
        
        let wallKickSuccess = false;
        
        for (const offset of wallKickOffsets) {
            currentPiece.x += offset.dx;
            currentPiece.z += offset.dz;
            
            if (!checkCollision(currentPiece)) {
                wallKickSuccess = true;
                break;
            }
            
            // 恢复位置尝试下一个偏移
            currentPiece.x -= offset.dx;
            currentPiece.z -= offset.dz;
        }
        
        if (!wallKickSuccess) {
            // 无法旋转，恢复原状
            currentPiece.shape = oldShape;
            currentPiece.shapeWidth = oldWidth;
            currentPiece.shapeHeight = oldHeight;
            currentPiece.shapeDepth = oldDepth;
            currentPiece.x = oldX;
            currentPiece.y = oldY;
            currentPiece.z = oldZ;
            return;
        }
    }
    
    // 重新创建方块网格
    // 先移除旧的
    currentPiece.blocks.forEach(block => {
        scene.remove(block.mesh);
    });
    
    // 再创建新的
    createPieceMesh(currentPiece);
}

// 真正的3D形状旋转 - 支持绕X、Y、Z轴的90度旋转
function rotateShape3D(shape, axis, direction) {
    // 获取原始形状的尺寸
    const height = shape.length;    // Y轴方向
    const depth = shape[0].length;   // Z轴方向
    const width = shape[0][0].length; // X轴方向
    
    let newShape;
    let newWidth, newHeight, newDepth;
    
    // 根据旋转轴和方向执行不同的旋转
    switch(axis) {
        case 'Y': // 绕Y轴旋转（俯视视角）
            // 旋转后尺寸变化：width 和 depth 交换
            newWidth = depth;
            newHeight = height;
            newDepth = width;
            
            newShape = [];
            for (let y = 0; y < newHeight; y++) {
                newShape[y] = [];
                for (let z = 0; z < newDepth; z++) {
                    newShape[y][z] = [];
                    for (let x = 0; x < newWidth; x++) {
                        if (direction > 0) {
                            // 顺时针旋转90度（俯视视角）
                            // 转换公式：new_x = old_z, new_z = width - 1 - old_x
                            newShape[y][z][x] = shape[y][x][width - 1 - z];
                        } else {
                            // 逆时针旋转90度（俯视视角）
                            // 转换公式：new_x = depth - 1 - old_z, new_z = old_x
                            newShape[y][z][x] = shape[y][depth - 1 - x][z];
                        }
                    }
                }
            }
            break;
            
        case 'X': // 绕X轴旋转（前后翻转）
            // 旋转后尺寸变化：height 和 depth 交换
            newWidth = width;
            newHeight = depth;
            newDepth = height;
            
            newShape = [];
            for (let y = 0; y < newHeight; y++) {
                newShape[y] = [];
                for (let z = 0; z < newDepth; z++) {
                    newShape[y][z] = [];
                    for (let x = 0; x < newWidth; x++) {
                        if (direction > 0) {
                            // 绕X轴顺时针旋转90度（从X轴正方向看）
                            // 转换公式：new_y = old_z, new_z = height - 1 - old_y
                            newShape[y][z][x] = shape[height - 1 - z][y][x];
                        } else {
                            // 绕X轴逆时针旋转90度
                            // 转换公式：new_y = depth - 1 - old_z, new_z = old_y
                            newShape[y][z][x] = shape[z][depth - 1 - y][x];
                        }
                    }
                }
            }
            break;
            
        case 'Z': // 绕Z轴旋转（左右翻转）
            // 旋转后尺寸变化：width 和 height 交换
            newWidth = height;
            newHeight = width;
            newDepth = depth;
            
            newShape = [];
            for (let y = 0; y < newHeight; y++) {
                newShape[y] = [];
                for (let z = 0; z < newDepth; z++) {
                    newShape[y][z] = [];
                    for (let x = 0; x < newWidth; x++) {
                        if (direction > 0) {
                            // 绕Z轴顺时针旋转90度（从Z轴正方向看）
                            // 转换公式：new_x = old_y, new_y = width - 1 - old_x
                            newShape[y][z][x] = shape[x][z][width - 1 - y];
                        } else {
                            // 绕Z轴逆时针旋转90度
                            // 转换公式：new_x = height - 1 - old_y, new_y = old_x
                            newShape[y][z][x] = shape[height - 1 - x][z][y];
                        }
                    }
                }
            }
            break;
            
        default:
            // 默认返回原形状
            return {
                shape: shape,
                width: width,
                height: height,
                depth: depth
            };
    }
    
    return {
        shape: newShape,
        width: newWidth,
        height: newHeight,
        depth: newDepth
    };
}

// 快速下落
function hardDrop() {
    if (!currentPiece) return;
    
    while (movePiece(0, -1, 0)) {
        // 继续下落直到无法移动
    }
}

// 锁定方块
function lockPiece() {
    if (!currentPiece) return;
    
    const shape = currentPiece.shape;
    
    // 将方块添加到棋盘
    for (let y = 0; y < shape.length; y++) {
        for (let z = 0; z < shape[y].length; z++) {
            for (let x = 0; x < shape[y][z].length; x++) {
                if (shape[y][z][x]) {
                    const boardX = currentPiece.x + x;
                    const boardY = currentPiece.y + y;
                    const boardZ = currentPiece.z + z;
                    
                    if (boardY >= 0 && boardY < BOARD_HEIGHT) {
                        // 找到对应的块
                        const block = currentPiece.blocks.find(b => 
                            b.x === x && b.y === y && b.z === z
                        );
                        
                        if (block) {
                            gameBoard[boardY][boardX][boardZ] = {
                                color: currentPiece.color,
                                mesh: block.mesh
                            };
                        }
                    }
                }
            }
        }
    }
    
    // 清除当前方块引用（但保留网格在场景中）
    currentPiece.blocks = [];
    currentPiece = null;
    
    // 检查是否有完整的层
    checkCompleteLayers();
    
    // 生成新方块
    spawnPiece();
}

// 检查完整的层 - 3D版本支持检查多个方向的层
function checkCompleteLayers() {
    let completedLayers = [];
    
    // 检查Y轴方向的层（水平层，从下往上）
    // 这是主要的消除方向，类似经典俄罗斯方块
    for (let y = 0; y < BOARD_HEIGHT; y++) {
        let isComplete = true;
        
        for (let x = 0; x < BOARD_WIDTH; x++) {
            for (let z = 0; z < BOARD_DEPTH; z++) {
                if (!gameBoard[y][x][z]) {
                    isComplete = false;
                    break;
                }
            }
            if (!isComplete) break;
        }
        
        if (isComplete) {
            completedLayers.push({
                axis: 'Y',
                index: y
            });
        }
    }
    
    // 也可以检查X轴和Z轴方向的完整层（可选，增加游戏策略性）
    // 这里为了简单，我们只检查Y轴方向的层，保持与经典俄罗斯方块类似的体验
    // 如果需要更复杂的3D消除逻辑，可以添加X轴和Z轴的检查
    
    // 如果有完成的层，消除它们
    if (completedLayers.length > 0) {
        // 从高到低排序，这样消除时不会影响上层的索引
        completedLayers.sort((a, b) => b.index - a.index);
        
        completedLayers.forEach(layer => {
            const y = layer.index;
            
            // 消除当前层
            for (let x = 0; x < BOARD_WIDTH; x++) {
                for (let z = 0; z < BOARD_DEPTH; z++) {
                    if (gameBoard[y][x][z]) {
                        scene.remove(gameBoard[y][x][z].mesh);
                        gameBoard[y][x][z] = null;
                    }
                }
            }
            
            // 上面的层下移
            for (let currentY = y; currentY < BOARD_HEIGHT - 1; currentY++) {
                for (let x = 0; x < BOARD_WIDTH; x++) {
                    for (let z = 0; z < BOARD_DEPTH; z++) {
                        gameBoard[currentY][x][z] = gameBoard[currentY + 1][x][z];
                        
                        // 更新网格位置
                        if (gameBoard[currentY][x][z]) {
                            gameBoard[currentY][x][z].mesh.position.y = currentY * GRID_SIZE + GRID_SIZE / 2;
                        }
                        
                        // 清除上层
                        gameBoard[currentY + 1][x][z] = null;
                    }
                }
            }
        });
        
        // 更新分数和等级
        const scoreIncrease = calculateScore(completedLayers.length);
        score += scoreIncrease;
        lines += completedLayers.length;
        level = Math.floor(lines / 10) + 1;
        
        // 更新UI
        updateUI();
        
        // 调整游戏速度
        adjustGameSpeed();
    }
}

// 计算分数
function calculateScore(layersCleared) {
    const baseScores = {
        1: 100,
        2: 300,
        3: 500,
        4: 800
    };
    
    return (baseScores[layersCleared] || (layersCleared * 200)) * level;
}

// 调整游戏速度
function adjustGameSpeed() {
    clearInterval(gameInterval);
    const speed = Math.max(100, 1000 - (level - 1) * 100);
    gameInterval = setInterval(gameLoop, speed);
}

// 更新UI
function updateUI() {
    scoreElement.textContent = score;
    linesElement.textContent = lines;
    levelElement.textContent = level;
}

// 开始游戏循环
function startGameLoop() {
    if (gameInterval) {
        clearInterval(gameInterval);
    }
    
    const speed = Math.max(100, 1000 - (level - 1) * 100);
    gameInterval = setInterval(gameLoop, speed);
}

// 游戏循环
function gameLoop() {
    if (!isGameRunning || isPaused) return;
    
    // 自动下落
    movePiece(0, -1, 0);
}

// 暂停/继续游戏
function togglePause() {
    if (!isGameRunning) return;
    
    isPaused = !isPaused;
    
    // 显示/隐藏暂停覆盖层
    if (isPaused) {
        pauseOverlay.classList.remove('hidden');
    } else {
        pauseOverlay.classList.add('hidden');
    }
}

// 游戏结束
function gameOver() {
    isGameRunning = false;
    isPaused = false;
    
    // 停止游戏循环
    if (gameInterval) {
        clearInterval(gameInterval);
    }
    
    // 更新最终分数
    finalScoreElement.textContent = score;
    finalLinesElement.textContent = lines;
    finalLevelElement.textContent = level;
    
    // 显示游戏结束界面
    showScreen('gameover');
}

// 重新开始游戏
function restartGame() {
    startGame();
}

// 渲染循环
function animate() {
    requestAnimationFrame(animate);
    
    // 渲染主场景
    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
    
    // 渲染预览场景
    if (nextRenderer && nextScene && nextCamera) {
        nextRenderer.render(nextScene, nextCamera);
    }
}

// 初始化游戏
window.addEventListener('DOMContentLoaded', init);
