import { part, rounded, bevel } from "./shapes.js";
import * as THREE from "./vendor/three.module.min.js";
import { archived } from "./profile.js";

const tau = Math.PI * 2;
const unitSphere = new THREE.SphereGeometry(1, 32, 24);
const ease = THREE.MathUtils.smoothstep;

function enamel(color, roughness = .25, metalness = .13) {
  return new THREE.MeshPhysicalMaterial({
    color, metalness, roughness, clearcoat: .62, clearcoatRoughness: .18,
    envMapIntensity: .72,
  });
}

function bright(color) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false });
}

function curve(parent, points, thickness, material) {
  const spine = new THREE.CatmullRomCurve3(points.map(coords => new THREE.Vector3(...coords)));
  return part(parent, new THREE.TubeGeometry(spine, 54, thickness, 8), material);
}

function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(.19, "#ffffff80");
  gradient.addColorStop(.5, "#ffffff1a");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

const glow = glowTexture();

function halo(parent, color, size, opacity = .7) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}

function bubble(parent, color, tailSide) {
  const shell = new THREE.Group();
  parent.add(shell);
  const shape = new THREE.Shape();
  shape.moveTo(-.71, -.66);
  shape.bezierCurveTo(-.72, -.8, -.87, -.96, -.97, -1.1);
  shape.bezierCurveTo(-.61, -1.06, -.38, -.92, -.19, -.67);
  shape.lineTo(.87, -.67);
  shape.bezierCurveTo(1.37, -.67, 1.48, -.35, 1.48, .04);
  shape.bezierCurveTo(1.48, .52, 1.26, .76, .8, .76);
  shape.lineTo(-.8, .76);
  shape.bezierCurveTo(-1.32, .76, -1.48, .5, -1.48, .04);
  shape.bezierCurveTo(-1.48, -.4, -1.28, -.66, -.71, -.66);
  const glass = enamel(color, .26, .18);
  glass.emissive.set(color);
  glass.emissiveIntensity = .23;
  const geometry = bevel(shape, .15, .155, 12);
  const positions = geometry.attributes.position;
  const colors = [];
  const shade = new THREE.Color();
  const bottom = new THREE.Color(tailSide === 1 ? 0x6e55df : 0xff4b98);
  const top = new THREE.Color(0xffffff);
  for (let index = 0; index < positions.count; index++) {
    const y = positions.getY(index) + positions.getX(index) * .28;
    shade.lerpColors(bottom, top, ease(y, -1.3, 1));
    colors.push(shade.r, shade.g, shade.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  glass.vertexColors = true;
  const body = part(shell, geometry, glass);
  body.scale.x = tailSide;
  return shell;
}

export function conversation() {
  const root = new THREE.Group();
  const typing = bubble(root, 0x5933fa, 1);
  const reply = bubble(root, 0xf02b89, -1);
  const porcelain = enamel(0xfafaff, .23, .05);
  const dots = [-.58, 0, .58].map(x => {
    const dot = part(typing, unitSphere, porcelain, x, .06, .265);
    dot.scale.set(.179, .179, .115);
    return dot;
  });

  const heart = new THREE.Shape();
  heart.moveTo(0, -.44);
  heart.bezierCurveTo(-.17, -.27, -.56, .013, -.48, .28);
  heart.bezierCurveTo(-.4, .53, -.12, .49, 0, .3);
  heart.bezierCurveTo(.12, .49, .4, .53, .48, .28);
  heart.bezierCurveTo(.56, .013, .17, -.27, 0, -.44);
  const reaction = part(reply, bevel(heart, .045, .061), porcelain, 0, .015, .27);

  const receipt = new THREE.Group();
  root.add(receipt);
  const mint = bright(0x83ffed);
  for (const x of [-.14, .12]) {
    curve(receipt, [[x - .23, 0, 0], [x - .07, -.15, 0], [x + .22, .19, 0]], .032, mint);
  }
  halo(receipt, 0x00baff, 1.2, .3);
  const sparks = [];
  for (const [x, y, size] of [[1.77, 1.24, .21], [2.06, .96, .095], [-1.93, -.26, .14]]) {
    const sparkle = new THREE.Group();
    sparkle.position.set(x, y, .22);
    root.add(sparkle);
    for (const rotation of [0, Math.PI / 2]) {
      const ray = part(sparkle, unitSphere, porcelain);
      ray.scale.set(size * .12, size, size * .12);
      ray.rotation.z = rotation;
    }
    halo(sparkle, 0xffabdf, .79, .55);
    sparks.push(sparkle);
  }
  return {
    root,
    update(time, progress) {
      const phase = (time + 2) % 4.8;
      const arrival = ease(phase, 1.05, 1.53) - ease(phase, 3.93, 4.68);
      const bounce = Math.sin(ease(phase, 1.4, 1.94) * Math.PI);
      typing.position.set(-.47, .61 + arrival * .2, -.32);
      typing.rotation.set(-.23, .35 + progress * .12, .1 + .045 * Math.sin(time));
      reply.position.set(.65, -.79 + arrival * .18 + bounce * .06, .61);
      reply.rotation.set(-.28, -.28, -.1 + .065 * Math.cos(time * 1.1));
      reply.scale.setScalar(.62 + arrival * .13 + bounce * .045);
      reaction.scale.setScalar(.61 + arrival * .39 + bounce * .24);
      receipt.position.set(-1.23, -.96, .53);
      receipt.scale.setScalar(.76 + arrival * .22);
      for (const [index, dot] of dots.entries()) {
        dot.position.y = .07 + .2 * Math.max(0, Math.sin(5.5 * time - index * 1.07)) ** 3;
      }
      sparks.forEach((item, i) => item.scale.setScalar(.85 + .28 * Math.sin(time * 2 + i)));
    },
  };
}

function globeSurface() {
  return new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 viewNormal;
      varying vec3 viewDirection;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        viewDirection = -p.xyz;
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader: `
      varying vec3 viewNormal;
      varying vec3 viewDirection;
      void main() {
        vec3 n = normalize(viewNormal);
        float edge = 1. - max(dot(n, normalize(viewDirection)), 0.);
        float light = max(0., dot(n, normalize(vec3(-.5, .7, .5))));
        vec3 base = mix(vec3(.001,.007,.025), vec3(.004,.115,.14), pow(light, 2.));
        vec3 color = base + vec3(.0,.39,.54) * pow(edge, 3.) + vec3(.4, 1., .8) * pow(edge, 14.);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }
    `,
  });
}

