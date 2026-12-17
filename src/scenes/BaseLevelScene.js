import { DEPTH, GAME_HEIGHT, GAME_WIDTH, PLAYER_PHYSICS } from '../core/constants.js';
import { Player } from '../entities/Player.js';
import { createEnemy } from '../entities/enemies.js';
import { Effects } from '../graphics/effects.js';
import { createEnvironment } from '../graphics/environments.js';
import { runState } from '../core/services.js';
import { getLevel } from '../levels/registry.js';
import { InputController } from '../input/InputController.js';
import { text, panel, addAudioButton, addFullscreenButton } from '../ui/widgets.js';

/** Shared engine for every level. Subclasses only supply a scene key and data. */
export class BaseLevelScene extends Phaser.Scene {
  constructor(key, data) {
    super(key);
    this.levelData = data;
  }

  init(params = {}) {
    this.level = getLevel(this.levelData.id);
    this.restart = params.restart === true;
    this.fromRetry = params.fromRetry === true;
    this.finished = false;
  }

  create() {
    this.audio = this.registry.get('audio');
    const saved = this.registry.get('store').snapshot();
    this.checkpointIndex = this.restart ? 0 : Math.max(0, Math.min(saved.checkpoints[this.level.id] || 0, this.levelData.checkpoints.length - 1));
    if (!this.fromRetry) runState.beginLevel();
    if (this.restart) this.registry.get('store').patch({ checkpoints: { ...saved.checkpoints, [this.level.id]: 0 } });
    this.registry.get('store').selectLevel(this.level.id);
    this.health = 5;
    this.physics.world.gravity.y = PLAYER_PHYSICS.gravity;
    this.physics.world.setBounds(0, 0, this.levelData.width, GAME_HEIGHT + 150);
    // The lower boundary must not stop Claudia before the pit recovery line.
    this.physics.world.setBoundsCollision(true, true, true, false);
    this.controls = new InputController(this);
    this.effects = new Effects(this);
    this.environment = createEnvironment(this, this.levelData.theme, this.levelData.width);
    this.createLevelTextures();

    // Groups always exist before any overlap/collider callback is registered.
    this.solids = this.physics.add.staticGroup();
    this.movers = this.physics.add.group({ allowGravity: false, immovable: true });
    this.playerProjectiles = this.physics.add.group({ maxSize: 36 });
    this.enemyProjectiles = this.physics.add.group({ maxSize: 40 });
    this.enemies = this.physics.add.group({ runChildUpdate: true });
    this.collectibles = this.physics.add.group({ allowGravity: false, immovable: true });
    this.hazards = this.physics.add.group({ allowGravity: false, immovable: true });
    this.movingPlatforms = [];
    this.conveyors = [];
    this.steamVents = [];

    this.buildGeometry();
    this.buildCollectibles();
    const spawn = this.levelData.checkpoints[this.checkpointIndex] || this.levelData.spawn;
    this.player = new Player(this, spawn.x, spawn.y);
    this.player.invulnerableUntil = this.time.now + PLAYER_PHYSICS.respawnInvulnerabilityMs;
    this.buildEnemies();
    this.buildCheckpoints();
    this.buildGoal();
    this.buildConveyorsAndHazards();
    this.registerCollisions();
    this.createHud();

    this.cameras.main.setBounds(0, 0, this.levelData.width, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.09, 0.09, -90, 45);
    this.cameras.main.setDeadzone(150, 100);
    this.cameras.main.fadeIn(350, 20, 30, 50);
    this.audio.startMusic(this.levelData.theme);
    this.registry.get('store').selectLevel(this.level.id);

    this.onEscape = () => this.pauseGame();
    this.input.keyboard.on('keydown-ESC', this.onEscape);
    this.events.once('shutdown', () => this.cleanup());
    this.events.on('player-defeated', this.gameOver, this);
    this.events.on('hud-update', this.updateHud, this);
  }

