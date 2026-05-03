// 3D 俄罗斯方块游戏
// 游戏常量
const BOARD_WIDTH = 4;
const BOARD_HEIGHT = 8;
const BOARD_DEPTH = 4;
const BLOCK_SIZE = 1;
const GRID_SIZE = 1.2;

// 游戏状态
let scene, camera, renderer;
let boardScene, boardCamera, boardRenderer;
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

// 方块形状定义 (3D坐标点)
const SHAPES = [
    // I 形状
    [
        [
            [1, 1, 1, 1]
        ]
    ],
    // L 形状
    [
        [
            [1, 0],
            [1, 0],
            [1, 1]
        ]
    ],
    // J 形状
    [
        [
            [0, 1],
            [0, 1],
            [1, 1]
        ]
    ],
    // O 形状
    [
        [
            [1, 1],
            [1, 1]
        ]
    ],
    // S 形状
    [
        [
            [0, 1, 1],
            [1, 1, 0]
        ]
    ],
    // Z 形状
    [
        [
            [1, 1, 0],
            [0, 1, 1]
        ]
    ],
    // T 形状
    [
        [
            [1, 1, 1],
            [0, 1, 0]
        ]
    ]
];

// 方块颜色
const COLORS = [
    0x00ffff, // 青色 - I
    0x0000ff, // 蓝色 - J
    0xffa500, // 橙色 - L
    0xffff00, // 黄色 - O
    0x00ff00, // 绿色 - S
    0xff0000, // 红色 - Z
    0x800080  // 紫色 - T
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
    
    // 窗口大小调整
    window.addEventListener('resize', onWindowResize);
    
    // 开始渲染循环
    animate();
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
    
    // X 方向网格线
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
    
    // Z 方向网格线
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
    
    // 鼠标控制相机旋转
    let isMouseDown = false;
    let lastMouseX = 0;
    
    renderer.domElement.addEventListener('mousedown', (e) => {
        isMouseDown = true;
        lastMouseX = e.clientX;
    });
    
    document.addEventListener('mousemove', (e) => {
        if (isMouseDown) {
            const deltaX = e.clientX - lastMouseX;
            cameraAngle += deltaX * 0.005;
            updateCameraPosition();
            lastMouseX = e.clientX;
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

// 处理键盘事件
function handleKeyDown(e) {
    if (!isGameRunning || isPaused) {
        if (e.key === 'p' || e.key === 'P') {
            togglePause();
        }
        return;
    }
    
    switch(e.key) {
        case 'ArrowLeft':
            movePiece(-1, 0, 0);
            break;
        case 'ArrowRight':
            movePiece(1, 0, 0);
            break;
        case 'ArrowUp':
            movePiece(0, 0, -1);
            break;
        case 'ArrowDown':
            movePiece(0, 0, 1);
            break;
        case 'w':
        case 'W':
            movePiece(0, 0, -1);
            break;
        case 's':
        case 'S':
            movePiece(0, 0, 1);
            break;
        case 'q':
        case 'Q':
            rotatePiece(-1);
            break;
        case 'e':
        case 'E':
            rotatePiece(1);
            break;
        case ' ':
            hardDrop();
            break;
        case 'p':
        case 'P':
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
    const shape = SHAPES[shapeIndex];
    const color = COLORS[shapeIndex];
    
    return {
        shape: shape,
        color: color,
        shapeIndex: shapeIndex,
        x: Math.floor(BOARD_WIDTH / 2) - Math.floor(shape[0][0].length / 2),
        y: BOARD_HEIGHT - 1,
        z: Math.floor(BOARD_DEPTH / 2) - Math.floor(shape[0].length / 2),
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
    const centerX = shape[0][0].length / 2 * GRID_SIZE;
    const centerY = shape.length / 2 * GRID_SIZE;
    const centerZ = shape[0].length / 2 * GRID_SIZE;
    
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

// 旋转方块
function rotatePiece(direction) {
    if (!currentPiece) return;
    
    // 保存当前形状
    const oldShape = currentPiece.shape;
    
    // 旋转形状
    currentPiece.shape = rotateShape(currentPiece.shape, direction);
    
    // 检查碰撞
    if (checkCollision(currentPiece)) {
        // 恢复原形状
        currentPiece.shape = oldShape;
        return;
    }
    
    // 重新创建方块网格
    // 先移除旧的
    currentPiece.blocks.forEach(block => {
        scene.remove(block.mesh);
    });
    
    // 再创建新的
    createPieceMesh(currentPiece);
}

// 旋转形状
function rotateShape(shape, direction) {
    // 对于3D旋转，我们先简单实现2D旋转（绕Y轴）
    const depth = shape.length;
    const height = shape[0].length;
    const width = shape[0][0].length;
    
    // 创建新的旋转后的形状
    const newShape = [];
    
    for (let y = 0; y < depth; y++) {
        newShape[y] = [];
        for (let z = 0; z < width; z++) {
            newShape[y][z] = [];
            for (let x = 0; x < height; x++) {
                if (direction > 0) {
                    // 顺时针旋转90度
                    newShape[y][z][x] = shape[y][height - 1 - x][z];
                } else {
                    // 逆时针旋转90度
                    newShape[y][z][x] = shape[y][x][width - 1 - z];
                }
            }
        }
    }
    
    return newShape;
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

// 检查完整的层
function checkCompleteLayers() {
    let completedLayers = [];
    
    // 检查每一层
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
            completedLayers.push(y);
        }
    }
    
    // 如果有完成的层，消除它们
    if (completedLayers.length > 0) {
        // 从高到低排序，这样消除时不会影响上层的索引
        completedLayers.sort((a, b) => b - a);
        
        completedLayers.forEach(layer => {
            // 消除当前层
            for (let x = 0; x < BOARD_WIDTH; x++) {
                for (let z = 0; z < BOARD_DEPTH; z++) {
                    if (gameBoard[layer][x][z]) {
                        scene.remove(gameBoard[layer][x][z].mesh);
                        gameBoard[layer][x][z] = null;
                    }
                }
            }
            
            // 上面的层下移
            for (let y = layer; y < BOARD_HEIGHT - 1; y++) {
                for (let x = 0; x < BOARD_WIDTH; x++) {
                    for (let z = 0; z < BOARD_DEPTH; z++) {
                        gameBoard[y][x][z] = gameBoard[y + 1][x][z];
                        
                        // 更新网格位置
                        if (gameBoard[y][x][z]) {
                            gameBoard[y][x][z].mesh.position.y = y * GRID_SIZE + GRID_SIZE / 2;
                        }
                        
                        // 清除上层
                        gameBoard[y + 1][x][z] = null;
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
    
    return (baseScores[layersCleared] || 0) * level;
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
