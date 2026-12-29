import * as THREE from './vendor/three.module.js';
import {
  createWoodFloorTexture,
  createAgedWallTexture,
  createKitchenTileTexture,
  createFamilyPaintingNormalTexture,
  createFamilyPaintingUVTexture,
  createUVWallMessageTexture,
  createClockTexture,
  createSignTexture,
  createCarpetTexture,
  createWindowTexture,
  createStarMapTexture,
  createScrollTexture,
} from './textures.js';

export function buildWorld(scene) {
  const colliders = [];     // { id, minX, maxX, minZ, maxZ, active }
  const interactables = []; // { id, mesh, label, type, range, data }
  const uvLayers = [];      // { mesh, worldPos, normalDir, maxDist }
  const flickeringLights = [];
  const animatedObjects = [];
  const doors = {};
  const npcs = {};

  const wallHeight = 3.6;
  const wallThick = 0.24;

  const woodTex = createWoodFloorTexture();
  const wallTex = createAgedWallTexture();
  const tileTex = createKitchenTileTexture();
  const carpetTex = createCarpetTexture();
  const windowTex = createWindowTexture();
  const starMapTex = createStarMapTexture();

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.9,
    metalness: 0.04,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.8,
    metalness: 0.06,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x352216,
    roughness: 0.72,
    metalness: 0.1,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x1d1b19,
    roughness: 0.95,
  });

  function addBox(w, h, d, x, y, z, mat, castShadow = false, receiveShadow = true) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    scene.add(mesh);
    return mesh;
  }

  function addCollider(minX, maxX, minZ, maxZ, id = null) {
    const col = { id, minX, maxX, minZ, maxZ, active: true };
    colliders.push(col);
    return col;
  }

  function addWall(x1, z1, x2, z2) {
    const isHorizontal = Math.abs(z1 - z2) < 0.01;
    const len = isHorizontal ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const w = isHorizontal ? len : wallThick;
    const d = isHorizontal ? wallThick : len;

    addBox(w, wallHeight, d, cx, wallHeight / 2, cz, wallMat, true, true);
    // Baseboard trim
    addBox(w + 0.03, 0.14, d + 0.03, cx, 0.07, cz, darkWoodMat, false, true);
    addCollider(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2);
  }

  function addWindow(x, y, z, rotY) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.9),
      new THREE.MeshBasicMaterial({ map: windowTex })
    );
    win.position.set(x, y, z);
    win.rotation.y = rotY;
    scene.add(win);
    const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const moon = new THREE.PointLight(0x527eb8, 0.35, 5.2);
    moon.position.set(x + dir.x * 0.6, y, z + dir.z * 0.6);
    scene.add(moon);
  }

  function addChair(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), darkWoodMat);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.06), darkWoodMat);
    back.position.set(0, 0.74, -0.2);
    g.add(seat, back);
    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), darkWoodMat);
      leg.position.set(lx, 0.23, lz);
      g.add(leg);
    });
    scene.add(g);
  }

  function addBookshelf(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 0.38), darkWoodMat);
    frame.position.y = 1.05;
    g.add(frame);
    const bookColors = [0x8c2d2d, 0x2f5a78, 0x4b6e3f, 0xa87b32, 0x6b456b];
    [0.55, 1.05, 1.55].forEach((sy) => {
      for (let i = 0; i < 7; i++) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.26 + (i % 3) * 0.04, 0.24),
          new THREE.MeshStandardMaterial({ color: bookColors[(i + Math.round(sy * 3)) % bookColors.length], roughness: 0.8 })
        );
        b.position.set(-0.48 + i * 0.15, sy, 0.12);
        g.add(b);
      }
    });
    scene.add(g);
  }

  function addFloor(x1, z1, x2, z2, mat) {
    const w = x2 - x1;
    const d = z2 - z1;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const geo = new THREE.PlaneGeometry(w, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Ceiling
    const ceil = new THREE.Mesh(geo, ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, wallHeight, cz);
    scene.add(ceil);
  }

  function addDoor({ id, x, z, orientation = 'Z', width = 2.0, color = 0x4b2f1d, label, locked = true }) {
    const pivot = new THREE.Group();
    const doorHeight = 2.85;
    const doorThick = 0.12;

    if (orientation === 'Z') {
      // Spans along Z from z - width/2 to z + width/2
      pivot.position.set(x, 0, z - width / 2);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(doorThick, doorHeight, width),
        new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
      );
      panel.position.set(0, doorHeight / 2, width / 2);
      panel.castShadow = true;
      panel.receiveShadow = true;
      pivot.add(panel);

      // Handle
      const handle = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })
      );
      handle.position.set(0.09, 1.15, width - 0.25);
      pivot.add(handle);
      const handle2 = handle.clone();
      handle2.position.x = -0.09;
      pivot.add(handle2);

      // Door lintel above
      addBox(wallThick, wallHeight - doorHeight, width, x, doorHeight + (wallHeight - doorHeight) / 2, z, wallMat);
    } else {
      // Spans along X from x - width/2 to x + width/2
      pivot.position.set(x - width / 2, 0, z);
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(width, doorHeight, doorThick),
        new THREE.MeshStandardMaterial({ color, roughness: 0.65 })
      );
      panel.position.set(width / 2, doorHeight / 2, 0);
      panel.castShadow = true;
      panel.receiveShadow = true;
      pivot.add(panel);

      const handle = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })
      );
      handle.position.set(width - 0.25, 1.15, 0.09);
      pivot.add(handle);
      const handle2 = handle.clone();
      handle2.position.z = -0.09;
      pivot.add(handle2);

      addBox(width, wallHeight - doorHeight, wallThick, x, doorHeight + (wallHeight - doorHeight) / 2, z, wallMat);
    }

    scene.add(pivot);

    const col = orientation === 'Z'
      ? addCollider(x - 0.14, x + 0.14, z - width / 2, z + width / 2, id)
      : addCollider(x - width / 2, x + width / 2, z - 0.14, z + 0.14, id);
    col.active = locked;

    const doorObj = {
      id,
      pivot,
      collider: col,
      isOpen: !locked,
      targetAngle: locked ? 0 : -Math.PI * 0.48,
      open() {
        this.isOpen = true;
        this.collider.active = false;
        this.targetAngle = -Math.PI * 0.48;
      },
    };
    if (!locked) {
      pivot.rotation.y = doorObj.targetAngle;
    }
    doors[id] = doorObj;

    interactables.push({
      id,
      mesh: pivot,
      worldPos: new THREE.Vector3(x, 1.35, z),
      label,
      type: 'door',
      range: 2.6,
    });
    return doorObj;
  }

  function addSign(x, y, z, rotY, title, sub) {
    const mat = new THREE.MeshStandardMaterial({
      map: createSignTexture(title, sub),
      roughness: 0.6,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.38), mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    scene.add(m);
  }

  function addUVDecal(x, y, z, rotY, w, h, tex, normalVec) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
    uvLayers.push({
      mesh,
      worldPos: new THREE.Vector3(x, y, z),
      normalDir: normalVec.clone().normalize(),
      maxDist: 6.2,
    });
  }

  function addCeilingBulb(x, z, color = 0xffcfa0, intensity = 0.75, flicker = true) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 10),
      new THREE.MeshBasicMaterial({ color })
    );
    bulb.position.set(x, wallHeight - 0.14, z);
    scene.add(bulb);

    const light = new THREE.PointLight(color, intensity, 9.5, 1.8);
    light.position.set(x, wallHeight - 0.25, z);
    scene.add(light);

    const obj = { light, bulb, baseIntensity: intensity, flicker, phase: Math.random() * 10 };
    flickeringLights.push(obj);
    return obj;
  }

  function addCharacter({ id, name, x, z, shirtColor, heightScale = 1, hairColor = 0x1a1512, visible = true, style = 'boy' }) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.visible = visible;

    const s = heightScale;
    const bodyMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xeee6d8, roughness: 0.75 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8bfa3, roughness: 0.68 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1c222e, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x121215, roughness: 0.6 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.78 });

    const legH = 0.68 * s;
    const torsoH = 0.54 * s;

    // Shoes & Legs
    [-0.1 * s, 0.1 * s].forEach((lx) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13 * s, 0.08 * s, 0.22 * s), shoeMat);
      shoe.position.set(lx, 0.04 * s, 0.03 * s);
      group.add(shoe);

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065 * s, 0.055 * s, legH, 10),
        style === 'girl' ? skinMat : pantsMat
      );
      leg.position.set(lx, legH / 2 + 0.04 * s, 0);
      leg.castShadow = true;
      group.add(leg);
    });

    // Skirt / Dress hem for Trang & Toàn
    if (style === 'girl' || style === 'woman') {
      const skirtH = style === 'girl' ? 0.36 * s : 0.58 * s;
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19 * s, 0.29 * s, skirtH, 14),
        style === 'girl' ? bodyMat : new THREE.MeshStandardMaterial({ color: 0x2a1822, roughness: 0.82 })
      );
      skirt.position.y = legH + 0.06 * s - skirtH / 2 + 0.14 * s;
      skirt.castShadow = true;
      group.add(skirt);
    }

    // Torso & Collar
    const torsoY = legH + torsoH / 2 + 0.04 * s;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.18 * s, torsoH, 12), bodyMat);
    torso.scale.set(1.15, 1, 0.72);
    torso.position.y = torsoY;
    torso.castShadow = true;
    group.add(torso);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.15 * s, 0.08 * s, 12), collarMat);
    collar.position.y = legH + torsoH + 0.02 * s;
    group.add(collar);

    // Arms & Hands
    const armPivotL = new THREE.Group();
    const armPivotR = new THREE.Group();
    armPivotL.position.set(-0.26 * s, legH + torsoH - 0.04 * s, 0);
    armPivotR.position.set(0.26 * s, legH + torsoH - 0.04 * s, 0);

    [armPivotL, armPivotR].forEach((ap) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * s, 0.048 * s, 0.44 * s, 10), bodyMat);
      sleeve.position.y = -0.22 * s;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 8, 8), skinMat);
      hand.position.y = -0.46 * s;
      ap.add(sleeve, hand);
      group.add(ap);
    });

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * s, 0.065 * s, 0.1 * s, 10), skinMat);
    neck.position.y = legH + torsoH + 0.08 * s;
    group.add(neck);

    const headY = legH + torsoH + 0.24 * s;
    const headGroup = new THREE.Group();
    headGroup.position.y = headY;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165 * s, 18, 16), skinMat);
    head.scale.set(0.95, 1.08, 0.96);
    head.castShadow = true;
    headGroup.add(head);

    // Eyes, Irises, Eyebrows & Mouth
    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xf4f4f0 });
    const irisMat = new THREE.MeshBasicMaterial({ color: 0x1a1412 });
    const browMat = new THREE.MeshBasicMaterial({ color: 0x181210 });
    [-0.056 * s, 0.056 * s].forEach((ex) => {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.025 * s, 8, 8), scleraMat);
      eyeW.scale.set(1.1, 0.85, 0.55);
      eyeW.position.set(ex, 0.018 * s, 0.145 * s);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.015 * s, 8, 8), irisMat);
      iris.position.set(ex, 0.018 * s, 0.156 * s);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.045 * s, 0.01 * s, 0.015 * s), browMat);
      brow.position.set(ex, 0.055 * s, 0.152 * s);
      headGroup.add(eyeW, iris, brow);
    });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016 * s, 0.045 * s, 6), skinMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.008 * s, 0.165 * s);
    headGroup.add(nose);

    const mouth = new THREE.Mesh(
      new THREE.BoxGeometry(0.046 * s, 0.011 * s, 0.012 * s),
      new THREE.MeshBasicMaterial({ color: 0x994b4b })
    );
    mouth.position.set(0, -0.065 * s, 0.152 * s);
    headGroup.add(mouth);

    // Hair & Character Accessories
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.175 * s, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairTop.position.y = 0.018 * s;
    hairTop.rotation.x = -0.15;
    headGroup.add(hairTop);

    if (style === 'girl') {
      // Bob hair sides + pink hairclip + sketchbook
      [-0.145 * s, 0.145 * s].forEach((hx) => {
        const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.055 * s, 0.22 * s, 0.2 * s), hairMat);
        sideHair.position.set(hx, -0.04 * s, -0.01 * s);
        headGroup.add(sideHair);
      });
      const clip = new THREE.Mesh(
        new THREE.BoxGeometry(0.05 * s, 0.022 * s, 0.022 * s),
        new THREE.MeshBasicMaterial({ color: 0xff7aa8 })
      );
      clip.position.set(0.1 * s, 0.09 * s, 0.13 * s);
      headGroup.add(clip);

      const sketchbook = new THREE.Mesh(
        new THREE.BoxGeometry(0.22 * s, 0.26 * s, 0.04 * s),
        new THREE.MeshStandardMaterial({ color: 0xf2e3c6, roughness: 0.8 })
      );
      sketchbook.position.set(0, legH + torsoH * 0.45, 0.18 * s);
      sketchbook.rotation.x = -0.25;
      group.add(sketchbook);
      armPivotL.rotation.x = -0.55;
      armPivotR.rotation.x = -0.55;
    } else if (style === 'boy') {
      // Round glasses + brass compass
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, metalness: 0.8, roughness: 0.25 });
      [-0.056 * s, 0.056 * s].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036 * s, 0.005 * s, 8, 16), glassMat);
        rim.position.set(gx, 0.018 * s, 0.165 * s);
        headGroup.add(rim);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.038 * s, 0.005 * s, 0.006 * s), glassMat);
      bridge.position.set(0, 0.022 * s, 0.165 * s);
      headGroup.add(bridge);

      const notebook = new THREE.Mesh(
        new THREE.BoxGeometry(0.18 * s, 0.22 * s, 0.03 * s),
        new THREE.MeshStandardMaterial({ color: 0x263f59, roughness: 0.7 })
      );
      notebook.position.set(0.23 * s, legH + 0.12 * s, 0.14 * s);
      notebook.rotation.x = -0.45;
      group.add(notebook);
      armPivotR.rotation.x = -0.45;
    } else if (style === 'woman') {
      // Back bun + flowing hair
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 12, 12), hairMat);
      bun.position.set(0, 0.03 * s, -0.18 * s);
      headGroup.add(bun);
    }

    group.add(headGroup);

    // Warm rescue aura
    const aura = new THREE.PointLight(0xffcf87, 0.72, 4.2);
    aura.position.set(0, 1.35 * s, 0.45);
    group.add(aura);

    scene.add(group);
    npcs[id] = { group, name, baseY: 0, aura };
    animatedObjects.push({
      update: (t) => {
        if (group.visible) {
          group.position.y = Math.sin(t * 2.1 + x) * 0.014;
          headGroup.rotation.y = Math.sin(t * 1.1 + z) * 0.08;
        }
      },
    });
    return group;
  }

  // =========================================================
  // 1. FLOORS & CEILINGS
  // =========================================================
  addFloor(-4, 2, 4, 10, woodMat);     // Main Foyer
  addFloor(-13, -2, -4, 9, new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.75 })); // Kitchen
  addFloor(4, 1, 13, 10, woodMat);     // Trang's Room
  addFloor(-2, -10, 2, 2, woodMat);    // Central Corridor
  addFloor(2, -10, 13, -1, woodMat);   // Dang's Study
  addFloor(-9, -18, 7, -10, woodMat);  // Master Suite & Ancestral Altar

  // =========================================================
  // 2. WALLS & DOORWAYS
  // =========================================================
  // Foyer (X: -4..4, Z: 2..10)
  addWall(-4, 10, -1, 10);
  addWall(1, 10, 4, 10);
  addWall(-4, 2, -2, 2);
  addWall(2, 2, 4, 2);
  addWall(-4, 2, -4, 4);
  addWall(-4, 6, -4, 10);
  addWall(4, 2, 4, 4);
  addWall(4, 6, 4, 10);

  // Kitchen (X: -13..-4, Z: -2..9)
  addWall(-13, -2, -13, 9);
  addWall(-13, -2, -4, -2);
  addWall(-13, 9, -4, 9);
  addWall(-4, -2, -4, 4);
  addWall(-4, 6, -4, 9);

  // Trang's Room (X: 4..13, Z: 1..10)
  addWall(13, 1, 13, 10);
  addWall(4, 1, 13, 1);
  addWall(4, 10, 13, 10);
  addWall(4, 1, 4, 4);
  addWall(4, 6, 4, 10);

  // Central Corridor (X: -2..2, Z: -10..2)
  addWall(-2, -10, -2, 2);
  addWall(2, -10, 2, -7);
  addWall(2, -5, 2, 2);
  addWall(-2, -10, -1, -10);
  addWall(1, -10, 2, -10);

  // Dang's Study (X: 2..13, Z: -10..-1)
  addWall(13, -10, 13, -1);
  addWall(2, -1, 13, -1);
  addWall(2, -10, 13, -10);

  // Master Suite & Altar (X: -9..7, Z: -18..-10)
  addWall(-9, -18, 7, -18);
  addWall(-9, -18, -9, -10);
  addWall(7, -18, 7, -10);
  addWall(-9, -10, -2, -10);
  addWall(1, -10, 7, -10);
  // Inner partition between Altar (West) & Master Bedroom (East) at X = -2
  addWall(-2, -18, -2, -15.5);
  addWall(-2, -12.5, -2, -10);

  // =========================================================
  // 3. DOORS
  // =========================================================
  addDoor({ id: 'door_exit', x: 0, z: 10, orientation: 'X', width: 2.0, color: 0x3b2316, label: '[E] Cửa Chính Thoát Hiểm', locked: true });
  addDoor({ id: 'door_kitchen', x: -4, z: 5, orientation: 'Z', width: 2.0, color: 0x5c3c24, label: '[E] Cửa Khu Bếp (Đang mở)', locked: false });
  addDoor({ id: 'door_trang', x: 4, z: 5, orientation: 'Z', width: 2.0, color: 0x6b3e3e, label: '[E] Cửa Phòng Trang (Khóa Ngày Sinh)', locked: true });
  addDoor({ id: 'door_dang', x: 2, z: -6, orientation: 'Z', width: 2.0, color: 0x2f4354, label: '[E] Cửa Phòng Đăng (Khóa Ngày Sinh & Đồng Hồ)', locked: true });
  addDoor({ id: 'door_master', x: 0, z: -10, orientation: 'X', width: 2.0, color: 0x452620, label: '[E] Cửa Phòng Thờ & Mẹ Toàn (Cần Chìa Khóa Cổ)', locked: true });

  // Signs
  addSign(-3.86, 2.35, 5.0, Math.PI / 2, 'KHU BẾP & CẦU DAO', 'Phía Tây');
  addSign(3.86, 2.35, 5.0, -Math.PI / 2, 'PHÒNG TRANG', 'Mã ngày sinh DDMMYY');
  addSign(1.86, 2.35, -6.0, -Math.PI / 2, 'PHÒNG ĐĂNG', 'Ngày sinh & 00:15');
  addSign(0, 2.35, -9.86, 0, 'PHÒNG THỜ & MẸ TOÀN', 'Khu vực chính');

  // =========================================================
  // 4. FOYER PROPS, PAINTING & MIRROR
  // =========================================================
  // Ornate Foyer Rug + Tea Table + Teapot + Sofa + Potted Plant + Ceiling Beams
  addBox(4.2, 0.02, 4.6, 0, 0.01, 6.2, new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92 }));
  addBox(4.2, 0.14, 0.22, 0, wallHeight - 0.07, 4.0, darkWoodMat);
  addBox(4.2, 0.14, 0.22, 0, wallHeight - 0.07, 8.0, darkWoodMat);

  addBox(0.85, 0.42, 1.9, -3.35, 0.21, 3.2, darkWoodMat);
  addBox(0.16, 0.55, 1.9, -3.72, 0.65, 3.2, darkWoodMat);
  addCollider(-3.85, -2.9, 2.25, 4.15);
  addBox(0.7, 0.46, 1.1, -2.3, 0.23, 3.2, darkWoodMat);
  addCollider(-2.65, -1.95, 2.65, 3.75);
  const teapot = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xded9ce, roughness: 0.3 })
  );
  teapot.position.set(-2.3, 0.54, 3.1);
  scene.add(teapot);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), new THREE.MeshStandardMaterial({ color: 0x6b3a24 }));
  pot.position.set(3.25, 0.21, 2.75);
  const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0x1e4a2b, roughness: 0.85 }));
  foliage.position.set(3.25, 0.85, 2.75);
  scene.add(pot, foliage);
  addCollider(2.95, 3.55, 2.45, 3.05);

  // Family Painting on Foyer East Wall (X = 3.86, Z = 8.0)
  const paintingMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.48),
    new THREE.MeshStandardMaterial({ map: createFamilyPaintingNormalTexture(), roughness: 0.7 })
  );
  paintingMesh.position.set(3.86, 1.72, 8.0);
  paintingMesh.rotation.y = -Math.PI / 2;
  scene.add(paintingMesh);
  addUVDecal(3.845, 1.72, 8.0, -Math.PI / 2, 2.1, 1.48, createFamilyPaintingUVTexture(), new THREE.Vector3(-1, 0, 0));
  interactables.push({
    id: 'painting_family',
    mesh: paintingMesh,
    worldPos: new THREE.Vector3(3.86, 1.72, 8.0),
    label: '[E] Quan sát Tranh Gia Đình "Nhà Mình"',
    type: 'inspect',
    range: 3.0,
  });

  // Mirror of Truth (West-South Foyer wall)
  const mirrorFrame = addBox(0.14, 1.9, 1.1, -3.86, 1.55, 8.0, darkWoodMat);
  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x455866, metalness: 0.92, roughness: 0.12 })
  );
  mirrorGlass.position.set(-3.78, 1.55, 8.0);
  mirrorGlass.rotation.y = Math.PI / 2;
  scene.add(mirrorGlass);
  interactables.push({
    id: 'mirror_truth',
    mesh: mirrorFrame,
    worldPos: new THREE.Vector3(-3.78, 1.55, 8.0),
    label: '[E] Soi Gương Ký Ức',
    type: 'inspect',
    range: 2.7,
  });

  // =========================================================
  // 5. KITCHEN & UTILITY (WEST WING)
  // =========================================================
  // Dining Table + Chair
  addBox(2.2, 0.08, 1.3, -8.2, 0.8, 3.2, darkWoodMat, true);
  addBox(0.12, 0.8, 0.12, -9.1, 0.4, 2.7, darkWoodMat);
  addBox(0.12, 0.8, 0.12, -7.3, 0.4, 2.7, darkWoodMat);
  addBox(0.12, 0.8, 0.12, -9.1, 0.4, 3.7, darkWoodMat);
  addBox(0.12, 0.8, 0.12, -7.3, 0.4, 3.7, darkWoodMat);
  addCollider(-9.3, -7.1, 2.55, 3.85);

  // Truth Fragment #1 on Kitchen Table
  const truth1 = addBox(0.32, 0.03, 0.42, -8.2, 0.86, 3.2, new THREE.MeshStandardMaterial({ color: 0xf4e8c1, emissive: 0x261d0a }));
  interactables.push({
    id: 'truth_1',
    mesh: truth1,
    worldPos: new THREE.Vector3(-8.2, 0.86, 3.2),
    label: '[E] Đọc Tờ Lịch & Hóa Đơn Cũ (Mảnh Sự Thật #1)',
    type: 'pickup_truth',
    range: 2.6,
  });

  // Kitchen Chairs, Bowls, Refrigerator & Gas Stove
  addChair(-8.2, 2.2, 0);
  addChair(-8.2, 4.2, Math.PI);
  addChair(-6.7, 3.2, -Math.PI / 2);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0xe6e2d8 }));
  bowl.position.set(-7.6, 0.87, 3.1);
  scene.add(bowl);

  addBox(0.95, 2.15, 0.9, -12.35, 1.075, 8.2, new THREE.MeshStandardMaterial({ color: 0x626b73, metalness: 0.45, roughness: 0.35 }));
  addCollider(-12.85, -11.85, 7.75, 8.7);
  addBox(1.1, 0.12, 0.68, -9.2, 0.95, 8.4, new THREE.MeshStandardMaterial({ color: 0x191c20, metalness: 0.6 }));
  addWindow(-12.86, 1.75, 4.8, Math.PI / 2);

  // Kitchen Counter (South wall)
  addBox(4.8, 0.92, 0.9, -9.8, 0.46, 8.4, new THREE.MeshStandardMaterial({ color: 0x3b3d3e, roughness: 0.7 }));
  addCollider(-12.2, -7.4, 7.95, 8.85);

  // Music Box Winding Key on Kitchen Counter
  const windKey = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.03, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xffd36e, emissive: 0x553b00, metalness: 0.85, roughness: 0.25 })
  );
  windKey.rotation.x = Math.PI / 2;
  windKey.position.set(-11.2, 0.96, 8.3);
  scene.add(windKey);
  interactables.push({
    id: 'item_windkey',
    mesh: windKey,
    worldPos: new THREE.Vector3(-11.2, 0.96, 8.3),
    label: '[E] Nhặt Dây Cót Hộp Nhạc bằng đồng',
    type: 'pickup',
    range: 2.6,
  });

  // Circuit Breaker Panel on West Kitchen Wall
  const breakerMesh = addBox(0.16, 0.95, 0.72, -12.82, 1.55, 1.5, new THREE.MeshStandardMaterial({ color: 0x2c3440, metalness: 0.5, roughness: 0.45 }));
  const breakerLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b })
  );
  breakerLed.position.set(-12.73, 1.85, 1.5);
  scene.add(breakerLed);
  interactables.push({
    id: 'puzzle_breaker',
    mesh: breakerMesh,
    led: breakerLed,
    worldPos: new THREE.Vector3(-12.82, 1.55, 1.5),
    label: '[E] Kiểm tra Bảng Cầu Dao Tổng',
    type: 'puzzle',
    range: 2.6,
  });

  // UV clue on North Kitchen wall
  addUVDecal(
    -8.5, 1.65, -1.86, 0, 2.9, 1.4,
    createUVWallMessageTexture(['CẦU DAO PHÍA TÂY', 'SINH NHẬT ĐĂNG: 20/09/05 • ĐỒNG HỒ 00:15'], '#00f6ff'),
    new THREE.Vector3(0, 0, 1)
  );

  // =========================================================
  // 6. TRANG'S ART ROOM (EAST-SOUTH WING)
  // =========================================================
  // Bed
  addBox(1.5, 0.55, 2.2, 11.8, 0.275, 2.4, new THREE.MeshStandardMaterial({ color: 0x7d4b5a, roughness: 0.85 }));
  addCollider(11.0, 12.6, 1.3, 3.5);

  // Desk & Music Box
  addBox(1.8, 0.78, 0.9, 7.6, 0.39, 2.0, darkWoodMat);
  addCollider(6.7, 8.5, 1.55, 2.45);
  const musicBoxMesh = addBox(0.36, 0.22, 0.28, 7.6, 0.9, 2.0, new THREE.MeshStandardMaterial({ color: 0x8c5230, emissive: 0x1a0c04, roughness: 0.5 }));
  interactables.push({
    id: 'puzzle_musicbox',
    mesh: musicBoxMesh,
    worldPos: new THREE.Vector3(7.6, 0.9, 2.0),
    label: '[E] Kiểm tra Hộp Nhạc Của Bé Trang',
    type: 'puzzle',
    range: 2.6,
  });

  // Wooden Wardrobe hiding Trang (with double doors that swing open!)
  addBox(1.1, 2.35, 1.6, 12.2, 1.175, 6.2, new THREE.MeshStandardMaterial({ color: 0x422a1b, roughness: 0.7 }));
  const wardrobeDoorL = new THREE.Group();
  wardrobeDoorL.position.set(11.62, 0, 5.42);
  const wPanelL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.76), darkWoodMat);
  wPanelL.position.set(0, 1.17, 0.38);
  wardrobeDoorL.add(wPanelL);
  const wardrobeDoorR = new THREE.Group();
  wardrobeDoorR.position.set(11.62, 0, 6.98);
  const wPanelR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.25, 0.76), darkWoodMat);
  wPanelR.position.set(0, 1.17, -0.38);
  wardrobeDoorR.add(wPanelR);
  scene.add(wardrobeDoorL, wardrobeDoorR);

  addCollider(11.6, 12.8, 5.4, 7.0);
  interactables.push({
    id: 'wardrobe_trang',
    mesh: wardrobeDoorL,
    worldPos: new THREE.Vector3(12.2, 1.2, 6.2),
    label: '[E] Tủ Gỗ Bị Khóa (Có tiếng khóc bên trong...)',
    type: 'npc_wardrobe',
    range: 2.8,
  });

  // Extra Trang Room Details: Bookshelf, Chair, Window
  addBookshelf(5.2, 9.5, Math.PI);
  addCollider(4.4, 6.0, 9.25, 9.75);
  addChair(7.6, 2.8, Math.PI);
  addWindow(12.86, 1.75, 3.8, -Math.PI / 2);

  // Truth Fragment #2 on Trang's Easel Table
  addBox(1.1, 0.75, 0.75, 9.2, 0.375, 8.9, darkWoodMat);
  addCollider(8.65, 9.75, 8.5, 9.3);
  const truth2 = addBox(0.34, 0.03, 0.38, 9.2, 0.78, 8.9, new THREE.MeshStandardMaterial({ color: 0xf0e1dc, emissive: 0x260b0b }));
  interactables.push({
    id: 'truth_2',
    mesh: truth2,
    worldPos: new THREE.Vector3(9.2, 0.78, 8.9),
    label: '[E] Xem Bức Vẽ Bị Xé (Mảnh Sự Thật #2)',
    type: 'pickup_truth',
    range: 2.6,
  });

  // UV Lullaby Mural on Trang's South Wall (Z = 9.86)
  addUVDecal(
    7.6, 1.75, 9.86, Math.PI, 3.0, 1.5,
    createUVWallMessageTexture(['BÀI HÁT RU CỦA MẸ TOÀN:', 'ĐỒ  →  MI  →  SOL  →  LA'], '#ff66e0'),
    new THREE.Vector3(0, 0, -1)
  );

  // =========================================================
  // 7. CENTRAL CORRIDOR & PSYCHOLOGICAL PROPS
  // =========================================================
  // Hallway Runner Carpet
  addBox(1.5, 0.02, 11.4, 0, 0.01, -4.0, new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92 }));

  // Framed Character Portraits in Corridor & Altar Room
  const texLoader = new THREE.TextureLoader();
  function addFramedPortrait(imgPath, x, y, z, rotY) {
    const frame = addBox(0.76, 0.98, 0.05, x, y, z, darkWoodMat);
    frame.rotation.y = rotY;
    const pMat = new THREE.MeshStandardMaterial({
      map: texLoader.load(imgPath),
      roughness: 0.55,
    });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.86), pMat);
    const offset = new THREE.Vector3(0, 0, 0.03).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    art.position.set(x + offset.x, y, z + offset.z);
    art.rotation.y = rotY;
    scene.add(art);
  }
  addFramedPortrait('assets/characters/bo_son.jpg', -1.86, 1.75, -1.0, Math.PI / 2);
  addFramedPortrait('assets/characters/be_trang.jpg', 1.86, 1.75, -2.0, -Math.PI / 2);
  addFramedPortrait('assets/characters/anh_dang.jpg', 1.86, 1.75, -8.5, -Math.PI / 2);
  addFramedPortrait('assets/characters/me_toan.jpg', -7.2, 1.85, -17.85, 0);

  // Real Family Photo Frame in Foyer (North-West wall next to archway)
  const realPhotoMat = new THREE.MeshStandardMaterial({
    map: texLoader.load('assets/family_real.jpg'),
    roughness: 0.45,
  });
  addBox(1.5, 1.32, 0.06, -3.0, 1.78, 2.14, new THREE.MeshStandardMaterial({ color: 0xc99c4a, metalness: 0.65, roughness: 0.35 }));
  const realPhotoMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.2), realPhotoMat);
  realPhotoMesh.position.set(-3.0, 1.78, 2.18);
  scene.add(realPhotoMesh);
  interactables.push({
    id: 'real_family_photo',
    mesh: realPhotoMesh,
    worldPos: new THREE.Vector3(-3.0, 1.78, 2.18),
    label: '[E] Ngắm Ảnh Gia Đình Hạnh Phúc (Sơn - Toàn - Đăng - Trang)',
    type: 'inspect',
    range: 2.9,
  });

  // Grandfather Clock at (-1.55, -3.5)
  addBox(0.55, 2.35, 0.65, -1.58, 1.175, -3.5, darkWoodMat);
  addCollider(-1.9, -1.25, -3.85, -3.15);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.22, 20),
    new THREE.MeshBasicMaterial({ map: createClockTexture() })
  );
  clockFace.position.set(-1.29, 1.88, -3.5);
  clockFace.rotation.y = Math.PI / 2;
  scene.add(clockFace);
  interactables.push({
    id: 'clock_hall',
    mesh: clockFace,
    worldPos: new THREE.Vector3(-1.3, 1.88, -3.5),
    label: '[E] Xem Đồng Hồ Quả Lắc Đã Đứng',
    type: 'inspect',
    range: 2.7,
  });

  // Antique Telephone Table at (-1.55, -7.2)
  addBox(0.55, 0.85, 0.65, -1.58, 0.425, -7.2, darkWoodMat);
  addCollider(-1.9, -1.25, -7.55, -6.85);
  const phoneBody = addBox(0.24, 0.16, 0.22, -1.58, 0.93, -7.2, new THREE.MeshStandardMaterial({ color: 0x161618, roughness: 0.4 }));
  interactables.push({
    id: 'phone_hall',
    mesh: phoneBody,
    worldPos: new THREE.Vector3(-1.58, 0.95, -7.2),
    label: '[E] Nhấc Máy Điện Thoại Bàn',
    type: 'inspect',
    range: 2.6,
  });

  // Shadow Apparition Figure (psychological horror event!)
  const shadowGroup = new THREE.Group();
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x050508, transparent: true, opacity: 0.88 });
  const shBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.55, 10), shadowMat);
  shBody.position.y = 0.85;
  const shHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), shadowMat);
  shHead.position.y = 1.78;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd5a6 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
  eyeL.position.set(-0.055, 1.8, 0.15);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.055;
  shadowGroup.add(shBody, shHead, eyeL, eyeR);
  shadowGroup.position.set(0, 0, -8.8);
  shadowGroup.visible = false;
  scene.add(shadowGroup);

  // =========================================================
  // 8. DANG'S STUDY & ASTRO ROOM (EAST-NORTH WING)
  // =========================================================
  // Study Desk
  addBox(2.2, 0.8, 1.0, 6.8, 0.4, -2.1, darkWoodMat);
  addCollider(5.7, 7.9, -2.6, -1.6);
  const truth3 = addBox(0.36, 0.04, 0.44, 6.8, 0.83, -2.1, new THREE.MeshStandardMaterial({ color: 0xdce6f2, emissive: 0x0a1c2e }));
  interactables.push({
    id: 'truth_3',
    mesh: truth3,
    worldPos: new THREE.Vector3(6.8, 0.83, -2.1),
    label: '[E] Đọc Sổ Tay & Bản Tin Đêm Bão (Mảnh Sự Thật #3)',
    type: 'pickup_truth',
    range: 2.6,
  });

  // Extra Dang Study Details: Star Map Poster, Bookshelf, Chair, Spinning Globe & Window
  const starPoster = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.38), new THREE.MeshBasicMaterial({ map: starMapTex }));
  starPoster.position.set(12.85, 1.8, -4.2);
  starPoster.rotation.y = -Math.PI / 2;
  scene.add(starPoster);
  addBookshelf(3.6, -9.5, 0);
  addCollider(2.8, 4.4, -9.75, -9.25);
  addChair(6.8, -3.1, Math.PI);
  addWindow(12.86, 1.75, -7.8, -Math.PI / 2);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0x3b6c94, metalness: 0.35, roughness: 0.5 })
  );
  globe.position.set(7.5, 1.02, -2.1);
  scene.add(globe);
  animatedObjects.push({
    update: (t) => {
      globe.rotation.y = t * 0.45;
    },
  });

  // Telescope near East wall
  const scopeStand = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 1.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.6 })
  );
  scopeStand.position.set(11.6, 0.6, -7.8);
  const scopeTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 1.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xc29b48, metalness: 0.8, roughness: 0.3 })
  );
  scopeTube.position.set(11.6, 1.32, -7.8);
  scopeTube.rotation.z = -Math.PI / 4;
  scene.add(scopeStand, scopeTube);

  // UV clue in Dang's room
  addUVDecal(
    7.8, 1.75, -9.86, 0, 3.0, 1.4,
    createUVWallMessageTexture(['RADIO CỦA MẸ TOÀN:', 'TẦN SỐ KÝ ỨC  89.4 MHz'], '#5ef7a0'),
    new THREE.Vector3(0, 0, 1)
  );

  // =========================================================
  // 9. MASTER SUITE & ANCESTRAL ALTAR (NORTH WING)
  // =========================================================
  // Master Bed (shifted so it leaves clear room for Toàn's Glass Sanctuary on the East)
  addBox(2.2, 0.6, 2.0, 1.5, 0.3, -16.6, new THREE.MeshStandardMaterial({ color: 0x422229, roughness: 0.85 }));
  addCollider(0.4, 2.6, -17.6, -15.6);

  // Nightstand + Antique Radio
  addBox(0.8, 0.78, 0.8, -0.5, 0.39, -16.8, darkWoodMat);
  addCollider(-0.9, -0.1, -17.2, -16.4);
  const radioMesh = addBox(0.42, 0.28, 0.24, -0.5, 0.92, -16.8, new THREE.MeshStandardMaterial({ color: 0x5c3c22, emissive: 0x1a0e05 }));
  interactables.push({
    id: 'puzzle_radio',
    mesh: radioMesh,
    worldPos: new THREE.Vector3(-0.5, 0.92, -16.8),
    label: '[E] Dò Sóng Đài Radio Cổ',
    type: 'puzzle',
    range: 2.6,
  });

  // Ancestral Altar (West Altar Room X: -8.2) + Vietnamese Scrolls + Master Window & Pillows
  addBox(1.1, 1.15, 3.2, -8.2, 0.575, -14.0, new THREE.MeshStandardMaterial({ color: 0x3b1d12, roughness: 0.65 }));
  addBox(0.55, 0.25, 2.2, -8.45, 1.275, -14.0, new THREE.MeshStandardMaterial({ color: 0x5c1919, roughness: 0.7 }));
  addCollider(-8.8, -7.6, -15.6, -12.4);

  [-15.9, -12.1].forEach((sz, idx) => {
    const scroll = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 1.5),
      new THREE.MeshStandardMaterial({ map: createScrollTexture(idx === 0 ? ['ĐỨC', 'LƯU', 'QUANG'] : ['GIA', 'HÒA', 'VẠN']) })
    );
    scroll.position.set(-8.85, 2.0, sz);
    scroll.rotation.y = Math.PI / 2;
    scene.add(scroll);
  });

  addWindow(6.86, 1.75, -16.0, -Math.PI / 2);
  addBox(0.65, 0.16, 0.45, 1.0, 0.66, -17.2, new THREE.MeshStandardMaterial({ color: 0xe6dfd3 }));
  addBox(0.65, 0.16, 0.45, 2.0, 0.66, -17.2, new THREE.MeshStandardMaterial({ color: 0xe6dfd3 }));
  // Glowing red incense sticks
  const incenseBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0xc29b48, metalness: 0.8 })
  );
  incenseBowl.position.set(-8.1, 1.24, -14.0);
  scene.add(incenseBowl);
  const incenseGlow = new THREE.PointLight(0xff4229, 0.9, 5.5);
  incenseGlow.position.set(-7.8, 1.55, -14.0);
  scene.add(incenseGlow);
  for (let i = -1; i <= 1; i++) {
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3b1f }));
    tip.position.set(-8.1, 1.52, -14.0 + i * 0.06);
    scene.add(tip);
  }
  interactables.push({
    id: 'puzzle_altar',
    mesh: incenseBowl,
    worldPos: new THREE.Vector3(-8.1, 1.25, -14.0),
    label: '[E] Bàn Thờ Ký Ức — Xếp 4 Kỷ Vật Gia Đình',
    type: 'puzzle',
    range: 2.8,
  });

  // UV clue in Altar room
  addUVDecal(
    -5.4, 1.75, -17.86, 0, 3.4, 1.5,
    createUVWallMessageTexture(['01/10/1980 MẸ TOÀN • 09/08/2005 TRANG', '20/09/2005 ĐĂNG • 2026 ĐÊM BÃO'], '#ffb347'),
    new THREE.Vector3(0, 0, 1)
  );

  // Inner Glass Sanctuary holding Mẹ Toàn (X: 4.2..7, Z: -18..-13.8)
  addWall(4.2, -18, 4.2, -13.8);
  const glassBarrier = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 3.4, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x7cb8cf, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0.3 })
  );
  glassBarrier.position.set(5.6, 1.7, -13.8);
  scene.add(glassBarrier);
  const glassCol = addCollider(4.2, 7.0, -14.0, -13.6, 'glass_toan');
  interactables.push({
    id: 'sanctuary_toan',
    mesh: glassBarrier,
    worldPos: new THREE.Vector3(5.6, 1.4, -13.8),
    label: '[E] Vách Kính Ký Ức (Mẹ Toàn đang ở phía sau...)',
    type: 'npc_toan_barrier',
    range: 2.8,
  });

  // =========================================================
  // 10. FAMILY 3D CHARACTERS (TRANG, ĐĂNG, TOÀN)
  // =========================================================
  addCharacter({ id: 'trang', name: 'Bé Trang', x: 10.6, z: 6.2, shirtColor: 0xc96b88, heightScale: 0.72, visible: false, style: 'girl' });
  interactables.push({
    id: 'talk_trang',
    mesh: npcs.trang.group,
    worldPos: new THREE.Vector3(10.6, 0.9, 6.2),
    label: '[E] Nói chuyện với Bé Trang',
    type: 'talk_npc',
    range: 2.7,
    enabled: false,
  });

  addCharacter({ id: 'dang', name: 'Anh Đăng', x: 9.8, z: -5.5, shirtColor: 0x2f684a, heightScale: 0.88, visible: true, style: 'boy' });
  interactables.push({
    id: 'talk_dang',
    mesh: npcs.dang.group,
    worldPos: new THREE.Vector3(9.8, 1.0, -5.5),
    label: '[E] Giải cứu & Nói chuyện với Anh Đăng',
    type: 'talk_npc',
    range: 2.9,
  });

  addCharacter({ id: 'toan', name: 'Mẹ Toàn', x: 5.6, z: -15.8, shirtColor: 0x873d57, heightScale: 0.96, visible: true, style: 'woman' });
  interactables.push({
    id: 'talk_toan',
    mesh: npcs.toan.group,
    worldPos: new THREE.Vector3(5.6, 1.1, -15.8),
    label: '[E] Ôm lấy & Giải cứu Mẹ Toàn',
    type: 'talk_npc',
    range: 3.1,
    enabled: false,
  });

  // =========================================================
  // 11. LIGHTING & FLOATING DUST PARTICLES
  // =========================================================
  const ambient = new THREE.AmbientLight(0x283246, 0.42);
  scene.add(ambient);

  const foyerBulb = addCeilingBulb(0, 6.0, 0xffd296, 0.72, true);
  const corridorBulb = addCeilingBulb(0, -4.5, 0xcbd9ff, 0.35, true);
  const kitchenBulb = addCeilingBulb(-8.5, 3.5, 0xb8d4c8, 0.4, true);
  const trangBulb = addCeilingBulb(8.5, 5.5, 0xffc4b8, 0.48, false);
  const dangBulb = addCeilingBulb(7.5, -5.5, 0x9fd0ff, 0.5, false);
  const masterBulb = addCeilingBulb(2.5, -14.0, 0xffb38a, 0.42, true);

  // Floating dust motes in darkness
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 26;
    dustPos[i * 3 + 1] = 0.2 + Math.random() * 3.1;
    dustPos[i * 3 + 2] = -17 + Math.random() * 26;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0xffe4b8, size: 0.045, transparent: true, opacity: 0.38 });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  function getRoomName(x, z) {
    if (x < -4) return 'Khu Bếp & Cầu Dao';
    if (x > 4 && z >= 1) return 'Phòng Bé Trang';
    if (x > 2 && z < -1 && z >= -10) return 'Phòng Học Anh Đăng';
    if (z < -10) return x < -2 ? 'Phòng Thờ Gia Tiên' : 'Phòng Ngủ Mẹ Toàn';
    if (z < 2) return 'Hành Lang Chính';
    return 'Sảnh Chính';
  }

  return {
    colliders,
    interactables,
    uvLayers,
    flickeringLights,
    animatedObjects,
    doors,
    npcs,
    shadowGroup,
    glassBarrier,
    glassCol,
    breakerLed,
    foyerBulb,
    corridorBulb,
    kitchenBulb,
    trangBulb,
    dangBulb,
    masterBulb,
    dustPoints,
    wardrobeDoorL,
    wardrobeDoorR,
    getRoomName,
  };
}
