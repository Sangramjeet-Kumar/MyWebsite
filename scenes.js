import * as THREE from "./vendor/three.module.min.js";
import { createModels } from "./models.js";

const clamp = (value, minimum = 0, maximum = 1) => Math.min(maximum, Math.max(minimum, value));
const smooth = value => value * value * (3 - 2 * value);
const mix = (from, to, fraction) => from + (to - from) * fraction;

// Accent, atmospheric light, reflected fill, and the visible grid intensity.
const palettes = {
  processor: ["#ff9560", "#9a3917", "#52569c", 1],
  skills: ["#71dcff", "#0757be", "#2a86a8", .74],
  chat: ["#ff92dd", "#7130b5", "#ce297c", 0],
  mesh: ["#5af9ce", "#00665e", "#03419b", 0],
  seats: ["#ffc968", "#9f1233", "#e75025", .05],
  archive: ["#b9fa83", "#244c55", "#3f639e", .17],
  experience: ["#7be8ad", "#054637", "#2151a3", 0],
  resume: ["#b7acff", "#413e9b", "#8973cf", .19],
};

function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x2a292d);
  const panels = [
    { position: [-4, 4, 3], size: [7, 4], color: 0xffddd0, brightness: 5.4 },
    { position: [4, 5, -3], size: [5, 3], color: 0xd5e3ff, brightness: 5 },
    { position: [2, 3, 5], size: [1.1, 5], color: 0xffb57f, brightness: 3.5 },
    { position: [0, -3, 3], size: [7, 3], color: 0x7c6057, brightness: 1.5 },
    { position: [-4, 1, -4], size: [2, 5], color: 0xa3bbeb, brightness: 3.6 },
  ];
  for (const panel of panels) {
    const color = new THREE.Color(panel.color).multiplyScalar(panel.brightness);
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(...panel.size), new THREE.MeshBasicMaterial({ color }));
    lamp.position.set(...panel.position);
    lamp.lookAt(0, 0, 0);
    room.add(lamp);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(room, .032, .1, 30);
  generator.dispose();
  for (const panel of room.children) {
    panel.geometry.dispose();
    panel.material.dispose();
  }
  return environment;
}