  createLevelTextures() {
    const factory = this.levelData.theme === 'factory';
    const bullring = this.levelData.theme === 'bullring';
    const g = this.add.graphics();
    const groundKey = `${this.levelData.theme}-ground`;
    if (!this.textures.exists(groundKey)) {
      g.fillStyle(bullring ? 0xb9804a : factory ? 0x34465b : 0x80583b).fillRect(0, 0, 96, 100);
      g.fillStyle(bullring ? 0xd8a866 : factory ? 0x536b7c : 0x9a6b43).fillRect(0, 8, 96, 92);
      g.fillStyle(bullring ? 0xeac47e : factory ? 0x9cb1b3 : 0x5caa4b).fillRect(0, 0, 96, 11);
      g.fillStyle(bullring ? 0xffdda0 : factory ? 0xd5e1cf : 0x8ed45f).fillRect(0, 0, 96, 4);
      for (let x = 8; x < 96; x += 24) {
        if (factory) {
          g.fillStyle(0x26374c).fillRect(x, 18, 3, 70);
          g.fillStyle(0xa7bcc1).fillCircle(x + 4, 16, 2).fillCircle(x + 4, 84, 2);
        } else if (bullring) {
          g.fillStyle(0xc39159).fillRect(x, 24 + x % 9, 7, 3).fillRect(x + 9, 62, 5, 3);
        } else {
          g.fillStyle(0x68452f).fillCircle(x, 31 + (x % 3) * 11, 3);
          g.fillStyle(0xb78852).fillRect(x + 8, 54, 7, 4);
          g.fillStyle(0x4c913f).fillTriangle(x, 5, x + 3, -5, x + 5, 5);
        }
      }
      g.generateTexture(groundKey, 96, 100).clear();
    }
    const platformKey = `${this.levelData.theme}-platform`;
    if (!this.textures.exists(platformKey)) {
      g.fillStyle(factory ? 0x26374c : 0x604735).fillRoundedRect(0, 0, 96, 32, 4);
      g.fillStyle(factory ? 0x7e98a6 : 0x9a7148).fillRect(0, 5, 96, 23);
      g.fillStyle(factory ? 0xc3d4d1 : 0x81cc58).fillRect(0, 0, 96, 7);
      for (let x = 9; x < 96; x += 22) {
        g.fillStyle(factory ? 0xdbe4d5 : 0x5caa4b).fillCircle(x, 10, factory ? 2 : 3);
        if (!factory) g.fillStyle(0xffd166).fillCircle(x + 5, 4, 2);
      }
      g.generateTexture(platformKey, 96, 32).clear();
    }
    if (!this.textures.exists('checkpoint-flag')) {
      g.fillStyle(0x4b382d).fillRect(8, 0, 6, 90);
      g.fillStyle(0xffd166).fillTriangle(14, 5, 65, 18, 14, 34);
      g.fillStyle(0xfff5d6).fillCircle(32, 18, 5);
      g.fillStyle(0x536b7c).fillEllipse(11, 91, 35, 9);
      g.generateTexture('checkpoint-flag', 70, 96).clear();
    }
    if (!this.textures.exists('bullring-barrier')) {
      g.fillStyle(0x6d342b).fillRect(0, 0, 96, 80);
      g.fillStyle(0xad4834).fillRect(4, 5, 88, 71);
      for (let x = 12; x < 96; x += 23) {
        g.fillStyle(0x873629).fillRect(x, 8, 3, 65);
        g.fillStyle(0xd6744c).fillRect(x + 4, 10, 3, 62);
      }
      g.fillStyle(0xe6b875).fillRect(0, 0, 96, 8);
      g.fillStyle(0x663c2c).fillRect(0, 70, 96, 10);
      g.generateTexture('bullring-barrier', 96, 80).clear();
    }
    if (!this.textures.exists('factory-cog')) {
      g.fillStyle(0x1b293c);
      for (let i = 0; i < 12; i += 1) {
        const a = i * Math.PI / 6;
        g.fillRect(30 + Math.cos(a) * 27 - 5, 30 + Math.sin(a) * 27 - 5, 10, 10);
      }
      g.fillStyle(0xef8354).fillCircle(30, 30, 27);
      g.fillStyle(0x26374c).fillCircle(30, 30, 13);
      g.fillStyle(0xffd166).fillCircle(30, 30, 6);
      g.generateTexture('factory-cog', 60, 60).clear();
    }
    g.destroy();
  }

