"use client";

import { GamePhase } from "@/game-engine/session-service";
import {
  MENTOR_PROFILES,
  MentorId,
  MentorWhisper,
} from "@/game-engine/story-system";
import { COMMODITY_ORDER } from "@/trade-system/commodities";
import { CommodityCode, CommodityMarketFeed } from "@/trade-system/types";
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type CameraPreset = "OVERVIEW" | "HOLO_MARKET" | "MENTORS" | "DESK";

export type SceneInteractTarget =
  | { kind: "ASSET"; asset: CommodityCode }
  | { kind: "DESK" }
  | { kind: "OPTION_CORE" }
  | { kind: "MENTOR"; mentor: MentorId };

interface ThreeTradingFloorSceneProps {
  feeds: Record<CommodityCode, CommodityMarketFeed>;
  phase: GamePhase;
  currentDay: number;
  selectedAsset: CommodityCode;
  activeWhispers: MentorWhisper[];
  cameraPreset: CameraPreset;
  isUiBlocked?: boolean;
  onInteract: (target: SceneInteractTarget) => void;
}

function createLabelCanvasTexture(
  line1: string,
  line2: string,
  borderColor: string,
  subColor: string,
  highlighted: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 112;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded HUD plaque
  ctx.fillStyle = highlighted
    ? "rgba(22, 28, 42, 0.96)"
    : "rgba(9, 14, 24, 0.88)";
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = highlighted ? 5 : 3;

  const r = 16;
  ctx.beginPath();
  ctx.moveTo(r, 6);
  ctx.lineTo(canvas.width - r, 6);
  ctx.quadraticCurveTo(canvas.width - 6, 6, canvas.width - 6, r);
  ctx.lineTo(canvas.width - 6, canvas.height - r);
  ctx.quadraticCurveTo(
    canvas.width - 6,
    canvas.height - 6,
    canvas.width - r,
    canvas.height - 6
  );
  ctx.lineTo(r, canvas.height - 6);
  ctx.quadraticCurveTo(6, canvas.height - 6, 6, canvas.height - r);
  ctx.lineTo(6, r);
  ctx.quadraticCurveTo(6, 6, r, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#F8FAFC";
  ctx.font = "bold 28px monospace";
  ctx.fillText(line1, canvas.width / 2, 48);

  ctx.fillStyle = subColor;
  ctx.font = "bold 23px sans-serif";
  ctx.fillText(line2, canvas.width / 2, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createTerminalScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#070D17";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Grid lines
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Simulated multi-screen candlesticks & option payoff curve
  let px = 140;
  for (let i = 0; i < 34; i++) {
    const step = (Math.sin(i * 0.5) + (Math.random() - 0.46)) * 18;
    const next = Math.max(45, Math.min(210, px - step));
    const up = next < px;
    ctx.strokeStyle = up ? "#00E676" : "#FF4766";
    ctx.fillStyle = up ? "#00E676" : "#FF4766";
    const x = 30 + i * 16;
    ctx.beginPath();
    ctx.moveTo(x + 4, Math.min(px, next) - 12);
    ctx.lineTo(x + 4, Math.max(px, next) + 12);
    ctx.stroke();
    ctx.fillRect(
      x,
      Math.min(px, next),
      9,
      Math.max(5, Math.abs(next - px))
    );
    px = next;
  }

  // Right side payoff curve
  ctx.strokeStyle = "#00D4FF";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(610, 190);
  ctx.lineTo(740, 190);
  ctx.lineTo(960, 55);
  ctx.stroke();

  ctx.fillStyle = "#FF9900";
  ctx.font = "bold 24px monospace";
  ctx.fillText("ALPHA-9 QUANT WORKSTATION • CLICK TO TRADE", 40, 34);
  ctx.fillStyle = "#00D4FF";
  ctx.fillText("BLACK-SCHOLES LIVE PAYOFF", 620, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function ThreeTradingFloorScene({
  feeds,
  phase,
  selectedAsset,
  activeWhispers,
  cameraPreset,
  isUiBlocked = false,
  onInteract,
}: ThreeTradingFloorSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);

  // Mutable refs for animation loop access without recreating WebGL context
  const feedsRef = useRef(feeds);
  const phaseRef = useRef(phase);
  const selectedAssetRef = useRef(selectedAsset);
  const whispersRef = useRef(activeWhispers);
  const presetRef = useRef(cameraPreset);
  const isUiBlockedRef = useRef(isUiBlocked);
  const onInteractRef = useRef(onInteract);

  feedsRef.current = feeds;
  phaseRef.current = phase;
  selectedAssetRef.current = selectedAsset;
  whispersRef.current = activeWhispers;
  presetRef.current = cameraPreset;
  isUiBlockedRef.current = isUiBlocked;
  onInteractRef.current = onInteract;

  useEffect(() => {
    if (isUiBlocked) {
      setHoverLabel(null);
    }
  }, [isUiBlocked]);

  // Store pillar meshes & label sprites to update textures when prices/selection change
  const pillarRefs = useRef<
    Record<
      string,
      {
        mesh: THREE.Mesh;
        mat: THREE.MeshStandardMaterial;
        labelSprite: THREE.Sprite;
        targetHeight: number;
      }
    >
  >({});

  const mentorDiamondRefs = useRef<Record<MentorId, THREE.Mesh | null>>({
    RINRADA: null,
    MARCUS: null,
    SORA: null,
  });

  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const holoPointLightRef = useRef<THREE.PointLight | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#050912");
    scene.fog = new THREE.FogExp2("#050912", 0.032);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(0, 6.8, 10.8);
    camera.lookAt(0, 1.2, -1.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // -------------------------------------------------------------------------
    // 1. LIGHTING
    // -------------------------------------------------------------------------
    const ambient = new THREE.AmbientLight(0x6b86b8, 1.1);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const dirLight = new THREE.DirectionalLight(0xffb347, 1.8);
    dirLight.position.set(8, 14, 6);
    scene.add(dirLight);
    keyLightRef.current = dirLight;

    const holoLight = new THREE.PointLight(0x00d4ff, 2.8, 16);
    holoLight.position.set(0, 2.8, -0.5);
    scene.add(holoLight);
    holoPointLightRef.current = holoLight;

    const leftRim = new THREE.PointLight(0xff9900, 1.8, 14);
    leftRim.position.set(-6, 3.5, -2);
    scene.add(leftRim);

    const rightRim = new THREE.PointLight(0x00e676, 1.8, 14);
    rightRim.position.set(6, 3.5, -2);
    scene.add(rightRim);

    // -------------------------------------------------------------------------
    // 2. PENTHOUSE TRADING FLOOR & SKYLINE SILHOUETTE
    // -------------------------------------------------------------------------
    const floorGeo = new THREE.CylinderGeometry(13.5, 14, 0.35, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090f1c,
      roughness: 0.25,
      metalness: 0.72,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.2;
    scene.add(floor);

    const gridHelper = new THREE.PolarGridHelper(
      13,
      16,
      8,
      64,
      0x1e3354,
      0x122038
    );
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // Distant Financial District Skyscrapers
    const cityGroup = new THREE.Group();
    const bldgMat = new THREE.MeshStandardMaterial({
      color: 0x081120,
      emissive: 0x0c1e3a,
      emissiveIntensity: 0.45,
      roughness: 0.6,
    });
    for (let i = 0; i < 32; i++) {
      const angle = Math.PI * 0.85 + (i / 31) * Math.PI * 1.3;
      const dist = 21 + (i % 4) * 3.2;
      const h = 5 + ((i * 7) % 14);
      const w = 1.4 + (i % 3) * 0.6;
      const bGeo = new THREE.BoxGeometry(w, h, w);
      const bMesh = new THREE.Mesh(bGeo, bldgMat);
      bMesh.position.set(
        Math.cos(angle) * dist,
        h / 2 - 2,
        Math.sin(angle) * dist
      );
      cityGroup.add(bMesh);
    }
    scene.add(cityGroup);

    const interactables: THREE.Object3D[] = [];

    // -------------------------------------------------------------------------
    // 3. CENTRAL 3D HOLOGRAPHIC 10-COMMODITY ARENA
    // -------------------------------------------------------------------------
    const arenaCenter = new THREE.Vector3(0, 0, -0.6);
    const pedestalGeo = new THREE.CylinderGeometry(3.5, 3.9, 0.32, 36);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x101c30,
      metalness: 0.8,
      roughness: 0.2,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.copy(arenaCenter).setY(0.16);
    scene.add(pedestal);

    const outerRingGeo = new THREE.TorusGeometry(3.65, 0.045, 16, 72);
    const outerRingMat = new THREE.MeshBasicMaterial({ color: 0xff9900 });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.copy(arenaCenter).setY(0.35);
    scene.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(2.35, 0.035, 16, 64);
    const innerRingMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.copy(arenaCenter).setY(0.42);
    scene.add(innerRing);

    // 10 Interactive Commodity Hologram Pillars
    const radius = 2.85;
    COMMODITY_ORDER.forEach((code, index) => {
      const angle = (index / COMMODITY_ORDER.length) * Math.PI * 2 + 0.32;
      const px = arenaCenter.x + Math.cos(angle) * radius;
      const pz = arenaCenter.z + Math.sin(angle) * radius;

      const f = feedsRef.current[code];
      const isUp = f.changePct >= 0;

      // Base socket
      const baseGeo = new THREE.CylinderGeometry(0.34, 0.38, 0.12, 20);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.7,
        roughness: 0.3,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.set(px, 0.38, pz);
      scene.add(baseMesh);

      // Dynamic Holo Bar
      const barGeo = new THREE.BoxGeometry(0.44, 1, 0.44);
      const barMat = new THREE.MeshStandardMaterial({
        color: isUp ? 0x00e676 : 0xff4766,
        emissive: isUp ? 0x007a3d : 0x8c192d,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.35,
        transparent: true,
        opacity: 0.92,
      });
      const barMesh = new THREE.Mesh(barGeo, barMat);
      const initialH = Math.max(
        0.55,
        Math.min(2.4, 1.05 + Math.abs(f.changePct) * 0.18)
      );
      barMesh.scale.y = initialH;
      barMesh.position.set(px, 0.44 + initialH / 2, pz);
      barMesh.userData = {
        interactTarget: { kind: "ASSET", asset: code } as SceneInteractTarget,
        hoverText: `คลิกดูกราฟ & กลยุทธ์ ${code} ($${f.spotPrice.toFixed(2)})`,
      };
      scene.add(barMesh);
      interactables.push(barMesh);

      // Floating Billboard Price Tag Sprite
      const tex = createLabelCanvasTexture(
        `${code} $${f.spotPrice.toFixed(0)}`,
        `${isUp ? "▲+" : "▼"}${f.changePct.toFixed(1)}% • IV ${(
          f.impliedVol * 100
        ).toFixed(0)}%`,
        selectedAssetRef.current === code
          ? "#FF9900"
          : isUp
          ? "#00E676"
          : "#FF4766",
        isUp ? "#6EE7B7" : "#FDA4AF",
        selectedAssetRef.current === code
      );
      const spriteMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const labelSprite = new THREE.Sprite(spriteMat);
      labelSprite.scale.set(1.55, 0.54, 1);
      labelSprite.position.set(px, 0.44 + initialH + 0.55, pz);
      labelSprite.userData = barMesh.userData;
      scene.add(labelSprite);
      interactables.push(labelSprite);

      pillarRefs.current[code] = {
        mesh: barMesh,
        mat: barMat,
        labelSprite,
        targetHeight: initialH,
      };
    });

    // -------------------------------------------------------------------------
    // 4. PLAYER'S FRONT COMMAND WORKSTATION DESK (CLICK TO OPEN TRADE TERMINAL)
    // -------------------------------------------------------------------------
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0, 0, 3.9);

    const deskTopGeo = new THREE.BoxGeometry(3.4, 0.14, 1.25);
    const deskTopMat = new THREE.MeshStandardMaterial({
      color: 0x162133,
      metalness: 0.65,
      roughness: 0.28,
    });
    const deskTop = new THREE.Mesh(deskTopGeo, deskTopMat);
    deskTop.position.y = 0.85;
    deskGroup.add(deskTop);

    // Curved Ultrawide Bloomberg Screen
    const screenTex = createTerminalScreenTexture();
    const curvedScreenGeo = new THREE.CylinderGeometry(
      2.1,
      2.1,
      0.85,
      32,
      1,
      true,
      Math.PI * 0.72,
      Math.PI * 0.56
    );
    const curvedScreenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
      side: THREE.DoubleSide,
    });
    const curvedScreen = new THREE.Mesh(curvedScreenGeo, curvedScreenMat);
    curvedScreen.position.set(0, 1.48, 1.55);
    curvedScreen.userData = {
      interactTarget: { kind: "DESK" } as SceneInteractTarget,
      hoverText: "🖥️ โต๊ะบัญชาการเทรดหลัก — คลิกเพื่อเปิดกราฟ & ส่งคำสั่งซื้อขาย",
    };
    deskGroup.add(curvedScreen);
    interactables.push(curvedScreen);

    // Desk Floating Label
    const deskLabelTex = createLabelCanvasTexture(
      "🖥️ TRADING DESK",
      "คลิกเปิดกราฟ & ส่งคำสั่ง",
      "#FF9900",
      "#FCD34D",
      true
    );
    const deskLabel = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: deskLabelTex, transparent: true })
    );
    deskLabel.scale.set(2.1, 0.72, 1);
    deskLabel.position.set(0, 2.28, -0.2);
    deskLabel.userData = curvedScreen.userData;
    deskGroup.add(deskLabel);
    interactables.push(deskLabel);

    scene.add(deskGroup);

    // -------------------------------------------------------------------------
    // 5. THREE INTERACTIVE MENTOR STATIONS (RINRADA, MARCUS, SORA)
    // -------------------------------------------------------------------------
    const textureLoader = new THREE.TextureLoader();
    const mentorConfigs: Array<{
      id: MentorId;
      pos: [number, number, number];
      holoShape: "SHIELD" | "GLOBE" | "TORUS_KNOT";
    }> = [
      { id: "RINRADA", pos: [-5.6, 0, -1.5], holoShape: "SHIELD" },
      { id: "MARCUS", pos: [5.6, 0, -1.5], holoShape: "GLOBE" },
      { id: "SORA", pos: [0, 0, -5.8], holoShape: "TORUS_KNOT" },
    ];

    const rotatingHolos: THREE.Object3D[] = [];

    mentorConfigs.forEach((mc) => {
      const profile = MENTOR_PROFILES[mc.id];
      const group = new THREE.Group();
      group.position.set(mc.pos[0], mc.pos[1], mc.pos[2]);

      // Station Pod Base
      const podGeo = new THREE.CylinderGeometry(1.35, 1.5, 0.25, 24);
      const podMat = new THREE.MeshStandardMaterial({
        color: 0x111a2b,
        emissive: new THREE.Color(profile.accentColor),
        emissiveIntensity: 0.22,
        metalness: 0.6,
        roughness: 0.3,
      });
      const pod = new THREE.Mesh(podGeo, podMat);
      pod.position.y = 0.13;
      group.add(pod);

      // Character Portrait Billboard Sprite
      const avatarTex = textureLoader.load(profile.avatarPath);
      avatarTex.colorSpace = THREE.SRGBColorSpace;
      const charSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: avatarTex, transparent: true })
      );
      charSprite.scale.set(1.85, 1.85, 1);
      charSprite.position.set(0, 1.45, 0);
      const targetInfo = {
        interactTarget: {
          kind: "MENTOR",
          mentor: mc.id,
        } as SceneInteractTarget,
        hoverText: `💬 คุยกับ ${profile.nameTh} (${profile.roleTh}) — พัฒนาค่าพลัง & เช็กคำใบ้ลับ`,
      };
      charSprite.userData = targetInfo;
      group.add(charSprite);
      interactables.push(charSprite);

      // Specialty 3D Hologram next to Mentor
      let holoGeo: THREE.BufferGeometry;
      if (mc.holoShape === "SHIELD") {
        holoGeo = new THREE.OctahedronGeometry(0.55, 0);
      } else if (mc.holoShape === "GLOBE") {
        holoGeo = new THREE.SphereGeometry(0.58, 14, 12);
      } else {
        holoGeo = new THREE.TorusKnotGeometry(0.38, 0.11, 48, 8);
      }
      const holoMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(profile.accentColor),
        wireframe: true,
      });
      const holoMesh = new THREE.Mesh(holoGeo, holoMat);
      holoMesh.position.set(mc.pos[0] < 0 ? 1.15 : -1.15, 1.25, 0.45);
      holoMesh.userData =
        mc.id === "SORA"
          ? {
              interactTarget: { kind: "OPTION_CORE" } as SceneInteractTarget,
              hoverText:
                "⚡ Black-Scholes Option Core — คลิกเปิดตาราง Option Chain & Multi-Leg Lab",
            }
          : targetInfo;
      group.add(holoMesh);
      rotatingHolos.push(holoMesh);
      interactables.push(holoMesh);

      // Mentor Nameplate Sprite
      const nameTex = createLabelCanvasTexture(
        profile.nicknameTh,
        profile.roleTh.split(" ")[0] + " MENTOR",
        profile.accentColor,
        "#E2E8F0",
        false
      );
      const nameSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: nameTex, transparent: true })
      );
      nameSprite.scale.set(1.9, 0.65, 1);
      nameSprite.position.set(0, 2.68, 0);
      nameSprite.userData = targetInfo;
      group.add(nameSprite);
      interactables.push(nameSprite);

      // Exclamation / Whisper Crystal Indicator above mentor
      const diamondGeo = new THREE.OctahedronGeometry(0.24, 0);
      const diamondMat = new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xff9900,
        emissiveIntensity: 1.2,
        roughness: 0.1,
      });
      const diamond = new THREE.Mesh(diamondGeo, diamondMat);
      diamond.position.set(0, 3.35, 0);
      diamond.userData = targetInfo;
      group.add(diamond);
      interactables.push(diamond);
      mentorDiamondRefs.current[mc.id] = diamond;

      scene.add(group);
    });

    // -------------------------------------------------------------------------
    // 6. FLOATING QUANTUM DATA PARTICLES
    // -------------------------------------------------------------------------
    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 22;
      pPositions[i * 3 + 1] = Math.random() * 8 + 0.3;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.09,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // -------------------------------------------------------------------------
    // 7. POINTER ORBIT / PARALLAX + RAYCAST CLICK & HOVER (UI-SAFE)
    // -------------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let startedOnCanvas = false;
    let isDragging = false;
    let dragDistance = 0;
    let prevX = 0;
    let prevY = 0;
    let userYawOffset = 0;
    let userPitchOffset = 0;

    const updatePointerCoords = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (isUiBlockedRef.current || ev.target !== renderer.domElement) {
        startedOnCanvas = false;
        isDragging = false;
        return;
      }
      startedOnCanvas = true;
      isDragging = true;
      dragDistance = 0;
      prevX = ev.clientX;
      prevY = ev.clientY;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (isUiBlockedRef.current) {
        renderer.domElement.style.cursor = "default";
        setHoverLabel(null);
        return;
      }

      if (isDragging && startedOnCanvas) {
        const dx = ev.clientX - prevX;
        const dy = ev.clientY - prevY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        userYawOffset = Math.max(
          -0.85,
          Math.min(0.85, userYawOffset - dx * 0.0045)
        );
        userPitchOffset = Math.max(
          -0.3,
          Math.min(0.45, userPitchOffset + dy * 0.0035)
        );
        prevX = ev.clientX;
        prevY = ev.clientY;
      }

      // Never hover-raycast if pointer is over any HTML UI element!
      if (ev.target !== renderer.domElement) {
        setHoverLabel(null);
        return;
      }

      updatePointerCoords(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0 && hits[0].object.visible) {
        const txt = hits[0].object.userData?.hoverText as string | undefined;
        renderer.domElement.style.cursor = "pointer";
        setHoverLabel(txt ?? null);
      } else {
        renderer.domElement.style.cursor = isDragging ? "grabbing" : "grab";
        setHoverLabel(null);
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const shouldRaycastClick =
        startedOnCanvas &&
        !isUiBlockedRef.current &&
        ev.target === renderer.domElement &&
        dragDistance < 8;

      startedOnCanvas = false;
      isDragging = false;

      if (!shouldRaycastClick) return;

      updatePointerCoords(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0 && hits[0].object.visible) {
        const target = hits[0].object.userData?.interactTarget as
          | SceneInteractTarget
          | undefined;
        if (target) {
          onInteractRef.current(target);
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // -------------------------------------------------------------------------
    // 8. ANIMATION LOOP
    // -------------------------------------------------------------------------
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();
    const currentLookAt = new THREE.Vector3(0, 1.2, -1.2);
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Camera Preset Interpolation + User Orbit Offset
      const preset = presetRef.current;
      if (preset === "HOLO_MARKET") {
        targetCamPos.set(0, 4.8, 5.6);
        targetLookAt.set(0, 1.2, -0.6);
      } else if (preset === "MENTORS") {
        targetCamPos.set(0, 4.4, 7.5);
        targetLookAt.set(0, 1.7, -3.2);
      } else if (preset === "DESK") {
        targetCamPos.set(0, 2.7, 7.2);
        targetLookAt.set(0, 1.5, 2.5);
      } else {
        targetCamPos.set(0, 6.5, 10.6);
        targetLookAt.set(0, 1.2, -0.8);
      }

      // Apply user drag yaw/pitch smoothly around lookAt
      const offsetVec = targetCamPos.clone().sub(targetLookAt);
      offsetVec.applyAxisAngle(new THREE.Vector3(0, 1, 0), userYawOffset);
      offsetVec.y = Math.max(1.8, offsetVec.y + userPitchOffset * 4);
      const finalDesiredCam = targetLookAt.clone().add(offsetVec);

      camera.position.lerp(finalDesiredCam, 0.06);
      currentLookAt.lerp(targetLookAt, 0.06);
      camera.lookAt(currentLookAt);

      // Rotate holo rings & mentor sculptures
      outerRing.rotation.z = t * 0.22;
      innerRing.rotation.z = -t * 0.35;
      rotatingHolos.forEach((h, i) => {
        h.rotation.y = t * (0.65 + i * 0.15);
        h.rotation.x = Math.sin(t * 0.8 + i) * 0.25;
      });

      // Animate Mentor Whisper Exclamation Crystals
      (["RINRADA", "MARCUS", "SORA"] as MentorId[]).forEach((mId) => {
        const d = mentorDiamondRefs.current[mId];
        if (!d) return;
        const hasWhisper = whispersRef.current.some((w) => w.mentor === mId);
        d.visible = hasWhisper;
        if (hasWhisper) {
          d.rotation.y = t * 2.4;
          d.position.y = 3.35 + Math.sin(t * 3.5) * 0.14;
        }
      });

      // Smoothly lerp 10 Commodity Pillar Heights & Gentle Breathing
      COMMODITY_ORDER.forEach((code, idx) => {
        const pObj = pillarRefs.current[code];
        if (!pObj) return;
        const breathe = Math.sin(t * 2.2 + idx * 0.7) * 0.04;
        const curH = THREE.MathUtils.lerp(
          pObj.mesh.scale.y,
          pObj.targetHeight + breathe,
          0.08
        );
        pObj.mesh.scale.y = curH;
        pObj.mesh.position.y = 0.44 + curH / 2;
        pObj.labelSprite.position.y = 0.44 + curH + 0.56;
      });

      // Drift data particles upward
      const posAttr = pGeo.getAttribute("position") as THREE.BufferAttribute;
      const speed = phaseRef.current === "MARKET_OPEN" ? 0.028 : 0.01;
      for (let i = 0; i < particleCount; i++) {
        let py = posAttr.getY(i) + speed;
        if (py > 9) py = 0.3;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, []);

  // Update Time-of-Day Phase Lighting Atmosphere dynamically
  useEffect(() => {
    if (!sceneRef.current || !keyLightRef.current || !holoPointLightRef.current)
      return;

    if (phase === "PRE_OPEN") {
      // Warm Golden Morning Sunrise
      sceneRef.current.background = new THREE.Color("#0c0b16");
      sceneRef.current.fog = new THREE.FogExp2("#0c0b16", 0.03);
      keyLightRef.current.color.setHex(0xffa94d);
      keyLightRef.current.intensity = 2.1;
      holoPointLightRef.current.color.setHex(0xffb703);
    } else if (phase === "MARKET_OPEN") {
      // High-Energy Trading Session Electric Cyan & Bloomberg Amber
      sceneRef.current.background = new THREE.Color("#040a15");
      sceneRef.current.fog = new THREE.FogExp2("#040a15", 0.028);
      keyLightRef.current.color.setHex(0xe0f2fe);
      keyLightRef.current.intensity = 1.9;
      holoPointLightRef.current.color.setHex(0x00d4ff);
    } else {
      // Post-Close Night Skyline Audit Mood
      sceneRef.current.background = new THREE.Color("#060510");
      sceneRef.current.fog = new THREE.FogExp2("#060510", 0.034);
      keyLightRef.current.color.setHex(0xa78bfa);
      keyLightRef.current.intensity = 1.4;
      holoPointLightRef.current.color.setHex(0x8b5cf6);
    }
  }, [phase]);

  // Update 3D Commodity Pillar Colors, Target Heights, and Floating Price Sprites when feeds/selection change
  useEffect(() => {
    COMMODITY_ORDER.forEach((code) => {
      const pObj = pillarRefs.current[code];
      if (!pObj) return;
      const f = feeds[code];
      const isUp = f.changePct >= 0;
      const isSelected = selectedAsset === code;

      pObj.targetHeight = Math.max(
        0.55,
        Math.min(2.55, 1.05 + Math.abs(f.changePct) * 0.2)
      );

      pObj.mat.color.setHex(
        isSelected ? 0xffb703 : isUp ? 0x00e676 : 0xff4766
      );
      pObj.mat.emissive.setHex(
        isSelected ? 0x995c00 : isUp ? 0x006b35 : 0x7a1628
      );

      pObj.mesh.userData.hoverText = `📊 คลิกเปิดกราฟ & กลยุทธ์ ${code} ($${f.spotPrice.toFixed(
        2
      )} | ${isUp ? "+" : ""}${f.changePct.toFixed(2)}%)`;
      pObj.labelSprite.userData.hoverText = pObj.mesh.userData.hoverText;

      const oldMap = pObj.labelSprite.material.map;
      const nextTex = createLabelCanvasTexture(
        `${code} $${f.spotPrice.toFixed(0)}`,
        `${isUp ? "▲+" : "▼"}${f.changePct.toFixed(1)}% • IV ${(
          f.impliedVol * 100
        ).toFixed(0)}%`,
        isSelected ? "#FF9900" : isUp ? "#00E676" : "#FF4766",
        isUp ? "#6EE7B7" : "#FDA4AF",
        isSelected
      );
      pObj.labelSprite.material.map = nextTex;
      pObj.labelSprite.material.needsUpdate = true;
      if (oldMap) oldMap.dispose();
    });
  }, [feeds, selectedAsset]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mountRef} className="w-full h-full" />

      {/* Floating 3D Raycast Hover Tooltip */}
      {hoverLabel && (
        <div
          className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-full border-2 text-sm font-bold shadow-2xl backdrop-blur-md"
          style={{
            backgroundColor: "var(--bbg-panel)",
            borderColor: "var(--bbg-accent)",
            color: "var(--bbg-text)",
          }}
        >
          {hoverLabel}
        </div>
      )}
    </div>
  );
}
