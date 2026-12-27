import { employeeBadges } from "./badges.js";
import { conversation, network, cinema, laptop } from "./projects.js";
import * as THREE from "./vendor/three.module.min.js";

const block = new THREE.BoxGeometry(1, 1, 1);
const bead = new THREE.SphereGeometry(1, 16, 12);

function group(parent) {
  const result = new THREE.Group();
  if (parent) parent.add(result);
  return result;
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function box(parent, material, x, y, z, width, height, depth) {
  const object = mesh(parent, block, material, x, y, z);
  object.scale.set(width, height, depth);
  return object;
}

function ball(parent, material, x, y, z, radius) {
  const object = mesh(parent, bead, material, x, y, z);
  object.scale.setScalar(radius);
  return object;
}

function solid(color, metalness, roughness, options = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness, ...options });
}

function light(color, power) {
  return solid(color, .24, .3, { emissive: color, emissiveIntensity: power });
}

function slab(parent, width, depth, thickness, corner, material, y = 0) {
  const left = -width / 2;
  const right = width / 2;
  const rear = -depth / 2;
  const front = depth / 2;
  const outline = new THREE.Shape();
  outline.moveTo(left + corner, rear);
  outline.lineTo(right - corner, rear);
  outline.quadraticCurveTo(right, rear, right, rear + corner);
  outline.lineTo(right, front - corner);
  outline.quadraticCurveTo(right, front, right - corner, front);
  outline.lineTo(left + corner, front);
  outline.quadraticCurveTo(left, front, left, front - corner);
  outline.lineTo(left, rear + corner);
  outline.quadraticCurveTo(left, rear, left + corner, rear);
  const bevel = Math.min(thickness * .31, .05);
  const depthWithoutBevel = thickness - 2 * bevel;
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: depthWithoutBevel, curveSegments: 6, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
  });
  geometry.translate(0, 0, -depthWithoutBevel / 2);
  geometry.rotateX(-Math.PI / 2);
  return mesh(parent, geometry, material, 0, y, 0);
}

function paintTexture(size, draw, color = true) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d"), size);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function brushedMetal() {
  return paintTexture(512, (context, size) => {
    context.fillStyle = "#b0a99f";
    context.fillRect(0, 0, size, size);
    for (let row = 0; row < size; row++) {
      const noise = Math.sin(row * 63.23) * Math.cos(row * 9.72);
      const tone = Math.round(160 + noise * 36);
      context.fillStyle = `rgb(${tone} ${tone} ${tone})`;
      context.fillRect(0, row, size, 1);
    }
  });
}

function boardTexture() {
  return paintTexture(1024, (context, size) => {
    context.fillStyle = "#292522";
    context.fillRect(0, 0, size, size);
    context.strokeStyle = "#ac8050";
    context.lineWidth = 5;
    context.strokeRect(40, 40, 944, 944);
    context.lineWidth = 2;
    context.strokeStyle = "#605040";
    context.strokeRect(70, 70, 884, 884);

    for (let side = 0; side < 4; side++) {
      context.save();
      context.translate(size / 2, size / 2);
      context.rotate(side * Math.PI / 2);
      for (let index = 0; index < 23; index++) {
        const lane = -352 + index * 32;
        const end = lane * .59;
        const run = 382 - (index % 5) * 10;
        context.beginPath();
        context.moveTo(lane, 448);
        context.lineTo(lane, run);
        context.lineTo(end, 214 + (index % 3) * 15);
        context.lineTo(end, 167);
        context.strokeStyle = index % 5 === 0 ? "#be8d52" : "#80654e";
        context.lineWidth = index % 5 === 0 ? 3.2 : 1.5;
        context.stroke();
        context.fillStyle = "#c09a71";
        context.fillRect(lane - 4, 441, 8, 19);
        context.fillRect(end - 3, 162, 6, 10);
      }
      context.restore();
    }
    for (let row = 0; row < 9; row++) {
      for (let column = 0; column < 9; column++) {
        context.fillStyle = (row + column) % 3 ? "#4b4034" : "#8c7558";
        context.fillRect(345 + column * 38, 345 + row * 38, 18, 18);
      }
    }
  });
}

function decal(parent, width, depth, y, texture, options = {}) {
  const material = solid(0xffffff, options.metalness ?? .42, options.roughness ?? .49, { map: texture });
  const geometry = new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
  return mesh(parent, geometry, material, 0, y, 0);
}