  addBlock(definition, moving = false, oneWay = false) {
    const countryside = this.levelData.theme === 'countryside';
    const patio = this.levelData.theme === 'patio';
    const isCountrysideGround = countryside && definition.kind === 'earth' && definition.y >= 440;
    const usesPlatformArtwork = (countryside || patio) && definition.y < 440 && definition.kind !== 'low';
    const platformArtIndex = usesPlatformArtwork
      ? this.countrysidePlatformArtIndex++ % (patio ? 3 : 4)
      : 0;
    // Each countryside crop includes decorative material above the actual
    // walking surface. Lower its collider to meet the visible grass/platform.
    const platformSurfaceOffsetY = countryside && usesPlatformArtwork
      ? definition.width * [0.126, 0.129, 0.124, 0.138][platformArtIndex]
      : 0;
    const texture = definition.kind === 'barrier' ? 'bullring-barrier'
      : countryside && definition.kind !== 'low' ? 'countryside-ground-art'
        : patio && definition.y >= 440 ? 'patio-ground-art'
        : `${this.levelData.theme}-${definition.y < 440 ? 'platform' : 'ground'}`;
    const surfaceOffsetY = isCountrysideGround ? (definition.surfaceOffsetY || 0) : platformSurfaceOffsetY;
    const block = this.add.tileSprite(definition.x, definition.y + platformSurfaceOffsetY, definition.width, definition.height, texture)
      .setOrigin(0, 0).setDepth(DEPTH.platform);
    if (isCountrysideGround) {
      block.groundSurfaceOffsetY = surfaceOffsetY;
      block.setTileScale(0.62, 0.6);
    }
    if (countryside && usesPlatformArtwork) block.platformSurfaceOffsetY = platformSurfaceOffsetY;
    if (usesPlatformArtwork) {
      const artIndex = platformArtIndex;
      const art = this.add.image(definition.x + definition.width / 2, definition.y, `${patio ? 'patio' : 'countryside'}-platform-art-${artIndex}`)
        .setOrigin(0.5, 0).setDepth(DEPTH.platform);
      const artWidth = definition.width;
      art.setDisplaySize(artWidth, artWidth * art.height / art.width);
      if (countryside) {
        // Keep the art in place; the transparent collision tile is lowered
        // below its decorative top edge to the grass line.
        art.platformSurfaceOffsetY = platformSurfaceOffsetY;
      }
      // Pots and greenery rise above the walking surface rather than floating
      // the collision body at the top of the decoration.
      if (patio) art.y -= [8, 15, 45][artIndex] * artWidth / art.width;
      block.setAlpha(0);
      block.platformArtwork = art;
    } else if (patio && definition.y >= 440) {
      block.setTileScale(0.67, 1.25);
    }
    // Supplied panoramas already include the arena floor; retain its physics
    // body without painting over the artwork.
    if (['bullring', 'square', 'home', 'school'].includes(this.levelData.theme) && definition.y >= 440) block.setAlpha(0);
    block.isSolid = true;
    block.isBullBarrier = definition.kind === 'barrier';
    block.oneWay = oneWay;
    if (moving) {
      this.movers.add(block);
      block.body.setAllowGravity(false).setImmovable(true);
      block.moving = definition;
      block.startX = definition.x;
      block.startY = block.y;
      this.movingPlatforms.push(block);
    } else {
      this.solids.add(block);
      block.body.updateFromGameObject();
      if (isCountrysideGround) {
        // The texture's grass line is ~36 px below its top. Keep the artwork at
        // the authored y, but put the physics surface on that visible grass.
        block.body.setOffset(0, surfaceOffsetY);
        block.body.setSize(definition.width, definition.height - surfaceOffsetY);
        block.body.updateCenter();
      }
    }
    if (definition.kind === 'low' || definition.kind === 'pipe') {
      const cap = this.add.graphics().setDepth(DEPTH.platform + 1);
      cap.fillStyle(this.levelData.theme === 'factory' ? 0xef8354 : 0x6d4d34).fillRoundedRect(definition.x - 8, definition.y - 5, 14, definition.height + 10, 5);
      cap.fillRoundedRect(definition.x + definition.width - 6, definition.y - 5, 14, definition.height + 10, 5);
      cap.lineStyle(3, 0xfff5d6, 0.55).lineBetween(definition.x + 15, definition.y + 9, definition.x + definition.width - 15, definition.y + 9);
    }
    return block;
  }

  buildGeometry() {
    this.countrysidePlatformArtIndex = 0;
    this.levelData.ground.forEach((block) => this.addBlock(block));
    this.levelData.platforms.forEach((block) => this.addBlock(block, false, true));
    this.levelData.obstacles.forEach((block) => this.addBlock(block));
    this.levelData.movingPlatforms.forEach((block) => this.addBlock(block, true, true));
  }

  buildCollectibles() {
    this.levelData.collectibles.forEach(([x, y], index) => {
      if (this.fromRetry && runState.checkpointCollectedIds.includes(index)) return;
      const item = this.collectibles.create(x, y, 'player-star');
      item.setDepth(DEPTH.collectible).setScale(0.85);
      item.body.setAllowGravity(false).setImmovable(true);
      item.body.setCircle(12, 3, 3);
      item.isSolid = false;
      item.baseY = y;
      item.phase = index * 0.7;
      item.collectibleId = index;
    });
    this.collectedIds = new Set(this.fromRetry ? runState.checkpointCollectedIds : []);
  }