export function network() {
  const root = new THREE.Group();
  const globe = new THREE.Group();
  root.add(globe);
  const radius = 1.81;
  part(globe, new THREE.SphereGeometry(radius, 96, 64), globeSurface());
  const lattice = new THREE.IcosahedronGeometry(radius + .023, 9);
  const edges = new THREE.WireframeGeometry(lattice);
  lattice.dispose();
  globe.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
    color: 0x32ffda, transparent: true, opacity: .21, depthWrite: false,
  })));
  const dots = [];
  for (let row = 1; row < 110; row++) {
    const angle = row / 110 * Math.PI;
    const count = Math.ceil(Math.sin(angle) * 210);
    for (let col = 0; col < count; col++) {
      const longitude = col / count * tau;
      const field = Math.sin(longitude * 5 + angle * 4) + Math.sin(angle * 9 - longitude * 3) + Math.cos(longitude * 11 - angle * 7);
      if (field > -.42) dots.push(...new THREE.Vector3().setFromSphericalCoords(radius + .009, angle, longitude).toArray());
    }
  }
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute("position", new THREE.Float32BufferAttribute(dots, 3));
  globe.add(new THREE.Points(cloud, new THREE.PointsMaterial({
    color: 0x77ffdc, size: .018, transparent: true, opacity: .69, depthWrite: false,
  })));
  const nodes = [];
  const nodeCount = 27;
  const hub = bright(0xbaffeb);
  const beacon = bright(0xffed99);
  const ring = new THREE.TorusGeometry(.092, .009, 6, 32);
  const loops = new THREE.InstancedMesh(ring, hub, nodeCount);
  const pins = new THREE.InstancedMesh(unitSphere, hub, nodeCount);
  const marker = new THREE.Object3D();
  globe.add(loops, pins);
  for (let index = 0; index < nodeCount; index++) {
    const polar = Math.acos(1 - 2 * (index + .5) / nodeCount);
    const location = new THREE.Vector3().setFromSphericalCoords(radius + .031, polar, index * 2.4);
    marker.position.copy(location);
    marker.lookAt(location.clone().multiplyScalar(2));
    marker.scale.setScalar(1);
    marker.updateMatrix();
    loops.setMatrixAt(index, marker.matrix);
    marker.scale.setScalar(.041);
    marker.updateMatrix();
    pins.setMatrixAt(index, marker.matrix);
    halo(globe, 0x14ffba, .54).position.copy(location);
    nodes.push(location);
  }
  const arc = new THREE.LineBasicMaterial({ color: 0x62ffdc, transparent: true, opacity: .68 });
  const tracks = [];
  const segments = [];
  for (const [index, start] of nodes.entries()) {
    const end = nodes[(index + 5) % nodes.length];
    const lift = .36 + .16 * (index % 4);
    const samples = [];
    for (let step = 0; step <= 48; step++) {
      const t = step / 48;
      samples.push(start.clone().lerp(end, t).setLength(start.length() + Math.sin(t * Math.PI) * lift));
    }
    for (let i = 1; i < samples.length; i++) segments.push(samples[i - 1], samples[i]);
    const packet = part(globe, unitSphere, index % 3 ? beacon : hub);
    packet.scale.setScalar(.032);
    const flare = halo(globe, index % 3 ? 0xfde052 : 0x3effea, .43, .96);
    tracks.push({ samples, packet, flare });
  }
  globe.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segments), arc));
  const orbit = new THREE.TorusGeometry(2.65, .006, 5, 180);
  const outer = part(root, orbit, new THREE.MeshBasicMaterial({ color: 0x81fff1, opacity: .46, transparent: true }));
  outer.rotation.set(1.51, .3, -.19);
  halo(root, 0x07f6da, 7.6, .65).position.z = -.56;
  return {
    root,
    update(time, progress) {
      globe.rotation.set(.23, time * .16 + progress * .65, -.32);
      for (const [index, route] of tracks.entries()) {
        const fraction = (time * (.28 + .04 * (index % 4)) + index * .327) % 1;
        const sample = fraction * 48;
        const step = Math.floor(sample);
        route.packet.position.lerpVectors(route.samples[step], route.samples[step + 1], sample - step);
        route.flare.position.copy(route.packet.position);
      }
    },
  };
}