function fasteners(parent, width, depth, y, materials) {
  const cylinder = new THREE.CylinderGeometry(.062, .062, .038, 16);
  for (const x of [-width / 2, width / 2]) {
    for (const z of [-depth / 2, depth / 2]) {
      const screw = mesh(parent, cylinder, materials.silver, x, y, z);
      const slot = box(screw, materials.dark, 0, .02, 0, .074, .007, .012);
      slot.rotation.y = x + z;
    }
  }
}

function contacts(parent, material) {
  const geometry = new THREE.CylinderGeometry(.022, .03, .21, 8);
  const pins = new THREE.InstancedMesh(geometry, material, 256);
  const pin = new THREE.Object3D();
  for (let row = 0; row < 16; row++) {
    for (let column = 0; column < 16; column++) {
      pin.position.set((column - 7.5) * .151, .145, (row - 7.5) * .151);
      pin.updateMatrix();
      pins.setMatrixAt(row * 16 + column, pin.matrix);
    }
  }
  parent.add(pins);
}

function processor(materials, board) {
  const root = group();
  const base = group(root);
  slab(base, 4.14, 3.58, .19, .18, materials.board);
  slab(base, 4.02, 3.46, .055, .17, materials.copper, -.104);
  decal(base, 3.93, 3.36, .097, board);
  fasteners(base, 3.82, 3.29, .106, materials);
  for (let index = 0; index < 18; index++) {
    const x = (index - 8.5) * .151;
    box(base, materials.copper, x, .119, 1.59, .074, .041, .099);
    box(base, materials.copper, x, .119, -1.59, .074, .041, .099);
  }

  slab(base, 4.16, 3.6, .022, .19, materials.glow, -.089);
  const pinGrid = group(root);
  slab(pinGrid, 3.28, 2.96, .13, .11, materials.dark);
  decal(pinGrid, 3.14, 2.82, .07, board);
  contacts(pinGrid, materials.gold);
  fasteners(pinGrid, 3.01, 2.66, .071, materials);

  const chip = group(root);
  slab(chip, 3.57, 3.07, .16, .12, materials.silver);
  slab(chip, 3.36, 2.86, .057, .11, materials.board, .082);
  decal(chip, 3.22, 2.72, .113, board);
  for (const x of [-.8, .8]) {
    for (const z of [-.58, .58]) {
      box(chip, materials.dark, x, .143, z, 1.06, .058, .74);
      box(chip, materials.silver, x, .178, z, .95, .018, .65);
      for (let index = 0; index < 7; index++) {
        box(chip, materials.copper, x + (index - 3) * .117, .193, z, .019, .008, .54);
      }
    }
  }

  slab(chip, 3.59, 3.09, .022, .12, materials.glow, -.071);
  const lid = group(root);
  slab(lid, 3.83, 3.3, .31, .25, materials.silver);
  slab(lid, 3.51, 2.98, .064, .17, materials.iron, .153);
  const inset = slab(lid, 1.31, 1.31, .071, .15, materials.dark, .183);
  inset.rotation.y = Math.PI / 4;
  const trim = slab(lid, 1.04, 1.04, .057, .13, materials.glow, .227);
  trim.rotation.y = Math.PI / 4;
  const core = slab(lid, .92, .92, .07, .1, materials.amberGlass, .256);
  core.rotation.y = Math.PI / 4;
  const mark = group(lid);
  mark.rotation.y = Math.PI / 4;
  const white = new THREE.MeshBasicMaterial({ color: 0xfff6dd, toneMapped: false });
  for (const direction of [-1, 1]) {
    const stroke = box(mark, white, -.139, .294, direction * .089, .29, .014, .066);
    stroke.rotation.y = direction * Math.PI / 4;
  }
  box(mark, white, .159, .294, .174, .245, .014, .066);
  slab(lid, 3.81, 3.28, .037, .23, materials.glow, -.16);
  fasteners(lid, 3.28, 2.76, .197, materials);
  for (const z of [-.97, .97]) {
    for (const side of [-1, 1]) {
      for (let index = 0; index < 6; index++) {
        box(lid, materials.dark, side * (1.14 + index * .09), .19, z, .019, .014, .34);
      }
    }
  }
  const layers = [base, pinGrid, chip, lid];
  const glass = [];
  for (const layer of layers) {
    const shell = new THREE.MeshPhysicalMaterial({
      color: 0x1257d1, transparent: true, opacity: 0, clearcoat: 1,
      roughness: .16, metalness: .25, depthWrite: false,
    });
    const panel = slab(layer, 4.22, 3.68, .086, .18, shell, .32);
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(panel.geometry, 10),
      new THREE.LineBasicMaterial({ color: 0x70ffff, transparent: true, depthWrite: false }));
    panel.add(outline);
    glass.push({ panel, outline });
    batchBlocks(layer);
  }
  return { root, layers, glass };
}

