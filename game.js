const WIDTH = 800;
const HEIGHT = 500;

class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }

  create() {
    this.score = 0; this.lives = 3; this.level = 1;
    this.started = false; this.gameOver = false; this.paused = false; this.invulnerable = false;
    this.combo = 0; this.lastStarAt = 0; this.cometMode = false; this.lastTrailAt = 0;
    this.highScore = Number(localStorage.getItem('cazadorHighScore') || 0);
    this.createTextures();
    this.createWorld();
    this.createPlayerAndGroups();
    this.createHud();
    this.createControls();
    this.showStartScreen();
  }

  createTextures() {
    if (this.textures.exists('player')) return;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x6bbcff).fillRoundedRect(0, 0, 38, 48, 8).fillStyle(0xffffff).fillCircle(12, 16, 4).fillCircle(27, 16, 4).fillStyle(0x274c9b).fillRoundedRect(9, 29, 20, 8, 3);
    g.generateTexture('player', 38, 48).clear();
    g.fillStyle(0xffe36b).fillCircle(14, 14, 14).lineStyle(3, 0xffffff).strokeCircle(14, 14, 12);
    g.generateTexture('star', 28, 28).clear();
    g.fillStyle(0x8cff9c).fillCircle(15, 15, 15).fillStyle(0xffffff).fillRect(13, 5, 4, 20).fillRect(5, 13, 20, 4);
    g.generateTexture('heart', 30, 30).clear();
    g.fillStyle(0xff5b6e).fillCircle(18, 18, 18).fillStyle(0x2a2332).fillCircle(18, 18, 12).lineStyle(3, 0xffc75b).lineBetween(26, 8, 35, 0);
    g.generateTexture('bomb', 38, 38).destroy();
  }

  createWorld() {
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x1a2451);
    for (let i = 0; i < 48; i++) {
      const dot = this.add.circle(Phaser.Math.Between(10, WIDTH - 10), Phaser.Math.Between(40, HEIGHT - 45), Phaser.Math.Between(1, 3), 0xffffff, Phaser.Math.FloatBetween(.2, .85));
      this.tweens.add({ targets: dot, alpha: .18, duration: Phaser.Math.Between(650, 1500), yoyo: true, repeat: -1 });
    }
    this.add.rectangle(WIDTH / 2, HEIGHT - 25, WIDTH, 50, 0x26365f);
  }

  createPlayerAndGroups() {
    this.player = this.physics.add.sprite(WIDTH / 2, HEIGHT - 70, 'player').setCollideWorldBounds(true);
    this.stars = this.physics.add.group(); this.bombs = this.physics.add.group(); this.hearts = this.physics.add.group();
    this.physics.add.overlap(this.player, this.stars, this.collectStar, undefined, this);
    this.physics.add.overlap(this.player, this.bombs, this.hitBomb, undefined, this);
    this.physics.add.overlap(this.player, this.hearts, this.collectHeart, undefined, this);
  }

  createHud() {
    const hud = { fontSize: '21px', fontStyle: 'bold', color: '#ffffff' };
    this.scoreText = this.add.text(18, 13, '', hud).setDepth(3);
    this.levelText = this.add.text(WIDTH - 18, 13, '', hud).setOrigin(1, 0).setDepth(3);
    this.statusText = this.add.text(WIDTH / 2, 46, '', { fontSize: '17px', color: '#ffe56b' }).setOrigin(.5, 0).setDepth(3);
    this.comboLabel = this.add.text(WIDTH / 2, 75, 'RACHA 0 / 5', { fontSize: '15px', fontStyle: 'bold', color: '#b7c8ff' }).setOrigin(.5, 0).setDepth(3);
    this.comboBar = this.add.rectangle(WIDTH / 2 - 90, 99, 180, 8, 0x101834).setOrigin(0, .5).setDepth(3);
    this.comboFill = this.add.rectangle(WIDTH / 2 - 88, 99, 0, 4, 0x6bbcff).setOrigin(0, .5).setDepth(4);
    this.cometLabel = this.add.text(WIDTH / 2, 122, '', { fontSize: '27px', fontStyle: 'bold', color: '#ffef72', stroke: '#9b2879', strokeThickness: 5 }).setOrigin(.5).setDepth(5);
    this.updateHud();
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('A,D,R,SPACE,ENTER');
    this.input.keyboard.on('keydown-SPACE', () => this.togglePause());
    this.input.keyboard.on('keydown-ENTER', () => { if (!this.started || this.gameOver) this.startGame(); });
    this.input.keyboard.on('keydown-R', () => { if (this.gameOver) this.scene.restart(); });
    this.input.on('pointerdown', pointer => {
      if (!this.started || this.gameOver) this.startGame();
      else if (!this.paused && pointer.y > HEIGHT - 80) this.touchDirection = pointer.x < WIDTH / 2 ? -1 : 1;
    });
    this.input.on('pointerup', () => { this.touchDirection = 0; });
  }

  showStartScreen() {
    this.overlay = this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x090d20, .82).setDepth(10).setInteractive();
    this.overlayText = this.add.text(WIDTH / 2, HEIGHT / 2 - 20, 'CAZADOR DE ESTRELLAS\n\nRecoge estrellas • Evita bombas\nEl juego acelera en cada nivel\n\nPulsa ENTER o toca para comenzar', { fontSize: '24px', align: 'center', color: '#ffffff', lineSpacing: 8 }).setOrigin(.5).setDepth(11);
    this.overlay.on('pointerdown', () => this.startGame());
  }

  startGame() {
    if (this.started && !this.gameOver) return;
    if (this.gameOver) return this.scene.restart();
    this.started = true; this.overlay.destroy(); this.overlayText.destroy(); this.statusText.setText('¡Buena suerte!');
    this.starTimer = this.time.addEvent({ delay: 700, callback: this.spawnStar, callbackScope: this, loop: true });
    this.bombTimer = this.time.addEvent({ delay: 2200, callback: this.spawnBomb, callbackScope: this, loop: true });
    this.spawnStar();
  }

  update() {
    if (!this.started || this.gameOver || this.paused) return;
    if (!this.cometMode && this.combo > 0 && this.time.now - this.lastStarAt >= 1650) {
      this.combo = 0;
      this.updateHud();
    }
    const left = this.cursors.left.isDown || this.keys.A.isDown || this.touchDirection === -1;
    const right = this.cursors.right.isDown || this.keys.D.isDown || this.touchDirection === 1;
    this.player.setVelocityX(left ? -360 : right ? 360 : 0);
    if (this.cometMode) this.drawCometTrail();
    [this.bombs, this.stars, this.hearts].forEach(group => group.children.iterate(item => { if (item && item.y > HEIGHT + 45) item.destroy(); }));
  }

  spawnStar() {
    if (this.gameOver || this.paused) return;
    const star = this.stars.create(Phaser.Math.Between(30, WIDTH - 30), -20, 'star');
    star.setVelocityY(130 + this.level * 22).setAngularVelocity(120);
  }

  spawnBomb() {
    if (this.gameOver || this.paused) return;
    const bomb = this.bombs.create(Phaser.Math.Between(30, WIDTH - 30), -25, 'bomb');
    bomb.setVelocityY(120 + this.level * 32).setAngularVelocity(180);
  }

  collectStar(player, star) {
    star.destroy();
    this.combo = this.time.now - this.lastStarAt < 1650 ? this.combo + 1 : 1;
    this.lastStarAt = this.time.now;
    if (this.combo >= 5 && !this.cometMode) this.activateCometMode();
    this.score += this.cometMode ? 20 : 10;
    this.cameras.main.flash(70, 255, 227, 107, false);
    if (this.score % 50 === 0) this.levelUp();
    if (this.score % 100 === 0 && this.lives < 3) this.spawnHeart();
    this.updateHud();
  }

  activateCometMode() {
    this.cometMode = true;
    this.cometLabel.setText('✦ ¡MODO COMETA! x2 ✦').setScale(.7).setAlpha(1);
    this.tweens.add({ targets: this.cometLabel, scale: 1.15, duration: 250, yoyo: true, repeat: 2 });
    this.player.setTint(0xffe36b);
    this.cameras.main.flash(240, 255, 227, 107, false);
    this.bombs.children.iterate(bomb => { if (bomb) bomb.body.velocity.y *= .45; });
    this.cometTimer = this.time.delayedCall(7000, () => this.endCometMode());
  }

  endCometMode() {
    this.cometMode = false;
    if (!this.invulnerable) this.player.clearTint();
    this.cometLabel.setText('');
    this.combo = 0;
    this.updateHud();
  }

  drawCometTrail() {
    if (this.time.now - this.lastTrailAt < 55) return;
    this.lastTrailAt = this.time.now;
    const spark = this.add.circle(this.player.x, this.player.y + 18, Phaser.Math.Between(4, 10), Phaser.Math.RND.pick([0xffe36b, 0xff85d8, 0x8d7cff]), .85).setDepth(1);
    this.tweens.add({ targets: spark, y: spark.y + 38, alpha: 0, scale: .2, duration: 440, onComplete: () => spark.destroy() });
  }

  levelUp() {
    this.level++; this.statusText.setText(`¡Nivel ${this.level}! Más velocidad`);
    this.tweens.add({ targets: this.statusText, scale: 1.35, duration: 180, yoyo: true });
    this.bombTimer.reset({ delay: Math.max(700, 2200 - this.level * 190), callback: this.spawnBomb, callbackScope: this, loop: true });
  }

  spawnHeart() {
    const heart = this.hearts.create(Phaser.Math.Between(30, WIDTH - 30), -20, 'heart');
    heart.setVelocityY(155);
  }

  collectHeart(player, heart) {
    heart.destroy(); this.lives = Math.min(3, this.lives + 1); this.statusText.setText('¡Vida extra!'); this.updateHud();
  }

  hitBomb(player, bomb) {
    if (this.invulnerable) return;
    bomb.destroy(); this.lives--; this.invulnerable = true; this.cameras.main.shake(180, .014); this.player.setTint(0xff7777);
    this.time.delayedCall(900, () => { this.invulnerable = false; this.player.clearTint(); });
    if (this.lives <= 0) this.endGame(); else { this.statusText.setText('¡Cuidado!'); this.updateHud(); }
  }

  endGame() {
    this.gameOver = true; this.starTimer.remove(); this.bombTimer.remove(); this.player.setVelocityX(0).setTint(0xff5555);
    if (this.score > this.highScore) { this.highScore = this.score; localStorage.setItem('cazadorHighScore', this.highScore); }
    this.overlay = this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, 0x090d20, .84).setDepth(10).setInteractive();
    this.overlayText = this.add.text(WIDTH / 2, HEIGHT / 2, `FIN DEL JUEGO\n\nPuntaje: ${this.score}\nRécord: ${this.highScore}\n\nPulsa R, ENTER o toca para jugar otra vez`, { fontSize: '25px', align: 'center', color: '#ffffff', lineSpacing: 9 }).setOrigin(.5).setDepth(11);
    this.overlay.on('pointerdown', () => this.scene.restart());
  }

  togglePause() {
    if (!this.started || this.gameOver) return;
    this.paused = !this.paused; this.physics.world.isPaused = this.paused;
    this.statusText.setText(this.paused ? 'PAUSA — pulsa ESPACIO para continuar' : '¡Sigue jugando!');
  }

  updateHud() {
    this.scoreText.setText(`Puntos: ${this.score}  ${'❤'.repeat(this.lives)}`);
    this.levelText.setText(`Nivel ${this.level}  ·  Récord ${this.highScore}`);
    this.comboLabel.setText(this.cometMode ? 'COMETA ACTIVO — doble puntaje' : `RACHA ${Math.min(this.combo, 5)} / 5`);
    this.comboFill.width = this.cometMode ? 176 : Math.min(this.combo, 5) * 35;
    this.comboFill.fillColor = this.cometMode ? 0xffe36b : 0x6bbcff;
  }
}

new Phaser.Game({ type: Phaser.AUTO, parent: 'game', width: WIDTH, height: HEIGHT, backgroundColor: '#1a2451', physics: { default: 'arcade', arcade: { debug: false } }, scene: GameScene });