function ticketPrint(seatNumber) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 424;
  const ctx = canvas.getContext("2d");
  const foil = ctx.createLinearGradient(0, 0, 1000, 420);
  foil.addColorStop(0, "#ffa95a");
  foil.addColorStop(.4, "#ffebad");
  foil.addColorStop(1, "#ffb245");
  ctx.fillStyle = foil;
  ctx.fillRect(0, 0, 1200, 424);
  ctx.fillStyle = ctx.strokeStyle = "#49102a";
  ctx.lineWidth = 4;
  ctx.strokeRect(95, 29, 746, 366);
  ctx.setLineDash([14, 13]);
  ctx.beginPath();
  ctx.moveTo(880, 0);
  ctx.lineTo(880, 424);
  ctx.stroke();
  ctx.font = "bold 48px monospace";
  ctx.fillText("C I N E M A", 145, 114);
  ctx.font = "bold 116px Georgia";
  ctx.fillText("Admit One", 138, 250);
  ctx.font = "bold 46px monospace";
  ctx.fillText("SCREEN 03", 144, 346);
  ctx.font = "bold 68px monospace";
  ctx.fillText(`SEAT B${seatNumber}`, 508, 350);
  for (let x = 925; x < 1100;) {
    const width = 3 + (x % 9);
    ctx.fillRect(x, 47, width, 326);
    x += width + 3 + x % 5;
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function ticket(parent, map) {
  const outline = new THREE.Shape();
  outline.moveTo(-1.47, -.52);
  outline.lineTo(1.47, -.52);
  outline.lineTo(1.47, -.13);
  outline.absarc(1.47, 0, .13, -Math.PI / 2, -Math.PI * 1.5, true);
  outline.lineTo(1.47, .52);
  outline.lineTo(-1.47, .52);
  outline.lineTo(-1.47, .13);
  outline.absarc(-1.47, 0, .13, Math.PI / 2, -Math.PI / 2, true);
  outline.closePath();
  const geometry = bevel(outline, .034, .018, 3);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) / 2.94 + .5, position.getY(i) / 1.04 + .5);
  }
  return part(parent, geometry, [new THREE.MeshBasicMaterial({ map, toneMapped: false }), enamel(0xffb13d)]);
}