  buildEnemies() {
    this.levelData.enemies.forEach(([type, x, y, options]) => {
      const enemyY = this.levelData.theme === 'countryside'
        ? y + (this.levelData.ground.find((part) => x >= part.x && x < part.x + part.width)?.surfaceOffsetY || 0)
        : y;
      const enemy = createEnemy(this, type, x, enemyY, options || {});
      enemy.isSolid = false;
      this.enemies.add(enemy);
      // Adding an existing sprite to an Arcade group reapplies group defaults.
      if (enemy.config.flying) enemy.body.setAllowGravity(false);
    });
    this.boss = this.enemies.getChildren().find((enemy) => enemy.isBoss);
  }

  buildCheckpoints() {
    this.checkpointFlags = this.levelData.checkpoints.map((checkpoint, index) => {
      if (index === 0) return null;
      const flag = this.add.image(checkpoint.x, checkpoint.y - 88, 'checkpoint-flag').setOrigin(0, 0).setDepth(DEPTH.decoration);
      if (index <= this.checkpointIndex) flag.setTint(0x70e1b2);
      return flag;
    });
  }

  buildGoal() {
    const { x, y } = this.levelData.goal;
    const survivalDurationMs = Math.max(0, this.levelData.survivalDurationMs || 0);
    this.survivalRemainingMs = survivalDurationMs;
    this.goalRequiresBossDefeat = ['peacock', 'school', 'home'].includes(this.levelData.id);
    this.goalUnlocked = survivalDurationMs === 0 && !this.goalRequiresBossDefeat;
    const g = this.add.graphics().setDepth(DEPTH.platform);
    const factory = this.levelData.theme === 'factory';
    g.fillStyle(factory ? 0x26374c : 0x704c38).fillRoundedRect(x - 45, y - 10, 90, 108, 10);
    g.fillStyle(factory ? 0x70e1b2 : 0xffd166).fillRoundedRect(x - 36, y, 72, 97, 8);
    g.fillStyle(0x17223b).fillRoundedRect(x - 25, y + 12, 50, 85, 24);
    g.lineStyle(5, 0xfff5d6).strokeRoundedRect(x - 36, y, 72, 97, 8);
    g.fillStyle(0xffd166).fillCircle(x + 13, y + 57, 4);
    this.goalImage = g;
    this.goal = this.add.zone(x, y + 48, 65, 110);
    this.physics.add.existing(this.goal, true);
    this.goal.isSolid = false;
    this.goalLabel = text(this, x, y - 35, this.levelData.theme === 'countryside' ? 'PICNIC!' : 'EXIT', 18, { color: '#ffd166' }).setDepth(DEPTH.platform);
    if (!this.goalUnlocked) {
      this.goalImage.setVisible(false);
      this.goalLabel.setVisible(false);
      this.goal.body.enable = false;
    }
  }

  updateSurvival(delta) {
    if (!this.levelData.survivalDurationMs || this.goalUnlocked || this.player.dead) return;
    this.survivalRemainingMs = Math.max(0, this.survivalRemainingMs - delta);
    const seconds = Math.ceil(this.survivalRemainingMs / 1000);
    const label = `STORKS · SURVIVE ${seconds}s`;
    if (this.survivalText?.text !== label) this.survivalText?.setText(label);
    if (this.survivalRemainingMs > 0) return;

    this.unlockGoal();
    this.survivalText?.setText('EXIT OPEN · Reach the door!').setColor('#70e1b2');
  }

  unlockGoal() {
    if (this.goalUnlocked) return;
    this.goalUnlocked = true;
    this.goal.body.enable = true;
    this.goalImage.setVisible(true).setAlpha(0);
    this.goalLabel.setVisible(true).setAlpha(0);
    this.tweens.add({ targets: [this.goalImage, this.goalLabel], alpha: 1, duration: 350 });
    this.effects.burst(this.goal.x, this.goal.y, 0x70e1b2, 24);
    this.audio.play('checkpoint');
    this.cameras.main.flash(180, 112, 225, 178);
  }