// Repeated contacts and die traces share one draw call per finish on each moving layer.
function batchBlocks(layer) {
  const groups = new Map();
  for (const object of layer.children) {
    if (object.geometry !== block) continue;
    const instances = groups.get(object.material) ?? [];
    instances.push(object);
    groups.set(object.material, instances);
  }
  for (const [material, objects] of groups) {
    const batch = new THREE.InstancedMesh(block, material, objects.length);
    objects.forEach((object, index) => {
      object.updateMatrix();
      batch.setMatrixAt(index, object.matrix);
      layer.remove(object);
    });
    layer.add(batch);
  }
}

function resume() {
  const root = group();
  const pages = [];
  const print = paintTexture(1024, (context, size) => {
    context.fillStyle = "#f2f1ff";
    context.fillRect(0, 0, size, size);
    context.fillStyle = "#1a2049";
    context.font = "69px Georgia";
    context.fillText("Sangramjeet Kumar", 103, 143);
    context.fillStyle = "#664ede";
    context.fillRect(106, 177, 780, 4);
    for (const [index, label] of ["EXPERIENCE", "PROJECTS", "EDUCATION"].entries()) {
      const y = 252 + index * 223;
      context.fillStyle = "#37305d";
      context.font = "30px monospace";
      context.fillText(label, 108, y);
      for (const [row, width] of [590, 740, 656, 440].entries()) context.fillRect(108, y + 30 + row * 24, width, 4);
    }
  });
  const sheets = [0x6255fb, 0xafaaff, 0xffffff].map(color => solid(color, .18, .43));
  for (let index = 0; index < 3; index++) {
    const page = group(root);
    const card = group(page);
    card.rotation.x = Math.PI / 2;
    slab(card, 2.47, 3.28, .052, .065, sheets[index]);
    if (index === 2) {
      const paper = new THREE.PlaneGeometry(2.35, 3.16).rotateX(-Math.PI / 2);
      mesh(card, paper, new THREE.MeshBasicMaterial({ map: print, toneMapped: false }), 0, .028, 0);
      const clasp = new THREE.CatmullRomCurve3([
        [.64, .085, -1.57], [.64, .085, -1.21], [.78, .085, -1.21],
        [.78, .085, -1.7], [.55, .085, -1.7], [.55, .085, -1.18],
      ].map(point => new THREE.Vector3(...point)));
      mesh(card, new THREE.TubeGeometry(clasp, 60, .028, 8), solid(0xffb55b, .62, .24));
    }
    pages.push(page);
  }
  return { root, pages };
}

export function createModels() {
  const brush = brushedMetal();
  const materials = {
    silver: solid(0xdfdfed, .76, .28, { map: brush, envMapIntensity: 1.34 }),
    iron: solid(0x7b7d90, .65, .28, { map: brush }),
    dark: solid(0x12121e, .51, .38),
    board: solid(0x211c27, .45, .49),
    copper: solid(0xf87932, .72, .32, { envMapIntensity: 1.35 }),
    gold: solid(0xd3a362, .81, .29, { envMapIntensity: 1.4 }),
    glow: light(0xff4109, 2.15),
    amberGlass: new THREE.MeshPhysicalMaterial({ color: 0xff5f12, metalness: .44, roughness: .24, clearcoat: 1, emissive: 0xe04b17, emissiveIntensity: .56 }),
  };
  const board = boardTexture();
  return {
    processor: processor(materials, board), chat: conversation(), mesh: network(),
    seats: cinema(), archive: laptop(), experience: employeeBadges(brush), resume: resume(), finishes: materials,
  };
}