function chair(parent, fabric, frame, brass) {
  const seat = new THREE.Group();
  parent.add(seat);
  function pad(w, h, d, edge, material, x, y, z) {
    return part(seat, bevel(rounded(w, h, Math.min(w, h) * .23), d, edge, 4), material, x, y, z);
  }
  pad(.84, .14, .57, .05, frame, 0, -.18, .02);
  pad(.78, .088, .48, .085, fabric, 0, -.035, .06);
  pad(.83, .88, .061, .093, fabric, 0, .335, -.29).rotation.x = -.16;
  pad(.64, .55, .025, .079, fabric, 0, .383, -.165).rotation.x = -.16;
  pad(.65, .127, .038, .055, fabric, 0, .694, -.21).rotation.x = -.16;
  for (const side of [-1, 1]) {
    pad(.109, .3, .46, .046, frame, side * .55, -.037, .05);
    pad(.109, .03, .48, .06, fabric, side * .55, .131, .049);
    const cup = part(seat, new THREE.TorusGeometry(.058, .01, 6, 24), brass, side * .55, .21, .207);
    cup.rotation.x = Math.PI / 2;
  }
  return seat;
}

export function cinema() {
  const root = new THREE.Group();
  const velvet = new THREE.MeshPhysicalMaterial({
    color: 0xc10d32, roughness: .68, sheen: .8, sheenColor: 0xfa2253, sheenRoughness: .47,
  });
  const frame = enamel(0x18101d, .33, .46);
  const brass = enamel(0xed9542, .29, .64);
  const row = new THREE.Group();
  root.add(row);
  row.position.y = -.46;
  const template = chair(row, velvet, frame, brass);
  const seats = [-1, 0, 1].map((offset, index) => {
    const seat = template.clone();
    const fabric = velvet.clone();
    for (const pad of seat.children) if (pad.material === velvet) pad.material = fabric;
    seat.position.set(offset * 1.42, 0, -Math.abs(offset) * .18);
    seat.rotation.y = -.16 * offset;
    row.add(seat);
    return { seat, fabric, print: ticketPrint(index + 1) };
  });
  row.remove(template);
  const plinth = part(row, bevel(rounded(4.31, .17, .08), .83, .055), frame, 0, -.38, 0);
  part(plinth, bevel(rounded(4.1, .017, .008), .013, .002), bright(0xff9450), 0, 0, .471);
  const pass = ticket(root, seats[0].print);
  const amber = new THREE.Color(0xff921a);
  const hotPink = new THREE.Color(0xfd315d);
  const shine = halo(row, 0xff6638, 2.25, .48);
  const check = new THREE.Group();
  root.add(check);
  part(check, unitSphere, enamel(0x1dd7a4)).scale.set(.255, .255, .105);
  curve(check, [[-.115, 0, .108], [-.045, -.064, .11], [.108, .092, .109]], .021, bright(0xffffff));
  return {
    root,
    update(time, progress) {
      const cycle = time / 3.5;
      const active = Math.floor(cycle) % seats.length;
      const t = cycle % 1;
      const held = ease(t, 0, .22) - ease(t, .8, 1);
      const booked = ease(t, .24, .42) - ease(t, .78, .96);
      const current = seats[active];
      for (const [index, { seat, fabric }] of seats.entries()) {
        const lift = index === active ? held : 0;
        seat.position.y = lift * .32;
        fabric.color.copy(velvet.color).lerp(amber, lift).lerp(hotPink, lift * booked);
      }
      shine.position.copy(current.seat.position);
      shine.position.z += .64;
      shine.material.opacity = held * .29;
      pass.material[0].map = current.print;
      pass.position.set(current.seat.position.x * held * .32, 1.4 + .37 * held + .045 * Math.sin(time * 1.6), -.32 + booked * .32);
      pass.scale.setScalar(.82 + .18 * booked);
      pass.rotation.set(-.23, -.18 + progress * .26, .12 - held * .065 + Math.sin(time) * .045);
      check.position.copy(pass.position);
      check.position.x += 1.27;
      check.position.y -= .34;
      check.position.z += .38;
      check.scale.setScalar(booked);
      check.visible = booked > .001;
      row.rotation.y = -.19 + .2 * Math.sin(time * .64);
    },
  };
}