  buildConveyorsAndHazards() {
    (this.levelData.conveyors || []).forEach((definition) => {
      const conveyor = this.addBlock({ ...definition, kind: 'metal' });
      conveyor.direction = definition.direction;
      this.conveyors.push(conveyor);
      for (let x = definition.x + 15; x < definition.x + definition.width; x += 28) {
        this.add.triangle(x, definition.y + 12, 0, 5, 12, 0, 12, 10, 0xffd166).setDepth(DEPTH.platform + 1).setScale(definition.direction < 0 ? -1 : 1, 1);
      }
    });
    (this.levelData.steamVents || []).forEach((x, index) => {
      const vent = this.hazards.create(x, 400, 'particle').setVisible(false);
      vent.body.setAllowGravity(false);
      vent.body.setSize(35, 100);
      vent.isSolid = false;
      const steam = this.add.particles(x, 435, 'particle', {
        lifespan: 850, frequency: 100, speedY: { min: -100, max: -45 }, speedX: { min: -15, max: 15 },
        scale: { start: 2.5, end: 5 }, alpha: { start: 0.45, end: 0 }, tint: 0xd6f3ef, quantity: 1,
      }).setDepth(DEPTH.effect - 2);
      this.steamVents.push({ vent, steam, phase: index * 900, active: false });
    });
    (this.levelData.cogs || []).forEach((x) => {
      const cog = this.hazards.create(x, 420, 'factory-cog');
      cog.body.setAllowGravity(false).setCircle(24, 6, 6);
      cog.isSolid = false;
      cog.baseX = x;
      cog.isCog = true;
    });
  }

  registerCollisions() {
    const landOnTop = (player, platform) => {
      if (!platform.oneWay) return true;
      const relativeVelocityY = player.body.velocity.y - platform.body.velocity.y;
      // A one-way platform only catches feet approaching from above. Merely
      // falling is not enough: a short jump can end while still underneath or
      // inside a platform, where Arcade would otherwise collide with its sides.
      const previousFeet = player.body.prev.y + player.body.height;
      const previousTop = platform.body.prev?.y ?? platform.body.top;
      return relativeVelocityY >= 0 && previousFeet <= previousTop + 2;
    };
    this.physics.add.collider(this.player, this.solids, undefined, landOnTop);
    this.physics.add.collider(this.player, this.movers, undefined, landOnTop);
    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.collider(this.enemies, this.movers);
    this.physics.add.overlap(this.player, this.enemies, (_player, enemy) => {
      if (enemy.active && !['mum', 'dad', 'teacher', 'peacockboss'].includes(enemy.enemyType)) this.player.takeDamage(1, enemy.x);
    });
    this.physics.add.overlap(this.player, this.enemyProjectiles, (_player, shot) => {
      recycleProjectile(shot);
      this.player.takeDamage(1, shot.x);
    });
    this.physics.add.overlap(this.playerProjectiles, this.enemyProjectiles, (playerShot, enemyShot) => {
      const interceptableSpecialShot = enemyShot.isFlipFlop || enemyShot.isBook || enemyShot.isEgg || enemyShot.isFeather || enemyShot.isDadThrow;
      if (!playerShot.active || !enemyShot.active || !interceptableSpecialShot) return;
      const x = (playerShot.x + enemyShot.x) / 2;
      const y = (playerShot.y + enemyShot.y) / 2;
      recycleProjectile(playerShot);
      recycleProjectile(enemyShot);
      this.effects.burst(x, y, 0xffd166, 6);
    });
    this.physics.add.overlap(this.playerProjectiles, this.enemies, (shot, enemy) => {
      if (!shot.active || !enemy.active) return;
      if (shot.isDogAttack && enemy.enemyType === 'bull') {
        enemy.dogStunnedAt = this.time.now;
        enemy.stunnedUntil = this.time.now + 1000;
        recycleProjectile(shot);
        this.effects.burst(enemy.x, enemy.y - 28, 0x70e1b2, 12);
        this.audio.play('hit');
        return;
      }
      const damage = shot.isDogAttack ? 3 : 1;
      recycleProjectile(shot);
      if (enemy.immuneToShots) {
        this.effects.burst(shot.x, shot.y, 0xfff5d6, 4);
        return;
      }
      this.effects.burst(shot.x, shot.y, 0xffd166, 6);
      this.audio.play('hit');
      if (enemy.takeDamage(damage)) {
        runState.addScore(enemy.scoreValue || 200);
        this.effects.burst(enemy.x, enemy.y, 0x70e1b2, 18);
        this.audio.play('explode');
        this.cameras.main.shake(enemy.isBoss ? 300 : 100, enemy.isBoss ? 0.006 : 0.002);
        this.updateHud();
      }
    });
    this.physics.add.collider(this.playerProjectiles, this.solids, (shot) => recycleProjectile(shot));
    this.physics.add.collider(this.playerProjectiles, this.movers, (shot) => recycleProjectile(shot));
    const recycleSolidHit = (shot) => {
      // Aimed peacock eggs should fly through platforms rather than vanish on
      // scenery before reaching Claudia. Falling stork drops still hit solids.
      if (!shot.isEgg || shot.isStorkDrop) recycleProjectile(shot);
    };
    this.physics.add.collider(this.enemyProjectiles, this.solids, recycleSolidHit,
      (shot) => !shot.isEgg || shot.isStorkDrop);
    this.physics.add.collider(this.enemyProjectiles, this.movers, recycleSolidHit,
      (shot) => !shot.isEgg || shot.isStorkDrop);
    this.physics.add.overlap(this.player, this.collectibles, (_player, item) => {
      if (!item.active) return;
      item.disableBody(true, true);
      this.collectedIds.add(item.collectibleId);
      runState.addScore(100);
      runState.collectibles += 1;
      this.effects.burst(item.x, item.y, 0xffd166, 9);
      this.audio.play('collect');
      this.updateHud();
    });
    this.physics.add.overlap(this.player, this.hazards, (_player, hazard) => {
      if (hazard.isCog || hazard.active) this.player.takeDamage(1, hazard.x);
    });
    this.physics.add.overlap(this.player, this.goal, () => {
      if (!this.goalUnlocked) return;
      if (this.boss?.active && !this.boss.isDefeated) {
        if (!this.bossMessage || this.time.now > this.bossMessageUntil) {
          this.bossMessageUntil = this.time.now + 1800;
          this.bossMessage?.destroy();
          const message = this.boss.enemyType === 'dad' ? 'Defeat Dad to open the exit!'
            : this.boss.enemyType === 'mum' ? 'Hit Mum 20 times to win!'
            : this.boss.enemyType === 'teacher' ? 'Hit the teacher 20 times to win!'
              : this.boss.enemyType === 'peacockboss' ? 'Hit the peacock 20 times to win!'
                : 'The big robot needs a little more sparkle!';
          this.bossMessage = text(this, this.player.x, this.player.body.y - 35, message, 17, { color: '#ffd166' }).setDepth(DEPTH.hud);
        }
        return;
      }
      this.completeLevel();
    });
  }

