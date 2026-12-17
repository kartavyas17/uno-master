import * as THREE from 'three';
import { CardColor, ClientGameView, UnoCard } from '../../shared/types';
import { GraphicsQuality } from '../lib/settings';
import { getCardBackTexture, getCardFrontTexture } from './cardTextures';

const CARD_W = 0.92;
const CARD_H = 1.36;
const CARD_D = 0.022;
const MAX_OPPONENT_FAN = 20;

const SUIT_HEX: Record<CardColor, number> = {
  red: 0xf43f5e,
  yellow: 0xfacc15,
  green: 0x22c55e,
  blue: 0x38bdf8,
};

const OUTFIT_PALETTE = [
  0xe11d48, // Velvet Rose
  0x2563eb, // Denim Blue
  0x059669, // Sage Emerald
  0xd97706, // Warm Amber
  0x7c3aed, // Plum Violet
  0xdb2777, // Berry Pink
  0x0284c7, // Ocean Sky
  0x4f46e5, // Indigo
  0xb91c1c, // Crimson
];

const SKIN_PALETTE = [
  0xf5d0b5, // Warm Peach
  0xe7b692, // Warm Olive
  0xd2976e, // Golden Tan
  0xf7dbc7, // Fair Porcelain
  0xb47752, // Rich Caramel
  0xeac0a2, // Soft Honey
];

const HAIR_PALETTE = [
  0x1c171d, // Jet Black
  0x4a2c1d, // Espresso Brown
  0x7c3f1d, // Warm Chestnut
  0xc89b4b, // Honey Blonde
  0x8b2f1c, // Deep Auburn
  0x2a2433, // Charcoal Brunette
  0xd8b478, // Sandy Blonde
  0x5a3222, // Mocha
  0x1e1b2e, // Midnight
];

const EYE_PALETTE = [0x3b2618, 0x2563eb, 0x15803d, 0x573b26, 0x475569];

export interface SeatScreenPos {
  playerId: string;
  x: number;
  y: number;
  visible: boolean;
}

interface FlyingCard {
  mesh: THREE.Mesh;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startQuat: THREE.Quaternion;
  midQuat?: THREE.Quaternion;
  endQuat: THREE.Quaternion;
  progress: number;
  duration: number;
  isFlipDraw?: boolean;
  bankSign?: number;
}

interface InteractiveHandItem {
  card: UnoCard;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  frontMat: THREE.MeshStandardMaterial;
  glowMesh: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
  cozyPos: THREE.Vector3;
  topPos: THREE.Vector3;
  cozyRotX: number;
  topRotX: number;
  baseRotZ: number;
  baseScale: number;
  playable: boolean;
}

interface AvatarRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  head: THREE.Group;
  eyelidLeft: THREE.Mesh;
  eyelidRight: THREE.Mesh;
  reachTimer: number;
  reachDuration: number;
  twoHanded: boolean;
  phaseOffset: number;
  nextBlinkAt: number;
}

interface WheelSpark {
  mesh: THREE.Mesh;
  dirX: number;
  dirY: number;
  speed: number;
}