const iconColors = {
  board: "#2975ff",
  coffee: "#ff720b",
  health: "#f83167",
  key: "#00a77b",
  game: "#7430fb",
};

function editorScreen(parent) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 608;
  const ctx = canvas.getContext("2d");
  const background = ctx.createLinearGradient(0, 0, 900, 620);
  background.addColorStop(0, "#141f42");
  background.addColorStop(1, "#0b343d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1024, 608);
  ctx.fillStyle = "#1e3252";
  ctx.fillRect(0, 0, 1024, 63);
  for (const [i, color] of ["#ff7f75", "#ffcd79", "#82f8bf"].entries()) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(36 + i * 32, 32, 9, 0, tau);
    ctx.fill();
  }
  ctx.font = "25px monospace";
  ctx.fillStyle = "#b2cee6";
  ctx.fillText("projects.ts", 420, 40);
  ctx.font = "32px monospace";
  const lines = [
    ["#dbacff", "const projects = ["],
    ...archived.map(project => {
      const tint = new THREE.Color(iconColors[project.icon]).lerp(new THREE.Color(0xffffff), .38);
      return [tint.getStyle(), "  '" + project.title + "',"];
    }),
    ["#dbacff", "]"],
    ["#bfffb2", "export default projects"],
  ];
  for (const [index, [color, line]] of lines.entries()) {
    const y = 135 + index * 55;
    ctx.fillStyle = "#7289a6";
    ctx.fillText(String(index + 1), 32, y);
    ctx.fillStyle = color;
    ctx.fillText(line, 97, y);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const display = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  part(parent, new THREE.PlaneGeometry(3.51, 2.08), display, 0, 1.19, .078);
}

function notebookBody(parent) {
  const aluminum = new THREE.MeshStandardMaterial({ color: 0xabc3e2, metalness: .77, roughness: .29 });
  const graphite = enamel(0x121529, .46, .4);
  const base = new THREE.Group();
  base.rotation.x = -Math.PI / 2;
  base.position.set(0, -1.03, .11);
  parent.add(base);
  part(base, bevel(rounded(3.77, 2.24, .13), .086, .049), aluminum);
  part(base, bevel(rounded(1.17, .58, .062), .008, .01), enamel(0x71839d, .43, .58), 0, -.68, .093);
  part(base, bevel(rounded(3.38, 1.14, .067), .011, .017), graphite, 0, .37, .091);
  const keys = new THREE.InstancedMesh(bevel(rounded(.207, .16, .023), .016, .012, 2),
    enamel(0x363e57, .56, .24), 60);
  const key = new THREE.Object3D();
  let keyIndex = 0;
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 13; column++) {
      if (row === 4 && column >= 4 && column <= 8) continue;
      key.position.set((column - 6) * .252, .8 - row * .213, .12);
      key.updateMatrix();
      keys.setMatrixAt(keyIndex++, key.matrix);
    }
  }
  base.add(keys);
  part(base, bevel(rounded(1.21, .16, .022), .016, .012), keys.material, 0, -.052, .12);
  const lid = new THREE.Group();
  lid.position.set(0, -.97, -1);
  parent.add(lid);
  part(lid, bevel(rounded(3.8, 2.34, .12), .047, .033), aluminum, 0, 1.19);
  part(lid, bevel(rounded(3.72, 2.25, .085), .034, .022), graphite, 0, 1.19, .036);
  part(lid, unitSphere, bright(0xa1ffc7), 0, 2.283, .082).scale.setScalar(.016);
  editorScreen(lid);
  return lid;
}

