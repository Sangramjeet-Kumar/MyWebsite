import * as THREE from "./vendor/three.module.min.js";
import { part, rounded, bevel } from "./shapes.js";

const mix = THREE.MathUtils.lerp;
const badges = [
  {
    company: "FlyRank AI", role: "Backend AI Engineer Intern", dates: "Jul – Aug 2026",
    ink: "#f5fffa", accent: "#80ffad", dark: "#05261e", mid: "#0d623f",
    light: 0x56f19a,
  },
  {
    company: "IIT Jammu", role: "Summer Intern · AI & Automation", dates: "Jun – Jul 2026",
    ink: "#081e48", accent: "#0b419c", dark: "#afceff", mid: "#e3efff",
    light: 0x297fff,
  },
];

function texture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function printFace(ctx, spec, index) {
  const { ink, accent, dark, mid } = spec;
  const base = ctx.createLinearGradient(110, 0, 720, 1280);
  base.addColorStop(0, mid);
  base.addColorStop(.48, dark);
  base.addColorStop(1, index ? "#fafcff" : "#081c1b");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 960, 1280);

  // Guilloche lines are printed directly on the plate at texture resolution.
  ctx.lineWidth = 3;
  for (let row = 0; row < 44; row++) {
    ctx.beginPath();
    const phase = row / 43;
    for (let x = -4; x < 968; x += 4) {
      const t = x / 960;
      const y = index
        ? 465 + 124 * phase - 172 * Math.exp(-((t - .63 - phase * .14) ** 2) * 24)
          - 96 * Math.exp(-((t - .22 + phase * .06) ** 2) * 31)
        : 405 + phase * 110 + 76 * Math.sin(6.3 * t + 2.5 * phase) + 28 * Math.sin(11 * t - phase);
      ctx.lineTo(x, y);
    }
    if (index && row === 0) {
      const blue = ctx.createLinearGradient(0, 60, 930, 350);
      blue.addColorStop(0, "#103487");
      blue.addColorStop(1, "#2176ff");
      ctx.lineTo(964, 0);
      ctx.lineTo(-4, 0);
      ctx.fillStyle = blue;
      ctx.fill();
    }
    ctx.strokeStyle = index ? "#1558cf" : "#5dff93";
    ctx.globalAlpha = .22 + .68 * (1 - phase);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  function label(text, x, y, size, weight, color, width = 830) {
    ctx.font = weight + " " + size + 'px "DM Sans", "Segoe UI", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, width);
  }

  // Distinct abstract marks for the two portfolio illustrations.
  ctx.fillStyle = accent;
  ctx.save();
  ctx.translate(72, 177);
  if (index) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 59 + 26 * i);
      ctx.lineTo(53, 3 + 26 * i);
      ctx.lineTo(106, 59 + 26 * i);
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#dcefff";
      ctx.stroke();
    }
  } else {
    ctx.transform(1, 0, -.28, 1, 26, 0);
    for (let i = 0; i < 3; i++) ctx.fillRect(0, i * 36, 101 - i * 27, 25);
  }
  ctx.restore();
  label(spec.company, 212, 270, 100, 750, index ? "#fff" : ink, 675);
  label("Sangramjeet Kumar", 65, 727, 94, 690, ink);
  label(spec.role, 68, 819, 63, 550, accent);
  ctx.fillStyle = ink + "50";
  ctx.fillRect(68, 887, 824, 3);
  label(spec.dates, 68, 985, 63, 600, ink, 540);
  ctx.textAlign = "right";
  label("Remote", 892, 985, 56, 500, ink, 260);
  ctx.textAlign = "left";
  // Decorative bars only, with no encoded credential or personal number.
  ctx.fillStyle = ink;
  for (let x = 69, i = 0; x < 885; i++) {
    const w = [5, 12, 4, 7, 15, 5, 9, 3, 3, 8, 17][(i + index * 4) % 11];
    ctx.fillRect(x, 1073, w, 112);
    x += w + 5 + i % 4;
  }
  const finish = ctx.createLinearGradient(0, 0, 1100, 530);
  finish.addColorStop(0, "#ffffff20");
  finish.addColorStop(.24, "#ffffff03");
  finish.addColorStop(.65, "#ffffff00");
  finish.addColorStop(1, "#ffffff1a");
  ctx.fillStyle = finish;
  ctx.fillRect(0, 0, 960, 1280);
}

