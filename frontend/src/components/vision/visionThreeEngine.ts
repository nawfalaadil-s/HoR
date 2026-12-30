import * as THREE from "three";
import type { ConduitId, VisionEvent, VisionState } from "./visionState";

const PALETTE = {
  obsidian: 0x0b0b0d,
  void: 0x141417,
  elevated: 0x1b1b1f,
  bone: 0xf4efe6,
  graphite: 0x9e9a95,
  crimson: 0xa81830,
  crimsonSecondary: 0xc93b50,
} as const;

const FRAGMENT_REST_POS = new THREE.Vector3(-2.55, 0.72, 0.55);
const FRAGMENT_CROWN_POS = new THREE.Vector3(0, 2.48, 0);
const ORIGIN_ANCHOR_POS = new THREE.Vector3(-2.15, 1.38, -0.55);
const RESONANCE_ANCHOR_POS = new THREE.Vector3(2.15, 1.38, -0.55);
const SEAL_POS = new THREE.Vector3(2.45, 0.68, 0.65);

const MAGNETIC_DISTANCE = 1.28;
const SNAP_DISTANCE = 1.15;

export interface VisionEngineCallbacks {
  onDispatch: (event: VisionEvent) => void;
  onContextLost?: () => void;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export class VisionThreeEngine {
  private canvas: HTMLCanvasElement;
  private callbacks: VisionEngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private dragHitPoint = new THREE.Vector3();

  // State synced from React reducer
  private visionState: VisionState;
  private reducedMotion = false;
  private inView = true;
  private disposed = false;

  // Animation loop
  private rafId: number | null = null;
  private clock = new THREE.Clock();
  private elapsed = 0;

  // Camera micro-orbit & completion pullback
  private targetOrbit = new THREE.Vector2(0, 0);
  private currentOrbit = new THREE.Vector2(0, 0);
  private baseCameraPos = new THREE.Vector3(0, 1.85, 8.8);
  private baseLookAt = new THREE.Vector3(0, 0.95, 0);
  private cameraPullback = 0;

  // Interactive object groups & materials
  private monolithGroup = new THREE.Group();
  private monolithBodyMat!: THREE.MeshStandardMaterial;
  private monolithChannelMat!: THREE.MeshStandardMaterial;
  private crownSocketRingMat!: THREE.MeshStandardMaterial;
  private crownSocketGroup = new THREE.Group();

  private fragmentGroup = new THREE.Group();
  private fragmentMat!: THREE.MeshStandardMaterial;
  private fragmentCoreMat!: THREE.MeshStandardMaterial;
  private fragmentCurrentPos = FRAGMENT_REST_POS.clone();
  private fragmentTargetPos = FRAGMENT_REST_POS.clone();
  private isDraggingFragment = false;
  private dragPointerId: number | null = null;
  private dragOffset = new THREE.Vector3();
  private prevDragPos = new THREE.Vector3();
  private dragVelocity = new THREE.Vector3();

  private originPillarGroup = new THREE.Group();
  private resonanceObeliskGroup = new THREE.Group();
  private originNodeMat!: THREE.MeshStandardMaterial;
  private resonanceNodeMat!: THREE.MeshStandardMaterial;

  // Temporary & completed 3D connection
  private tempLine: THREE.Line | null = null;
  private tempLineGeom: THREE.BufferGeometry | null = null;
  private tempLineMat: THREE.LineDashedMaterial | null = null;
  private bridgeGroup = new THREE.Group();
  private bridgeBuilt = false;
  private bridgeProgress = 0;

  // Concealed discovery seal
  private sealGroup = new THREE.Group();
  private sealPetals: THREE.Group[] = [];
  private sealCoreGroup = new THREE.Group();
  private sealCoreMat!: THREE.MeshStandardMaterial;
  private sealUnfoldProgress = 0;

  // Unified completion halo & lights
  private completionRing!: THREE.Mesh;
  private completionRingMat!: THREE.MeshStandardMaterial;
  private keyLight!: THREE.DirectionalLight;
  private accentLight!: THREE.PointLight;

  // Hit-test meshes
  private fragmentHitMesh!: THREE.Mesh;
  private originHitMesh!: THREE.Mesh;
  private resonanceHitMesh!: THREE.Mesh;
  private sealHitMesh!: THREE.Mesh;

  // Event cleanup
  private resizeObserver: ResizeObserver | null = null;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerCancel: (e: PointerEvent) => void;
  private boundVisibilityChange: () => void;
  private boundContextLost: (e: Event) => void;

  constructor(
    canvas: HTMLCanvasElement,
    initialState: VisionState,
    callbacks: VisionEngineCallbacks,
    reducedMotion: boolean
  ) {
    this.canvas = canvas;
    this.visionState = initialState;
    this.callbacks = callbacks;
    this.reducedMotion = reducedMotion;

    const isCoarse =
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isCoarse ? 1.5 : 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !isCoarse;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(PALETTE.obsidian, 0.048);

    this.camera = new THREE.PerspectiveCamera(36, 16 / 11, 0.1, 60);
    this.updateResponsiveCamera(canvas.clientWidth || 800, canvas.clientHeight || 550);

    this.buildLighting(!isCoarse);
    this.buildFoundation();
    this.buildMonolith();
    this.buildKeystoneFragment();
    this.buildConduitStructures();
    this.buildConcealedSeal();
    this.buildCompletionRing();

    this.boundPointerDown = this.onPointerDown.bind(this);
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    this.boundPointerCancel = this.onPointerCancel.bind(this);
    this.boundVisibilityChange = this.onVisibilityChange.bind(this);
    this.boundContextLost = this.onContextLost.bind(this);

    this.canvas.addEventListener("pointerdown", this.boundPointerDown);
    this.canvas.addEventListener("pointermove", this.boundPointerMove);
    this.canvas.addEventListener("pointerup", this.boundPointerUp);
    this.canvas.addEventListener("pointercancel", this.boundPointerCancel);
    this.canvas.addEventListener("webglcontextlost", this.boundContextLost);
    document.addEventListener("visibilitychange", this.boundVisibilityChange);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.canvas);
    }
    this.handleResize();
    this.startLoop();
  }

  private buildLighting(enableShadows: boolean): void {
    const hemi = new THREE.HemisphereLight(PALETTE.bone, PALETTE.void, 0.72);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(PALETTE.bone, 2.55);
    this.keyLight.position.set(4.5, 7.5, 5.2);
    this.keyLight.castShadow = enableShadows;
    if (enableShadows) {
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 22;
      this.keyLight.shadow.camera.left = -5;
      this.keyLight.shadow.camera.right = 5;
      this.keyLight.shadow.camera.top = 5;
      this.keyLight.shadow.camera.bottom = -3;
      this.keyLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(PALETTE.graphite, 1.15);
    rimLight.position.set(-5.2, 3.8, -4.5);
    this.scene.add(rimLight);

    this.accentLight = new THREE.PointLight(PALETTE.crimson, 0.25, 8, 2);
    this.accentLight.position.set(0, 1.4, 1.2);
    this.scene.add(this.accentLight);
  }

  private buildFoundation(): void {
    const foundation = new THREE.Group();

    const floorMat = new THREE.MeshStandardMaterial({
      color: PALETTE.obsidian,
      roughness: 0.92,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.36;
    floor.receiveShadow = true;
    foundation.add(floor);

    const plinthMat = new THREE.MeshStandardMaterial({
      color: PALETTE.void,
      roughness: 0.78,
      metalness: 0.18,
    });
    const upperPlinthMat = new THREE.MeshStandardMaterial({
      color: PALETTE.elevated,
      roughness: 0.72,
      metalness: 0.24,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: PALETTE.graphite,
      roughness: 0.45,
      metalness: 0.6,
    });

    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.65, 0.22, 8), plinthMat);
    tier1.position.y = -0.25;
    tier1.receiveShadow = true;
    tier1.castShadow = true;
    foundation.add(tier1);

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.18, 8), upperPlinthMat);
    tier2.position.y = -0.05;
    tier2.receiveShadow = true;
    tier2.castShadow = true;
    foundation.add(tier2);

    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.018, 8, 48), trimMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.04;
    foundation.add(trimRing);

    // Pedestal for loose fragment
    const fragPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.38, 6), upperPlinthMat);
    fragPedestal.position.set(FRAGMENT_REST_POS.x, -0.02, FRAGMENT_REST_POS.z);
    fragPedestal.castShadow = true;
    fragPedestal.receiveShadow = true;
    foundation.add(fragPedestal);

    // Dais for concealed seal
    const sealDais = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.66, 0.34, 8), upperPlinthMat);
    sealDais.position.set(SEAL_POS.x, -0.04, SEAL_POS.z);
    sealDais.castShadow = true;
    sealDais.receiveShadow = true;
    foundation.add(sealDais);

    this.scene.add(foundation);
  }

  private buildMonolith(): void {
    this.monolithBodyMat = new THREE.MeshStandardMaterial({
      color: 0x1e1e24,
      roughness: 0.68,
      metalness: 0.26,
      flatShading: true,
    });

    // Tapered hexagonal architectural spire
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.92, 2.25, 6),
      this.monolithBodyMat
    );
    body.position.y = 1.16;
    body.castShadow = true;
    body.receiveShadow = true;
    this.monolithGroup.add(body);

    // Architectural flanking buttresses
    const ribGeom = new THREE.BoxGeometry(0.14, 1.85, 0.32);
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const rib = new THREE.Mesh(ribGeom, this.monolithBodyMat);
      rib.position.set(side * 0.68, 0.98, 0);
      rib.rotation.z = side * -0.14;
      rib.castShadow = true;
      rib.receiveShadow = true;
      this.monolithGroup.add(rib);
    }

    // Carved conduit channels on monolith face
    this.monolithChannelMat = new THREE.MeshStandardMaterial({
      color: PALETTE.graphite,
      emissive: PALETTE.bone,
      emissiveIntensity: 0.04,
      roughness: 0.4,
      metalness: 0.55,
    });
    const channelV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.48, 0.06), this.monolithChannelMat);
    channelV.position.set(0, 1.18, 0.66);
    this.monolithGroup.add(channelV);

    const channelH = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.06), this.monolithChannelMat);
    channelH.position.set(0, 1.38, 0.62);
    this.monolithGroup.add(channelH);

    // Open crown socket indicator
    this.crownSocketRingMat = new THREE.MeshStandardMaterial({
      color: PALETTE.graphite,
      emissive: PALETTE.bone,
      emissiveIntensity: 0.14,
      roughness: 0.35,
      metalness: 0.7,
    });
    const socketRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.025, 10, 6),
      this.crownSocketRingMat
    );
    socketRing.rotation.x = Math.PI / 2;
    this.crownSocketGroup.add(socketRing);
    this.crownSocketGroup.position.copy(FRAGMENT_CROWN_POS);
    this.monolithGroup.add(this.crownSocketGroup);

    this.scene.add(this.monolithGroup);
  }

  private buildKeystoneFragment(): void {
    this.fragmentMat = new THREE.MeshStandardMaterial({
      color: PALETTE.bone,
      roughness: 0.38,
      metalness: 0.18,
      flatShading: true,
    });
    this.fragmentCoreMat = new THREE.MeshStandardMaterial({
      color: PALETTE.crimson,
      emissive: PALETTE.crimson,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.4,
    });

    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), this.fragmentMat);
    shard.scale.set(0.85, 1.32, 0.85);
    shard.castShadow = true;
    shard.receiveShadow = true;
    this.fragmentGroup.add(shard);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 6), this.fragmentCoreMat);
    collar.rotation.x = Math.PI / 2;
    this.fragmentGroup.add(collar);

    // Invisible generous touch/pointer hitbox
    this.fragmentHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.fragmentHitMesh.userData = { kind: "fragment" };
    this.fragmentGroup.add(this.fragmentHitMesh);

    this.fragmentGroup.position.copy(FRAGMENT_REST_POS);
    this.scene.add(this.fragmentGroup);
  }

  private buildConduitStructures(): void {
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x202028,
      roughness: 0.62,
      metalness: 0.28,
      flatShading: true,
    });

    // Origin Pillar (Left)
    const originBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 1.4, 6), pillarMat);
    originBody.position.y = 0.68;
    originBody.castShadow = true;
    originBody.receiveShadow = true;
    this.originPillarGroup.add(originBody);

    this.originNodeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.bone,
      emissive: PALETTE.bone,
      emissiveIntensity: 0.12,
      roughness: 0.32,
      metalness: 0.45,
    });
    const originCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), this.originNodeMat);
    originCrown.position.y = 1.54;
    originCrown.castShadow = true;
    this.originPillarGroup.add(originCrown);

    this.originHitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.9, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.originHitMesh.position.y = 0.9;
    this.originHitMesh.userData = { kind: "conduit", conduit: "origin" as ConduitId };
    this.originPillarGroup.add(this.originHitMesh);

    this.originPillarGroup.position.set(ORIGIN_ANCHOR_POS.x, 0, ORIGIN_ANCHOR_POS.z);
    this.scene.add(this.originPillarGroup);

    // Resonance Obelisk (Right)
    const resBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 1.48, 4), pillarMat);
    resBody.position.y = 0.72;
    resBody.rotation.y = Math.PI / 4;
    resBody.castShadow = true;
    resBody.receiveShadow = true;
    this.resonanceObeliskGroup.add(resBody);

    this.resonanceNodeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.bone,
      emissive: PALETTE.bone,
      emissiveIntensity: 0.12,
      roughness: 0.32,
      metalness: 0.45,
    });
    const resCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), this.resonanceNodeMat);
    resCrown.position.y = 1.56;
    resCrown.castShadow = true;
    this.resonanceObeliskGroup.add(resCrown);

    this.resonanceHitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.9, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.resonanceHitMesh.position.y = 0.9;
    this.resonanceHitMesh.userData = { kind: "conduit", conduit: "resonance" as ConduitId };
    this.resonanceObeliskGroup.add(this.resonanceHitMesh);

    this.resonanceObeliskGroup.position.set(RESONANCE_ANCHOR_POS.x, 0, RESONANCE_ANCHOR_POS.z);
    this.scene.add(this.resonanceObeliskGroup);

    this.scene.add(this.bridgeGroup);
  }

  private buildConcealedSeal(): void {
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0x22222a,
      roughness: 0.55,
      metalness: 0.35,
      flatShading: true,
    });

    const petalGeom = new THREE.ConeGeometry(0.26, 0.58, 3);
    petalGeom.translate(0, 0.29, 0);

    for (let i = 0; i < 4; i++) {
      const pivot = new THREE.Group();
      const angle = (i * Math.PI) / 2;
      pivot.position.set(Math.cos(angle) * 0.16, 0, Math.sin(angle) * 0.16);
      pivot.rotation.y = -angle;

      const petal = new THREE.Mesh(petalGeom, petalMat);
      petal.rotation.z = 0.36; // folded inward initially
      petal.castShadow = true;
      pivot.add(petal);

      this.sealPetals.push(pivot);
      this.sealGroup.add(pivot);
    }

    // Inner astrolabe / compass core revealed on unfold
    this.sealCoreMat = new THREE.MeshStandardMaterial({
      color: PALETTE.bone,
      emissive: PALETTE.crimson,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.6,
    });
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 10, 24), this.sealCoreMat);
    const innerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), this.sealCoreMat);
    this.sealCoreGroup.add(innerRing, innerGem);
    this.sealCoreGroup.position.y = 0.32;
    this.sealCoreGroup.scale.setScalar(0.01);
    this.sealGroup.add(this.sealCoreGroup);

    this.sealHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.sealHitMesh.position.y = 0.3;
    this.sealHitMesh.userData = { kind: "seal" };
    this.sealGroup.add(this.sealHitMesh);

    this.sealGroup.position.copy(SEAL_POS);
    this.scene.add(this.sealGroup);
  }

  private buildCompletionRing(): void {
    this.completionRingMat = new THREE.MeshStandardMaterial({
      color: PALETTE.bone,
      emissive: PALETTE.bone,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.7,
      transparent: true,
      opacity: 0,
    });
    this.completionRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.022, 12, 64),
      this.completionRingMat
    );
    this.completionRing.position.set(0, 1.55, 0);
    this.completionRing.rotation.x = Math.PI / 6;
    this.scene.add(this.completionRing);
  }

  private buildPersistentBridge(): void {
    if (this.bridgeBuilt) return;
    this.bridgeBuilt = true;
    this.bridgeProgress = this.reducedMotion ? 1 : 0;

    const mid = new THREE.Vector3(0, 2.05, -0.35);
    const curve = new THREE.CatmullRomCurve3([
      ORIGIN_ANCHOR_POS.clone().add(new THREE.Vector3(0, 0.16, 0)),
      mid,
      RESONANCE_ANCHOR_POS.clone().add(new THREE.Vector3(0, 0.16, 0)),
    ]);

    const tubeGeom = new THREE.TubeGeometry(curve, 36, 0.042, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.bone,
      emissive: PALETTE.crimson,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.65,
    });
    const tube = new THREE.Mesh(tubeGeom, tubeMat);
    tube.castShadow = true;

    const nodeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.crimson,
      emissive: PALETTE.crimsonSecondary,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.5,
    });
    const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), nodeMat);
    node.position.copy(mid);

    this.bridgeGroup.add(tube, node);
    this.bridgeGroup.scale.setScalar(this.reducedMotion ? 1 : 0.05);
  }

  private clearBridge(): void {
    this.bridgeBuilt = false;
    this.bridgeProgress = 0;
    while (this.bridgeGroup.children.length > 0) {
      const child = this.bridgeGroup.children[0];
      this.bridgeGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }
  }

  private updateTempConnectionLine(start: THREE.Vector3, end: THREE.Vector3): void {
    if (!this.tempLine) {
      this.tempLineGeom = new THREE.BufferGeometry().setFromPoints([start, end]);
      this.tempLineMat = new THREE.LineDashedMaterial({
        color: PALETTE.bone,
        dashSize: 0.16,
        gapSize: 0.1,
      });
      this.tempLine = new THREE.Line(this.tempLineGeom, this.tempLineMat);
      this.tempLine.computeLineDistances();
      this.scene.add(this.tempLine);
    } else if (this.tempLineGeom) {
      this.tempLineGeom.setFromPoints([start, end]);
      this.tempLine.computeLineDistances();
    }
  }

  private removeTempConnectionLine(): void {
    if (!this.tempLine) return;
    this.scene.remove(this.tempLine);
    this.tempLineGeom?.dispose();
    this.tempLineMat?.dispose();
    this.tempLine = null;
    this.tempLineGeom = null;
    this.tempLineMat = null;
  }

  public syncState(nextState: VisionState, reducedMotion: boolean): void {
    this.visionState = nextState;
    this.reducedMotion = reducedMotion;

    if (nextState.completedActions.create) {
      this.fragmentTargetPos.copy(FRAGMENT_CROWN_POS);
      if (reducedMotion) {
        this.fragmentCurrentPos.copy(FRAGMENT_CROWN_POS);
        this.fragmentGroup.position.copy(FRAGMENT_CROWN_POS);
      }
    } else if (!this.isDraggingFragment) {
      this.fragmentTargetPos.copy(FRAGMENT_REST_POS);
      if (reducedMotion) {
        this.fragmentCurrentPos.copy(FRAGMENT_REST_POS);
        this.fragmentGroup.position.copy(FRAGMENT_REST_POS);
      }
    }

    if (nextState.completedActions.connect) {
      this.removeTempConnectionLine();
      this.buildPersistentBridge();
    } else {
      this.clearBridge();
    }

    if (nextState.phase !== "connecting") {
      this.removeTempConnectionLine();
    }

    if (!nextState.completedActions.discover && reducedMotion) {
      this.sealUnfoldProgress = 0;
    }
  }

  public setInView(inView: boolean): void {
    this.inView = inView;
    if (inView && !this.disposed && !document.hidden) {
      this.clock.getDelta();
      this.startLoop();
    } else if (!inView) {
      this.stopLoop();
    }
  }

  private updateNdc(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / (rect.width || 1)) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / (rect.height || 1)) * 2 + 1;
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.visionState.phase === "ambient" || this.visionState.phase === "completed") return;

    this.updateNdc(e.clientX, e.clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const targets: THREE.Object3D[] = [
      this.originHitMesh,
      this.resonanceHitMesh,
      this.sealHitMesh,
    ];
    if (!this.visionState.completedActions.create) {
      targets.unshift(this.fragmentHitMesh);
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    const hit = hits[0]?.object;

    if (!hit) {
      if (this.visionState.phase === "connecting") {
        this.removeTempConnectionLine();
        this.callbacks.onDispatch({
          type: "INVALID_CONNECT",
          reason: "Connection cancelled — select the opposite conduit anchor.",
        });
      }
      return;
    }

    const kind = hit.userData.kind as string | undefined;

    if (kind === "fragment" && !this.visionState.completedActions.create) {
      e.preventDefault();
      this.isDraggingFragment = true;
      this.dragPointerId = e.pointerId;
      this.canvas.setPointerCapture?.(e.pointerId);
      this.canvas.style.touchAction = "none";

      this.dragPlane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, 0, 1),
        this.fragmentCurrentPos
      );
      if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPoint)) {
        this.dragOffset.copy(this.fragmentCurrentPos).sub(this.dragHitPoint);
      }
      this.prevDragPos.copy(this.fragmentCurrentPos);
      this.callbacks.onDispatch({ type: "START_CREATE" });
      return;
    }

    if (kind === "conduit" && !this.visionState.completedActions.connect) {
      const conduit = hit.userData.conduit as ConduitId;
      const startPos =
        conduit === "origin" ? ORIGIN_ANCHOR_POS : RESONANCE_ANCHOR_POS;
      if (!this.visionState.selectedConduit) {
        this.updateTempConnectionLine(
          startPos.clone().add(new THREE.Vector3(0, 0.16, 0)),
          startPos.clone().add(new THREE.Vector3(0, 0.16, 0))
        );
      }
      this.callbacks.onDispatch({ type: "SELECT_CONDUIT", conduit });
      return;
    }

    if (kind === "seal" && !this.visionState.completedActions.discover) {
      this.callbacks.onDispatch({ type: "TRIGGER_DISCOVER" });
    }
  }

  private onPointerMove(e: PointerEvent): void {
    this.updateNdc(e.clientX, e.clientY);

    if (!this.reducedMotion) {
      this.targetOrbit.set(this.pointerNdc.x * 0.28, this.pointerNdc.y * 0.14);
    }

    if (this.isDraggingFragment && e.pointerId === this.dragPointerId) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPoint)) {
        const next = this.dragHitPoint.clone().add(this.dragOffset);
        next.x = THREE.MathUtils.clamp(next.x, -3.4, 3.4);
        next.y = THREE.MathUtils.clamp(next.y, 0.35, 3.25);

        const dist = next.distanceTo(FRAGMENT_CROWN_POS);
        if (dist <= MAGNETIC_DISTANCE && !this.reducedMotion) {
          next.lerp(FRAGMENT_CROWN_POS, 0.42);
        }

        this.dragVelocity.copy(next).sub(this.prevDragPos);
        this.prevDragPos.copy(next);
        this.fragmentTargetPos.copy(next);
        this.fragmentCurrentPos.copy(next);
      }
      return;
    }

    if (this.visionState.phase === "connecting" && this.visionState.selectedConduit) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const connectPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.55);
      if (this.raycaster.ray.intersectPlane(connectPlane, this.dragHitPoint)) {
        const startPos =
          this.visionState.selectedConduit === "origin"
            ? ORIGIN_ANCHOR_POS
            : RESONANCE_ANCHOR_POS;
        this.updateTempConnectionLine(
          startPos.clone().add(new THREE.Vector3(0, 0.16, 0)),
          this.dragHitPoint
        );
      }
    }
  }

  private finishFragmentDrag(e: PointerEvent, cancelled: boolean): void {
    if (!this.isDraggingFragment || e.pointerId !== this.dragPointerId) return;
    this.isDraggingFragment = false;
    this.dragPointerId = null;
    this.canvas.style.touchAction = "pan-y";

    if (this.canvas.hasPointerCapture?.(e.pointerId)) {
      this.canvas.releasePointerCapture?.(e.pointerId);
    }

    const dist = this.fragmentCurrentPos.distanceTo(FRAGMENT_CROWN_POS);
    if (!cancelled && dist <= SNAP_DISTANCE) {
      this.fragmentTargetPos.copy(FRAGMENT_CROWN_POS);
      this.callbacks.onDispatch({ type: "COMPLETE_CREATE" });
    } else {
      this.fragmentTargetPos.copy(FRAGMENT_REST_POS);
      this.callbacks.onDispatch({ type: "CANCEL_CREATE" });
    }
  }

  private onPointerUp(e: PointerEvent): void {
    this.finishFragmentDrag(e, false);
  }

  private onPointerCancel(e: PointerEvent): void {
    this.finishFragmentDrag(e, true);
  }

  private onVisibilityChange(): void {
    if (document.hidden) {
      this.stopLoop();
    } else if (this.inView && !this.disposed) {
      this.clock.getDelta();
      this.startLoop();
    }
  }

  private onContextLost(e: Event): void {
    e.preventDefault();
    this.stopLoop();
    this.callbacks.onContextLost?.();
  }

  private updateResponsiveCamera(width: number, height: number): void {
    const aspect = width / (height || 1);
    this.camera.aspect = aspect;
    if (aspect < 1.25) {
      const halfFovRad = THREE.MathUtils.degToRad(this.camera.fov / 2);
      const minZForSpan = 0.65 + 3.65 / (Math.tan(halfFovRad) * Math.max(aspect, 0.6));
      const z = Math.max(8.8, Math.min(14.5, minZForSpan));
      this.baseCameraPos.set(0, 1.95, z);
      this.baseLookAt.set(0, 0.92, 0);
    } else {
      this.baseCameraPos.set(0, 1.85, 8.8);
      this.baseLookAt.set(0, 0.95, 0);
    }
    this.camera.updateProjectionMatrix();
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.canvas.clientWidth || 800;
    const height = this.canvas.clientHeight || 550;
    this.renderer.setSize(width, height, false);
    this.updateResponsiveCamera(width, height);
  }

  private startLoop(): void {
    if (this.rafId !== null || this.disposed) return;
    const tick = () => {
      if (this.disposed) return;
      this.rafId = window.requestAnimationFrame(tick);
      this.step();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private dampAlpha(speed: number, dt: number): number {
    return 1 - Math.exp(-speed * dt);
  }

  private step(): void {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    const { completedActions, phase, selectedConduit } = this.visionState;
    const isCompleted = phase === "completed" || phase === "combining";

    // Camera micro-orbit & completion pullback
    const desiredPullback = isCompleted ? 0.9 : 0;
    this.cameraPullback = THREE.MathUtils.lerp(
      this.cameraPullback,
      desiredPullback,
      this.reducedMotion ? 1 : this.dampAlpha(4.2, dt)
    );
    const orbitTarget = this.reducedMotion ? new THREE.Vector2(0, 0) : this.targetOrbit;
    this.currentOrbit.lerp(orbitTarget, this.dampAlpha(4.2, dt));

    this.camera.position.set(
      this.baseCameraPos.x + this.currentOrbit.x,
      this.baseCameraPos.y + this.currentOrbit.y,
      this.baseCameraPos.z + this.cameraPullback
    );
    this.camera.lookAt(this.baseLookAt);

    // Fragment position & physical rotation
    if (!this.isDraggingFragment) {
      this.fragmentCurrentPos.lerp(
        this.fragmentTargetPos,
        this.reducedMotion ? 1 : this.dampAlpha(9.5, dt)
      );
    }
    const idleFloat =
      !this.reducedMotion && !completedActions.create && !this.isDraggingFragment
        ? Math.sin(this.elapsed * 1.45) * 0.06
        : 0;
    this.fragmentGroup.position.set(
      this.fragmentCurrentPos.x,
      this.fragmentCurrentPos.y + idleFloat,
      this.fragmentCurrentPos.z
    );

    if (this.isDraggingFragment) {
      this.fragmentGroup.rotation.z = THREE.MathUtils.lerp(
        this.fragmentGroup.rotation.z,
        THREE.MathUtils.clamp(-this.dragVelocity.x * 0.45, -0.45, 0.45),
        this.dampAlpha(12, dt)
      );
      this.fragmentGroup.rotation.y += dt * 0.8;
    } else if (completedActions.create) {
      this.fragmentGroup.rotation.z = THREE.MathUtils.lerp(
        this.fragmentGroup.rotation.z,
        0,
        this.dampAlpha(8, dt)
      );
      this.fragmentGroup.rotation.y = THREE.MathUtils.lerp(
        this.fragmentGroup.rotation.y,
        Math.PI / 6,
        this.dampAlpha(6.5, dt)
      );
    } else if (!this.reducedMotion) {
      this.fragmentGroup.rotation.y += dt * 0.35;
      this.fragmentGroup.rotation.z = THREE.MathUtils.lerp(
        this.fragmentGroup.rotation.z,
        0,
        this.dampAlpha(6.5, dt)
      );
    }

    // Crown socket response
    const distToCrown = this.fragmentCurrentPos.distanceTo(FRAGMENT_CROWN_POS);
    const nearCrown = !completedActions.create && distToCrown <= MAGNETIC_DISTANCE;
    this.crownSocketRingMat.emissiveIntensity = completedActions.create
      ? 0.55
      : nearCrown
        ? 0.85
        : phase === "creating"
          ? 0.42
          : 0.14;
    this.crownSocketGroup.scale.setScalar(nearCrown ? 1.16 : 1);

    // Monolith channel response to Connect
    const targetChannelEmissive = completedActions.connect ? 0.65 : 0.04;
    this.monolithChannelMat.emissiveIntensity = THREE.MathUtils.lerp(
      this.monolithChannelMat.emissiveIntensity,
      targetChannelEmissive,
      this.dampAlpha(5.2, dt)
    );

    if (this.bridgeBuilt && this.bridgeProgress < 1) {
      this.bridgeProgress = Math.min(1, this.bridgeProgress + dt * 2.2);
      this.bridgeGroup.scale.setScalar(easeOutCubic(this.bridgeProgress));
    }

    this.originNodeMat.emissiveIntensity =
      selectedConduit === "origin" || completedActions.connect ? 0.75 : 0.12;
    this.resonanceNodeMat.emissiveIntensity =
      selectedConduit === "resonance" || completedActions.connect ? 0.75 : 0.12;

    // Concealed seal hinge unfolding & interior core reveal
    const targetUnfold = completedActions.discover ? 1 : 0;
    this.sealUnfoldProgress = THREE.MathUtils.lerp(
      this.sealUnfoldProgress,
      targetUnfold,
      this.reducedMotion ? 1 : this.dampAlpha(5.2, dt)
    );
    const easedUnfold = easeOutCubic(this.sealUnfoldProgress);

    for (const petalGroup of this.sealPetals) {
      const petal = petalGroup.children[0];
      if (petal) {
        // Rotate from +0.36 (closed inward) to -1.35 (unfolded outward)
        petal.rotation.z = THREE.MathUtils.lerp(0.36, -1.35, easedUnfold);
      }
    }
    this.sealCoreGroup.scale.setScalar(Math.max(0.01, easedUnfold));
    if (completedActions.discover && !this.reducedMotion) {
      this.sealGroup.rotation.y += dt * 0.25;
      this.sealCoreGroup.rotation.y -= dt * 0.85;
    }

    // Completion halo & lighting balance
    const targetRingOpacity = isCompleted ? 0.72 : 0;
    this.completionRingMat.opacity = THREE.MathUtils.lerp(
      this.completionRingMat.opacity,
      targetRingOpacity,
      this.dampAlpha(4.0, dt)
    );
    if (isCompleted && !this.reducedMotion) {
      this.completionRing.rotation.z += dt * 0.18;
    }

    const doneCount =
      Number(completedActions.create) +
      Number(completedActions.connect) +
      Number(completedActions.discover);
    this.accentLight.intensity = THREE.MathUtils.lerp(
      this.accentLight.intensity,
      0.25 + doneCount * 0.45,
      this.dampAlpha(3.5, dt)
    );
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop();
    this.removeTempConnectionLine();

    this.canvas.removeEventListener("pointerdown", this.boundPointerDown);
    this.canvas.removeEventListener("pointermove", this.boundPointerMove);
    this.canvas.removeEventListener("pointerup", this.boundPointerUp);
    this.canvas.removeEventListener("pointercancel", this.boundPointerCancel);
    this.canvas.removeEventListener("webglcontextlost", this.boundContextLost);
    document.removeEventListener("visibilitychange", this.boundVisibilityChange);
    this.resizeObserver?.disconnect();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
  }
}
