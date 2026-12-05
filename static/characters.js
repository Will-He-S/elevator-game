import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const CHARACTER_LIST = [
  { id: 'spiderman', name: '蜘蛛人', icon: '🕷️', color: '#dc2626' },
  { id: 'pikachu', name: '皮卡丘', icon: '⚡', color: '#eab308' },
  { id: 'peppa', name: '佩佩豬', icon: '🐷', color: '#f472b6' },
  { id: 'babyshark', name: 'Baby Shark', icon: '🦈', color: '#0284c7' },
  { id: 'anpanman', name: '麵包超人', icon: '🍞', color: '#ea580c' },
  { id: 'baikinman', name: '細菌人', icon: '🦠', color: '#6d28d9' },
  { id: 'kokinchan', name: '小精靈', icon: '💧', color: '#0ea5e9' },
  { id: 'dokinchan', name: '小病毒', icon: '😈', color: '#f97316' },
  { id: 'snorlax', name: '卡比獸', icon: '😴', color: '#1e4d6b' }
];

const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

function makeCanvasTex(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeArm(x, y, radius, length, armMat, handMat, outAngle = 0.16) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  pivot.rotation.z = x < 0 ? -outAngle : outAngle;

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.1, 16, 16), armMat);
  pivot.add(shoulder);

  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 10, 16), armMat);
  limb.position.y = -length / 2 - radius * 0.35;
  limb.castShadow = true;
  pivot.add(limb);

  if (handMat) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.35, 16, 16), handMat);
    hand.position.y = -length - radius * 0.85;
    hand.castShadow = true;
    pivot.add(hand);
  }
  return pivot;
}

function makeLeg(x, y, radius, length, legMat, footMat, footScale = [1.15, 0.7, 1.55], bootHeight = 0) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);

  const limb = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 10, 16), legMat);
  limb.position.y = -length / 2 - radius * 0.35;
  limb.castShadow = true;
  pivot.add(limb);

  if (footMat) {
    if (bootHeight > 0) {
      const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.15, radius * 1.25, bootHeight, 16), footMat);
      bootShaft.position.y = -length - radius * 0.35 + bootHeight * 0.35;
      pivot.add(bootShaft);
    }
    const foot = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.35, 16, 16), footMat);
    foot.scale.set(footScale[0], footScale[1], footScale[2]);
    foot.position.set(0, -length - radius * 0.8, -radius * 0.5);
    foot.castShadow = true;
    pivot.add(foot);
  }
  return pivot;
}

function makeCurvedTail(matColor, tipColor, startY = 0.42, startZ = 0.14) {
  const tailGroup = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, startY, startZ),
    new THREE.Vector3(0.06, startY - 0.04, startZ + 0.12),
    new THREE.Vector3(0.14, startY - 0.12, startZ + 0.22),
    new THREE.Vector3(0.20, startY - 0.20, startZ + 0.26)
  ]);
  const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.02, 10, false);
  const tube = new THREE.Mesh(tubeGeo, matColor);
  tailGroup.add(tube);

  if (tipColor) {
    const endPos = curve.getPoint(1);
    const tangent = curve.getTangent(1);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 4), tipColor);
    tip.position.copy(endPos);
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    tailGroup.add(tip);
  }
  return tailGroup;
}