function projectBadge(parent, icon, color) {
  const tile = new THREE.Group();
  parent.add(tile);
  const finish = enamel(color, .24, .21);
  finish.emissive.set(color);
  finish.emissiveIntensity = .16;
  part(tile, bevel(rounded(.73, .73, .155), .072, .068), finish);
  const white = enamel(0xffffff, .32, .04);
  white.emissive.set(0x555566);
  const bar = (x, y, width, height) => {
    const shape = rounded(width, height, Math.min(width, height) * .26);
    return part(tile, bevel(shape, .025, .009, 3), white, x, y, .123);
  };
  if (icon === "board") {
    for (const [i, height] of [.38, .25, .31].entries()) {
      bar((i - 1) * .168, .19 - height / 2, .103, height);
    }
  } else if (icon === "coffee") {
    bar(-.03, -.066, .315, .206);
    part(tile, new THREE.TorusGeometry(.077, .024, 7, 24), white, .144, -.043, .123);
    bar(-.01, -.227, .416, .021);
    for (const x of [-.09, .035]) {
      curve(tile, [[x, .103, .124], [x + .018, .163, .124], [x, .22, .124]], .017, white);
    }
  } else if (icon === "health") {
    bar(0, 0, .144, .46);
    bar(0, 0, .46, .144).position.z += .002;
  } else if (icon === "key") {
    part(tile, new THREE.TorusGeometry(.118, .036, 9, 32), white, -.104, .111, .123);
    bar(.088, -.082, .301, .053).rotation.z = -Math.PI / 4;
    bar(.195, -.133, .103, .046).rotation.z = Math.PI / 4;
  } else if (icon === "game") {
    const controller = new THREE.Shape();
    controller.moveTo(-.22, .073);
    controller.bezierCurveTo(-.18, .21, -.08, .123, 0, .123);
    controller.bezierCurveTo(.08, .123, .18, .21, .22, .073);
    controller.bezierCurveTo(.31, -.25, .2, -.21, .11, -.084);
    controller.lineTo(-.11, -.084);
    controller.bezierCurveTo(-.2, -.21, -.31, -.25, -.22, .073);
    part(tile, bevel(controller, .022, .017), white, 0, 0, .127);
    const ink = bright(0x532caa);
    for (const angle of [0, Math.PI / 2]) {
      part(tile, new THREE.BoxGeometry(.117, .038, .018), ink, -.121, .025, .16).rotation.z = angle;
    }
    for (const x of [.088, .161]) {
      part(tile, unitSphere, ink, x, x - .1, .16).scale.setScalar(.026);
    }
  }
  return tile;
}

export function laptop() {
  const root = new THREE.Group();
  const notebook = new THREE.Group();
  root.add(notebook);
  const lid = notebookBody(notebook);
  const badges = archived.map(({ icon }, index) => {
    const offset = index / Math.max(1, archived.length - 1) - .5;
    return {
      tile: projectBadge(root, icon, iconColors[icon]),
      x: 3.92 * offset,
      y: 1.97 - 4.6 * offset * offset,
      focus: 0,
    };
  });
  let selected = -1;
  return {
    root,
    select(index) { selected = index; },
    update(time, progress, easing) {
      notebook.rotation.y = -.21 + .18 * Math.sin(time * .66) + .31 * progress;
      notebook.position.y = -.32 + .05 * Math.cos(time * 1.4);
      lid.rotation.x = -.13 + .72 * (1 - ease(progress, 0, .18));
      for (const [index, badge] of badges.entries()) {
        const { tile, x, y } = badge;
        badge.focus += ((index === selected ? 1 : 0) - badge.focus) * easing;
        const phase = (time + 6.6 - index * .51) % 7;
        const pop = ease(phase, .03, .62) - ease(phase, 6.65, 6.97);
        const lift = Math.max(badge.focus, pop * ease(progress, .015 * index, .14 + .015 * index));
        const bounce = Math.sin(lift * Math.PI);
        tile.visible = lift > .01;
        tile.position.set(x * lift, -.08 + y * lift + .18 * bounce + .072 * Math.sin(time * 1.67 + index),
          -.61 + lift * 1.18 + badge.focus * .45);
        tile.scale.setScalar(lift * (.94 + .28 * badge.focus) + .13 * bounce);
        tile.rotation.set(-.19 + .08 * Math.sin(time + index), -.19 * x + .45 * bounce,
          -.12 * x + .075 * Math.cos(time * 1.31 + index));
      }
    },
  };
}