function makeFloor() {
  const uniforms = { tint: { value: new THREE.Color() }, strength: { value: 1 }, time: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec2 worldPosition;
      void main() {
        vec4 point = modelMatrix * vec4(position, 1.0);
        worldPosition = point.xz;
        gl_Position = projectionMatrix * viewMatrix * point;
      }
    `,
    fragmentShader: `
      varying vec2 worldPosition;
      uniform vec3 tint;
      uniform float strength;
      uniform float time;
      void main() {
        vec2 scaled = worldPosition * 2.0;
        vec2 seam = abs(fract(scaled - 0.5) - 0.5) / (fwidth(scaled) + 0.001);
        float grid = 1.0 - min(min(seam.x, seam.y), 1.0);
        float radius = length((worldPosition) * vec2(0.92, 1.0));
        float bloom = exp(-radius * radius * 0.22);
        float ring = (1.0 - smoothstep(0.012, 0.064, abs(radius - 2.73))) * 0.12;
        float wave = (1.0 - smoothstep(0.012, 0.085, abs(radius - 1.9 - 1.7 * fract(time * 0.14)))) * 0.045;
        vec3 warm = tint;
        vec3 dust = vec3(0.34, 0.29, 0.29);
        vec3 color = mix(dust, warm, bloom);
        float opacity = grid * (0.035 + bloom * 0.3) * exp(-radius * 0.098) + bloom * 0.17 + ring + wave;
        gl_FragColor = vec4(color, opacity * strength);
        #include <colorspace_fragment>
      }
    `,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(95, 85).rotateX(-Math.PI / 2), material);
  return { floor, uniforms };
}

function makeDust() {
  const points = [];
  for (let index = 0; index < 120; index++) {
    const angle = index * 2.39996;
    const distance = 2.2 + (index % 41) * .152;
    points.push(Math.cos(angle) * distance, Math.sin(index * 1.13) * 3.1, Math.sin(angle) * distance);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.PointsMaterial({ color: 0xdcb29a, size: .032, transparent: true, opacity: .35, depthWrite: false });
  return new THREE.Points(geometry, material);
}

function updateProcessor(model, time, opening, skillBlend, skillFocus) {
  for (const [index, layer] of model.layers.entries()) {
    const rank = index - 1.5;
    const focus = skillFocus[index] * skillBlend;
    const { panel, outline } = model.glass[index];
    panel.visible = skillBlend > .005;
    panel.material.opacity = .09 * skillBlend + .35 * focus;
    outline.material.opacity = .14 * skillBlend + .59 * focus;
    layer.position.set(Math.sin(index * 1.56) * skillBlend * .44 + focus * .13,
      rank * (.51 + opening * .36 + skillBlend * .26) + Math.sin(time * 1.55 + index * .73) * .11 + focus * .17,
      Math.cos(index * 1.6) * skillBlend * .29 + focus * .46);
    layer.rotation.y = Math.sin(time * .72 + index * .89) * .025 + rank * skillBlend * .1 + focus * .13;
    layer.rotation.z = Math.sin(time * .62 + index * .73) * .014 + rank * skillBlend * .032;
  }
}

function updateResume(model, time, progress) {
  for (const [index, page] of model.pages.entries()) {
    const distance = index - 2;
    page.position.set(distance * (.28 + .23 * progress), Math.sin(time * 1.15 + index) * .1 + distance * .09, distance * .36);
    page.rotation.z = distance * -.08 + Math.sin(time * .62) * .022;
    page.rotation.y = distance * .055;
  }
}

export function mountWorld(canvas, chapters) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.11;

  const scene = new THREE.Scene();
  scene.environment = studio(renderer).texture;
  scene.fog = new THREE.FogExp2(0x171619, .032);

  const camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
  camera.position.set(0, 4.25, 11.6);
  camera.lookAt(0, 0, 0);
  const screenUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

  const key = new THREE.DirectionalLight(0xffe6ce, 2.45);
  key.position.set(0, 6, 5);
  const rim = new THREE.DirectionalLight(0xa1c2ff, 1.75);
  rim.position.set(4, 4, -6);
  const fill = new THREE.PointLight(0xff824b, 13, 11, 2);
  scene.add(key, rim, fill, new THREE.HemisphereLight(0xc4c9d4, 0x593d2d, 1.34));

  const { floor, uniforms } = makeFloor();
  const dust = makeDust();
  scene.add(floor, dust);
  const models = createModels();
  for (const chapter of chapters) {
    const model = models[chapter.dataset.stage];
    if (model) scene.add(model.root);
  }

  const footer = document.querySelector(".site-footer");
  const experience = document.querySelector("#experience");
  const secondRole = experience.querySelector(".position + .position");
  experience.dataset.active = "first";
  const secondAccent = new THREE.Color(0x83baff);
  const badgeColor = new THREE.Color();
  let swapStart = 0;
  let swapLength = 1;
  let badgeScale = 1;
  let badgeFocus = -1;
  let copyEdge;
  let badgeLift = 0;
  let footerTop = 0;
  let unitsPerPixel = 0;
  let compact = false;
  let scale = 1;
  const sceneBackdrop = document.querySelector(".world");
  const atmospheres = {};
  for (const [name, [accent, glow, secondary]] of Object.entries(palettes)) {
    const mist = document.createElement("div");
    mist.className = "atmosphere " + name;
    mist.style.setProperty("--glow", glow);
    mist.style.setProperty("--secondary", secondary);
    sceneBackdrop.prepend(mist);
    atmospheres[name] = { mist, accent: new THREE.Color(accent), glow: new THREE.Color(glow) };
  }
  const { finishes } = models;
  const metalTints = [
    [finishes.gold, 0xe5a455, 0x5edcff],
    [finishes.glow, 0xff4109, 0x04bfff],
    [finishes.copper, 0xf87932, 0x158aff],
    [finishes.iron, 0x7b7d90, 0x295cf7],
    [finishes.silver, 0xdfdfed, 0x96cbff],
    [finishes.amberGlass, 0xff5f12, 0x0090ff],
  ].map(([material, a, b]) => ({ material, from: new THREE.Color(a), to: new THREE.Color(b) }));
  let previousBlend;
  let previousStage;
  let timeline = [];
  let requestedFrame = 0;
  let lastTime = 0;
  let time = 0;
  let scroll = window.scrollY;
  let selectedLayer;
  const skillFocus = [0, 0, 0, 0];
  const pointer = new THREE.Vector2();
  const look = new THREE.Vector2();

  function measure() {
    footerTop = footer.getBoundingClientRect().top + window.scrollY;
    timeline = [...chapters].map(section => {
      const bounds = section.getBoundingClientRect();
      return { name: section.dataset.stage, top: bounds.top + window.scrollY, height: bounds.height };
    });
    // Align the exchange with the divider between internships, including
    // when wrapping or font changes move the second role further down.
    const sectionTop = experience.getBoundingClientRect().top;
    const divider = secondRole.getBoundingClientRect().top - sectionTop;
    swapLength = Math.min(innerHeight * .18, 172);
    swapStart = sectionTop + window.scrollY + Math.max(innerHeight * .025,
      divider - innerHeight * (compact ? .42 : .55));
    requestFrame();
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    compact = getComputedStyle(sceneBackdrop).getPropertyValue("--stacked").trim() === "1";
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const pixelBudget = Math.sqrt(3000000 / (width * height));
    renderer.setPixelRatio(Math.min(devicePixelRatio, pixelBudget, compact ? 1.45 : 1.65));
    renderer.setSize(width, height, false);
    const viewHeight = 2 * camera.position.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const viewWidth = viewHeight * camera.aspect;
    unitsPerPixel = viewHeight / height;
    badgeScale = compact ? Math.min(.645, viewWidth * .182) : Math.min(1.24, viewWidth * .086 * Math.min(1, 1660 / width));
    // Keep the models in the space reserved below the copy or beside it.
    const spread = Math.min(width, 1660);
    const shortScreen = compact ? clamp((700 - height) / 130) : 0;
    scale = compact ? Math.min(.49 - shortScreen * .16, viewWidth * .154) : Math.min(1.1, viewWidth * .087 * spread / width);
    const verticalOffset = compact ? .26 + .047 * shortScreen : .025;
    badgeLift = compact ? verticalOffset - .26 : 0;
    camera.setViewOffset(width, height, compact ? 0 : -spread * .235, -height * verticalOffset, width, height);
    floor.position.y = -scale * 2.46;
    measure();
  }

  function stageAt(position) {
    let current = timeline[0];
    for (const next of timeline.slice(1)) {
      // Hold the second badge in view before moving on to the resume.
      const begin = next.top - innerHeight * (next.name === "resume" ? .58 : .72);
      const end = next.top - innerHeight * .08;
      if (position < begin) break;
      if (position < end) {
        const blend = smooth(clamp((position - begin) / (end - begin)));
        return { current, next, blend };
      }
      current = next;
    }
    return { current, blend: 0 };
  }

  function setPalette(current, next, blend, focus) {
    if (previousStage === current && previousBlend === blend && focus === badgeFocus) return;
    const active = focus < .5 ? "first" : "second";
    if (experience.dataset.active !== active) experience.dataset.active = active;
    badgeFocus = focus;
    previousStage = current;
    previousBlend = blend;
    const a = atmospheres[current];
    const b = atmospheres[next ?? current];
    for (const stage of Object.values(atmospheres)) {
      stage.mist.style.opacity = stage === a ? 1 - blend : stage === b ? blend : 0;
    }
    badgeColor.copy(atmospheres.experience.accent).lerp(secondAccent, focus);
    uniforms.tint.value.copy(current === "experience" ? badgeColor : a.accent)
      .lerp(next === "experience" ? badgeColor : b.accent, blend);
    uniforms.strength.value = mix(palettes[current][3], palettes[next ?? current][3], blend);
    floor.visible = uniforms.strength.value > .001;
    dust.material.color.copy(uniforms.tint.value);
    fill.color.copy(a.glow).lerp(b.glow, blend);
    document.documentElement.style.setProperty("--accent", uniforms.tint.value.getStyle());
  }

  function place(model, weight, direction, angle, tilt, multiplier, drop = 0) {
    const { root } = model;
    root.visible = weight > .003;
    if (!root.visible) return;
    const shift = 1 - weight;
    root.position.set(shift * scale * direction * .93 + look.x * .22,
      -(compact ? drop : 0) - shift * scale * direction * 3.66 + Math.sin(time * 1.16) * .087,
      -shift * 3.4);
    root.rotation.set(tilt + look.y * .18 + shift * .26,
      angle + Math.sin(time * .67) * .119 + look.x * .36 + shift * direction * .86,
      Math.sin(time * .49) * .032 + shift * direction * .18);
    root.scale.setScalar(scale * multiplier * Math.sqrt(weight));
  }

  function animate(now) {
    requestedFrame = 0;
    if (document.hidden || !timeline.length) return;
    const delta = lastTime ? Math.min(.1, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;
    time += delta;
    const easing = 1 - Math.exp(-delta * 12);
    scroll = mix(scroll, window.scrollY, easing);
    look.lerp(pointer, easing * .54);

    const { current, next, blend } = stageAt(scroll);
    const enteringExperience = next?.name === "experience";
    const dominant = (blend < .5 ? current : next).name;
    const focus = smooth(clamp((scroll - swapStart) / swapLength));
    setPalette(current.name, next?.name, blend, focus);
    const progress = stage => clamp((scroll - stage.top + innerHeight * .24) / innerHeight);
    const weightOf = name => (current.name === name ? 1 - blend : 0) + (next?.name === name ? blend : 0);
    const skillBlend = weightOf("skills");
    const processorWeight = weightOf("processor") + skillBlend;
    const opening = 1 - Math.exp(-time * 2.8);
    place(models.processor, processorWeight, -1, -.68 + skillBlend * 1.17, .15 - skillBlend * .08, 1 - skillBlend * .08);
    if (models.processor.root.visible) {
      for (const [index, value] of skillFocus.entries()) {
        skillFocus[index] = mix(value, index === selectedLayer ? 1 : 0, easing);
      }
      for (const { material, from, to } of metalTints) {
        material.color.copy(from).lerp(to, skillBlend);
        if (material === finishes.glow || material === finishes.amberGlass) material.emissive.copy(material.color);
      }
      finishes.glow.emissiveIntensity = 1.95 + Math.sin(time * 3.2) * .56;
      updateProcessor(models.processor, time, opening, skillBlend, skillFocus);
    }
    for (const stage of timeline) {
      const model = models[stage.name];
      if (!model?.update) continue;
      const direction = next === stage ? 1 : -1;
      const isCinema = stage.name === "seats";
      const weight = weightOf(stage.name);
      if (stage.name === "experience") {
        const crossing = Math.sin(focus * Math.PI);
        place(model, weight, direction, 0, -.35, badgeScale / scale * (1 - .21 * crossing));
        if (!model.root.visible) continue;
        // Keep the printed faces close to the camera plane for readability.
        model.root.rotation.y *= .45;
        model.root.rotation.z *= .52;
        // Separate the models along the screen's vertical axis, independent
        // of camera tilt, window aspect ratio and scroll direction.
        if (enteringExperience) {
          const remaining = 1 - blend;
          const drop = compact ? .22 * remaining + .15 * remaining ** 3 : .27 * remaining;
          model.root.position.addScaledVector(screenUp, -drop * innerHeight * unitsPerPixel);
        }
        if (!compact) model.root.position.x += badgeScale * .2;
        if (compact) {
          const lift = badgeLift + clamp(.98 - (stage.top + stage.height - scroll) / innerHeight, 0, .46);
          const distance = lift * innerHeight * unitsPerPixel / camera.position.length();
          model.root.position.y += distance * camera.position.z;
          model.root.position.z -= distance * camera.position.y;
          const edge = Math.round(window.scrollY - stage.top + innerHeight * .54);
          if (edge !== copyEdge) {
            copyEdge = edge;
            experience.style.setProperty("--copy-edge", edge + "px");
          }
        }
        model.update(time, focus, delta, enteringExperience ? blend : 1);
        continue;
      }
      const leavingArchive = stage.name === "archive" && enteringExperience;
      // In stacked layouts the laptop needs to clear the text area sooner.
      const visibility = leavingArchive && compact ? 1 - smooth(clamp(blend / .53)) : weight;
      place(model, visibility, direction, 0, isCinema ? .07 : -.065, .99, isCinema ? .57 : .3);
      if (isCinema && !compact) model.root.position.y -= .31;
      if (!model.root.visible) continue;
      if (leavingArchive) {
        const lift = Math.pow(blend, 1.4) * (compact ? .22 : .6);
        model.root.position.addScaledVector(screenUp, lift * innerHeight * unitsPerPixel);
      }
      model.update(time, progress(stage), easing);
    }
    const paperScale = !compact && innerHeight < 500 ? .93 : 1.12;
    place(models.resume, weightOf("resume"), 1, -.31, -.28, paperScale, .17);
    if (models.resume.root.visible) {
      // Center the papers in the remaining space as the footer enters view.
      const covered = Math.max(0, scroll + innerHeight - footerTop);
      const lift = compact ? Math.max(0, covered - innerHeight * .035) : covered * .5;
      models.resume.root.position.y += lift * unitsPerPixel;
      updateResume(models.resume, time, progress(timeline.at(-1)));
    }

    dust.rotation.y = time * .058;
    dust.position.z = -1.8;
    fill.position.set(-1.4, -.52, 2.78);
    fill.intensity = 21 + 5 * Math.sin(time * 1.45);
    uniforms.time.value = time;

    if (canvas.dataset.stage !== dominant) canvas.dataset.stage = dominant;
    renderer.render(scene, camera);
    if (canvas.dataset.ready !== "true") canvas.dataset.ready = "true";
    requestFrame();
  }

  function requestFrame() {
    if (!requestedFrame) requestedFrame = requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse") pointer.set(event.clientX / innerWidth - .5, event.clientY / innerHeight - .5);
  }, { passive: true });
  document.addEventListener("visibilitychange", requestFrame);
  new ResizeObserver(measure).observe(document.querySelector("main"));
  resize();
  // Warm the project shaders while visitors read the introduction.
  if (renderer.extensions.has("KHR_parallel_shader_compile")) {
    requestAnimationFrame(() => renderer.compileAsync(scene, camera));
  }

  return {
    selectSkill(index) {
      selectedLayer = [2, 1, 0, 3][index];
      requestFrame();
    },
    selectProject(index) {
      models.archive.select(index);
      requestFrame();
    },
  };
}
