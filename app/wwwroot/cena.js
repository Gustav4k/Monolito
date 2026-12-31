import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ALTURA = 6.6;
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.animar === 'nao';

export async function criarCena(canvas, { escolher, passar }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  cena.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  cam.position.set(6, 7, 17);
  const orb = new OrbitControls(cam, canvas);
  orb.target.set(0, ALTURA / 2, 0);
  Object.assign(orb, { enableDamping: true, enablePan: false, minDistance: 8, maxDistance: 30, maxPolarAngle: 1.62, autoRotate: true });

  const sol = new THREE.DirectionalLight(0xffffff, 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 9, bottom: -3, near: 1, far: 30 });
  sol.shadow.normalBias = 0.03;
  const chao = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.ShadowMaterial({ opacity: 0.3 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  const torre = new THREE.Group();
  cena.add(sol, chao, torre);

  const mat = { A: new THREE.MeshStandardMaterial(), B: new THREE.MeshStandardMaterial() };
  // Peça vazia: mesmo acabamento da cheia, porém translúcido.
  const vazio = { A: new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }), B: new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }) };
  const linha = new THREE.LineBasicMaterial({ transparent: true });
  const fantasma = new THREE.LineBasicMaterial({ transparent: true });
  // Corpo translúcido: dá volume ao acabamento Arame.
  const nevoa = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });

  const modelo = (await new GLTFLoader().loadAsync('kits.glb')).scene;
  const pecas = {}; // kit_chave -> { grupo, solidos, linhas, altura, y, giro, escala }
  for (const no of [...modelo.children]) {
    const solidos = [], linhas = [];
    const grupo = new THREE.Group();
    no.traverse(m => { if (m.isMesh) solidos.push(m); });
    for (const m of solidos) {
      m.userData.vazio = vazio[m.material.name];
      m.material = mat[m.material.name];
      m.castShadow = m.receiveShadow = true;
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), linha);
      l.raycast = () => {};
      m.userData.mat = m.material;
      grupo.add(m, l);
      linhas.push(l);
    }
    const altura = new THREE.Box3().setFromObject(grupo).max.y;
    grupo.visible = false;
    grupo.userData.chave = no.name.split('_')[1];
    torre.add(grupo);
    pecas[no.name] = { grupo, solidos, linhas, altura, y: 0, v: 0, caindo: false, giro: 0, escala: 1, cheia: false };
  }

  // Poeira que flutua e é empurrada a cada impacto
  const N = 260, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
  for (let i = 0; i < N * 3; i++) pos[i] = i % 3 === 1 ? Math.random() * 9 - 0.5 : (Math.random() - 0.5) * 14;
  const poeira = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({ size: 0.035, transparent: true, opacity: 0.6 }));
  poeira.frustumCulled = false;
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  onda.rotation.x = -Math.PI / 2;
  cena.add(poeira, onda);
  let tremor = 0, forcaOnda = 0;
  function impacto(y, forca) {
    if (parado) return;
    tremor = Math.max(tremor, forca * 0.09);
    forcaOnda = forca;
    onda.position.y = Math.max(0.02, y);
    onda.scale.setScalar(1);
    onda.material.opacity = Math.min(0.9, 0.45 + forca * 0.3);
    for (let i = 0; i < N; i++) {
      const x = pos[i * 3], dy = pos[i * 3 + 1] - y, z = pos[i * 3 + 2], d = Math.hypot(x, dy, z) + 0.5, f = forca * 5 / d;
      vel[i * 3] += x / d * f; vel[i * 3 + 1] += dy / d * f; vel[i * 3 + 2] += z / d * f;
    }
  }

  const mouse = new THREE.Vector2();
  canvas.parentElement.addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect();
    mouse.set((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5);
  });

  let est = null, foco = null, sobre = null, trabalhando = false, corpo = 1;
  const daTorre = () => est.ordem.map(k => pecas[`${est.visual.kit}_${k}`]);

  function atualizar(novo) {
    const v = novo.visual, primeira = !est, trocou = est?.kit !== v.kit;
    est = { ordem: [...novo.ordem].reverse(), visual: { ...v }, kit: v.kit };
    const noite = v.tema === 'noite';
    const acab = { gesso: [0.92, 0], verniz: [0.14, 0], cromo: [0.1, 1], arame: [1, 0] }[v.acabamento];
    mat.A.color.set(noite ? 0xf0f0f0 : 0x101010);
    mat.B.color.set(noite ? 0x101010 : 0xd4d4d4);
    if (v.acabamento === 'cromo') (noite ? mat.B : mat.A).color.set(0x3a3a3a);
    for (const m of [mat.A, mat.B]) [m.roughness, m.metalness] = acab;
    for (const k of ['A', 'B']) { vazio[k].color.copy(mat[k].color); [vazio[k].roughness, vazio[k].metalness] = acab; }
    linha.color.set(noite ? 0xffffff : 0x000000);
    for (const m of [fantasma, nevoa, poeira.material, onda.material]) m.color.copy(linha.color);
    cena.environmentIntensity = noite ? 0.45 : 0.8;
    chao.material.opacity = noite ? 0 : 0.22;
    const a = v.luz * Math.PI / 180;
    sol.position.set(Math.sin(a) * 9, 11, Math.cos(a) * 9);
    orb.autoRotateSpeed = v.giro * 6;
    orb.autoRotate = !parado && v.giro > 0;
    for (const p of Object.values(pecas)) p.grupo.visible = false;
    daTorre().forEach((p, i) => {
      const cheia = !!novo.campos[est.ordem[i]]?.trim();
      const cai = cheia && !p.cheia;
      const sai = !cheia && p.cheia;
      p.cheia = cheia;
      p.grupo.visible = true;
      const solido = cheia && v.acabamento !== 'arame';
      p.solidos.forEach(m => { m.material = v.acabamento === 'arame' ? nevoa : cheia ? m.userData.mat : m.userData.vazio; m.castShadow = solido; });
      p.linhas.forEach(l => { l.visible = !solido; l.material = cheia ? linha : fantasma; });
      if (!parado && (cai || trocou)) { p.y += primeira ? 5 + i * 1.6 : 2.2 + i * 0.5; p.v = 0; p.caindo = true; }
      else if (!parado && sai) { p.v = 14 + i * 3; p.caindo = true; }
    });
  }

  function medir() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    // Em palco estreito, abre o campo de visão para a torre caber na largura.
    cam.fov = Math.min(60, Math.max(28, 26 / cam.aspect));
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(canvas.parentElement);
  medir();

  const raio = new THREE.Raycaster(), pt = new THREE.Vector2();
  function acertar(e) {
    const b = canvas.getBoundingClientRect();
    pt.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2);
    raio.setFromCamera(pt, cam);
    return raio.intersectObjects(daTorre().flatMap(p => p.solidos), false)[0]?.object.parent.userData.chave ?? null;
  }
  let inicio = null;
  canvas.addEventListener('pointermove', e => {
    if (!est || e.buttons) return;
    const k = acertar(e);
    if (k !== sobre) { sobre = k; canvas.classList.toggle('sobre', !!k); passar(k); }
  });
  canvas.addEventListener('pointerleave', () => { if (sobre) { sobre = null; passar(null); } });
  canvas.addEventListener('pointerdown', e => { inicio = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (inicio && Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) < 5) { const k = acertar(e); if (k) escolher(k); }
    inicio = null;
  });

  let antes = performance.now();
  r.setAnimationLoop(agora => {
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    if (!est) return;
    const ir = f => parado ? 1 : 1 - Math.exp(-f * dt), v = est.visual;
    const vao = v.afastar + (trabalhando ? 0.4 : 0);
    const t = agora / 1000;
    fantasma.opacity = 0.3 + (parado ? 0 : Math.sin(t * 1.8) * 0.12);
    nevoa.opacity = 0.12;
    let y = 0;
    daTorre().forEach((p, i) => {
      const k = est.ordem[i];
      if (parado) p.y = y;
      else {
        p.v += ((y - p.y) * 170 - p.v * 15) * dt;
        p.y += p.v * dt;
        if (p.caindo && p.y <= y + 0.02) { p.caindo = false; impacto(p.y * corpo, p.cheia ? 0.8 : 0.25); }
      }
      const boia = parado ? 0 : Math.sin(t * 1.3 + i) * 0.14 * vao;
      if (trabalhando && !parado) p.giro += dt * (i % 2 ? -2.4 : 2.4);
      else {
        const alvo = i * v.torcer * Math.PI / 180;
        p.giro += (alvo + Math.round((p.giro - alvo) / (Math.PI * 2)) * Math.PI * 2 - p.giro) * ir(6);
      }
      p.escala += ((k === foco || k === sobre ? 1.13 : 1) - p.escala) * ir(12);
      p.grupo.position.y = p.y + boia;
      p.grupo.rotation.y = p.giro;
      const estica = Math.min(0.25, Math.abs(p.v) * 0.012);
      p.grupo.scale.set(p.escala * (1 - estica / 2), v.espessura * (1 + estica), p.escala * (1 - estica / 2));
      y += p.altura * v.espessura + vao;
    });
    corpo += (ALTURA / (y - vao) - corpo) * ir(8);
    torre.scale.setScalar(corpo);
    if (!parado) {
      torre.rotation.z += (-mouse.x * 0.07 - torre.rotation.z) * ir(4);
      torre.rotation.x += (mouse.y * 0.07 - torre.rotation.x) * ir(4);
      sol.intensity = trabalhando ? 3 + Math.sin(t * 9) * 1.6 : 3;
      for (let i = 0; i < N * 3; i++) { vel[i] *= Math.exp(-2.2 * dt); pos[i] += (vel[i] + Math.sin(t * 0.5 + i) * 0.05) * dt; if (Math.abs(pos[i]) > 10) pos[i] *= 0.6; }
      poeira.geometry.attributes.position.needsUpdate = true;
      onda.scale.addScalar(dt * (6 + forcaOnda * 7));
      onda.material.opacity *= Math.exp(-3.4 * dt);
      tremor *= Math.exp(-7 * dt);
    }
    orb.update(dt);
    // O tremor sai antes do próximo quadro para não acumular na câmera.
    const dx = Math.sin(t * 71) * tremor, dy = Math.sin(t * 89) * tremor;
    cam.position.x += dx; cam.position.y += dy;
    r.render(cena, cam);
    cam.position.x -= dx; cam.position.y -= dy;
  });

  const celebrar = () => { if (est) impacto(ALTURA / 2, 2.2); };
  return { atualizar, celebrar, focar: k => { foco = k; }, trabalhar: t => { trabalhando = t; } };
}
