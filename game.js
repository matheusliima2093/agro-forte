// Configurações básicas do motor do jogo
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 700 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

// Variáveis Globais de Controle
let player;
let cursors;
let spaceKey;
let bullets;
let enemies;
let platforms;
let score = 0;
let scoreText;
let phaseText;
let currentPhase = 1;
let boss;
let bossHealth = 5;
let nextPhaseGate;
let isGameOver = false;

function preload() {
    // Carregamento de assets (Usamos texturas dinâmicas no create para rodar sem dependências de imagens externas)
}

function create() {
    isGameOver = false;
    
    // Criando texturas em tempo de execução para garantir que o jogo funcione direto em qualquer PC/GitHub
    createDynamicTextures(this);

    // Fundo com degradê ecológico
    this.cameras.main.setBackgroundColor('#1d3557');

    // Interface Gráfica (UI)
    scoreText = this.add.text(20, 20, 'Sustentabilidade: ' + score, { fontSize: '22px', fill: '#ffffff', fontStyle: 'bold' });
    phaseText = this.add.text(640, 20, 'Fase: ' + currentPhase + '/5', { fontSize: '22px', fill: '#a8dadc', fontStyle: 'bold' });

    // Grupo Estático de Plataformas
    platforms = this.physics.add.staticGroup();
    
    // Configura o design de plataformas baseado na fase atual
    setupPhaseLayout(this, currentPhase);

    // Jogador (O Fazendeiro)
    player = this.physics.add.sprite(80, 450, 'playerSprite');
    player.setBounce(0.1);
    player.setCollideWorldBounds(true);

    // Grupo de Projéteis (Sementes de Energia - Estilo Mega Man)
    bullets = this.physics.add.group({
        defaultKey: 'bulletSprite',
        maxSize: 15
    });

    // Grupo Dinâmico de Inimigos
    enemies = this.physics.add.group();

    // Portal de Conclusão da Fase
    nextPhaseGate = this.physics.add.staticSprite(750, 500, 'gateSprite');
    nextPhaseGate.setActive(false).setVisible(false);

    // Gerenciador de Colisões do Sistema
    this.physics.add.collider(player, platforms);
    this.physics.add.collider(enemies, platforms);

    // Tratamento de Overlaps (Interações)
    this.physics.add.overlap(bullets, enemies, hitEnemy, null, this);
    this.physics.add.overlap(player, enemies, hitPlayer, null, this);
    this.physics.add.overlap(player, nextPhaseGate, goToNextPhase, null, this);

    // Inicialização dos Controles por Teclado
    cursors = this.input.keyboard.createCursorKeys();
    spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Injeção de Pragas e Chefões da fase correspondente
    spawnLevelChallenges(this, currentPhase);
}

function update() {
    if (isGameOver) return;

    // Movimentação Lateral do Fazendeiro
    if (cursors.left.isDown) {
        player.setVelocityX(-180);
    } else if (cursors.right.isDown) {
        player.setVelocityX(180);
    } else {
        player.setVelocityX(0);
    }

    // Mecânica de Pulo Seguro
    if (cursors.up.isDown && player.body.touching.down) {
        player.setVelocityY(-460);
    }

    // Sistema de Disparo Ativado pela Barra de Espaço
    if (Phaser.Input.Keyboard.JustDown(spaceKey)) {
        fireEcoSeed();
    }

    // Destruição de projéteis fora do mapa para otimização de memória
    bullets.children.each(function(b) {
        if (b.active && (b.x > 800 || b.x < 0)) {
            b.destroy();
        }
    }, this);

    // Inteligência Artificial básica para movimentação dos Bosses
    if (currentPhase >= 3 && boss && boss.active) {
        if (boss.x > 720) boss.setVelocityX(-130);
        if (boss.x < 420) boss.setVelocityX(130);
    }
}

function fireEcoSeed() {
    let b = bullets.get(player.x + 25, player.y);
    if (b) {
        b.setActive(true).setVisible(true);
        b.body.allowGravity = false;
        b.setVelocityX(450); // Projétil rápido em linha reta
    }
}

