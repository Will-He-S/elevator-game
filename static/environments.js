import * as THREE from 'three';

// 共用低面數材質（地板貼合材質皆開啟 polygonOffset 防止閃爍）
const MAT = {
  wallLight: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }),
  wallWarm: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
  wallDark: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
  wallHospital: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }),
  ceilingLight: new THREE.MeshBasicMaterial({ color: 0xfffbeb }),
  wood: new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }),
  woodLight: new THREE.MeshStandardMaterial({
    color: 0xd97706, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }),
  metal: new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0xbae6fd, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.35
  }),
  carpetRed: new THREE.MeshStandardMaterial({
    color: 0x991b1b, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }),
  carpetBlue: new THREE.MeshStandardMaterial({
    color: 0x1e3a8a, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),
  green: new THREE.MeshStandardMaterial({
    color: 0x16a34a, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }),
  pot: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
  white: new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }),
  blueChair: new THREE.MeshStandardMaterial({
    color: 0x2563eb, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }),
  sofa: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
  cardboard: new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }),
  redAlert: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
  exitGreen: new THREE.MeshBasicMaterial({ color: 0x22c55e })
};

const CAR_COLORS = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xe2e8f0, 0x6366f1];

function makeSignTexture(text, bg = '#0f172a', fg = '#ffffff', fontSize = 56) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = fg;
  ctx.font = `bold ${fontSize}px "Microsoft JhengHei", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 64);
  return new THREE.CanvasTexture(c);
}

const EXIT_TEX = makeSignTexture('EXIT 安全出口', '#15803d', '#ffffff', 36);

function addPlant(group, x, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.45, 10), MAT.pot);
  pot.position.y = 0.225;
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), MAT.green);
  bush.position.y = 0.75;
  g.add(pot, bush);
  group.add(g);
}

function addBench(group, x, z, rotY = 0, seatMat = MAT.woodLight) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.55), seatMat);
  seat.position.y = 0.45;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.08), seatMat);
  back.position.set(0, 0.72, -0.23);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.5), MAT.darkMetal);
  legL.position.set(-0.75, 0.225, 0);
  const legR = legL.clone();
  legR.position.x = 0.75;
  g.add(seat, back, legL, legR);
  group.add(g);
}

function addDesk(group, x, z, width = 2.8, title = '服務台', bg = '#1e293b', rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 1.05, 0.8), MAT.wood);
  body.position.y = 0.525;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.08, 0.9), MAT.white);
  top.position.y = 1.09;
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.4),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(title, bg, '#fef08a', 44) })
  );
  signMesh.position.set(0, 0.65, 0.43);
  g.add(body, top, signMesh);
  group.add(g);
}

function addVendingMachine(group, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.8), MAT.blueChair);
  body.position.y = 1.0;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.1), MAT.ceilingLight);
  front.position.set(0, 1.25, 0.43);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.05), MAT.darkMetal);
  slot.position.set(0, 0.35, 0.43);
  g.add(body, front, slot);
  group.add(g);
}

function addParkedCar(group, x, z, rotY, colorHex) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const carMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.4, roughness: 0.35 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 3.6), carMat);
  chassis.position.y = 0.45;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.9), MAT.glass);
  cabin.position.set(0, 0.98, -0.1);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.8), carMat);
  roof.position.set(0, 1.27, -0.1);
  g.add(chassis, cabin, roof);

  [[-0.88, 1.1], [0.88, 1.1], [-0.88, -1.1], [0.88, -1.1]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), MAT.darkMetal);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.28, wz);
    g.add(wheel);
  });
  group.add(g);
}

function addCargoRack(group, x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.08), MAT.metal);
    post.position.set(px, 1.4, pz);
    g.add(post);
  });
  [0.8, 1.8, 2.6].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.9), MAT.woodLight);
    shelf.position.y = sy;
    g.add(shelf);
    const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.6), MAT.cardboard);
    box1.position.set(-0.45, sy + 0.31, 0);
    const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.55), MAT.cardboard);
    box2.position.set(0.4, sy + 0.28, 0);
    g.add(box1, box2);
  });
  group.add(g);
}

function addRoomDoor(group, x, z, rotY, labelText, doorMat = MAT.wood) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.08), MAT.darkMetal);
  frame.position.y = 1.175;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.25, 0.12), doorMat);
  door.position.set(0, 1.125, 0.03);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.18),
    new THREE.MeshBasicMaterial({ map: makeSignTexture(labelText, '#1e293b', '#fde68a', 42) })
  );
  plate.position.set(0, 1.75, 0.11);
  g.add(frame, door, plate);
  group.add(g);
}

function addEnclosure(group, floorH, wallMat, isRoof, isLobby) {
  // 左右側牆（從 z = -3.82 到 9.75，避免與電梯前牆及後牆重疊）
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.24, floorH - 0.2, 13.55), wallMat);
  leftW.position.set(-7.88, (floorH - 0.2) / 2, 2.96);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.24, floorH - 0.2, 13.55), wallMat);
  rightW.position.set(7.88, (floorH - 0.2) / 2, 2.96);
  group.add(leftW, rightW);

  if (isRoof) {
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.15, 0.08), MAT.glass);
    railBack.position.set(0, 0.58, 9.8);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.07, 0.12), MAT.metal);
    railTop.position.set(0, 1.16, 9.8);
    group.add(railBack, railTop);
    return;
  }

  // 後牆（寬度 15.5，不與左右側牆重疊）
  if (isLobby) {
    const backL = new THREE.Mesh(new THREE.BoxGeometry(5.25, floorH - 0.2, 0.24), wallMat);
    backL.position.set(-5.125, (floorH - 0.2) / 2, 9.88);
    const backR = new THREE.Mesh(new THREE.BoxGeometry(5.25, floorH - 0.2, 0.24), wallMat);
    backR.position.set(5.125, (floorH - 0.2) / 2, 9.88);
    const backTop = new THREE.Mesh(new THREE.BoxGeometry(5.0, floorH - 3.0, 0.24), wallMat);
    backTop.position.set(0, 2.8 + (floorH - 3.0) / 2, 9.88);
    const glassGate = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.8, 0.06), MAT.glass);
    glassGate.position.set(0, 1.4, 9.88);
    group.add(backL, backR, backTop, glassGate);
  } else {
    const backW = new THREE.Mesh(new THREE.BoxGeometry(15.5, floorH - 0.2, 0.24), wallMat);
    backW.position.set(0, (floorH - 0.2) / 2, 9.88);
    group.add(backW);
  }

  // 天花板降到 floorH - 0.28（與上一層地板底部 y = floorH - 0.20 留出 2cm 安全間距，徹底消除閃爍）
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.1, 13.55), MAT.ceiling);
  ceil.position.set(0, floorH - 0.27, 2.96);
  group.add(ceil);

  [-4, 4].forEach((lx) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 8.5), MAT.ceilingLight);
    lamp.position.set(lx, floorH - 0.36, 3.2);
    group.add(lamp);
  });

  // 安全出口標示（與後牆內側保留 4cm 間距）
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.36), new THREE.MeshBasicMaterial({ map: EXIT_TEX }));
  exitSign.position.set(-6.0, 2.85, 9.71);
  exitSign.rotation.y = Math.PI;
  group.add(exitSign);
}

export function buildFloorEnvironment({ group, label, idx, presetId, floorHeight }) {
  const theme = presetId || 'home';
  const isBasement = label.startsWith('B');
  const isRoof = label === 'R';
  const isLobby = label === '1F' || label === 'L';

  if (isBasement) {
    addEnclosure(group, floorHeight, MAT.concrete, false, false);

    [[-5.2, 2.5], [5.2, 2.5], [-5.2, 6.8], [5.2, 6.8]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, floorHeight - 0.35, 0.65), MAT.concrete);
      col.position.set(px, (floorHeight - 0.35) / 2, pz);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.7), MAT.yellow);
      stripe.position.set(px, 0.9, pz);
      group.add(col, stripe);
    });

    [-6.2, -3.8, 3.8, 6.2].forEach((lx) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 4.2), MAT.white);
      line.position.set(lx, 0.025, 5.2);
      group.add(line);
    });
    addParkedCar(group, -5.0, 5.4, 0, CAR_COLORS[idx % CAR_COLORS.length]);
    addParkedCar(group, 5.0, 5.4, 0, CAR_COLORS[(idx + 2) % CAR_COLORS.length]);

    const zoneSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.6),
      new THREE.MeshBasicMaterial({ map: makeSignTexture(`${label} 停車場`, '#1e293b', '#facc15', 44) })
    );
    zoneSign.position.set(0, 3.1, 9.71);
    zoneSign.rotation.y = Math.PI;
    group.add(zoneSign);
    return;
  }

  if (isRoof) {
    addEnclosure(group, floorHeight, MAT.wallLight, true, false);
    const grassL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 8), MAT.green);
    grassL.position.set(-5.2, 0.03, 4.8);
    const grassR = grassL.clone();
    grassR.position.x = 5.2;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.05, 8.5), MAT.woodLight);
    deck.position.set(0, 0.035, 5.0);
    group.add(grassL, grassR, deck);

    addPlant(group, -6.2, 1.5, 1.3);
    addPlant(group, 6.2, 1.5, 1.3);
    addPlant(group, -6.2, 8.0, 1.4);
    addPlant(group, 6.2, 8.0, 1.4);
    addBench(group, -4.8, 5.0, Math.PI / 2, MAT.white);
    addBench(group, 4.8, 5.0, -Math.PI / 2, MAT.white);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), MAT.metal);
    pole.position.set(5.0, 1.25, 6.5);
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.5, 8), MAT.redAlert);
    umbrella.position.set(5.0, 2.5, 6.5);
    group.add(pole, umbrella);
    return;
  }

  const wallMat = theme === 'hospital'
    ? MAT.wallHospital
    : theme === 'hotel' ? MAT.wallWarm : theme === 'cargo' ? MAT.concrete : MAT.wallLight;

  addEnclosure(group, floorHeight, wallMat, false, isLobby);

  if (isLobby) {
    if (theme === 'hospital') {
      addDesk(group, -4.6, 5.2, 3.0, '✚ 掛號 / 服務台', '#1d4ed8', Math.PI / 4);
      addBench(group, 4.8, 4.5, -Math.PI / 2, MAT.blueChair);
      addBench(group, 4.8, 7.0, -Math.PI / 2, MAT.blueChair);
      addPlant(group, -6.6, 1.2, 1.1);
      const guideLine = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 10), MAT.green);
      guideLine.position.set(0, 0.025, 4.5);
      group.add(guideLine);
    } else if (theme === 'hotel') {
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 12.5), MAT.carpetRed);
      carpet.position.set(0, 0.03, 3.2);
      group.add(carpet);
      addDesk(group, -4.8, 5.5, 3.2, 'CHECK-IN 櫃檯', '#78350f', Math.PI / 5);
      addBench(group, 5.0, 5.0, -Math.PI / 2, MAT.sofa);
      addPlant(group, -6.5, 0.5, 1.3);
      addPlant(group, 6.5, 0.5, 1.3);
    } else if (theme === 'office') {
      addDesk(group, -4.8, 5.2, 3.0, '企業接待櫃檯', '#0f172a', Math.PI / 5);
      [-1.5, 0, 1.5].forEach((gx) => {
        const gate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.1), MAT.metal);
        gate.position.set(gx, 0.475, 7.4);
        group.add(gate);
      });
      addBench(group, 5.2, 5.0, -Math.PI / 2, MAT.sofa);
      addPlant(group, 6.6, 1.0, 1.2);
    } else if (theme === 'mall') {
      addDesk(group, -4.8, 5.0, 2.8, '百貨服務台', '#be185d', Math.PI / 5);
      addVendingMachine(group, 6.6, 4.2, -Math.PI / 2);
      addBench(group, 4.6, 6.8, -Math.PI / 2, MAT.woodLight);
      addPlant(group, -6.6, 1.0, 1.2);
    } else if (theme === 'cargo') {
      addDesk(group, -4.8, 5.2, 2.6, '物流收發處', '#854d0e', Math.PI / 5);
      addCargoRack(group, 5.6, 4.2, -Math.PI / 2);
      addCargoRack(group, 5.6, 7.2, -Math.PI / 2);
    } else {
      addDesk(group, -4.8, 5.2, 2.8, '社區管理室', '#1e293b', Math.PI / 5);
      addBench(group, 5.0, 5.2, -Math.PI / 2, MAT.woodLight);
      addPlant(group, 6.6, 1.0, 1.1);
      addPlant(group, -6.6, 1.0, 1.1);
    }
    return;
  }

  if (theme === 'hospital') {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 11), MAT.blueChair);
    line.position.set(0, 0.025, 4.0);
    group.add(line);
    addDesk(group, -5.2, 5.5, 2.4, `${label} 護理站`, '#0369a1', Math.PI / 2);
    addBench(group, 5.5, 3.8, -Math.PI / 2, MAT.blueChair);
    addBench(group, 5.5, 6.6, -Math.PI / 2, MAT.blueChair);
    addRoomDoor(group, -7.70, 2.0, Math.PI / 2, `${label}-1 診間`, MAT.white);
    addRoomDoor(group, 7.70, 2.0, -Math.PI / 2, `${label}-2 病房`, MAT.white);
  } else if (theme === 'hotel') {
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 12.5), MAT.carpetRed);
    carpet.position.set(0, 0.03, 3.2);
    group.add(carpet);
    addRoomDoor(group, -7.70, 2.0, Math.PI / 2, `${idx}01`, MAT.wood);
    addRoomDoor(group, -7.70, 6.2, Math.PI / 2, `${idx}03`, MAT.wood);
    addRoomDoor(group, 7.70, 2.0, -Math.PI / 2, `${idx}02`, MAT.wood);
    addRoomDoor(group, 7.70, 6.2, -Math.PI / 2, `${idx}04`, MAT.wood);
    addPlant(group, -6.5, 0.2, 1.0);
  } else if (theme === 'office') {
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(12, 0.035, 11), MAT.carpetBlue);
    carpet.position.set(0, 0.025, 4.2);
    group.add(carpet);
    addRoomDoor(group, -7.70, 2.5, Math.PI / 2, `${label} A室`, MAT.glass);
    addRoomDoor(group, 7.70, 2.5, -Math.PI / 2, `${label} B室`, MAT.glass);
    addVendingMachine(group, 6.8, 7.2, -Math.PI / 2);
    addPlant(group, -6.5, 7.5, 1.1);
  } else if (theme === 'mall') {
    const showcaseL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 5.5), MAT.glass);
    showcaseL.position.set(-6.8, 1.1, 4.8);
    const showcaseR = showcaseL.clone();
    showcaseR.position.x = 6.8;
    group.add(showcaseL, showcaseR);
    addBench(group, 0, 7.8, Math.PI, MAT.woodLight);
    addVendingMachine(group, -6.6, 8.6, Math.PI / 2);
    addPlant(group, 5.8, 1.2, 1.0);
  } else if (theme === 'cargo') {
    addCargoRack(group, -5.8, 3.5, Math.PI / 2);
    addCargoRack(group, -5.8, 6.8, Math.PI / 2);
    addCargoRack(group, 5.8, 3.5, -Math.PI / 2);
    addCargoRack(group, 5.8, 6.8, -Math.PI / 2);
  } else {
    addRoomDoor(group, -7.70, 3.2, Math.PI / 2, `${label}-A`, MAT.wood);
    addRoomDoor(group, 7.70, 3.2, -Math.PI / 2, `${label}-B`, MAT.wood);
    const extinguisher = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.65, 10), MAT.redAlert);
    extinguisher.position.set(-6.8, 0.325, -2.5);
    group.add(extinguisher);
    addPlant(group, 6.6, 0.8, 1.0);
  }
}