function panel(parent, material, w, h, corner, depth, y, z, edge = .012) {
  return part(parent, bevel(rounded(w, h, corner), depth, edge, 4), material, 0, y, z);
}

function frame(parent, material, w, h, corner, border, y, z) {
  const shape = rounded(w, h, corner);
  shape.holes.push(rounded(w - 2 * border, h - 2 * border, corner - border));
  return part(parent, bevel(shape, .032, .009, 3), material, 0, y, z);
}

function plate(parent, spec, index, steel, graphite) {
  const card = new THREE.Group();
  parent.add(card);
  const frost = new THREE.MeshPhysicalMaterial({
    color: spec.light, transparent: true, opacity: .47, roughness: .28,
    metalness: .18, clearcoat: .85, depthWrite: false,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: spec.light, emissive: spec.light, emissiveIntensity: .28, roughness: .26, metalness: .38,
  });
  // Card coordinates are relative to the swivel, not the center of the print.
  panel(card, steel, 2.69, 3.52, .193, .064, -1.99, 0, .03);
  frame(card, frost, 2.89, 3.72, .25, .108, -1.99, .009);
  frame(card, edge, 2.8, 3.63, .205, .021, -1.99, .065);
  frame(card, steel, 2.68, 3.53, .18, .044, -1.99, .077);
  const map = texture(960, 1280, ctx => printFace(ctx, spec, index));
  const face = new THREE.ShapeGeometry(rounded(2.61, 3.46, .143), 16);
  const { position, uv } = face.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) / 2.61 + .5, position.getY(i) / 3.46 + .5);
  }
  const print = new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });
  part(card, face, print, 0, -1.99, .089);
  const glass = new THREE.MeshPhysicalMaterial({
    transparent: true, opacity: .075, color: 0xa4d1e2, metalness: .72,
    roughness: .26, clearcoat: 1, clearcoatRoughness: .19, depthWrite: false,
  });
  part(card, face, glass, 0, -1.99, .092);

  panel(card, graphite, .61, .094, .046, .014, -.45, .11);
  frame(card, steel, .66, .146, .071, .022, -.45, .13);
  panel(card, graphite, .292, .448, .075, .038, -.218, .14);
  panel(card, steel, .24, .432, .069, .053, -.205, .179);
  part(card, new THREE.CylinderGeometry(.061, .061, .032, 24).rotateX(Math.PI / 2), graphite, 0, -.27, .219);
  part(card, new THREE.SphereGeometry(.046, 20, 12), steel, 0, -.27, .225);
  frame(card, steel, .416, .287, .071, .04, .094, .089);
  panel(card, graphite, .264, .123, .044, .079, -.008, .123);
  return { card, print, glass };
}

function redWebbing() {
  const cloth = texture(128, 256, ctx => {
    ctx.fillStyle = "#ec1531";
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 128; i += 4) {
      ctx.fillStyle = "#00000040";
      ctx.fillRect(i, 0, 2, 256);
    }
    for (let i = -128; i < 320; i += 8) {
      ctx.strokeStyle = "#ffb2aa50";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(64, i + 46);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
    for (const x of [6, 118]) {
      ctx.fillStyle = "#4c071a99";
      ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = "#ffffff99";
      for (let y = 0; y < 256; y += 16) ctx.fillRect(x, y, 3, 9);
    }
  });
  cloth.wrapT = THREE.RepeatWrapping;
  cloth.repeat.y = 9;
  return new THREE.MeshStandardMaterial({
    map: cloth, color: 0xffe2e0, roughness: .78, side: THREE.DoubleSide, vertexColors: true,
    emissive: 0x590012, emissiveIntensity: .38,
    transparent: true, depthWrite: false,
  });
}