interface SeatHandle {
  playerId: string;
  group: THREE.Group;
  rig: AvatarRig;
  turnRing: THREE.Mesh;
  turnRingMat: THREE.MeshBasicMaterial;
  fanCards: THREE.Mesh[];
  isTurn: boolean;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeOutQuart(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv * inv;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createFeltTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#1e2336');
  grad.addColorStop(0.65, '#111420');
  grad.addColorStop(1, '#07080d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 3200; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 168, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 210, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class UnoScene3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private animFrameId = 0;
  private disposed = false;

  private viewW = 1;
  private viewH = 1;
  private graphicsQuality: GraphicsQuality = 'eco';
  private lastRenderTs = 0;

  // Shared geometries & materials to prevent GC churn and thermal spikes
  private cardGeometry = new THREE.BoxGeometry(CARD_W, CARD_H, CARD_D);
  private glowPlaneGeo = new THREE.PlaneGeometry(CARD_W + 0.11, CARD_H + 0.11);
  private edgeMaterial = new THREE.MeshStandardMaterial({ color: 0xede9f6, roughness: 0.4 });
  private backMaterial: THREE.MeshStandardMaterial;
  private backCardMaterials: THREE.Material[];
  private staticFrontMatCache = new Map<string, THREE.MeshStandardMaterial>();
  private disposableTextures: THREE.Texture[] = [];

  // Shared avatar assets (realistic seated human proportions & articulated limbs)
  private avatarGeo = {
    torso: null as unknown as THREE.LatheGeometry,
    shoulders: new THREE.CapsuleGeometry(0.14, 0.34, 6, 12),
    collar: new THREE.TorusGeometry(0.092, 0.024, 6, 16),
    neck: new THREE.CylinderGeometry(0.056, 0.068, 0.14, 12),
    head: new THREE.SphereGeometry(0.205, 20, 18),
    jaw: new THREE.SphereGeometry(0.145, 16, 12),
    nose: new THREE.ConeGeometry(0.024, 0.072, 8),
    ear: new THREE.SphereGeometry(0.036, 8, 8),
    brow: new THREE.BoxGeometry(0.056, 0.013, 0.016),
    sclera: new THREE.SphereGeometry(0.034, 10, 10),
    eyelid: new THREE.SphereGeometry(0.036, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    iris: new THREE.SphereGeometry(0.021, 10, 10),
    pupil: new THREE.SphereGeometry(0.011, 8, 8),
    eyeGlint: new THREE.SphereGeometry(0.005, 6, 6),
    lips: new THREE.TorusGeometry(0.026, 0.009, 6, 12, Math.PI),
    hairCrown: new THREE.SphereGeometry(0.218, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairBackLong: new THREE.CapsuleGeometry(0.155, 0.24, 6, 12),
    hairBackShort: new THREE.SphereGeometry(0.214, 16, 12, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.55),
    hairFringe: new THREE.CapsuleGeometry(0.055, 0.16, 5, 10),
    hairSideLock: new THREE.CapsuleGeometry(0.055, 0.2, 5, 10),
    tiara: new THREE.TorusGeometry(0.115, 0.014, 6, 16, Math.PI),
    tiaraGem: new THREE.OctahedronGeometry(0.028),
    headsetBand: new THREE.TorusGeometry(0.222, 0.016, 6, 20, Math.PI),
    headsetCup: new THREE.CylinderGeometry(0.052, 0.052, 0.036, 12),
    headsetMic: new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6),
    sleeveCap: new THREE.SphereGeometry(0.072, 10, 10),
    upperArm: new THREE.CapsuleGeometry(0.044, 0.18, 5, 10),
    forearm: new THREE.CapsuleGeometry(0.038, 0.19, 5, 10),
    palm: new THREE.BoxGeometry(0.072, 0.038, 0.092),
    thumb: new THREE.CapsuleGeometry(0.015, 0.038, 4, 6),
    floorRing: new THREE.RingGeometry(0.68, 0.82, 28),
    shadowDisc: new THREE.PlaneGeometry(1.4, 1.4),
  };
  private avatarSharedMat = {
    collar: new THREE.MeshStandardMaterial({ color: 0xfef2f6, roughness: 0.65 }),
    eyeWhite: new THREE.MeshBasicMaterial({ color: 0xfafafa }),
    pupil: new THREE.MeshBasicMaterial({ color: 0x160c14 }),
    eyeGlint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    lip: new THREE.MeshStandardMaterial({ color: 0xd96b78, roughness: 0.42 }),
    tiara: new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.82, roughness: 0.22 }),
    tiaraGem: new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.45 }),
    headset: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.35 }),
    headsetGlow: new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 0.85 }),
    contactShadow: null as unknown as THREE.MeshBasicMaterial,
  };
  private perSeatMaterials: THREE.Material[] = [];
  private persistentMaterials: THREE.Material[] = [];

  // 3D Wild Color Spinning Wheel state
  private colorWheelGroup = new THREE.Group();
  private colorWheelDisc = new THREE.Group();
  private colorWheelPointer!: THREE.Mesh;
  private colorWheelSliceMats!: Record<CardColor, THREE.MeshStandardMaterial>;
  private colorWheelShockwave!: THREE.Mesh;
  private colorWheelShockwaveMat!: THREE.MeshBasicMaterial;
  private colorWheelSparks: WheelSpark[] = [];
  private colorWheelSparkMat!: THREE.MeshBasicMaterial;
  private colorWheelActive = false;
  private colorWheelElapsed = 0;
  private colorWheelStartAngle = 0;
  private colorWheelEndAngle = 0;
  private colorWheelChosenColor: CardColor = 'red';

  private keyDirLight!: THREE.DirectionalLight;
  private centerSuitLight!: THREE.PointLight;
  private suitRingMat!: THREE.MeshStandardMaterial;
  private directionGroup = new THREE.Group();
  private drawPileGroup = new THREE.Group();
  private drawPileHitMesh: THREE.Mesh | null = null;
  private drawPileLayers: THREE.Mesh[] = [];
  private drawHaloMat!: THREE.MeshBasicMaterial;
  private discardPileGroup = new THREE.Group();
  private opponentsGroup = new THREE.Group();
  private handGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private bokehPoints!: THREE.Points;

  private seatWorldAnchors = new Map<string, THREE.Vector3>();
  private seatHandles = new Map<string, SeatHandle>();
  private playerRigs = new Map<string, AvatarRig>();
  private lastRosterKey = '';

  private dealerHandsGroup = new THREE.Group();
  private dealerLeftHand!: THREE.Group;
  private dealerRightHand!: THREE.Group;
  private dealerShuffleTimer = 0;

  private yourTurnLeftMesh!: THREE.Mesh;
  private yourTurnRightMesh!: THREE.Mesh;
  private yourTurnMat!: THREE.MeshBasicMaterial;

  private handItems: InteractiveHandItem[] = [];
  private handItemMap = new Map<string, InteractiveHandItem>();
  private hitMeshesCache: THREE.Mesh[] = [];
  private flyingCards: FlyingCard[] = [];

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-99, -99);
  private pointerDirty = false;
  private lastPointerType = 'mouse';
  private hoveredCardId: string | null = null;
  private hoveredDrawPile = false;
  private pendingCardId: string | null = null;

  // Camera orbit state
  private cameraPreset: 'cozy' | 'top' = 'cozy';
  private highlightPlayable = true;
  private camYaw = 0;
  private camPitch = 0.72;
  private camDist = 9.7;
  private targetCamYaw = 0;
  private targetCamPitch = 0.72;
  private targetCamDist = 9.7;
  private camLookTarget = new THREE.Vector3(0, 0.55, 0.75);
  private desiredLookTarget = new THREE.Vector3(0, 0.55, 0.75);
  private isDragging = false;
  private dragMoved = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private targetSuitColor = new THREE.Color(SUIT_HEX.red);
  private currentView: ClientGameView | null = null;
  private lastCueId: string | null = null;
  private lastSeatPositionsKey = '';
  private directionSpinBoost = 0;
  private discardBounceTimer = 0;

  // Reusable scratch objects (zero allocations in animate loop)
  private _tmpLeftPos = new THREE.Vector3();
  private _tmpRightPos = new THREE.Vector3();
  private _tmpProjVec = new THREE.Vector3();
  private _tmpLiftVec = new THREE.Vector3();
  private _lastViewportKey = '';

  private onCardClick: (card: UnoCard) => void;
  private onDrawClick: () => void;
  private onSeatPositions?: (positions: SeatScreenPos[]) => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onCardClick: (card: UnoCard) => void;
      onDrawClick: () => void;
      onSeatPositions?: (positions: SeatScreenPos[]) => void;
    },
    initialQuality: GraphicsQuality = 'eco',
  ) {
    this.container = container;
    this.onCardClick = callbacks.onCardClick;
    this.onDrawClick = callbacks.onDrawClick;
    this.onSeatPositions = callbacks.onSeatPositions;
    this.graphicsQuality = initialQuality;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090b12);
    this.scene.fog = new THREE.FogExp2(0x090b12, 0.015);

    this.viewW = Math.max(1, container.clientWidth);
    this.viewH = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, this.viewW / this.viewH, 0.1, 100);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: initialQuality === 'high' ? 'high-performance' : 'low-power',
    });
    this.renderer.setSize(this.viewW, this.viewH);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.backMaterial = new THREE.MeshStandardMaterial({
      map: getCardBackTexture(),
      roughness: 0.35,
      metalness: 0.08,
    });
    this.backCardMaterials = [
      this.edgeMaterial,
      this.edgeMaterial,
      this.edgeMaterial,
      this.edgeMaterial,
      this.backMaterial,
      this.backMaterial,
    ];

    const torsoPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.21, 0.24),
      new THREE.Vector2(0.20, 0.44),
      new THREE.Vector2(0.25, 0.66),
      new THREE.Vector2(0.24, 0.77),
      new THREE.Vector2(0.09, 0.82),
      new THREE.Vector2(0.0, 0.82),
    ];
    this.avatarGeo.torso = new THREE.LatheGeometry(torsoPoints, 20);

    const shadowTex = createContactShadowTexture();
    this.disposableTextures.push(shadowTex);
    this.avatarSharedMat.contactShadow = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.75,
    });

    this.buildLights();
    this.buildTable();
    this.buildDrawPilePool();
    this.buildDealerHands();
    this.buildColorWheel();
    this.buildYourTurnBackdrop();
    this.buildAmbientParticles();
    this.applyGraphicsQuality(initialQuality);

    this.scene.add(this.directionGroup);
    this.scene.add(this.drawPileGroup);
    this.scene.add(this.discardPileGroup);
    this.scene.add(this.opponentsGroup);
    this.scene.add(this.handGroup);
    this.scene.add(this.dealerHandsGroup);
    this.scene.add(this.colorWheelGroup);
    this.scene.add(this.fxGroup);

    this.bindEvents();
    this.updateCameraTransform();
    this.animate();
  }

  private applyGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const rawDpr = window.devicePixelRatio || 1;
    const maxDpr = quality === 'high' ? 1.75 : 1.25;
    this.renderer.setPixelRatio(Math.min(rawDpr, maxDpr));

    const shadowsOn = quality === 'high';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.keyDirLight.castShadow = shadowsOn;
    this.renderer.shadowMap.needsUpdate = true;

    if (this.bokehPoints) {
      this.bokehPoints.visible = true;
    }
  }

  setGraphicsQuality(quality: GraphicsQuality): void {
    if (this.graphicsQuality === quality) return;
    this.applyGraphicsQuality(quality);
  }

  setPendingCardId(cardId: string | null): void {
    this.pendingCardId = cardId;
  }

  private buildLights(): void {
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.35);
    this.scene.add(hemi);

    this.keyDirLight = new THREE.DirectionalLight(0xffffff, 1.9);
    this.keyDirLight.position.set(1.5, 11, 4.5);
    this.keyDirLight.shadow.mapSize.width = 512;
    this.keyDirLight.shadow.mapSize.height = 512;
    this.keyDirLight.shadow.camera.near = 2;
    this.keyDirLight.shadow.camera.far = 26;
    const d = 7.5;
    this.keyDirLight.shadow.camera.left = -d;
    this.keyDirLight.shadow.camera.right = d;
    this.keyDirLight.shadow.camera.top = d;
    this.keyDirLight.shadow.camera.bottom = -d;
    this.keyDirLight.shadow.bias = -0.0008;
    this.scene.add(this.keyDirLight);

    this.centerSuitLight = new THREE.PointLight(SUIT_HEX.red, 8.5, 9.5);
    this.centerSuitLight.position.set(0, 2.2, 0);
    this.scene.add(this.centerSuitLight);
  }

  private buildTable(): void {
    const feltTex = createFeltTexture();
    this.disposableTextures.push(feltTex);
    const feltGeo = new THREE.CylinderGeometry(5.6, 5.6, 0.28, 48);
    const feltMat = new THREE.MeshStandardMaterial({
      map: feltTex,
      roughness: 0.88,
      metalness: 0.05,
    });
    const felt = new THREE.Mesh(feltGeo, feltMat);
    felt.position.y = -0.14;
    felt.receiveShadow = true;
    this.scene.add(felt);

    const rimGeo = new THREE.CylinderGeometry(6.05, 6.2, 0.34, 48, 1, true);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0x141724,
      roughness: 0.35,
      metalness: 0.35,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = -0.11;
    this.scene.add(rim);

    const topBevelGeo = new THREE.TorusGeometry(5.82, 0.24, 12, 56);
    const topBevelMat = new THREE.MeshStandardMaterial({
      color: 0x1e2233,
      roughness: 0.28,
      metalness: 0.42,
    });
    const topBevel = new THREE.Mesh(topBevelGeo, topBevelMat);
    topBevel.rotation.x = Math.PI / 2;
    topBevel.position.y = 0.02;
    topBevel.receiveShadow = true;
    this.scene.add(topBevel);

    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.58, 0.038, 10, 56),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 }),
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.025;
    this.scene.add(goldRing);

    this.suitRingMat = new THREE.MeshStandardMaterial({
      color: SUIT_HEX.red,
      emissive: SUIT_HEX.red,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const suitRing = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.045, 12, 56), this.suitRingMat);
    suitRing.rotation.x = Math.PI / 2;
    suitRing.position.y = 0.02;
    this.scene.add(suitRing);

    // Subtle soft contact shadows beneath the draw & discard piles (looks grounded even without shadow maps!)
    const pileShadowGeo = new THREE.PlaneGeometry(1.55, 1.95);
    const drawShadow = new THREE.Mesh(pileShadowGeo, this.avatarSharedMat.contactShadow);
    drawShadow.rotation.x = -Math.PI / 2;
    drawShadow.position.set(-1.12, 0.012, 0);
    const discardShadow = new THREE.Mesh(pileShadowGeo, this.avatarSharedMat.contactShadow);
    discardShadow.rotation.x = -Math.PI / 2;
    discardShadow.position.set(1.02, 0.012, 0);
    this.scene.add(drawShadow, discardShadow);

    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.72,
    });
    const tipAngle = Math.PI * 0.42;
    const tangentCW = new THREE.Vector3(-Math.sin(tipAngle), 0, Math.cos(tipAngle)).normalize();
    const upVec = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < 2; i += 1) {
      const holder = new THREE.Group();
      holder.rotation.y = i * Math.PI;

      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.026, 6, 28, tipAngle),
        arcMat,
      );
      arc.rotation.x = Math.PI / 2;
      arc.position.y = 0.03;
      holder.add(arc);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.24, 10), arcMat);
      cone.position.set(Math.cos(tipAngle) * 2.35, 0.035, Math.sin(tipAngle) * 2.35);
      cone.quaternion.setFromUnitVectors(upVec, tangentCW);
      holder.add(cone);

      this.directionGroup.add(holder);
    }

    this.drawHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.0,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 28), this.drawHaloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(-1.12, 0.02, 0);
    this.scene.add(halo);
  }

  private buildDrawPilePool(): void {
    for (let i = 0; i < 10; i += 1) {
      const cardMesh = new THREE.Mesh(this.cardGeometry, this.backCardMaterials);
      cardMesh.rotation.x = -Math.PI / 2;
      cardMesh.rotation.z = ((i % 3) - 1) * 0.025;
      cardMesh.position.set(-1.12, 0.02 + i * 0.022, 0);
      cardMesh.receiveShadow = true;
      this.drawPileLayers.push(cardMesh);
      this.drawPileGroup.add(cardMesh);
    }
    this.drawPileHitMesh = this.drawPileLayers[this.drawPileLayers.length - 1];
  }

  private buildAmbientParticles(): void {
    const count = 42;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 6.5 + Math.random() * 7.5;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.6 + Math.random() * 5.0;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.085,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });
    this.bokehPoints = new THREE.Points(geo, mat);
    this.scene.add(this.bokehPoints);
  }

  private getStaticCardFrontMaterial(card: UnoCard): THREE.MeshStandardMaterial {
    const key = `${card.color}:${card.value}`;
    const cached = this.staticFrontMatCache.get(key);
    if (cached) return cached;
    const mat = new THREE.MeshStandardMaterial({
      map: getCardFrontTexture(card.color, card.value),
      roughness: 0.3,
      metalness: 0.06,
    });
    this.staticFrontMatCache.set(key, mat);
    return mat;
  }

  private makeStaticCardMaterials(card?: UnoCard): THREE.Material[] {
    if (!card) return this.backCardMaterials;
    return [
      this.edgeMaterial,
      this.edgeMaterial,
      this.edgeMaterial,
      this.edgeMaterial,
      this.getStaticCardFrontMaterial(card),
      this.backMaterial,
    ];
  }

  private buildDealerHands(): void {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5d0b5, roughness: 0.48 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.52 });
    const palmGeo = new THREE.BoxGeometry(0.24, 0.08, 0.3);
    const cuffGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.28, 10);
    this.persistentMaterials.push(skinMat, sleeveMat);

    const makeHand = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      const palm = new THREE.Mesh(palmGeo, skinMat);
      g.add(palm);
      const cuff = new THREE.Mesh(cuffGeo, sleeveMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0.02, -0.24);
      g.add(cuff);
      g.position.set(-1.12 + side * 0.45, 0.55, -0.35);
      return g;
    };

    this.dealerLeftHand = makeHand(-1);
    this.dealerRightHand = makeHand(1);
    this.dealerHandsGroup.add(this.dealerLeftHand, this.dealerRightHand);
    this.dealerHandsGroup.visible = false;
  }

  private buildColorWheel(): void {
    this.colorWheelGroup.position.set(0, 1.65, 0.05);
    this.colorWheelGroup.visible = false;

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.78,
      roughness: 0.24,
    });
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x24102b,
      roughness: 0.35,
      metalness: 0.25,
    });
    const spokeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.persistentMaterials.push(goldMat, hubMat, spokeMat);

    // Outer metallic rim
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.06, 12, 48), goldMat);
    this.colorWheelGroup.add(bezel);

    // Wheel backing disc
    const backDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.05, 40), hubMat);
    backDisc.rotation.x = Math.PI / 2;
    this.colorWheelDisc.add(backDisc);

    // 4 colored wedges (red @ pi/4, yellow @ 3pi/4, green @ 5pi/4, blue @ 7pi/4)
    const sliceDefs: { color: CardColor; hex: number; thetaStart: number }[] = [
      { color: 'red', hex: SUIT_HEX.red, thetaStart: 0 },
      { color: 'yellow', hex: SUIT_HEX.yellow, thetaStart: Math.PI / 2 },
      { color: 'green', hex: SUIT_HEX.green, thetaStart: Math.PI },
      { color: 'blue', hex: SUIT_HEX.blue, thetaStart: Math.PI * 1.5 },
    ];

    this.colorWheelSliceMats = {} as Record<CardColor, THREE.MeshStandardMaterial>;
    for (const def of sliceDefs) {
      const mat = new THREE.MeshStandardMaterial({
        color: def.hex,
        emissive: def.hex,
        emissiveIntensity: 0.18,
        roughness: 0.28,
        metalness: 0.08,
      });
      this.colorWheelSliceMats[def.color] = mat;
      this.persistentMaterials.push(mat);

      const wedge = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.93, 20, 1, def.thetaStart, Math.PI / 2),
        mat,
      );
      wedge.position.z = 0.032;
      this.colorWheelDisc.add(wedge);
    }

    // Crisp white divider spokes + 12 golden rim pegs
    const spokeGeo = new THREE.BoxGeometry(1.84, 0.035, 0.02);
    const spokeH = new THREE.Mesh(spokeGeo, spokeMat);
    spokeH.position.z = 0.04;
    const spokeV = new THREE.Mesh(spokeGeo, spokeMat);
    spokeV.rotation.z = Math.PI / 2;
    spokeV.position.z = 0.04;
    this.colorWheelDisc.add(spokeH, spokeV);

    const pegGeo = new THREE.SphereGeometry(0.038, 8, 8);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const peg = new THREE.Mesh(pegGeo, goldMat);
      peg.position.set(Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.055);
      this.colorWheelDisc.add(peg);
    }

    // Center dark medallion cap
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.075, 24), hubMat);
    centerCap.rotation.x = Math.PI / 2;
    centerCap.position.z = 0.028;
    const centerGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 24), goldMat);
    centerGoldRing.position.z = 0.068;
    this.colorWheelDisc.add(centerCap, centerGoldRing);

    this.colorWheelGroup.add(this.colorWheelDisc);

    // Top 12-o'clock golden-white pointer needle pointing down (-Y) onto the wheel
    const pointerMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfde047,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    });
    this.persistentMaterials.push(pointerMat);
    this.colorWheelPointer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), pointerMat);
    this.colorWheelPointer.rotation.z = Math.PI;
    this.colorWheelPointer.position.set(0, 1.07, 0.1);
    this.colorWheelGroup.add(this.colorWheelPointer);

    // Celebratory shockwave ring + radial sparkle burst
    this.colorWheelShockwaveMat = new THREE.MeshBasicMaterial({
      color: SUIT_HEX.red,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.colorWheelShockwave = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.02, 36),
      this.colorWheelShockwaveMat,
    );
    this.colorWheelShockwave.position.z = 0.05;
    this.colorWheelGroup.add(this.colorWheelShockwave);

    this.colorWheelSparkMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
    });
    const sparkGeo = new THREE.OctahedronGeometry(0.052);
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const mesh = new THREE.Mesh(sparkGeo, this.colorWheelSparkMat);
      mesh.visible = false;
      this.colorWheelGroup.add(mesh);
      this.colorWheelSparks.push({
        mesh,
        dirX: Math.cos(a),
        dirY: Math.sin(a),
        speed: 1.3 + (i % 3) * 0.35,
      });
    }
  }

  private triggerColorWheel(chosenColor: CardColor): void {
    const centerMap: Record<CardColor, number> = {
      red: Math.PI / 4,
      yellow: (3 * Math.PI) / 4,
      green: (5 * Math.PI) / 4,
      blue: (7 * Math.PI) / 4,
    };
    const sliceCenter = centerMap[chosenColor] ?? Math.PI / 4;
    const desiredFinalMod = Math.PI / 2 - sliceCenter;
    const cur = this.colorWheelDisc.rotation.z;
    const curMod = ((cur % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const desiredMod = ((desiredFinalMod % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const delta = ((desiredMod - curMod) + Math.PI * 2) % (Math.PI * 2);
    const subtleOffset = (Math.random() - 0.5) * 0.14; // organic land solidly inside the chosen wedge

    this.colorWheelStartAngle = cur;
    this.colorWheelEndAngle = cur + delta + Math.PI * 2 * 4 + subtleOffset;
    this.colorWheelChosenColor = chosenColor;
    this.colorWheelElapsed = 0;
    this.colorWheelActive = true;
    this.colorWheelGroup.visible = true;
    this.colorWheelGroup.scale.setScalar(0.05);

    const chosenHex = SUIT_HEX[chosenColor] ?? SUIT_HEX.red;
    this.colorWheelShockwaveMat.color.setHex(chosenHex);
    this.colorWheelShockwaveMat.opacity = 0;
    this.colorWheelSparkMat.color.setHex(chosenHex);
    this.colorWheelSparkMat.opacity = 0;

    for (const c of Object.keys(this.colorWheelSliceMats) as CardColor[]) {
      this.colorWheelSliceMats[c].emissiveIntensity = 0.18;
    }
  }

  private buildYourTurnBackdrop(): void {
    const w = 768;
    const h = 360;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const rad = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w * 0.46);
    rad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    rad.addColorStop(0.55, 'rgba(245, 158, 11, 0.10)');
    rad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 108px Outfit, sans-serif';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeText('YOUR', w / 2, h / 2 - 58);
    ctx.strokeText('TURN', w / 2, h / 2 + 38);

    const textGrad = ctx.createLinearGradient(0, 40, 0, h - 60);
    textGrad.addColorStop(0, '#fef08a');
    textGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = textGrad;
    ctx.fillText('YOUR', w / 2, h / 2 - 58);
    ctx.fillText('TURN', w / 2, h / 2 + 38);

    ctx.shadowBlur = 0;
    ctx.font = '800 28px Outfit, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('★ PLAY OR DRAW ★', w / 2, h / 2 + 124);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.disposableTextures.push(tex);
    this.yourTurnMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    const geo = new THREE.PlaneGeometry(4.1, 1.92);
    this.yourTurnLeftMesh = new THREE.Mesh(geo, this.yourTurnMat);
    this.yourTurnRightMesh = new THREE.Mesh(geo, this.yourTurnMat);
    this.yourTurnLeftMesh.position.set(-5.7, 1.85, -1.1);
    this.yourTurnRightMesh.position.set(5.7, 1.85, -1.1);
    this.scene.add(this.yourTurnLeftMesh, this.yourTurnRightMesh);
  }

  private buildAvatarRig(
    outfitHex: number,
    isBot: boolean,
    isHost: boolean,
    hairHex: number,
    skinHex: number,
    eyeHex: number,
    styleIndex: number,
    phaseOffset: number,
  ): AvatarRig {
    const root = new THREE.Group();
    const g = this.avatarGeo;
    const m = this.avatarSharedMat;

    const outfitMat = new THREE.MeshStandardMaterial({
      color: outfitHex,
      roughness: 0.56,
      metalness: 0.04,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: hairHex,
      roughness: 0.62,
      metalness: 0.04,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: skinHex,
      roughness: 0.5,
      metalness: 0.02,
    });
    const irisMat = new THREE.MeshStandardMaterial({
      color: eyeHex,
      roughness: 0.22,
    });
    this.perSeatMaterials.push(outfitMat, hairMat, skinMat, irisMat);

    const shadowDisc = new THREE.Mesh(g.shadowDisc, m.contactShadow);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.008;
    root.add(shadowDisc);

    // Torso & shoulders group (subtle breathing motion)
    const torsoGroup = new THREE.Group();
    const torso = new THREE.Mesh(g.torso, outfitMat);
    torso.castShadow = true;
    torsoGroup.add(torso);

    const shoulders = new THREE.Mesh(g.shoulders, outfitMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, 0.72, 0);
    shoulders.scale.set(0.82, 1, 0.72);
    shoulders.castShadow = true;
    torsoGroup.add(shoulders);

    const collar = new THREE.Mesh(g.collar, m.collar);
    collar.rotation.x = Math.PI / 2 + 0.16;
    collar.position.set(0, 0.805, 0.02);
    torsoGroup.add(collar);
    root.add(torsoGroup);

    const neck = new THREE.Mesh(g.neck, skinMat);
    neck.position.y = 0.87;
    root.add(neck);

    // Sculpted realistic human head & face
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.05;

    const cranium = new THREE.Mesh(g.head, skinMat);
    cranium.position.y = 0.025;
    cranium.scale.set(0.9, 1.02, 0.94);
    cranium.castShadow = true;
    headGroup.add(cranium);

    const jaw = new THREE.Mesh(g.jaw, skinMat);
    jaw.position.set(0, -0.065, 0.025);
    jaw.scale.set(0.82, 0.88, 0.88);
    headGroup.add(jaw);

    const nose = new THREE.Mesh(g.nose, skinMat);
    nose.position.set(0, -0.015, 0.194);
    nose.rotation.x = 0.38;
    nose.scale.set(0.85, 1.0, 0.82);
    headGroup.add(nose);

    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(g.ear, skinMat);
      ear.position.set(sx * 0.184, -0.01, -0.015);
      ear.scale.set(0.5, 1.12, 0.85);
      headGroup.add(ear);
    }

    let eyelidLeft!: THREE.Mesh;
    let eyelidRight!: THREE.Mesh;
    for (const ex of [-0.066, 0.066]) {
      const brow = new THREE.Mesh(g.brow, hairMat);
      brow.position.set(ex, 0.068, 0.18);
      brow.rotation.z = ex < 0 ? 0.06 : -0.06;
      headGroup.add(brow);

      const sclera = new THREE.Mesh(g.sclera, m.eyeWhite);
      sclera.scale.set(1.12, 0.78, 0.55);
      sclera.position.set(ex, 0.024, 0.18);
      headGroup.add(sclera);

      const eyelid = new THREE.Mesh(g.eyelid, skinMat);
      eyelid.scale.set(1.15, 0.42, 0.62);
      eyelid.position.set(ex, 0.032, 0.184);
      headGroup.add(eyelid);
      if (ex < 0) eyelidLeft = eyelid;
      else eyelidRight = eyelid;

      const iris = new THREE.Mesh(g.iris, irisMat);
      iris.position.set(ex, 0.022, 0.193);
      headGroup.add(iris);

      const pupil = new THREE.Mesh(g.pupil, m.pupil);
      pupil.position.set(ex, 0.022, 0.203);
      headGroup.add(pupil);

      const glint = new THREE.Mesh(g.eyeGlint, m.eyeGlint);
      glint.position.set(ex + 0.008, 0.03, 0.208);
      headGroup.add(glint);
    }

    const lips = new THREE.Mesh(g.lips, m.lip);
    lips.rotation.z = Math.PI;
    lips.position.set(0, -0.088, 0.178);
    headGroup.add(lips);

    // Varied natural hairstyles (layered long vs modern short textured cut)
    const hairCrown = new THREE.Mesh(g.hairCrown, hairMat);
    hairCrown.position.set(0, 0.035, -0.018);
    hairCrown.rotation.x = -0.22;
    headGroup.add(hairCrown);

    if (styleIndex % 2 === 0) {
      // Flowing layered long hair framing cheeks + back hair
      const backHair = new THREE.Mesh(g.hairBackLong, hairMat);
      backHair.position.set(0, -0.09, -0.14);
      backHair.rotation.x = 0.18;
      headGroup.add(backHair);

      for (const sx of [-1, 1]) {
        const lock = new THREE.Mesh(g.hairSideLock, hairMat);
        lock.position.set(sx * 0.165, -0.06, -0.02);
        lock.rotation.z = sx * 0.12;
        headGroup.add(lock);
      }

      const sideBang = new THREE.Mesh(g.hairFringe, hairMat);
      sideBang.position.set(0.055, 0.155, 0.11);
      sideBang.rotation.set(0.25, 0.2, 1.25);
      headGroup.add(sideBang);
    } else {
      // Clean modern short textured crop
      const backCrop = new THREE.Mesh(g.hairBackShort, hairMat);
      backCrop.position.set(0, 0.01, -0.035);
      backCrop.rotation.x = -0.15;
      headGroup.add(backCrop);

      const topFringe = new THREE.Mesh(g.hairFringe, hairMat);
      topFringe.position.set(-0.02, 0.165, 0.1);
      topFringe.rotation.set(0.2, -0.15, 1.48);
      headGroup.add(topFringe);
    }

    if (isHost) {
      const tiara = new THREE.Mesh(g.tiara, m.tiara);
      tiara.position.set(0, 0.225, 0.045);
      tiara.rotation.x = -0.35;
      headGroup.add(tiara);

      const gem = new THREE.Mesh(g.tiaraGem, m.tiaraGem);
      gem.position.set(0, 0.265, 0.065);
      headGroup.add(gem);
    } else if (isBot) {
      // Sleek realistic gamer headset for AI opponents
      const band = new THREE.Mesh(g.headsetBand, m.headset);
      band.position.set(0, 0.05, 0.0);
      headGroup.add(band);

      for (const sx of [-1, 1]) {
        const cup = new THREE.Mesh(g.headsetCup, m.headsetGlow);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(sx * 0.215, 0.01, -0.01);
        headGroup.add(cup);
      }

      const mic = new THREE.Mesh(g.headsetMic, m.headset);
      mic.position.set(-0.19, -0.05, 0.09);
      mic.rotation.set(0.95, 0, -0.35);
      headGroup.add(mic);
    }

    root.add(headGroup);

    // Articulated upper-arm -> elbow -> forearm -> hand rig
    const makeArticulatedArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.265, 0.72, 0.02);

      const sleeveCap = new THREE.Mesh(g.sleeveCap, outfitMat);
      shoulder.add(sleeveCap);

      const upperArm = new THREE.Mesh(g.upperArm, outfitMat);
      upperArm.position.set(0, -0.12, 0.02);
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.24, 0.03);

      const forearm = new THREE.Mesh(g.forearm, skinMat);
      forearm.position.set(0, -0.12, 0.01);
      elbow.add(forearm);

      const palm = new THREE.Mesh(g.palm, skinMat);
      palm.position.set(0, -0.24, 0.03);
      elbow.add(palm);

      const thumb = new THREE.Mesh(g.thumb, skinMat);
      thumb.position.set(-side * 0.038, -0.23, 0.055);
      thumb.rotation.z = side * 0.4;
      elbow.add(thumb);

      // Natural seated pose: upper arm slightly down, forearm bent comfortably toward table
      shoulder.rotation.x = -0.24;
      shoulder.rotation.z = side * 0.08;
      elbow.rotation.x = -1.25;

      shoulder.add(elbow);
      return { shoulder, elbow };
    };

    const left = makeArticulatedArm(-1);
    const right = makeArticulatedArm(1);
    root.add(left.shoulder, right.shoulder);

    return {
      root,
      torsoGroup,
      leftShoulder: left.shoulder,
      rightShoulder: right.shoulder,
      leftElbow: left.elbow,
      rightElbow: right.elbow,
      head: headGroup,
      eyelidLeft,
      eyelidRight,
      reachTimer: 0,
      reachDuration: 0.8,
      twoHanded: false,
      phaseOffset,
      nextBlinkAt: 1.5 + (phaseOffset % 3.5),
    };
  }

  setCameraPreset(preset: 'cozy' | 'top'): void {
    this.cameraPreset = preset;
    if (preset === 'top') {
      this.targetCamYaw = 0;
      this.targetCamPitch = 1.32;
      this.targetCamDist = 10.2;
    } else {
      this.targetCamYaw = 0;
      this.targetCamPitch = 0.72;
      this.targetCamDist = 9.7;
    }
    this.pointerDirty = true;
  }

  setHighlightPlayable(enabled: boolean): void {
    if (this.highlightPlayable === enabled) return;
    this.highlightPlayable = enabled;
    if (this.currentView) {
      this.rebuildMyHand(this.currentView);
    }
  }

  triggerDealAnimation(view: ClientGameView, onTick?: () => void): void {
    this.dealerShuffleTimer = 1.25;
    this.dealerHandsGroup.visible = true;

    const origin = new THREE.Vector3(-1.12, 0.3, 0);
    const playerIds = view.players.map((p) => p.id);
    const rounds = Math.min(4, Math.max(2, view.settings.startingCards));
    let index = 0;

    for (let r = 0; r < rounds; r += 1) {
      for (const pid of playerIds) {
        const dest = this.seatWorldAnchors.get(pid) ?? new THREE.Vector3(0, 1.4, 4.2);
        const mesh = new THREE.Mesh(this.cardGeometry, this.backCardMaterials);
        mesh.scale.setScalar(0.75);
        mesh.position.copy(origin);
        this.fxGroup.add(mesh);

        const startQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
        const endQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0, (r - 1) * 0.08));
        const delaySteps = 0.42 + index * 0.14;

        this.flyingCards.push({
          mesh,
          startPos: origin.clone(),
          endPos: dest.clone(),
          startQuat,
          endQuat,
          progress: -delaySteps,
          duration: 0.52,
          bankSign: (index % 2 === 0 ? 1 : -1) * 0.14,
        });

        if (onTick) {
          setTimeout(onTick, 280 + index * 85);
        }
        index += 1;
      }
    }
  }

  updateGameState(view: ClientGameView): void {
    const prevView = this.currentView;
    const wasMyTurn = Boolean(prevView && prevView.phase === 'playing' && prevView.currentPlayerId === prevView.myId);
    const isMyTurn = view.phase === 'playing' && view.currentPlayerId === view.myId;
    this.currentView = view;
    this.pendingCardId = null;

    this.targetSuitColor.setHex(SUIT_HEX[view.activeColor] ?? SUIT_HEX.red);

    if (!wasMyTurn && isMyTurn) {
      if (this.cameraPreset === 'cozy') {
        this.targetCamYaw = 0;
        this.targetCamPitch = 0.77;
        this.targetCamDist = 9.45;
        this.desiredLookTarget.set(0, 0.68, 1.32);
      } else {
        this.desiredLookTarget.set(0, 0.55, 1.05);
      }
    } else if (!isMyTurn) {
      this.desiredLookTarget.set(0, 0.55, 0.75);
    }

    this.updateDrawPile(view);
    this.rebuildDiscardPile(view);
    this.syncOpponents(view);
    this.rebuildMyHand(view);

    if (view.lastCue && view.lastCue.id !== this.lastCueId) {
      this.lastCueId = view.lastCue.id;
      this.spawnCueAnimation(view, prevView);
    }
  }

  private updateDrawPile(view: ClientGameView): void {
    const visibleLayers = Math.min(this.drawPileLayers.length, Math.max(1, Math.ceil(view.drawPileCount / 8)));
    for (let i = 0; i < this.drawPileLayers.length; i += 1) {
      const m = this.drawPileLayers[i];
      m.visible = i < visibleLayers;
      m.castShadow = i === visibleLayers - 1;
    }
    this.drawPileHitMesh = this.drawPileLayers[visibleLayers - 1] ?? null;
  }

  private rebuildDiscardPile(view: ClientGameView): void {
    this.discardPileGroup.clear();
    const cards = view.recentDiscards.length > 0 ? view.recentDiscards : view.topDiscard ? [view.topDiscard] : [];
    cards.forEach((card, idx) => {
      const mesh = new THREE.Mesh(this.cardGeometry, this.makeStaticCardMaterials(card));
      mesh.rotation.x = -Math.PI / 2;
      const hash = card.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const jitter = ((hash % 21) - 10) * 0.022;
      mesh.rotation.z = idx === cards.length - 1 ? jitter * 0.45 : jitter;
      mesh.position.set(1.02, 0.025 + idx * 0.024, 0);
      mesh.castShadow = idx === cards.length - 1;
      mesh.receiveShadow = true;
      this.discardPileGroup.add(mesh);
    });
  }

  private rebuildSeatRoster(view: ClientGameView): void {
    for (const mat of this.perSeatMaterials) {
      mat.dispose();
    }
    this.perSeatMaterials = [];

    for (const mat of this.persistentMaterials) {
      mat.dispose();
    }
    this.persistentMaterials = [];
    this.colorWheelShockwaveMat.dispose();
    this.colorWheelSparkMat.dispose();
    this.opponentsGroup.clear();
    this.seatWorldAnchors.clear();
    this.seatHandles.clear();
    this.playerRigs.clear();
    this.lastSeatPositionsKey = '';

    const myIndex = view.players.findIndex((p) => p.id === view.myId);
    const orderedOpponents = [];
    if (myIndex >= 0) {
      for (let i = 1; i < view.players.length; i += 1) {
        orderedOpponents.push(view.players[(myIndex + i) % view.players.length]);
      }
    } else {
      orderedOpponents.push(...view.players);
    }

    this.seatWorldAnchors.set(view.myId, new THREE.Vector3(0, 1.4, 4.4));
    const myMe = view.players.find((p) => p.id === view.myId);
    const myRig = this.buildAvatarRig(
      0xe11d48,
      false,
      Boolean(myMe?.isHost),
      0x4a2c1d,
      SKIN_PALETTE[0],
      EYE_PALETTE[0],
      0,
      0,
    );
    myRig.root.position.set(0, -0.32, 5.85);
    myRig.root.rotation.y = Math.PI;
    myRig.head.visible = false;
    this.opponentsGroup.add(myRig.root);
    this.playerRigs.set(view.myId, myRig);

    const n = orderedOpponents.length;
    if (n === 0) return;

    const arcSpan = n === 1 ? 0 : Math.min(Math.PI * 1.32, 0.72 + (n - 1) * 0.34);
    const centerAngle = -Math.PI / 2;

    orderedOpponents.forEach((opp, idx) => {
      const angle = n === 1 ? centerAngle : centerAngle - arcSpan / 2 + (idx / (n - 1)) * arcSpan;
      const radius = n > 6 ? 4.45 : 4.25;
      const sx = Math.cos(angle) * radius;
      const sz = Math.sin(angle) * radius;

      this.seatWorldAnchors.set(opp.id, new THREE.Vector3(sx, 0.9, sz));

      const seatGroup = new THREE.Group();
      seatGroup.position.set(sx, 0.03, sz);
      seatGroup.lookAt(0, 0.03, 0);

      const rig = this.buildAvatarRig(
        OUTFIT_PALETTE[idx % OUTFIT_PALETTE.length],
        opp.isBot,
        opp.isHost,
        HAIR_PALETTE[idx % HAIR_PALETTE.length],
        SKIN_PALETTE[(idx + 1) % SKIN_PALETTE.length],
        EYE_PALETTE[idx % EYE_PALETTE.length],
        idx,
        idx * 0.95,
      );
      rig.root.position.set(0, 0.02, -0.92);
      seatGroup.add(rig.root);
      this.playerRigs.set(opp.id, rig);

      const turnRingMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      });
      this.perSeatMaterials.push(turnRingMat);
      const turnRing = new THREE.Mesh(this.avatarGeo.floorRing, turnRingMat);
      turnRing.rotation.x = -Math.PI / 2;
      turnRing.position.y = 0.01;
      seatGroup.add(turnRing);

      // Pool 20 fan cards per opponent seat so turn updates never allocate new meshes
      const fanCards: THREE.Mesh[] = [];
      for (let c = 0; c < MAX_OPPONENT_FAN; c += 1) {
        const cardMesh = new THREE.Mesh(this.cardGeometry, this.backCardMaterials);
        cardMesh.scale.setScalar(0.6);
        cardMesh.rotation.x = -0.35;
        cardMesh.rotation.y = Math.PI;
        cardMesh.visible = false;
        seatGroup.add(cardMesh);
        fanCards.push(cardMesh);
      }

      this.opponentsGroup.add(seatGroup);
      this.seatHandles.set(opp.id, {
        playerId: opp.id,
        group: seatGroup,
        rig,
        turnRing,
        turnRingMat,
        fanCards,
        isTurn: false,
      });
    });
  }

  private syncOpponents(view: ClientGameView): void {
    const rosterKey = view.players.map((p) => `${p.id}:${p.isHost ? 1 : 0}:${p.isBot ? 1 : 0}`).join('|');
    if (rosterKey !== this.lastRosterKey) {
      this.lastRosterKey = rosterKey;
      this.rebuildSeatRoster(view);
    }

    for (const opp of view.players) {
      if (opp.id === view.myId) continue;
      const handle = this.seatHandles.get(opp.id);
      if (!handle) continue;

      const isTurn = view.currentPlayerId === opp.id && view.phase === 'playing';
      const isWinner = opp.finishedPlace !== null;
      handle.isTurn = isTurn;

      if (opp.eliminated) {
        handle.rig.root.scale.setScalar(0.85);
        handle.rig.root.rotation.x = 0.2;
        handle.turnRingMat.color.setHex(0x6b7280);
        handle.turnRingMat.opacity = 0.15;
        handle.turnRing.scale.setScalar(1);
      } else if (isWinner) {
        handle.rig.root.scale.setScalar(1.04);
        handle.rig.root.rotation.x = 0;
        handle.turnRingMat.color.setHex(opp.finishedPlace === 1 ? 0xfbbf24 : 0x34d399);
        handle.turnRingMat.opacity = 0.72;
        handle.turnRing.scale.setScalar(1.04);
      } else {
        handle.rig.root.scale.setScalar(1);
        handle.rig.root.rotation.x = 0;
        handle.turnRingMat.color.setHex(isTurn ? 0xfbbf24 : 0xf43f5e);
        handle.turnRingMat.opacity = isTurn ? 0.9 : 0.22;
        if (!isTurn) {
          handle.turnRing.scale.setScalar(1);
        }
      }

      const visibleCards = opp.eliminated || isWinner ? 0 : Math.min(MAX_OPPONENT_FAN, opp.cardCount);
      const fanWidth = visibleCards <= 1 ? 0 : Math.min(2.45, 0.42 + visibleCards * 0.125);
      const fanSpread = Math.min(1.25, 0.22 + visibleCards * 0.065);
      for (let c = 0; c < MAX_OPPONENT_FAN; c += 1) {
        const cardMesh = handle.fanCards[c];
        if (c >= visibleCards) {
          cardMesh.visible = false;
          continue;
        }
        cardMesh.visible = true;
        const t = visibleCards === 1 ? 0 : c / (visibleCards - 1) - 0.5;
        cardMesh.position.set(
          t * fanWidth,
          0.4 + (1 - Math.abs(t)) * 0.08,
          c * 0.008 - Math.abs(t) * 0.06,
        );
        cardMesh.rotation.z = t * fanSpread;
      }
    }
  }

  private rebuildMyHand(view: ClientGameView): void {
    const hand = view.myHand;
    const count = hand.length;
    if (count === 0 || view.phase === 'lobby') {
      for (const item of this.handItems) {
        this.handGroup.remove(item.group);
        item.frontMat.dispose();
        item.glowMat.dispose();
      }
      this.handItems = [];
      this.handItemMap.clear();
      this.hitMeshesCache = [];
      return;
    }

    const activeIds = new Set(hand.map((c) => c.id));
    for (const [id, existing] of this.handItemMap.entries()) {
      if (!activeIds.has(id)) {
        this.handGroup.remove(existing.group);
        existing.frontMat.dispose();
        existing.glowMat.dispose();
        this.handItemMap.delete(id);
      }
    }

    const isMyTurn = view.currentPlayerId === view.myId && view.phase === 'playing';
    const playableSet = new Set(view.playableCardIds);

    const vw = this.viewW;
    const vh = this.viewH;
    const isCompactHeight = vh < 500;
    const aspectScale = Math.min(1.15, Math.max(0.75, vw / vh / 1.6));
    const maxWidth = (count > 12 ? 6.8 : 5.6) * aspectScale;
    const spacing = Math.min(0.68, maxWidth / Math.max(1, count - 1));
    const totalSpan = spacing * (count - 1);
    const maxAngle = Math.min(0.45, count * 0.042);
    const cardScale = isCompactHeight ? 0.88 : 1;

    const nextItems: InteractiveHandItem[] = [];
    const nextHitMeshes: THREE.Mesh[] = [];

    hand.forEach((card, idx) => {
      const t = count === 1 ? 0 : idx / (count - 1) - 0.5;
      const playable = isMyTurn && playableSet.has(card.id);
      const showHint = playable && this.highlightPlayable;

      const x = t * totalSpan;
      const arcDrop = Math.pow(Math.abs(t) * 1.4, 2) * 0.22;

      const cozyPos = new THREE.Vector3(
        x,
        (showHint ? (isCompactHeight ? 2.15 : 1.88) : (isCompactHeight ? 1.95 : 1.68)) - arcDrop,
        (isCompactHeight ? 4.15 : 4.32) + Math.abs(t) * 0.25 + idx * 0.004,
      );
      const topPos = new THREE.Vector3(
        x,
        (showHint ? 1.45 : 1.2) - arcDrop * 0.45,
        (isCompactHeight ? 2.95 : 3.15) + Math.abs(t) * 0.22 + idx * 0.004,
      );
      const cozyRotX = -0.58;
      const topRotX = -1.32;
      const baseRotZ = -t * maxAngle;

      let item = this.handItemMap.get(card.id);
      if (!item) {
        const group = new THREE.Group();
        const initialPos = this.cameraPreset === 'top' ? topPos : cozyPos;
        const initialRotX = this.cameraPreset === 'top' ? topRotX : cozyRotX;
        // Start slightly inward & lifted so new drawn cards glide organically into the fan!
        group.position.set(initialPos.x * 0.65, initialPos.y + 0.42, initialPos.z - 0.75);
        group.rotation.set(initialRotX * 0.8, 0, baseRotZ * 0.5);
        group.scale.setScalar(cardScale * 0.78);

        const frontMat = new THREE.MeshStandardMaterial({
          map: getCardFrontTexture(card.color, card.value),
          roughness: 0.3,
          metalness: 0.06,
        });
        const mesh = new THREE.Mesh(this.cardGeometry, [
          this.edgeMaterial,
          this.edgeMaterial,
          this.edgeMaterial,
          this.edgeMaterial,
          frontMat,
          this.backMaterial,
        ]);
        mesh.castShadow = true;
        group.add(mesh);

        const glowMat = new THREE.MeshBasicMaterial({
          color: card.color === 'wild' ? 0xf472b6 : SUIT_HEX[card.color],
          transparent: true,
          opacity: 0.42,
        });
        const glowMesh = new THREE.Mesh(this.glowPlaneGeo, glowMat);
        glowMesh.position.z = -0.015;
        glowMesh.visible = false;
        group.add(glowMesh);

        this.handGroup.add(group);
        item = {
          card,
          group,
          hitMesh: mesh,
          frontMat,
          glowMesh,
          glowMat,
          cozyPos,
          topPos,
          cozyRotX,
          topRotX,
          baseRotZ,
          baseScale: cardScale,
          playable: showHint,
        };
        this.handItemMap.set(card.id, item);
      } else {
        item.card = card;
        item.cozyPos.copy(cozyPos);
        item.topPos.copy(topPos);
        item.cozyRotX = cozyRotX;
        item.topRotX = topRotX;
        item.baseRotZ = baseRotZ;
        item.baseScale = cardScale;
        item.playable = showHint;
      }

      if (this.highlightPlayable && isMyTurn && !playable) {
        item.frontMat.color.setHex(0x8a8698);
        item.frontMat.emissive.setHex(0x000000);
        item.frontMat.emissiveIntensity = 0;
        item.glowMesh.visible = false;
      } else if (showHint) {
        item.frontMat.color.setHex(0xffffff);
        item.frontMat.emissive.setHex(0xffffff);
        item.frontMat.emissiveIntensity = 0.08;
        item.glowMesh.visible = true;
      } else {
        item.frontMat.color.setHex(0xffffff);
        item.frontMat.emissive.setHex(0x000000);
        item.frontMat.emissiveIntensity = 0;
        item.glowMesh.visible = false;
      }

      nextItems.push(item);
      nextHitMeshes.push(item.hitMesh);
    });

    this.handItems = nextItems;
    this.hitMeshesCache = nextHitMeshes;
    this.pointerDirty = true;
  }

  private spawnCueAnimation(view: ClientGameView, prevView: ClientGameView | null): void {
    const cue = view.lastCue;
    if (!cue) return;

    if (cue.type === 'reverse') {
      this.directionSpinBoost = 3.2;
    }

    if (cue.chosenColor) {
      this.triggerColorWheel(cue.chosenColor);
    }

    if (
      (cue.type === 'play' ||
        cue.type === 'discard_all' ||
        cue.type === 'reverse' ||
        cue.type === 'skip_everyone' ||
        cue.type === 'roulette') &&
      cue.card &&
      cue.actorId
    ) {
      const rig = this.playerRigs.get(cue.actorId);
      if (rig) {
        rig.reachDuration = 0.72;
        rig.reachTimer = 0.72;
        rig.twoHanded = false;
      }

      const origin = this.seatWorldAnchors.get(cue.actorId) ?? new THREE.Vector3(0, 1.5, 4.2);
      const dest = new THREE.Vector3(1.02, 0.25, 0);
      const mesh = new THREE.Mesh(this.cardGeometry, this.makeStaticCardMaterials(cue.card));
      mesh.position.copy(origin);
      this.fxGroup.add(mesh);

      const startQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, 0));
      const endQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.12));

      this.flyingCards.push({
        mesh,
        startPos: origin.clone(),
        endPos: dest,
        startQuat,
        endQuat,
        progress: 0,
        duration: 0.68,
        bankSign: origin.x >= 0 ? -0.18 : 0.18,
      });
      this.discardBounceTimer = 0.85;
    } else if (
      cue.type === 'draw' ||
      cue.type === 'penalty' ||
      (cue.type === 'roulette' && !cue.card)
    ) {
      const targetId = cue.targetId ?? cue.actorId;
      if (!targetId) return;

      const rig = this.playerRigs.get(targetId);
      if (rig) {
        rig.reachDuration = 0.82;
        rig.reachTimer = 0.82;
        rig.twoHanded = (cue.count ?? 1) >= 2;
      }

      const dest = this.seatWorldAnchors.get(targetId) ?? new THREE.Vector3(0, 1.5, 4.2);
      const origin = new THREE.Vector3(-1.12, 0.28, 0);
      const revealedCards = cue.drawnCards && cue.drawnCards.length > 0 ? cue.drawnCards : null;
      const animCount = revealedCards ? Math.min(8, revealedCards.length) : Math.min(5, cue.count ?? 1);

      for (let i = 0; i < animCount; i += 1) {
        const revealedCard = revealedCards ? revealedCards[i] : undefined;
        const mats = revealedCard ? this.makeStaticCardMaterials(revealedCard) : this.backCardMaterials;
        const mesh = new THREE.Mesh(this.cardGeometry, mats);
        mesh.scale.setScalar(revealedCard ? 0.96 : 0.8);
        mesh.position.copy(origin);
        this.fxGroup.add(mesh);

        const startQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
        const midQuat = revealedCard
          ? new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, 0))
          : undefined;
        const endQuat = revealedCard
          ? new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.58, 0, (i - (animCount - 1) / 2) * 0.08))
          : new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, i * 0.1));

        this.flyingCards.push({
          mesh,
          startPos: origin.clone(),
          endPos: dest.clone().add(new THREE.Vector3((i - (animCount - 1) / 2) * 0.22, 0.45, -0.35)),
          startQuat,
          midQuat,
          endQuat,
          progress: revealedCard ? -i * 0.34 : -i * 0.18,
          duration: revealedCard ? 1.32 : 0.65,
          isFlipDraw: Boolean(revealedCard),
        });
      }
    } else if (!prevView) {
      return;
    }
  }

  private updateCameraTransform(): void {
    const aspect = this.viewW / this.viewH;
    const aspectBoost = aspect < 1.55 ? (1.55 - aspect) * 2.8 : 0;
    const shortScreenBoost = this.viewH < 480 ? 0.55 : 0;
    const effectiveDist = this.camDist + aspectBoost + shortScreenBoost;

    const target = this.camLookTarget;
    const x = Math.sin(this.camYaw) * Math.cos(this.camPitch) * effectiveDist + target.x;
    const y = Math.sin(this.camPitch) * effectiveDist;
    const z = Math.cos(this.camYaw) * Math.cos(this.camPitch) * effectiveDist + target.z;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(target);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const onPointerMove = (e: PointerEvent) => {
      this.lastPointerType = e.pointerType || 'mouse';
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerDirty = true;

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        if (Math.abs(dx) + Math.abs(dy) > 3) {
          this.dragMoved = true;
        }
        this.targetCamYaw = Math.max(-0.62, Math.min(0.62, this.targetCamYaw - dx * 0.0045));
        this.targetCamPitch = Math.max(0.45, Math.min(1.28, this.targetCamPitch + dy * 0.0045));
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      this.lastPointerType = e.pointerType || 'mouse';
      if (e.target !== dom || e.button !== 0) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = this.isDragging;
      const wasDrag = this.dragMoved;
      this.isDragging = false;
      this.dragMoved = false;
      if (!wasDragging || wasDrag || e.target !== dom || e.button !== 0) return;

      // Prevent browser from dispatching a delayed synthetic click through into newly mounted modals!
      if (e.pointerType === 'touch') {
        e.preventDefault();
      }

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hits = this.raycaster.intersectObjects(this.hitMeshesCache, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const found = this.handItems.find((h) => h.hitMesh === hitObj);
        if (found) {
          this.onCardClick(found.card);
          return;
        }
      }

      if (this.drawPileHitMesh) {
        const drawHits = this.raycaster.intersectObject(this.drawPileHitMesh, false);
        if (drawHits.length > 0) {
          this.onDrawClick();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      this.targetCamDist = Math.max(7.2, Math.min(12.6, this.targetCamDist + e.deltaY * 0.004));
      this.pointerDirty = true;
    };

    const onResize = () => {
      this.viewW = Math.max(1, this.container.clientWidth);
      this.viewH = Math.max(1, this.container.clientHeight);
      this.camera.aspect = this.viewW / this.viewH;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.viewW, this.viewH);
      this.lastSeatPositionsKey = '';
      this.pointerDirty = true;
      if (this.currentView) {
        this.rebuildMyHand(this.currentView);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        this.clock.getDelta();
      }
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    (this as unknown as { _cleanup: () => void })._cleanup = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    if (document.visibilityState === 'hidden') {
      return;
    }

    const now = performance.now();
    const cameraSettled =
      Math.abs(this.targetCamYaw - this.camYaw) < 0.002 &&
      Math.abs(this.targetCamPitch - this.camPitch) < 0.002 &&
      Math.abs(this.targetCamDist - this.camDist) < 0.005 &&
      this.camLookTarget.distanceToSquared(this.desiredLookTarget) < 0.0001;

    const isAnimating =
      this.flyingCards.length > 0 ||
      this.colorWheelActive ||
      this.dealerShuffleTimer > 0 ||
      this.discardBounceTimer > 0 ||
      this.directionSpinBoost > 0.05 ||
      this.isDragging ||
      this.hoveredCardId !== null ||
      this.pendingCardId !== null ||
      !cameraSettled;

    // In Eco mode, gracefully pace completely idle waiting frames to ~30fps to keep devices cool
    if (this.graphicsQuality === 'eco' && !isAnimating && now - this.lastRenderTs < 31) {
      return;
    }
    this.lastRenderTs = now;

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    // Frame-rate independent exponential damping for silky camera transitions
    this.camYaw = THREE.MathUtils.damp(this.camYaw, this.targetCamYaw, 9, dt);
    this.camPitch = THREE.MathUtils.damp(this.camPitch, this.targetCamPitch, 9, dt);
    this.camDist = THREE.MathUtils.damp(this.camDist, this.targetCamDist, 9, dt);
    const lookAlpha = 1 - Math.exp(-6 * dt);
    this.camLookTarget.lerp(this.desiredLookTarget, lookAlpha);
    this.updateCameraTransform();

    // Smooth 3D "YOUR TURN" side banners
    const showTurnBanner =
      this.currentView?.phase === 'playing' &&
      this.currentView.currentPlayerId === this.currentView.myId;
    this.yourTurnMat.opacity = THREE.MathUtils.damp(this.yourTurnMat.opacity, showTurnBanner ? 0.96 : 0, 7, dt);

    const aspect = this.viewW / this.viewH;
    const sideX = aspect > 1.7 ? 5.85 : 5.15;
    const floatOffset = Math.sin(elapsed * 2.4) * 0.09;
    const pulseScale = showTurnBanner ? 1 + Math.sin(elapsed * 3.2) * 0.035 : 0.95;

    const bannerAlpha = 1 - Math.exp(-7 * dt);
    if (this.cameraPreset === 'top') {
      this._tmpLeftPos.set(-sideX, 0.85, -1.6 + floatOffset);
      this._tmpRightPos.set(sideX, 0.85, -1.6 - floatOffset);
    } else {
      this._tmpLeftPos.set(-sideX, 1.95 + floatOffset, -0.95);
      this._tmpRightPos.set(sideX, 1.95 - floatOffset, -0.95);
    }
    this.yourTurnLeftMesh.position.lerp(this._tmpLeftPos, bannerAlpha);
    this.yourTurnRightMesh.position.lerp(this._tmpRightPos, bannerAlpha);
    this.yourTurnLeftMesh.quaternion.copy(this.camera.quaternion);
    this.yourTurnRightMesh.quaternion.copy(this.camera.quaternion);
    this.yourTurnLeftMesh.scale.setScalar(pulseScale);
    this.yourTurnRightMesh.scale.setScalar(pulseScale);

    // Smooth active suit glow transition
    const suitAlpha = 1 - Math.exp(-7 * dt);
    this.suitRingMat.color.lerp(this.targetSuitColor, suitAlpha);
    this.suitRingMat.emissive.lerp(this.targetSuitColor, suitAlpha);
    this.centerSuitLight.color.lerp(this.targetSuitColor, suitAlpha);

    // Direction ring rotation with fluid reverse burst
    const dir = this.currentView?.direction ?? 1;
    this.directionGroup.scale.x = dir;
    this.directionSpinBoost = THREE.MathUtils.damp(this.directionSpinBoost, 0, 5, dt);
    this.directionGroup.rotation.y -= dir * dt * (0.58 + this.directionSpinBoost);

    if (this.bokehPoints) {
      this.bokehPoints.rotation.y += dt * 0.03;
    }

    // Subtle discard pile settle bounce when a card lands
    if (this.discardBounceTimer > 0) {
      this.discardBounceTimer = Math.max(0, this.discardBounceTimer - dt);
      const settle = this.discardBounceTimer < 0.25 ? Math.sin((this.discardBounceTimer / 0.25) * Math.PI) * 0.06 : 0;
      this.discardPileGroup.scale.setScalar(1 + settle);
    } else if (this.discardPileGroup.scale.x !== 1) {
      this.discardPileGroup.scale.setScalar(1);
    }

    for (const handle of this.seatHandles.values()) {
      if (handle.isTurn) {
        const pulse = 1 + Math.sin(elapsed * 5) * 0.075;
        handle.turnRing.scale.setScalar(pulse);
      }
    }

    // Raycast hover only when pointer moved on non-touch input
    if (this.pointerDirty && this.lastPointerType !== 'touch') {
      this.pointerDirty = false;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const handHits = this.raycaster.intersectObjects(this.hitMeshesCache, false);
      if (handHits.length > 0) {
        const item = this.handItems.find((h) => h.hitMesh === handHits[0].object);
        this.hoveredCardId = item ? item.card.id : null;
        this.hoveredDrawPile = false;
      } else {
        this.hoveredCardId = null;
        if (this.drawPileHitMesh) {
          this.hoveredDrawPile = this.raycaster.intersectObject(this.drawPileHitMesh, false).length > 0;
        } else {
          this.hoveredDrawPile = false;
        }
      }
      this.renderer.domElement.style.cursor =
        this.hoveredCardId || this.hoveredDrawPile ? 'pointer' : this.isDragging ? 'grabbing' : 'grab';
    } else if (this.isDragging) {
      this.renderer.domElement.style.cursor = 'grabbing';
    }

    // Draw pile hover/turn halo
    const isMyTurn =
      this.currentView?.phase === 'playing' &&
      this.currentView.currentPlayerId === this.currentView.myId &&
      !this.currentView.pendingAction;
    const targetHaloOpacity = this.hoveredDrawPile ? 0.85 : isMyTurn ? 0.35 + Math.sin(elapsed * 4) * 0.14 : 0;
    this.drawHaloMat.opacity = THREE.MathUtils.damp(this.drawHaloMat.opacity, targetHaloOpacity, 10, dt);

    // Fluid damped hand card transitions (hover, optimistic pending click, rearrangement, camera preset)
    const isTopView = this.cameraPreset === 'top';
    for (const item of this.handItems) {
      const isHovered = item.card.id === this.hoveredCardId;
      const isPending = item.card.id === this.pendingCardId;
      const base = isTopView ? item.topPos : item.cozyPos;
      const targetRotX = isTopView ? item.topRotX : item.cozyRotX;

      const lift = isPending ? 0.42 : isHovered ? (item.playable ? 0.34 : 0.16) : 0;
      const popZ = isPending || (isHovered && !isTopView) ? 0.18 : 0;
      const targetScale = item.baseScale * (isPending ? 1.12 : isHovered ? 1.09 : 1);

      item.group.position.x = THREE.MathUtils.damp(item.group.position.x, base.x, 14, dt);
      item.group.position.y = THREE.MathUtils.damp(item.group.position.y, base.y + lift, 14, dt);
      item.group.position.z = THREE.MathUtils.damp(item.group.position.z, base.z + popZ, 14, dt);
      item.group.rotation.x = THREE.MathUtils.damp(item.group.rotation.x, targetRotX, 14, dt);
      item.group.rotation.z = THREE.MathUtils.damp(item.group.rotation.z, item.baseRotZ, 14, dt);
      const nextScale = THREE.MathUtils.damp(item.group.scale.x, targetScale, 15, dt);
      item.group.scale.setScalar(nextScale);
    }

    // Animate realistic seated human characters (breathing, blinking, attentive look, articulated arms)
    for (const [pid, rig] of this.playerRigs.entries()) {
      const isTurn = this.currentView?.currentPlayerId === pid && this.currentView?.phase === 'playing';
      const breath = Math.sin(elapsed * 2.1 + rig.phaseOffset);
      rig.torsoGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.015, 1 + breath * 0.014);
      rig.head.position.y = 1.05 + breath * 0.01;

      // Natural blinking every ~3.5-5 seconds
      let blinkScaleY = 0.42;
      if (elapsed >= rig.nextBlinkAt) {
        const blinkT = elapsed - rig.nextBlinkAt;
        if (blinkT < 0.14) {
          const close = Math.sin((blinkT / 0.14) * Math.PI);
          blinkScaleY = 0.42 + close * 0.78;
        } else {
          rig.nextBlinkAt = elapsed + 3.2 + ((rig.phaseOffset * 1.7) % 2.4);
        }
      }
      rig.eyelidLeft.scale.y = blinkScaleY;
      rig.eyelidRight.scale.y = blinkScaleY;

      const targetHeadRotY = isTurn ? Math.sin(elapsed * 1.8 + rig.phaseOffset) * 0.14 : Math.sin(elapsed * 0.65 + rig.phaseOffset) * 0.04;
      const targetHeadRotX = isTurn ? 0.08 : 0.02;
      rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, targetHeadRotY, 8, dt);
      rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, targetHeadRotX, 8, dt);

      if (rig.reachTimer > 0) {
        rig.reachTimer = Math.max(0, rig.reachTimer - dt);
        const phase = 1 - rig.reachTimer / rig.reachDuration;
        const reachArc = Math.sin(phase * Math.PI);
        rig.rightShoulder.rotation.x = -0.24 - reachArc * 0.68;
        rig.rightElbow.rotation.x = -1.25 + reachArc * 0.85;
        if (rig.twoHanded) {
          rig.leftShoulder.rotation.x = -0.24 - reachArc * 0.68;
          rig.leftElbow.rotation.x = -1.25 + reachArc * 0.85;
        }
      } else {
        rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, -0.24, 9, dt);
        rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, -1.25, 9, dt);
        rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, -0.24, 9, dt);
        rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, -1.25, 9, dt);
      }
    }

    // 3D Wild Color Spinning Wheel Animation (spins -> stops cleanly on chosenColor -> glows & sparkles!)
    if (this.colorWheelActive) {
      this.colorWheelElapsed += dt;
      const t = this.colorWheelElapsed;
      const totalDur = 1.95;

      // Face camera neatly right above the center table piles
      this.colorWheelGroup.quaternion.copy(this.camera.quaternion);
      this.colorWheelGroup.position.y = this.cameraPreset === 'top' ? 1.85 : 1.65;

      if (t < 0.16) {
        // Pop in with crisp overshoot
        const p = easeOutBack(t / 0.16);
        this.colorWheelGroup.scale.setScalar(Math.max(0.05, p));
      } else if (t < 1.18) {
        // High-speed spin decelerating smoothly onto the selected color wedge
        const spinP = Math.min(1, (t - 0.04) / 1.14);
        const eased = easeOutQuart(spinP);
        const angle = THREE.MathUtils.lerp(this.colorWheelStartAngle, this.colorWheelEndAngle, eased);
        this.colorWheelDisc.rotation.z = angle;
        const speedWeight = Math.pow(1 - spinP, 1.5);
        this.colorWheelPointer.rotation.z = Math.PI + Math.sin(angle * 4) * 0.22 * speedWeight;
        this.colorWheelGroup.scale.setScalar(1);
      } else if (t < 1.68) {
        // Locked on selected color! Winning slice flares, pulse, shockwave + radial sparks burst!
        this.colorWheelDisc.rotation.z = this.colorWheelEndAngle;
        this.colorWheelPointer.rotation.z = THREE.MathUtils.damp(this.colorWheelPointer.rotation.z, Math.PI, 16, dt);

        const c = (t - 1.18) / 0.5;
        this.colorWheelSliceMats[this.colorWheelChosenColor].emissiveIntensity =
          0.35 + Math.sin(c * Math.PI) * 1.45;
        const popScale = 1 + Math.sin(c * Math.PI) * 0.16;
        this.colorWheelGroup.scale.setScalar(popScale);

        // Expanding shockwave ring
        this.colorWheelShockwave.scale.setScalar(1 + easeOutCubic(c) * 1.25);
        this.colorWheelShockwaveMat.opacity = Math.max(0, (1 - c) * 0.85);

        // Radial sparkle gems
        this.colorWheelSparkMat.opacity = Math.max(0, (1 - c) * 0.95);
        for (const sp of this.colorWheelSparks) {
          sp.mesh.visible = true;
          const dist = 0.85 + easeOutCubic(c) * sp.speed * 0.72;
          sp.mesh.position.set(sp.dirX * dist, sp.dirY * dist, 0.08);
          sp.mesh.rotation.z += dt * 6;
          sp.mesh.scale.setScalar(Math.max(0.1, 1 - c * 0.7));
        }
      } else if (t < totalDur) {
        // Smooth exit fade/shrink
        const out = (t - 1.68) / (totalDur - 1.68);
        this.colorWheelGroup.scale.setScalar(Math.max(0.01, 1 - easeInOutCubic(out)));
        this.colorWheelShockwaveMat.opacity = 0;
        this.colorWheelSparkMat.opacity = 0;
      } else {
        this.colorWheelActive = false;
        this.colorWheelGroup.visible = false;
        this.colorWheelShockwaveMat.opacity = 0;
        this.colorWheelSparkMat.opacity = 0;
        for (const sp of this.colorWheelSparks) {
          sp.mesh.visible = false;
        }
      }
    }

    if (this.dealerShuffleTimer > 0) {
      this.dealerShuffleTimer = Math.max(0, this.dealerShuffleTimer - dt);
      this.dealerHandsGroup.visible = this.dealerShuffleTimer > 0;
      const t = elapsed * 14;
      this.dealerLeftHand.position.set(-1.55 + Math.sin(t) * 0.18, 0.52 + Math.abs(Math.cos(t)) * 0.12, -0.25);
      this.dealerRightHand.position.set(-0.69 - Math.sin(t) * 0.18, 0.52 + Math.abs(Math.sin(t)) * 0.12, -0.25);
      this.dealerLeftHand.rotation.z = Math.sin(t) * 0.25;
      this.dealerRightHand.rotation.z = -Math.sin(t) * 0.25;
    }

    // Fluid card flights with smooth cubic/Bezier easing & subtle banking tilt
    for (let i = this.flyingCards.length - 1; i >= 0; i -= 1) {
      const fc = this.flyingCards[i];
      fc.progress += dt / fc.duration;
      if (fc.progress < 0) {
        fc.mesh.visible = false;
        continue;
      }
      fc.mesh.visible = true;
      if (fc.progress >= 1) {
        this.fxGroup.remove(fc.mesh);
        this.flyingCards.splice(i, 1);
        continue;
      }
      const t = fc.progress;
      if (fc.isFlipDraw && fc.midQuat) {
        if (t < 0.38) {
          const f = t / 0.38;
          const easeFlip = easeInOutCubic(f);
          fc.mesh.position.copy(fc.startPos);
          fc.mesh.position.y += easeFlip * 1.45;
          fc.mesh.position.z += easeFlip * 0.45;
          fc.mesh.quaternion.slerpQuaternions(fc.startQuat, fc.midQuat, easeFlip);
          fc.mesh.scale.setScalar(0.96 + easeFlip * 0.22);
        } else {
          const g = (t - 0.38) / 0.62;
          const easeGlide = easeInOutCubic(g);
          this._tmpLiftVec.copy(fc.startPos);
          this._tmpLiftVec.y += 1.45;
          this._tmpLiftVec.z += 0.45;
          fc.mesh.position.lerpVectors(this._tmpLiftVec, fc.endPos, easeGlide);
          fc.mesh.position.y += Math.sin(g * Math.PI) * 0.42;
          fc.mesh.quaternion.slerpQuaternions(fc.midQuat, fc.endQuat, easeGlide);
          fc.mesh.scale.setScalar(1.18 - easeGlide * 0.18);
        }
      } else {
        const ease = easeOutCubic(t);
        fc.mesh.position.lerpVectors(fc.startPos, fc.endPos, ease);
        fc.mesh.position.y += Math.sin(t * Math.PI) * 1.42;
        fc.mesh.quaternion.slerpQuaternions(fc.startQuat, fc.endQuat, ease);
        if (fc.bankSign) {
          fc.mesh.rotateZ(Math.sin(t * Math.PI) * fc.bankSign);
        }
      }
    }

    // Project opponent seat positions using scratch Vector3 (zero per-frame allocations)
    if (this.onSeatPositions && this.currentView) {
      const projected: SeatScreenPos[] = [];
      let key = '';
      const vKey = `${this.viewW}x${this.viewH}`;
      if (vKey !== this._lastViewportKey) {
        this._lastViewportKey = vKey;
      }
      for (const player of this.currentView.players) {
        if (player.id === this.currentView.myId) continue;
        const anchor = this.seatWorldAnchors.get(player.id);
        if (!anchor) continue;
        this._tmpProjVec.set(anchor.x, anchor.y + 0.92, anchor.z).project(this.camera);
        const sx = Math.round((this._tmpProjVec.x * 0.5 + 0.5) * this.viewW);
        const sy = Math.round((-this._tmpProjVec.y * 0.5 + 0.5) * this.viewH);
        const vis = this._tmpProjVec.z < 1;
        projected.push({ playerId: player.id, x: sx, y: sy, visible: vis });
        key += `${player.id}:${sx},${sy},${vis ? 1 : 0};`;
      }
      if (key !== this.lastSeatPositionsKey) {
        this.lastSeatPositionsKey = key;
        this.onSeatPositions(projected);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animFrameId);
    (this as unknown as { _cleanup?: () => void })._cleanup?.();

    for (const item of this.handItems) {
      item.frontMat.dispose();
      item.glowMat.dispose();
    }
    this.handItems = [];
    this.handItemMap.clear();
    this.hitMeshesCache = [];

    for (const mat of this.staticFrontMatCache.values()) {
      mat.dispose();
    }
    this.staticFrontMatCache.clear();

    for (const mat of this.perSeatMaterials) {
      mat.dispose();
    }
    this.perSeatMaterials = [];

    for (const mat of this.persistentMaterials) {
      mat.dispose();
    }
    this.persistentMaterials = [];
    this.colorWheelShockwaveMat.dispose();
    this.colorWheelSparkMat.dispose();

    for (const tex of this.disposableTextures) {
      tex.dispose();
    }
    this.disposableTextures = [];

    this.cardGeometry.dispose();
    this.glowPlaneGeo.dispose();
    this.edgeMaterial.dispose();
    this.backMaterial.dispose();
    Object.values(this.avatarGeo).forEach((geo) => geo?.dispose?.());
    Object.values(this.avatarSharedMat).forEach((mat) => mat?.dispose?.());

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