  createHud() {
    this.hud = this.add.container(0, 0).setScrollFactor(0).setDepth(DEPTH.hud);
    const background = panel(this, 16, 14, GAME_WIDTH - 32, 57, 0x17223b, 0.84);
    this.hud.add(background);
    this.levelText = text(this, 35, 33, `${this.level.number} · ${this.level.shortName}`, 18, { originX: 0, color: this.level.accent }).setScrollFactor(0);
    this.scoreText = text(this, 390, 33, '', 19).setScrollFactor(0);
    this.healthText = text(this, 643, 33, '', 20, { color: '#ff91a6' }).setScrollFactor(0);
    this.dogStatusText = text(this, 733, 54, '', 12, { color: '#70e1b2' }).setScrollFactor(0);
    this.hud.add([this.levelText, this.scoreText, this.healthText, this.dogStatusText]);
    this.pauseButton = text(this, 900, 39, 'Ⅱ', 27, { color: '#fff5d6' }).setScrollFactor(0).setInteractive({ useHandCursor: true });
    this.pauseButton.on('pointerup', () => this.pauseGame());
    this.hud.add(this.pauseButton);
    addAudioButton(this, 851, 41);
    addFullscreenButton(this, 798, 41);
    this.checkpointText = text(this, GAME_WIDTH / 2, 99, '', 19, { color: '#70e1b2' }).setScrollFactor(0).setDepth(DEPTH.hud).setAlpha(0);
    if (this.levelData.theme === 'bullring') {
      const hint = text(this, GAME_WIDTH / 2, 112, 'Bulls chase you! Jump or use the dog to stop them for a moment.', 18, { color: '#fff5d6' })
        .setScrollFactor(0).setDepth(DEPTH.hud);
      this.tweens.add({ targets: hint, alpha: 0, delay: 6500, duration: 600 });
    }
    if (this.levelData.survivalDurationMs) {
      this.survivalText = text(this, GAME_WIDTH / 2, 99, `STORKS · SURVIVE ${Math.ceil(this.survivalRemainingMs / 1000)}s`, 22, { color: '#ffd166' })
        .setScrollFactor(0).setDepth(DEPTH.hud);
      const hint = text(this, GAME_WIDTH / 2, 130, 'They follow you! Dodge their eggs — shots won\'t stop them.', 17, { color: '#fff5d6' })
        .setScrollFactor(0).setDepth(DEPTH.hud);
      this.tweens.add({ targets: hint, alpha: 0, delay: 6500, duration: 600 });
    }
    if (['home', 'school', 'peacock'].includes(this.levelData.id)) {
      this.bossLabel = { home: 'MUM', school: 'TEACHER', peacock: 'PEACOCK' }[this.levelData.id];
      this.mumText = text(this, GAME_WIDTH / 2, 99, `${this.bossLabel} · 20 / 20`, 22, { color: '#ffd166' })
        .setScrollFactor(0).setDepth(DEPTH.hud);
      const hintMessage = {
        home: 'Hit Mum 20 times! Watch out for her flip-flops.',
        school: 'Hit the teacher 20 times! Watch out for his books.',
        peacock: 'Hit the peacock 20 times! Watch out for his feathers.',
      }[this.levelData.id];
      const hint = text(this, GAME_WIDTH / 2, 130, hintMessage, 17, { color: '#fff5d6' })
        .setScrollFactor(0).setDepth(DEPTH.hud);
      this.tweens.add({ targets: hint, alpha: 0, delay: 6500, duration: 600 });
    }
    if (this.levelData.id === 'patio' && this.boss) {
      this.bossLabel = 'DAD';
      this.mumText = text(this, GAME_WIDTH / 2, 99, '', 22, { color: '#ffd166' })
        .setScrollFactor(0).setDepth(DEPTH.hud).setVisible(false);
    }
    this.updateHud();
  }