function buildFallbackCharacter(charId) {
  const group = new THREE.Group();
  const animParts = {
    leftArm: null, rightArm: null, leftLeg: null, rightLeg: null,
    tail: null, cape: null, swimBody: null, antennas: []
  };
  const mat = (color, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });

  if (charId === 'spiderman') {
    const blue = mat(0x1d4ed8);
    const red = mat(0xdc2626);

    const webSuitTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    });
    const webRedMat = new THREE.MeshStandardMaterial({ map: webSuitTex, roughness: 0.48 });

    const maskTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2 + Math.cos(ang) * 180, h / 2 + Math.sin(ang) * 180); ctx.stroke();
      }
      [40, 80, 120].forEach(r => { ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); });
      const drawEye = (flip) => {
        ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(flip, 1);
        ctx.fillStyle = '#111827';
        ctx.beginPath(); ctx.moveTo(22, -10); ctx.quadraticCurveTo(75, -55, 95, -20);
        ctx.quadraticCurveTo(60, 22, 22, -10); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(28, -11); ctx.quadraticCurveTo(72, -46, 86, -20);
        ctx.quadraticCurveTo(56, 14, 28, -11); ctx.fill();
        ctx.restore();
      };
      drawEye(1); drawEye(-1);
    });

    const backSpiderTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.ellipse(w / 2, h / 2 + 12, 24, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w / 2, h / 2 - 26, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 8;
      [-1, 1].forEach(dir => {
        [[-35, -55], [-55, -25], [-55, 15], [-40, 55]].forEach(([dx, dy], idx) => {
          ctx.beginPath(); ctx.moveTo(w / 2 + dir * 14, h / 2 - 10 + idx * 10);
          ctx.lineTo(w / 2 + dir * Math.abs(dx), h / 2 + dy); ctx.stroke();
        });
      });
    });

    const makeHumanLeg = (x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.72, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.24, 10, 16), blue);
      thigh.position.y = -0.16; thigh.castShadow = true;
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 10, 16), webRedMat);
      calf.position.y = -0.46; calf.castShadow = true;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), red);
      foot.scale.set(1.0, 0.65, 1.75); foot.position.set(0, -0.66, -0.05);
      pivot.add(thigh, calf, foot);
      return pivot;
    };
    const leftLeg = makeHumanLeg(-0.12);
    const rightLeg = makeHumanLeg(0.12);

    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 20), blue);
    pelvis.scale.set(1.05, 0.7, 0.75); pelvis.position.y = 0.74;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.165, 0.44, 24), webRedMat);
    chest.scale.set(1.05, 1, 0.68); chest.position.y = 1.00; chest.castShadow = true;

    const backBadge = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshStandardMaterial({ map: backSpiderTex }));
    backBadge.position.set(0, 1.02, 0.148);
    const frontBadge = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), new THREE.MeshStandardMaterial({ map: backSpiderTex }));
    frontBadge.position.set(0, 1.04, -0.148); frontBadge.rotation.y = Math.PI;

    const makeHumanArm = (x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 1.18, 0);
      pivot.rotation.z = x < 0 ? -0.16 : 0.16;
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), webRedMat);
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 8, 14), webRedMat);
      upperArm.position.y = -0.12; upperArm.castShadow = true;
      const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 8, 14), blue);
      foreArm.position.set(0, -0.34, -0.04); foreArm.rotation.x = -0.32;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), webRedMat);
      fist.position.set(0, -0.46, -0.09);
      pivot.add(shoulder, upperArm, foreArm, fist);
      return pivot;
    };
    const leftArm = makeHumanArm(-0.26);
    const rightArm = makeHumanArm(0.26);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 16), webRedMat);
    neck.position.y = 1.26;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 28), webRedMat);
    head.scale.set(0.92, 1.12, 1.0); head.position.y = 1.44; head.castShadow = true;
    const faceFront = new THREE.Mesh(new THREE.CircleGeometry(0.155, 24), new THREE.MeshStandardMaterial({ map: maskTex }));
    faceFront.position.set(0, 1.44, -0.145); faceFront.rotation.y = Math.PI;

    group.add(leftLeg, rightLeg, pelvis, chest, backBadge, frontBadge, leftArm, rightArm, neck, head, faceFront);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm;

  } else if (charId === 'pikachu') {
    const yellow = mat(0xfacc15);
    const black = mat(0x111827);
    const brown = mat(0x78350f);

    const pikaFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
      [-48, 48].forEach(dx => {
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 - 15, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w / 2 + dx - 6, h / 2 - 22, 8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(w / 2, h / 2 + 8, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(w / 2 - 14, h / 2 + 24, 14, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(w / 2 + 14, h / 2 + 24, 14, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(w / 2 - 76, h / 2 + 20, 24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w / 2 + 76, h / 2 + 20, 24, 0, Math.PI * 2); ctx.fill();
    });

    const leftLeg = makeLeg(-0.14, 0.13, 0.06, 0.03, yellow, yellow, [1.0, 0.55, 2.0]);
    const rightLeg = makeLeg(0.14, 0.13, 0.06, 0.03, yellow, yellow, [1.0, 0.55, 2.0]);

    const lowerBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 28), yellow);
    lowerBody.scale.set(1.02, 0.95, 0.92); lowerBody.position.y = 0.40; lowerBody.castShadow = true;
    const upperBody = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 24), yellow);
    upperBody.scale.set(0.98, 1.0, 0.88); upperBody.position.y = 0.65;

    const stripe1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.22, 6, 10), brown);
    stripe1.rotation.z = Math.PI / 2; stripe1.position.set(0, 0.62, 0.24);
    const stripe2 = stripe1.clone(); stripe2.position.set(0, 0.44, 0.27);

    const makePikaArm = (x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.68, -0.02);
      pivot.rotation.z = x < 0 ? -0.45 : 0.45;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.16, 10, 16), yellow);
      arm.scale.set(0.9, 1.15, 0.85); arm.position.y = -0.10;
      pivot.add(arm);
      return pivot;
    };
    const leftArm = makePikaArm(-0.24);
    const rightArm = makePikaArm(0.24);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 28, 28), yellow);
    head.scale.set(1.05, 0.98, 0.95); head.position.y = 0.96; head.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.23, 24), new THREE.MeshStandardMaterial({ map: pikaFaceTex }));
    face.position.set(0, 0.96, -0.24); face.rotation.y = Math.PI;

    const makePikaEar = (x, rz) => {
      const ear = new THREE.Group();
      ear.position.set(x, 1.14, 0);
      ear.rotation.z = rz;
      const earBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.26, 10, 16), yellow);
      earBase.position.y = 0.16;
      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.15, 16), black);
      earTip.position.y = 0.34;
      ear.add(earBase, earTip);
      return ear;
    };
    const earL = makePikaEar(-0.18, 0.48);
    const earR = makePikaEar(0.18, -0.48);

    const tail = new THREE.Group();
    tail.position.set(-0.04, 0.32, 0.27);
    tail.rotation.z = 0.45; tail.rotation.y = 0.2;
    const brownShape = new THREE.Shape();
    brownShape.moveTo(0, 0); brownShape.lineTo(0.08, 0); brownShape.lineTo(0.08, 0.14); brownShape.lineTo(0, 0.14);
    const brownMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(brownShape, { depth: 0.035, bevelEnabled: false }), brown);
    const yellowTailShape = new THREE.Shape();
    yellowTailShape.moveTo(0.02, 0.12); yellowTailShape.lineTo(0.12, 0.12);
    yellowTailShape.lineTo(0.18, 0.26); yellowTailShape.lineTo(0.08, 0.26);
    yellowTailShape.lineTo(0.24, 0.48); yellowTailShape.lineTo(0.42, 0.42);
    yellowTailShape.lineTo(0.28, 0.68); yellowTailShape.lineTo(-0.04, 0.44);
    yellowTailShape.lineTo(0.08, 0.38); yellowTailShape.lineTo(-0.02, 0.24);
    yellowTailShape.closePath();
    const yellowTailMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(yellowTailShape, { depth: 0.035, bevelEnabled: false }), yellow);
    tail.add(brownMesh, yellowTailMesh);

    group.add(leftLeg, rightLeg, lowerBody, upperBody, stripe1, stripe2, leftArm, rightArm, head, face, earL, earR, tail);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm; animParts.tail = tail;

  } else if (charId === 'peppa') {
    const pink = mat(0xf9a8d4);
    const darkPink = mat(0xec4899);
    const dressRed = mat(0xef4444);
    const black = mat(0x111827);
    const white = mat(0xffffff);

    const leftLeg = makeLeg(-0.12, 0.38, 0.04, 0.28, pink, black, [1.2, 0.7, 1.8]);
    const rightLeg = makeLeg(0.12, 0.38, 0.04, 0.28, pink, black, [1.2, 0.7, 1.8]);

    const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.33, 0.56, 24), dressRed);
    dress.position.y = 0.64; dress.castShadow = true;
    const dressTop = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 20), dressRed);
    dressTop.position.y = 0.88;

    const makePeppaArm = (x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.84, 0);
      pivot.rotation.z = x < 0 ? -0.95 : 0.95;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.26, 8, 12), pink);
      arm.position.y = -0.14; pivot.add(arm);
      [-0.25, 0, 0.25].forEach(ang => {
        const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.07, 6, 8), pink);
        finger.position.set(Math.sin(ang) * 0.03, -0.30, 0); finger.rotation.z = ang;
        pivot.add(finger);
      });
      return pivot;
    };
    const leftArm = makePeppaArm(-0.20);
    const rightArm = makePeppaArm(0.20);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 28), pink);
    head.position.y = 1.15; head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 10, 16), pink);
    snout.rotation.x = Math.PI / 2; snout.position.set(0, 1.16, -0.26);
    const snoutTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), darkPink);
    snoutTip.scale.set(1, 1, 0.4); snoutTip.position.set(0, 1.16, -0.35);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), white);
    eyeL.position.set(-0.1, 1.26, -0.2);
    const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), black);
    pupilL.position.set(0, 0, -0.04); eyeL.add(pupilL);
    const eyeR = eyeL.clone(); eyeR.position.set(0.1, 1.26, -0.2);

    const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), darkPink);
    cheekL.scale.set(1, 1, 0.3); cheekL.position.set(-0.18, 1.11, -0.18);
    const cheekR = cheekL.clone(); cheekR.position.set(0.18, 1.11, -0.18);

    const earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 8, 12), pink);
    earL.position.set(-0.12, 1.41, 0.02);
    const earR = earL.clone(); earR.position.set(0.12, 1.41, 0.02);

    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 10, 18), darkPink);
    tail.position.set(0, 0.48, 0.32);

    group.add(leftLeg, rightLeg, dress, dressTop, leftArm, rightArm, head, snout, snoutTip, eyeL, eyeR, cheekL, cheekR, earL, earR, tail);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm; animParts.tail = tail;

  } else if (charId === 'babyshark') {
    // 🦈 Baby Shark：顯眼頭頂背鰭 + 寬扁胸鰭 + 魚尾鰭，走路時整隻游泳晃動
    const sharkYellow = mat(0xfacc15);
    const sharkFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w / 2, h + 10, 120, Math.PI, 0); ctx.fill();
      [-55, 55].forEach(dx => {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 - 30, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 - 30, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w / 2 + dx - 5, h / 2 - 36, 5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 25, 48, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = -30; i <= 30; i += 20) {
        ctx.beginPath(); ctx.moveTo(w / 2 + i - 8, h / 2 + 25); ctx.lineTo(w / 2 + i, h / 2 + 40);
        ctx.lineTo(w / 2 + i + 8, h / 2 + 25); ctx.fill();
      }
    });

    const swimBody = new THREE.Group();

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 32), sharkYellow);
    head.scale.set(1.05, 0.96, 0.95); head.position.y = 0.92; head.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.30, 24), new THREE.MeshStandardMaterial({ map: sharkFaceTex }));
    face.position.set(0, 0.90, -0.32); face.rotation.y = Math.PI;

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.09, 0.56, 24), sharkYellow);
    torso.position.y = 0.50; torso.castShadow = true;

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), mat(0xffffff));
    belly.scale.set(0.85, 1.35, 0.55); belly.position.set(0, 0.58, -0.15);

    // 顯眼的頭頂背鰭 (從正面和背面都清楚可見)
    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 16), sharkYellow);
    dorsalFin.scale.set(0.45, 1, 1.35);
    dorsalFin.position.set(0, 1.36, 0.04);
    dorsalFin.rotation.x = -0.22;

    const makeSharkFin = (x) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.66, 0);
      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0.08);
      finShape.quadraticCurveTo(x < 0 ? -0.26 : 0.26, 0.02, x < 0 ? -0.30 : 0.30, -0.14);
      finShape.quadraticCurveTo(x < 0 ? -0.14 : 0.14, -0.18, 0, -0.06);
      finShape.closePath();
      const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 });
      const finMesh = new THREE.Mesh(finGeo, sharkYellow);
      finMesh.position.z = -0.025; finMesh.castShadow = true;
      pivot.add(finMesh);
      return pivot;
    };
    const leftArm = makeSharkFin(-0.22);
    const rightArm = makeSharkFin(0.22);

    const tail = new THREE.Group();
    tail.position.set(0, 0.20, 0.04);
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0.04);
    tailShape.quadraticCurveTo(-0.22, -0.02, -0.26, -0.18);
    tailShape.quadraticCurveTo(-0.08, -0.14, 0, -0.04);
    tailShape.quadraticCurveTo(0.08, -0.14, 0.26, -0.18);
    tailShape.quadraticCurveTo(0.22, -0.02, 0, 0.04);
    const tailMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(tailShape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018 }),
      sharkYellow
    );
    tailMesh.position.z = -0.025; tailMesh.castShadow = true;
    tail.add(tailMesh);

    swimBody.add(head, face, torso, belly, dorsalFin, leftArm, rightArm, tail);
    group.add(swimBody);
    animParts.leftArm = leftArm; animParts.rightArm = rightArm;
    animParts.tail = tail; animParts.swimBody = swimBody;

  } else if (charId === 'anpanman') {
    const breadSkin = mat(0xf6c992);
    const redSuit = mat(0xdc2626);
    const yellow = mat(0xfacc15);

    const anpanFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f6c992'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 6;
      [-42, 42].forEach(dx => {
        ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 - 36, 22, Math.PI + 0.3, -0.3); ctx.stroke();
        ctx.fillStyle = '#111827';
        ctx.beginPath(); ctx.ellipse(w / 2 + dx, h / 2 - 22, 10, 15, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 8, 28, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w / 2 - 58, h / 2 + 16, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w / 2 + 58, h / 2 + 16, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      [0, -58, 58].forEach(dx => ctx.fillRect(w / 2 + dx - 10, h / 2 - 2, 10, 10));
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 32, 34, 0.25, Math.PI - 0.25); ctx.stroke();
    });

    const leftLeg = makeLeg(-0.13, 0.44, 0.08, 0.26, redSuit, yellow, [1.2, 0.7, 1.6]);
    const rightLeg = makeLeg(0.13, 0.44, 0.08, 0.26, redSuit, yellow, [1.2, 0.7, 1.6]);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.28, 12, 24), redSuit);
    torso.position.y = 0.76; torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.07, 24), yellow);
    belt.position.y = 0.60;
    const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), yellow);
    emblem.position.set(0, 0.84, -0.225); emblem.rotation.y = Math.PI;

    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.01, 0.20);
    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.18, 0); capeShape.lineTo(0.18, 0);
    capeShape.lineTo(0.32, -0.64); capeShape.quadraticCurveTo(0, -0.70, -0.32, -0.64);
    capeShape.closePath();
    const capeMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(capeShape),
      new THREE.MeshStandardMaterial({ color: 0x78350f, side: THREE.DoubleSide, roughness: 0.8 })
    );
    capeMesh.castShadow = true;
    capePivot.add(capeMesh);
    capePivot.rotation.x = -0.20;

    const leftArm = makeArm(-0.22, 0.92, 0.068, 0.26, redSuit, yellow, 0.20);
    const rightArm = makeArm(0.22, 0.92, 0.068, 0.26, redSuit, yellow, 0.20);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 28), breadSkin);
    head.position.y = 1.30; head.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), new THREE.MeshStandardMaterial({ map: anpanFaceTex }));
    face.position.set(0, 1.30, -0.26); face.rotation.y = Math.PI;

    group.add(leftLeg, rightLeg, torso, belt, emblem, capePivot, leftArm, rightArm, head, face);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm; animParts.cape = capePivot;

  } else if (charId === 'baikinman') {
    const darkPurple = mat(0x2e1065);
    const purple = mat(0x7e22ce);
    const white = mat(0xffffff);

    const baikinFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#2e1065'; ctx.fillRect(0, 0, w, h);
      [-45, 45].forEach(dx => {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(w / 2 + dx, h / 2 - 28, 22, 28, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(w / 2 + dx, h / 2 - 22, 9, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.arc(w / 2, h / 2 + 5, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 25, 62, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 4;
      for (let x = -40; x <= 40; x += 20) {
        ctx.beginPath(); ctx.moveTo(w / 2 + x, h / 2 + 25); ctx.lineTo(w / 2 + x, h / 2 + 80); ctx.stroke();
      }
    });

    const leftLeg = makeLeg(-0.10, 0.25, 0.065, 0.14, darkPurple, purple, [1.2, 0.7, 1.6]);
    const rightLeg = makeLeg(0.10, 0.25, 0.065, 0.14, darkPurple, purple, [1.2, 0.7, 1.6]);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.22, 12, 24), darkPurple);
    torso.position.y = 0.50; torso.castShadow = true;

    const leftArm = makeArm(-0.18, 0.64, 0.058, 0.18, darkPurple, white, 0.22);
    const rightArm = makeArm(0.18, 0.64, 0.058, 0.18, darkPurple, white, 0.22);

    const wingMat = new THREE.MeshStandardMaterial({ color: 0xa855f7, transparent: true, opacity: 0.75, roughness: 0.3 });
    const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), wingMat);
    wingL.scale.set(1.3, 0.85, 0.18); wingL.position.set(-0.13, 0.58, 0.18); wingL.rotation.z = 0.35;
    const wingR = wingL.clone(); wingR.position.set(0.13, 0.58, 0.18); wingR.rotation.z = -0.35;

    const tail = makeCurvedTail(darkPurple, null, 0.36, 0.14);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 32), darkPurple);
    head.position.y = 1.02; head.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshStandardMaterial({ map: baikinFaceTex }));
    face.position.set(0, 1.02, -0.27); face.rotation.y = Math.PI;

    const antL = new THREE.Group();
    antL.position.set(-0.16, 1.32, 0); antL.rotation.z = 0.38;
    const antLStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.22, 6, 10), darkPurple);
    const antLTip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), purple);
    antLTip.position.y = 0.14; antL.add(antLStem, antLTip);
    const antR = antL.clone(); antR.position.set(0.16, 1.32, 0); antR.rotation.z = -0.38;

    group.add(leftLeg, rightLeg, torso, leftArm, rightArm, wingL, wingR, tail, head, face, antL, antR);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm;
    animParts.tail = tail; animParts.antennas = [antL, antR];

  } else if (charId === 'kokinchan' || charId === 'dokinchan') {
    // 💧 小精靈 / 😈 小病毒：天線比例一致且會隨著走路晃動
    const isKokin = (charId === 'kokinchan');
    const mainColor = isKokin ? mat(0x38bdf8) : mat(0xf97316);
    const bootColor = isKokin ? mat(0x0284c7) : mat(0xec4899);
    const white = mat(0xffffff);
    const tipColor = isKokin ? mat(0x0284c7) : mat(0xef4444);

    const faceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = isKokin ? '#38bdf8' : '#f97316';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - 18);
      ctx.bezierCurveTo(w / 2 - 45, h / 2 - 90, w / 2 - 115, h / 2 - 30, w / 2 - 85, h / 2 + 25);
      ctx.bezierCurveTo(w / 2 - 105, h / 2 + 90, w / 2 + 105, h / 2 + 90, w / 2 + 85, h / 2 + 25);
      ctx.bezierCurveTo(w / 2 + 115, h / 2 - 30, w / 2 + 45, h / 2 - 90, w / 2, h / 2 - 18);
      ctx.fill();

      [-42, 42].forEach(dx => {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(w / 2 + dx, h / 2 - 15, 22, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isKokin ? '#0284c7' : '#059669';
        ctx.beginPath(); ctx.ellipse(w / 2 + dx - (dx > 0 ? 5 : -5), h / 2 - 12, 12, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(w / 2 + dx - 4, h / 2 - 20, 5, 0, Math.PI * 2); ctx.fill();
      });

      ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 14, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(w / 2 - 68, h / 2 + 30, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w / 2 + 68, h / 2 + 30, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(w / 2, h / 2 + 26, 26, 0.25, Math.PI - 0.25); ctx.stroke();
    });

    const leftLeg = makeLeg(-0.10, 0.25, 0.065, 0.14, mainColor, bootColor, [1.2, 0.65, 1.55], 0.12);
    const rightLeg = makeLeg(0.10, 0.25, 0.065, 0.14, mainColor, bootColor, [1.2, 0.65, 1.55], 0.12);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.22, 12, 24), mainColor);
    torso.position.y = 0.50; torso.castShadow = true;

    const leftArm = makeArm(-0.18, 0.64, 0.058, 0.17, mainColor, white, 0.22);
    const rightArm = makeArm(0.18, 0.64, 0.058, 0.17, mainColor, white, 0.22);

    const tail = makeCurvedTail(mainColor, tipColor, 0.36, 0.14);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 32, 32), mainColor);
    head.position.y = 1.00; head.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.25, 24), new THREE.MeshStandardMaterial({ map: faceTex }));
    face.position.set(0, 0.99, -0.26); face.rotation.y = Math.PI;

    // 比例對齊小病毒的斜角天線 (樞紐設在頭頂，走路時跟著晃動)
    const antenna = new THREE.Group();
    antenna.position.set(0.05, 1.28, 0);
    antenna.rotation.z = -0.50;
    const antStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.22, 8, 12), mainColor);
    antStem.position.y = 0.10;
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), tipColor);
    if (isKokin) antTip.scale.set(1, 1.25, 1);
    antTip.position.y = 0.24;
    antenna.add(antStem, antTip);

    group.add(leftLeg, rightLeg, torso, leftArm, rightArm, tail, head, face, antenna);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm;
    animParts.tail = tail; animParts.antennas = [antenna];

  } else {
    // 😴 卡比獸 (Snorlax)
    const teal = mat(0x1e4d6b);
    const cream = mat(0xfef3c7);
    const white = mat(0xffffff);

    const snorlaxFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 8;
      [-48, 48].forEach(dx => {
        ctx.beginPath(); ctx.moveTo(w / 2 + dx - 24, h / 2 - 20);
        ctx.lineTo(w / 2 + dx + 24, h / 2 - 20); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(w / 2 - 50, h / 2 + 24);
      ctx.lineTo(w / 2 + 50, h / 2 + 24); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      [-28, 28].forEach(dx => {
        ctx.beginPath(); ctx.moveTo(w / 2 + dx - 8, h / 2 + 24);
        ctx.lineTo(w / 2 + dx, h / 2 + 8); ctx.lineTo(w / 2 + dx + 8, h / 2 + 24); ctx.fill();
      });
    });

    const leftLeg = makeLeg(-0.28, 0.22, 0.12, 0.06, teal, cream, [1.25, 0.65, 1.5]);
    const rightLeg = makeLeg(0.28, 0.22, 0.12, 0.06, teal, cream, [1.25, 0.65, 1.5]);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 32), teal);
    body.scale.set(1.05, 1.15, 0.92); body.position.y = 0.70; body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 28), cream);
    belly.scale.set(1, 1.05, 0.55); belly.position.set(0, 0.66, -0.28);

    const makeSnorlaxArm = (x) => {
      const pivot = makeArm(x, 0.92, 0.13, 0.22, teal, teal, 0.35);
      [-0.06, 0, 0.06].forEach(dz => {
        const claw = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), white);
        claw.scale.set(1, 1.4, 1); claw.position.set(0, -0.40, dz - 0.04);
        pivot.add(claw);
      });
      return pivot;
    };
    const leftArm = makeSnorlaxArm(-0.46);
    const rightArm = makeSnorlaxArm(0.46);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 28), teal);
    head.position.y = 1.40; head.castShadow = true;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.30, 24), new THREE.MeshStandardMaterial({ map: snorlaxFaceTex }));
    face.position.set(0, 1.40, -0.31); face.rotation.y = Math.PI;

    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), teal);
    earL.scale.set(0.9, 1.45, 0.7); earL.position.set(-0.22, 1.70, 0); earL.rotation.z = 0.35;
    const earR = earL.clone(); earR.position.set(0.22, 1.70, 0); earR.rotation.z = -0.35;

    group.add(leftLeg, rightLeg, body, belly, leftArm, rightArm, head, face, earL, earR);
    animParts.leftLeg = leftLeg; animParts.rightLeg = rightLeg;
    animParts.leftArm = leftArm; animParts.rightArm = rightArm;
  }

  group.userData.animParts = animParts;
  return group;
}