function wovenBand(parent, material, side, steel) {
  const sections = 38;
  const strip = new THREE.PlaneGeometry(.37, 6, 1, sections);
  const pos = strip.attributes.position;
  const tint = new THREE.Float32BufferAttribute(new Float32Array(pos.count * 4), 4);
  for (let i = 0; i <= sections; i++) {
    const shade = .72 + .28 * Math.sin(i * .28 + side);
    tint.setXYZ(2 * i, shade, shade, shade);
    tint.setXYZ(2 * i + 1, shade, shade, shade);
  }
  strip.setAttribute("color", tint.setUsage(THREE.DynamicDrawUsage));
  let lastReveal;
  pos.setUsage(THREE.DynamicDrawUsage);
  const ribbon = part(parent, strip, material);
  ribbon.frustumCulled = false;
  const crimp = new THREE.Group();
  parent.add(crimp);
  const loop = material.clone();
  loop.setValues({ vertexColors: false, transparent: false, depthWrite: true });
  panel(crimp, loop, .338, .236, .028, .045, .304, .105);
  panel(crimp, steel, .385, .125, .027, .054, .407, .112);
  return (pivot, swing, twist, reveal) => {
    // Keep a short loop at the clip and feather the free end as space opens.
    if (reveal !== lastReveal) {
      const length = .16 + .84 * reveal * reveal;
      for (let i = 0; i <= sections; i++) {
        const alpha = THREE.MathUtils.smoothstep(length - (1 - i / sections), 0, .16);
        tint.setW(2 * i, alpha);
        tint.setW(2 * i + 1, alpha);
      }
      tint.needsUpdate = true;
      lastReveal = reveal;
    }
    crimp.position.copy(pivot);
    crimp.rotation.z = swing;
    const x = pivot.x - Math.sin(swing) * .407;
    const y = pivot.y + Math.cos(swing) * .407;
    for (let i = 0; i <= sections; i++) {
      const t = 1 - i / sections;
      const turn = twist * t + side * Math.sin(t * 5) * .56;
      const cx = x + t * (side * 1.9 - x) - swing * Math.sin(t * Math.PI);
      const cy = y + 6 * t;
      const cz = pivot.z + .11 - .62 * t + .15 * Math.sin(t * 6);
      const dx = .181 * Math.cos(turn);
      const dz = .181 * Math.sin(turn);
      pos.setXYZ(2 * i, cx - dx, cy, cz - dz);
      pos.setXYZ(2 * i + 1, cx + dx, cy, cz + dz);
    }
    pos.needsUpdate = true;
    strip.computeVertexNormals();
  };
}

export function employeeBadges(brush) {
  const root = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: 0xe1ebf2, metalness: .88, roughness: .29, map: brush, envMapIntensity: 1.85,
  });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x152130, metalness: .7, roughness: .39 });
  const webbing = redWebbing();
  const pair = badges.map((spec, index) => {
    const side = index ? 1 : -1;
    return {
      ...plate(root, spec, index, steel, graphite), side,
      strap: wovenBand(root, webbing, side, steel),
      swing: 0, speed: 0, previousX: null,
    };
  });
  return {
    root,
    update(time, progress, delta, reveal = 1) {
      const crossing = Math.sin(Math.PI * progress);
      for (const badge of pair) {
        const { card, side, print, glass, strap } = badge;
        const front = side === 1 ? progress : 1 - progress;
        const x = side * (mix(1.12, .44, front) + .74 * crossing);
        const drive = badge.previousX === null ? 0 : x - badge.previousX;
        badge.previousX = x;
        // Damped pendulum about the clip. Horizontal support movement
        // imparts a kick, integrated in small steps even after a slow frame.
        badge.speed -= drive * 1.38;
        const steps = Math.ceil(delta * 120) || 1;
        const dt = delta / steps;
        for (let i = 0; i < steps; i++) {
          const torque = -35 * Math.sin(badge.swing) - 4.8 * badge.speed + .82 * Math.sin(time * 1.65 + side);
          badge.speed += torque * dt;
          badge.swing += badge.speed * dt;
        }
        // Straighten the plates as they pass, with clearance for the lower corners.
        const tilt = -side * (.105 + .07 * (1 - front)) * (1 - crossing)
          + badge.swing * (1 - .86 * crossing);
        card.position.set(x, 2.04 - .59 * front + .048 * Math.cos(time * 1.17 + side), mix(-.81, .56, front) - .44 * crossing);
        card.rotation.set(.018 * Math.cos(time + side), -side * (.115 + .47 * crossing) + .05 * Math.sin(time * .8 + side), tilt);
        print.color.setScalar(.54 + .46 * front);
        glass.opacity = .064 + crossing * .075;
        strap(card.position, -.48 * tilt, Math.sin(time * .86 + side) * .45, reveal);
      }
    },
  };
}