function hitEnemy(bullet, enemy) {
    bullet.destroy();
    
    if (enemy.isBoss) {
        bossHealth--;
        // Piscar o boss ao receber dano
        enemy.setTint(0xff0000);
        this.time.delayedCall(100, () => { if(enemy.active) enemy.clearTint(); });

        if (bossHealth <= 0) {
            enemy.destroy();
            score += 1000;
            scoreText.setText('Sustentabilidade: ' + score);
            activatePhaseGate();
        }
    } else {
        enemy.destroy();
        score += 150;
        scoreText.setText('Sustentabilidade: ' + score);
        
        // Ativa o portal se todas as pragas comuns forem erradicadas
        if (enemies.countActive(true) === 0 && currentPhase < 3) {
            activatePhaseGate();
        }
    }
}

function hitPlayer(player, enemy) {
    isGameOver = true;
    player.setTint(0xff0000);
    this.physics.pause();
    
    alert("Cuidado! O Meio Ambiente sofreu danos severos. Vamos tentar novamente esta fase!");
    score = Math.max(0, score - 300);
    
    this.scene.restart();
}

function activatePhaseGate() {
    nextPhaseGate.setActive(true).setVisible(true);
}

function goToNextPhase() {
    if (!nextPhaseGate.active) return;

    currentPhase++;
    if (currentPhase > 5) {
        alert("PARABÉNS! Você derrotou todas as pragas, eliminou a poluição e salvou a biodiversidade do campo! Missão Agrinho Concluída com Excelência!");
        currentPhase = 1;
        score = 0;
    }
    
    this.scene.restart();
}

function setupPhaseLayout(scene, phase) {
    // Chão Base fixo para todas as fases
    platforms.create(400, 568, 'ground').setScale(2).refreshBody();

    // Arquitetura de fases dinâmica
    if (phase === 1) {
        platforms.create(400, 420, 'ground');
    } else if (phase === 2) {
        platforms.create(250, 420, 'ground');
        platforms.create(600, 300, 'ground');
    } else if (phase === 3) {
        platforms.create(350, 410, 'ground');
    } else if (phase === 4) {
        platforms.create(200, 320, 'ground');
        platforms.create(550, 420, 'ground');
    } else if (phase === 5) {
        platforms.create(400, 340, 'ground');
        platforms.create(150, 440, 'ground');
        platforms.create(650, 440, 'ground');
    }
}

function spawnLevelChallenges(scene, phase) {
    if (phase === 1) {
        // Fase 1: Gafanhotos e Insetos devoradores de plantações
        let g1 = enemies.create(450, 350, 'bugSprite');
        let g2 = enemies.create(650, 480, 'bugSprite');
        g1.setBounce(1).setCollideWorldBounds(true).setVelocityX(-120);
        g2.setBounce(1).setCollideWorldBounds(true).setVelocityX(120);
    } else if (phase === 2) {
        // Fase 2: Poluição atmosférica e Queimadas (Nuvens tóxicas)
        let s1 = enemies.create(300, 250, 'smokeSprite');
        let s2 = enemies.create(550, 350, 'smokeSprite');
        s1.setBounce(1).setCollideWorldBounds(true).setVelocityX(-160);
        s2.setBounce(1).setCollideWorldBounds(true).setVelocityX(160);
    } else if (phase === 3) {
        // Fase 3: Primeiro Boss - A Super Praga Mutante
        boss = enemies.create(650, 300, 'boss1Sprite');
        boss.setBounce(1).setCollideWorldBounds(true).setVelocityX(-110);
        boss.isBoss = true;
        bossHealth = 5;
    } else if (phase === 4) {
        // Fase 4: Segundo Boss - O Monstro do Descarte Incorreto de Lixo e Praguicidas
        boss = enemies.create(650, 300, 'boss2Sprite');
        boss.setBounce(1).setCollideWorldBounds(true).setVelocityX(-140);
        boss.isBoss = true;
        bossHealth = 8;
    } else if (phase === 5) {
        // Fase 5: Grande Chefão Final - O Titã do Desmatamento e Mudanças Climáticas
        boss = enemies.create(650, 200, 'bossFinalSprite');
        boss.setBounce(1).setCollideWorldBounds(true).setVelocityX(-180);
        boss.isBoss = true;
        bossHealth = 12;
    }
}