function buildPngStandee(frontTex, backTex) {
  const standee = new THREE.Group();
  const img = frontTex.image;
  const h = 1.55;
  const w = h * (img.width / Math.max(img.height, 1));
  const frontMat = new THREE.MeshBasicMaterial({ map: frontTex, transparent: true, alphaTest: 0.1 });
  const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), frontMat);
  frontPlane.position.set(0, h / 2, -0.005); frontPlane.rotation.y = Math.PI;
  const backMat = new THREE.MeshBasicMaterial({ map: backTex || frontTex, transparent: true, alphaTest: 0.1 });
  const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), backMat);
  backPlane.position.set(0, h / 2, 0.005);
  standee.add(frontPlane, backPlane);
  return standee;
}

export function createCharacterMesh(charId) {
  const container = new THREE.Group();
  let fallback = buildFallbackCharacter(charId);
  container.add(fallback);
  container.userData.animParts = fallback.userData.animParts;

  const glbUrl = `./models/${charId}.glb`;
  fetch(glbUrl, { method: 'HEAD', cache: 'no-store' })
    .then((res) => {
      if (res.ok) {
        gltfLoader.load(glbUrl, (gltf) => {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3(); box.getSize(size);
          model.scale.setScalar(1.55 / Math.max(size.y, 0.01));
          const scaledBox = new THREE.Box3().setFromObject(model);
          model.position.y = -scaledBox.min.y;
          model.rotation.y = Math.PI;
          model.traverse((node) => { if (node.isMesh) node.castShadow = true; });
          container.remove(fallback); container.add(model);
          container.userData.animParts = {}; container.userData.glbModel = model;
        });
        return;
      }
      const pngUrl = `./models/${charId}.png`;
      fetch(pngUrl, { method: 'HEAD', cache: 'no-store' }).then((pngRes) => {
        if (!pngRes.ok) return;
        texLoader.load(pngUrl, (frontTex) => {
          frontTex.colorSpace = THREE.SRGBColorSpace;
          const standee = buildPngStandee(frontTex, null);
          container.remove(fallback); container.add(standee);
          container.userData.animParts = {}; container.userData.standee = standee;
        });
      });
    })
    .catch(() => {});

  return container;
}