  updateHud() {
    if (!this.scoreText?.active) return;
    this.scoreText.setText(`★ ${runState.collectibles}   ${String(runState.score).padStart(6, '0')}`);
    this.healthText.setText(`${'♥'.repeat(this.health)}${'♡'.repeat(5 - this.health)}`);
    this.updateDogStatus(this.time.now);
  }

  updateDogStatus(time) {
    if (!this.dogStatusText?.active || !this.player) return;
    const remaining = Math.max(0, this.player.dogReadyAt - time);
    this.dogStatusText.setText(remaining > 0 ? `🐕 ${Math.ceil(remaining / 1000)}s` : '🐕 READY');
    this.dogStatusText.setColor(remaining > 0 ? '#fff5d6' : '#70e1b2');
  }

  pauseGame() {
    if (this.finished || this.player?.dead || !this.scene.isActive() || this.scene.isActive('PauseScene')) return;
    this.controls.clear();
    this.scene.pause();
    this.scene.launch('PauseScene', { levelKey: this.scene.key, levelId: this.level.id });
  }

  update(time, delta) {
    if (!this.player || this.finished) return;
    this.player.update(time, delta);
    this.updateDogStatus(time);
    if (this.goalRequiresBossDefeat && this.boss?.isDefeated) this.unlockGoal();
    if (this.mumText && this.boss) {
      this.mumText.setText(`${this.bossLabel} · ${this.boss.health} / ${this.boss.maxHealth}`);
      if (this.levelData.id === 'patio') this.mumText.setVisible(!this.boss.isDefeated && Math.abs(this.player.x - this.boss.spawnX) <= this.boss.activeRange);
    }
    this.updateSurvival(delta);
    this.environment.update(time, delta);
    this.movingPlatforms.forEach((platform) => {
      const def = platform.moving;
      const offset = Math.sin(time / def.period * Math.PI * 2) * def.distance;
      // Arcade may advance fewer fixed steps than rendered time under load.
      // Clamp feedback velocity to the intended sine wave's peak speed so a
      // delayed frame cannot launch the platform (or its rider) violently.
      const maxSpeed = 2 * Math.PI * Math.abs(def.distance) * 1000 / def.period;
      const velocity = def.axis === 'x'
        ? (platform.startX + offset - platform.x) * 1000 / Math.max(delta, 1)
        : (platform.startY + offset - platform.y) * 1000 / Math.max(delta, 1);
      const safeVelocity = Phaser.Math.Clamp(velocity, -maxSpeed, maxSpeed);
      if (def.axis === 'x') platform.body.setVelocityX(safeVelocity);
      else platform.body.setVelocityY(safeVelocity);
      if (platform.platformArtwork) {
        platform.platformArtwork.setPosition(
          platform.x + platform.width / 2,
          platform.y - (platform.platformSurfaceOffsetY || 0),
        );
        platform.platformArtwork.setDepth(platform.platformArtwork.y + platform.platformArtwork.displayHeight < 450 ? DEPTH.platform : DEPTH.scenery);
      }
    });
    this.collectibles.children.iterate((item) => {
      if (item.active) {
        item.y = item.baseY + Math.sin(time / 420 + item.phase) * 6;
        item.setAngle(Math.sin(time / 550 + item.phase) * 9);
      }
    });
    this.conveyors.forEach((conveyor) => {
      if (this.player.body.bottom >= conveyor.body.top - 5 && this.player.body.bottom <= conveyor.body.top + 9 && this.player.body.right > conveyor.body.left && this.player.body.left < conveyor.body.right && this.player.body.velocity.y >= 0) {
        this.player.x += conveyor.direction * delta * 0.025;
      }
    });
    this.steamVents.forEach((entry) => {
      entry.active = ((time + entry.phase) % 3000) > 950;
      entry.vent.active = entry.active;
      entry.steam.emitting = entry.active;
    });
    this.hazards.children.iterate((hazard) => {
      if (hazard.isCog) {
        hazard.angle += delta * 0.08;
        hazard.x = hazard.baseX + Math.sin(time / 900) * 55;
      }
    });
    for (const group of [this.playerProjectiles, this.enemyProjectiles]) {
      group.children.iterate((shot) => {
        if (!shot?.active) return;
        if (shot.isDogAttack) {
          shot.setFrame(Math.floor((time - shot.spawnedAt) / 90) % 8);
          shot.setRotation(0);
        }
        else shot.angle += delta * 0.35;
        const camera = this.cameras.main;
        // Flip-flops cross the full arena. Let the screen bounds recycle them;
        // wall-clock expiry can cut their range short when physics runs slowly.
        const lifetime = shot.isFlipFlop || shot.isBook || shot.isFeather || shot.isDadThrow ? Infinity : 1800;
        if (time - shot.spawnedAt > lifetime || shot.x < camera.scrollX - 80 || shot.x > camera.scrollX + GAME_WIDTH + 80 || shot.y < -100 || shot.y > GAME_HEIGHT + 100) recycleProjectile(shot);
      });
    }
    this.checkCheckpoint();
    if (this.player.y > this.levelData.killY) this.fellInPit();
    if (this.bossMessage && time > this.bossMessageUntil) { this.bossMessage.destroy(); this.bossMessage = null; }
  }