// Geração visual de objetos via código puro (Dispensa o download de imagens de fora)
function createDynamicTextures(scene) {
    // Design do Solo e Plataformas
    let canvas = scene.textures.createCanvas('ground', 400, 32);
    canvas.context.fillStyle = '#654321'; // Terra
    canvas.context.fillRect(0, 0, 400, 32);
    canvas.context.fillStyle = '#2e7d32'; // Grama viva
    canvas.context.fillRect(0, 0, 400, 10);
    canvas.refresh();

    // Design do Protagonista: O Fazendeiro Consciente
    let pCanvas = scene.textures.createCanvas('playerSprite', 32, 48);
    pCanvas.context.fillStyle = '#ffdbac'; // Rosto
    pCanvas.context.fillRect(8, 8, 16, 14);
    pCanvas.context.fillStyle = '#1565c0'; // Macacão de Trabalho
    pCanvas.context.fillRect(4, 22, 24, 26);
    pCanvas.context.fillStyle = '#f57f17'; // Chapéu de Palha Protetor
    pCanvas.context.fillRect(0, 2, 32, 6);
    pCanvas.context.fillRect(6, 0, 20, 4);
    pCanvas.refresh();

    // Semente Ecológica de Alta Energia (Ataque estilo Mega Man)
    let bCanvas = scene.textures.createCanvas('bulletSprite', 12, 12);
    bCanvas.context.fillStyle = '#00e676'; // Semente Verde Fluorescente
    bCanvas.context.beginPath();
    bCanvas.context.arc(6, 6, 6, 0, Math.PI * 2);
    bCanvas.context.fill();
    bCanvas.refresh();

    // Inimigo Comum: Gafanhoto da Destruição
    let bugCanvas = scene.textures.createCanvas('bugSprite', 26, 26);
    bugCanvas.context.fillStyle = '#c62828'; // Vermelho Alerta
    bugCanvas.context.fillRect(0, 0, 26, 26);
    // Olhos do inseto
    bugCanvas.context.fillStyle = '#ffffff';
    bugCanvas.context.fillRect(4, 4, 6, 6);
    bugCanvas.refresh();

    // Inimigo Comum: Fumaça de Poluição Industrial
    let smokeCanvas = scene.textures.createCanvas('smokeSprite', 34, 34);
    smokeCanvas.context.fillStyle = '#4f5d75'; // Cinza Poluente
    smokeCanvas.context.fillRect(0, 0, 34, 34);
    smokeCanvas.refresh();

    // Boss 1: Super Praga
    let b1Canvas = scene.textures.createCanvas('boss1Sprite', 50, 50);
    b1Canvas.context.fillStyle = '#9e0d0d';
    b1Canvas.context.fillRect(0, 0, 50, 50);
    b1Canvas.refresh();

    // Boss 2: Monstro do Lixo Químico
    let b2Canvas = scene.textures.createCanvas('boss2Sprite', 60, 60);
    b2Canvas.context.fillStyle = '#37474f';
    b2Canvas.context.fillRect(0, 0, 60, 60);
    b2Canvas.refresh();

    // Boss Final: Destruidor do Clima global
    let bfCanvas = scene.textures.createCanvas('bossFinalSprite', 75, 75);
    bfCanvas.context.fillStyle = '#212121';
    bfCanvas.context.fillRect(0, 0, 75, 75);
    bfCanvas.refresh();

    // Portal de Avanço Interfases
    let gateCanvas = scene.textures.createCanvas('gateSprite', 35, 70);
    gateCanvas.context.fillStyle = '#00e676'; // Brilho de Sucesso Sustentável
    gateCanvas.context.fillRect(0, 0, 35, 70);
    gateCanvas.refresh();
}