export function animateCharacter(charGroup, isMoving, time) {
  if (!charGroup) return;
  const customObj = charGroup.userData.glbModel || charGroup.userData.standee;
  if (customObj) {
    customObj.position.y = isMoving ? Math.abs(Math.sin(time * 10)) * 0.08 : 0;
    return;
  }

  const parts = charGroup.userData.animParts;
  if (!parts) return;

  if (isMoving) {
    const swing = Math.sin(time * 10) * 0.45;
    if (parts.leftLeg) parts.leftLeg.rotation.x = swing;
    if (parts.rightLeg) parts.rightLeg.rotation.x = -swing;
    if (parts.leftArm) {
      if (parts.swimBody) parts.leftArm.rotation.z = Math.sin(time * 12) * 0.25;
      else parts.leftArm.rotation.x = -swing * 0.8;
    }
    if (parts.rightArm) {
      if (parts.swimBody) parts.rightArm.rotation.z = -Math.sin(time * 12) * 0.25;
      else parts.rightArm.rotation.x = swing * 0.8;
    }
    if (parts.tail) parts.tail.rotation.y = Math.sin(time * 12) * 0.28;
    if (parts.cape) parts.cape.rotation.x = -0.60 - Math.sin(time * 14) * 0.16;
    if (parts.antennas && parts.antennas.length) {
      parts.antennas.forEach(ant => { ant.rotation.x = Math.sin(time * 11) * 0.16; });
    }
    if (parts.swimBody) {
      parts.swimBody.position.y = Math.abs(Math.sin(time * 8)) * 0.08;
      parts.swimBody.rotation.z = Math.sin(time * 8) * 0.07;
    }
  } else {
    if (parts.leftLeg) parts.leftLeg.rotation.x *= 0.8;
    if (parts.rightLeg) parts.rightLeg.rotation.x *= 0.8;
    if (parts.leftArm) {
      if (parts.swimBody) parts.leftArm.rotation.z *= 0.8;
      else parts.leftArm.rotation.x *= 0.8;
    }
    if (parts.rightArm) {
      if (parts.swimBody) parts.rightArm.rotation.z *= 0.8;
      else parts.rightArm.rotation.x *= 0.8;
    }
    if (parts.tail) parts.tail.rotation.y = Math.sin(time * 3) * 0.08;
    if (parts.cape) parts.cape.rotation.x += (-0.20 - parts.cape.rotation.x) * 0.12;
    if (parts.antennas && parts.antennas.length) {
      parts.antennas.forEach(ant => { ant.rotation.x *= 0.85; });
    }
    if (parts.swimBody) {
      parts.swimBody.position.y *= 0.8;
      parts.swimBody.rotation.z *= 0.8;
    }
  }
}