  checkCheckpoint() {
    const next = this.checkpointIndex + 1;
    const checkpoint = this.levelData.checkpoints[next];
    if (checkpoint && this.player.x >= checkpoint.x) {
      this.checkpointIndex = next;
      const store = this.registry.get('store');
      const save = store.snapshot();
      store.patch({ checkpoints: { ...save.checkpoints, [this.level.id]: next }, lastLevel: this.level.id });
      this.checkpointFlags[next]?.setTint(0x70e1b2).setScale(1.15);
      this.tweens.add({ targets: this.checkpointFlags[next], scale: 1, duration: 350 });
      this.checkpointText.setText('✓ Checkpoint! Take a breath.').setAlpha(1);
      this.tweens.add({ targets: this.checkpointText, alpha: 0, delay: 1600, duration: 500 });
      this.audio.play('checkpoint');
      runState.saveCheckpoint(this.collectedIds);
    }
  }

  fellInPit() {
    if (this.player.dead) return;
    this.health = Math.max(0, this.health - 1);
    this.updateHud();
    this.audio.play('hurt');
    if (this.health <= 0) { this.player.die(); return; }
    const spawn = this.levelData.checkpoints[this.checkpointIndex] || this.levelData.spawn;
    this.player.respawn(spawn.x, spawn.y);
    this.cameras.main.flash(180, 255, 209, 102);
  }

  completeLevel() {
    if (this.finished) return;
    this.finished = true;
    this.controls.clear();
    this.player.setVelocity(0, 0);
    this.player.body.enable = false;
    runState.addScore(this.health * 250 + 1000);
    this.registry.get('store').completeLevel(this.level.id, runState.score);
    this.audio.stopMusic();
    this.audio.play('complete');
    this.effects.burst(this.player.x, this.player.body.center.y, 0xffd166, 30);
    this.scene.pause();
    this.scene.launch('LevelCompleteScene', { levelId: this.level.id, score: runState.score, health: this.health });
  }

  gameOver() {
    if (this.finished) return;
    this.finished = true;
    this.audio.stopMusic();
    this.scene.pause();
    this.scene.launch('GameOverScene', { levelId: this.level.id });
  }

  cleanup() {
    this.input.keyboard.off('keydown-ESC', this.onEscape);
    this.events.off('player-defeated', this.gameOver, this);
    this.events.off('hud-update', this.updateHud, this);
    this.controls?.destroy();
    this.environment?.destroy();
    this.audio.stopMusic();
  }
}

export function recycleProjectile(shot) {
  if (!shot?.active) return;
  shot.setActive(false).setVisible(false).setVelocity(0, 0);
  shot.isDogAttack = false;
  shot.isEgg = false;
  shot.isStorkDrop = false;
  shot.isFeather = false;
  shot.isDadThrow = false;
  if (shot.body) shot.body.enable = false;
}
