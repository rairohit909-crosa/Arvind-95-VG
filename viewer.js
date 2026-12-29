// Arvind pavilion viewer. Model units are metres. Plan (x right, y back, z up) maps to three.js (x, z, -y).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $ = id => document.getElementById(id);
const P = (x, y, z) => new THREE.Vector3(x, z, -y);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = matchMedia('(max-width:640px),(pointer:coarse)').matches;

// ---- camera views: position, target (plan coordinates)
const V = {
  home: [[-3.6, -7.2, 8.9], [7.3, 7.6, .3]], front: [[6.6, -11.5, 1.7], [7.5, 2, 1.8]], corner: [[21.5, -7, 2.4], [10, 4.4, 1.5]], led: [[6.6, .4, 1.65], [7.4, 6.5, 1.65]], timeline: [[7.6, 12.6, 1.65], [6.9, 8, 1.5]],
  aam: [[4.9, 5.1, 1.62], [.6, 4.5, 1.4]], envisol: [[4.3, 8.5, 1.75], [.6, 9.1, 1.3]], anker: [[4.4, 11.6, 1.65], [.4, 11.85, 1.4]], anup: [[5, 12, 1.7], [5, 15.8, 1.4]], arya: [[7.9, 12, 1.7], [7.9, 15.8, 1.4]], syntel: [[10.7, 12, 1.7], [10.7, 15.8, 1.4]],
  smart: [[11.6, 11.5, 1.75], [13.4, 15.8, 1.45]], csr: [[10.9, 6.2, 1.6], [13.1, 4.75, 1.4]], sus: [[11.2, 1.7, 1.6], [13.15, 2.75, 1.4]], lounge: [[10.9, 7.9, 1.7], [12.6, 11.4, .8]], top: [[7.5, 7.9, 21], [7.5, 8, 0]],
};
// ---- the nine zones, in walking order; poly is the floor outline
const POLY = {"1":[[0.12,0.42],[0.12,7.42],[0.74,7.22],[1.05,7.05],[1.37,6.73],[1.67,6.27],[1.78,5.93],[1.85,5.27],[2.02,4.34],[2.17,3.94],[2.63,3.17],[2.78,2.81],[2.97,2.09],[3.06,1.33],[2.95,0.42]],"2":[[0.12,7.62],[0.12,10.48],[2.1,10.48],[2.1,7.62]],"3":[[0.12,10.56],[0.12,13.32],[2.1,13.32],[2.1,10.56]],"4":[[3.68,13.4],[3.68,15.88],[6.36,15.88],[6.36,13.4]],"5":[[6.48,13.4],[6.48,15.88],[9.16,15.88],[9.16,13.4]],"6":[[9.28,13.4],[9.28,15.88],[11.96,15.88],[11.96,13.4]],"7":[[12.1,12.95],[12.1,15.88],[14.55,15.88],[14.55,12.95]],"9":[[13.95,1.75],[13.38,0.93],[12.87,1.25],[12.49,1.61],[12.1,2.16],[11.84,2.76],[11.71,3.36],[12.71,3.47],[12.83,2.96],[13.13,2.4],[13.41,2.1]],"8":[[12.7,3.7],[11.7,3.75],[11.74,4.14],[11.88,4.76],[12.15,5.34],[12.46,5.75],[13.07,6.28],[13.75,5.55],[13.18,5.05],[12.97,4.77],[12.78,4.28]]};
const ZONES = [
  ['aam', 'Advanced Materials', '10', '14.8', 'Materials that protect people and power industry. The largest zone, and the first stop inside.', ['Five mannequins: FR, high-visibility, aluminised, chemical and arc-flash wear', 'Composites counter with grating, tubes, honeycomb and carbon plate', 'Industrial filtration: filter bags, cage and media']],
  ['envisol', 'Arvind Envisol', '11', '5.7', 'Water treatment told through a model you can walk around.', ['Miniature treatment plant with clarifiers, basins and membrane skid', 'Large screen for business and technology films']],
  ['anker', 'Anker by Arvind', '12', '5.5', 'Dress materials that make traditional couture to remember.', ['Two dress forms with draped fabric', 'Walnut shelves with fabric rolls and folded cloth', 'Screen for collection films']],
  ['anup', 'Anup Engineering', '14', '6.6', 'Process equipment for critical duty, shown at table scale.', ['Three miniatures: heat exchanger, column and reactor', 'Bay 2.8 m wide, equal to Arya and Syntel']],
  ['arya', 'Arya Omnitalk', '15', '6.6', 'Connected people, vehicles and sites.', ['Two-way radios, base station and vehicle tracker', 'Touch totem for live demos', 'Bay 2.8 m wide, equal to Anup and Syntel']],
  ['syntel', 'Syntel by Arvind', '16', '6.6', 'Voice and communication systems for business.', ['Desk phones and an IP PBX on the counter', 'Touch totem for live demos', 'Bay 2.8 m wide, equal to Anup and Arya']],
  ['smart', 'Arvind SmartSpaces', '17', '7.2', 'Homes and developments, seen from a comfortable seat.', ['98 inch screen for projects', 'Tower model on a lit ledge', 'Discussion table with four chairs']],
  ['csr', 'Arvind Foundation', '19', '2.6', 'Community work and social impact, on its own crimson wall.', ['Panels on learning, livelihood and community', 'Beside Sustainability, separated by a gap so each keeps its identity']],
  ['sus', 'Sustainability', '18', '2.6', 'Environmental philosophy on a cream wall with living green.', ['Panels on water, energy and fibre', 'Planted base in walnut']],
];
// ---- design story: title, text, view, what the model shows
const STORY = [
  ['One thread, 95 years', 'Arvind began as a textile mill in 1931. The pavilion treats everything since then as one unbroken thread, running through materials, engineering, telecom, water, homes and community.', 'home', {}],
  ['A ribbon for a front', 'One cream fascia rises over the entrance, then sweeps down in a single curve. Twin lines of light trace its edge like the selvedge on cloth, and crimson tubes stand behind it like warp on a loom.', 'front', {}],
  ['The corner carries the name', 'Two sides face the aisles, so the ribbon turns the corner and lands there. The Arvind and 95 Years logos meet visitors from both directions.', 'corner', {}],
  ['The loom at the centre', 'A curved LED wall, 5.5 x 3.0 m, weaves threads of light behind a podium with the 95 sculpture. Touch totems change the pattern, and the back of the wall carries the 95-year timeline.', 'led', {led: 1}],
  ['One path, nine stops', 'A single route links the front ramp to the right ramp and passes every business. It is at least 2.1 m wide all the way, open to the sky of the hall, with no roofs and no dead ends.', 'top', {route: 1, marks: 1}],
  ['Cream, crimson, metal and cloth', 'Arvind’s own colours lead. Satin cream, crimson metal, terrazzo and boucle do the talking, with navy taken from the 95 logo and only a touch of walnut.', 'lounge', {swatch: 1}],
  ['Ready to be built', 'Behind the skins sit platform joists, wall studs, a fascia truss and an LED support frame, all inside the 3.5 m height limit. An engineer confirms the steel sizes before fabrication.', 'home', {frame: 1}],
];

const MODES = [
  {t: '', a: [.80, .05, .07], b: [.17, .008, .018], c: [1, .5, .3], s: 1},
  {t: '95 years, one thread', a: [.62, .05, .09], b: [.012, .03, .13], c: [1, .8, .6], s: .7},
  {t: 'Materials that protect', a: [.85, .28, .04], b: [.20, .04, .03], c: [1, .8, .45], s: 1.5},
  {t: 'Every drop, returned', a: [.02, .34, .42], b: [.01, .07, .16], c: [.6, 1, .95], s: .5},
];

// ---- renderer
const BG = '#3a0a14';
const canvas = $('c'), R = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.05;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false;
const S = new THREE.Scene(); S.background = new THREE.Color(BG); S.fog = new THREE.Fog(BG, 24, 60);
const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .26;
const cam = new THREE.PerspectiveCamera(50, 1, .05, 120);
const O = new OrbitControls(cam, canvas); O.enableDamping = true; O.dampingFactor = .08; O.maxPolarAngle = 1.53; O.minDistance = .6; O.maxDistance = 34;
const sun = new THREE.DirectionalLight('#fff0e2', 1.7); sun.position.copy(P(2, -6, 17)); sun.target.position.copy(P(7.5, 8, 0)); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40}); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5; S.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#ffe2d2', .75); fill.position.copy(P(22, -6, 8)); S.add(fill);
for (const [x, y, z, c, i, d] of [[7.4, 2.5, 2.6, '#ffd9c0', 5, 6], [1.4, 5.5, 2.5, '#ffd9b8', 10, 5], [7.8, 14, 2.9, '#ffd9b8', 14, 7], [12.6, 3.6, 2.6, '#ffd9b8', 8, 5]]) { const l = new THREE.PointLight(c, i, d, 1.8); l.position.copy(P(x, y, z)); S.add(l); }
const hall = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({color: '#4a0f1b', roughness: .5, metalness: 0, envMapIntensity: .25})); hall.rotation.x = -Math.PI / 2; hall.receiveShadow = true; S.add(hall);
let comp = null;
if (!small) { const rt = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}); comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(S, cam)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), .16, .45, 1.25)); comp.addPass(new OutputPass()); }
// the panel covers part of the canvas, so the camera is centred on the part left free
const free = () => { const w = innerWidth, h = innerHeight, p = $('panel').getBoundingClientRect(); if (document.body.classList.contains('wide')) return [w, h, 0, 0]; return w > 900 ? [w - p.width, h, -p.width / 2, 0] : [w, p.top, 0, (h - p.top) / 2]; };
const size = () => { const w = innerWidth, h = innerHeight, [fw, fh, ox, oy] = free(); R.setSize(w, h, false); comp?.setPixelRatio(R.getPixelRatio()); comp?.setSize(w, h); const half = Math.max(Math.tan(25 * Math.PI / 180), .62 * fh / fw) * h / fh; cam.aspect = w / h; cam.fov = Math.min(100, 2 * Math.atan(half) * 180 / Math.PI); cam.setViewOffset(w, h, ox, oy, w, h); };
addEventListener('resize', size); size();

// ---- LED wall shader
const txt = document.createElement('canvas'); txt.width = 1024; txt.height = 556; const tt = new THREE.CanvasTexture(txt); tt.colorSpace = THREE.SRGBColorSpace;
const word = new Image(); word.src = window.__ASSETS?.word || 'wordmark.png';
const LED = new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {t: {value: 2}, a: {value: new THREE.Vector3(...MODES[0].a)}, b: {value: new THREE.Vector3(...MODES[0].b)}, c: {value: new THREE.Vector3(...MODES[0].c)}, s: {value: 1}, m: {value: tt}},
  vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float t,s;uniform vec3 a,b,c;uniform sampler2D m;
  float fan(vec2 p,float n,float w,float ph){float x=abs(p.x-.5);float mid=.5+.06*sin(p.x*6.28+t*.5+ph);float k=(p.y-mid)/(2.5*pow(x,1.12)+.035);float e=smoothstep(.62,.5,abs(k));float f=fract(k*n+t*.12*s);float d=fwidth(k*n);return e*(.30+.9*(1.-smoothstep(w,w+d*1.5,abs(f-.5)))*smoothstep(.9,.35,d));}
  void main(){vec2 p=v;float r=length((p-vec2(.5,.5))*vec2(1.,.6));vec3 o=mix(b,b*.35,r*1.3);o+=a*fan(p,34.*s,.10,0.)*.85;o+=c*fan(p,9.,.035,.4)*.35*smoothstep(.04,.3,abs(p.x-.5));
  vec4 q=texture2D(m,vec2(v.x,v.y));float g=smoothstep(.35,.0,length((p-vec2(.5,.66))*vec2(1.,1.5)));o*=1.-.55*g;o=mix(o,q.rgb*1.05,q.a);gl_FragColor=vec4(o,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
let mode = 0; const from = {a: LED.uniforms.a.value.clone(), b: LED.uniforms.b.value.clone(), c: LED.uniforms.c.value.clone()}; let mix = 1;
function drawText() { const g = txt.getContext('2d'); g.clearRect(0, 0, 1024, 556); if (word.naturalWidth) { const w = mode ? 260 : 430, h = w * word.naturalHeight / word.naturalWidth; g.drawImage(word, 512 - w / 2, (mode ? 120 : 185) - h / 2, w, h); } if (MODES[mode].t) { g.font = '600 60px Montserrat,Arial'; g.fillStyle = '#fff5e6'; g.textAlign = 'center'; g.fillText(MODES[mode].t, 512, 245); } tt.needsUpdate = true; }
word.onload = drawText; document.fonts?.ready.then(drawText);
function setLED(n) { for (const k of 'abc') from[k].copy(LED.uniforms[k].value); mode = n; mix = 0; drawText(); }

// ---- model
const layers = {}, skins = [], mats = new Map(); let frameOn = false;
function fixMaterial(m) {
  const n = m.name;
  if (/^(Glass|GlassTint|Acrylic|Water)/.test(n)) return new THREE.MeshStandardMaterial({name: n, color: n === 'Water' ? '#3f97ab' : '#fff6f0', transparent: true, opacity: n === 'Water' ? .75 : .16, roughness: .05, metalness: .1, depthWrite: n === 'Water'});
  if (/^LED(warm|crimson|soft)|^Halo|^Sign/.test(n)) m.emissiveIntensity = n === 'LEDwarm' ? 1.9 : n === 'LEDcrimson' ? 2.4 : n === 'LEDsoft' ? 1.5 : n === 'SignCream' ? 1 : .25;
  else if (m.emissiveMap) m.emissiveIntensity = /^P_/.test(n) ? .55 : .85;
  m.sheen = 0; if (m.clearcoat) m.clearcoat = Math.min(m.clearcoat, .25);
  if (n === 'Logo95') m.emissiveIntensity = .3;
  if (n === 'MSFrame') { m.color.set('#9aa3ad'); m.metalness = .4; }
  for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 8;
  return m;
}
function setup(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    let p = o; while (p && !/^L_/.test(p.name)) p = p.parent; const key = p ? p.name.slice(2, 4) : '';
    o.userData.k = key; (layers[key] ??= []).push(o); const n = o.material.name;
    if (n === 'LED_Hero') { o.material = LED; o.userData.led = 1; }
    else { if (!mats.has(o.material)) mats.set(o.material, fixMaterial(o.material)); o.material = mats.get(o.material); if (n === 'UI') o.userData.led = 1; }
    o.castShadow = !/^LED|Glass|Halo|^S_/.test(n); o.receiveShadow = true;
    if (key !== '30') skins.push([o, o.material]);
  });
  S.add(g); show('30', false); R.shadowMap.needsUpdate = true;
}
const show = (k, v) => { for (const o of layers[k] || []) o.visible = v; };
const ghost = new THREE.MeshBasicMaterial({color: '#ffd8c4', transparent: true, opacity: .045, depthWrite: false, side: THREE.DoubleSide});
function setFrame(v) { frameOn = v; for (const [o, m] of skins) { o.material = v ? ghost : m; o.castShadow = !v; if (o.userData.k === '90') o.visible = false; } show('30', v); for (const o of layers['30'] || []) o.castShadow = v; S.environmentIntensity = v ? .6 : .26; R.shadowMap.needsUpdate = true; }

// ---- dimensions
const DG = new THREE.Group(); DG.visible = false; S.add(DG);
function label(s, p) { const k = document.createElement('canvas'); k.width = 512; k.height = 112; const g = k.getContext('2d'); g.fillStyle = '#fff5e6'; g.beginPath(); g.roundRect(4, 4, 504, 104, 24); g.fill(); g.fillStyle = '#9c1f2e'; g.font = '700 58px Montserrat,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, 60); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, toneMapped: false, sizeAttenuation: false})); q.scale.set(.15, .033, 1); q.position.copy(p); q.renderOrder = 9; DG.add(q); }
function dim(a, b, s, e = [0, 0, .18]) { const l = [a, b].map(q => P(...q)), t = P(...e).multiplyScalar(1); const v = [l[0], l[1], l[0].clone().add(t), l[0].clone().sub(t), l[1].clone().add(t), l[1].clone().sub(t)]; const o = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({color: '#ffb59a', depthTest: false, toneMapped: false})); o.renderOrder = 8; DG.add(o); label(s, l[0].clone().add(l[1]).multiplyScalar(.5)); }
function buildDims() { dim([0, -.8, .05], [15, -.8, .05], '15 m front', [0, .25, 0]); dim([15.8, 0, .05], [15.8, 16, .05], '16 m right', [.25, 0, 0]); dim([15.4, -.4, 0], [15.4, -.4, 3.5], '3.5 m high', [.2, 0, 0]); dim([4.9, 6.1, 3.62], [9.5, 7.0, 3.62], 'LED 5.5 x 3.0 m'); for (let i = 0; i < 3; i++) dim([3.62 + i * 2.8, 14.3, 3.2], [6.42 + i * 2.8, 14.3, 3.2], '2.8 m bay'); dim([6.3, 1.4, .12], [8.1, 1.4, .12], '1.8 m ramp', [0, .15, 0]); dim([15.3, 6.5, .12], [15.3, 8.3, .12], '1.8 m ramp', [.15, 0, 0]); }

// ---- walking: collision map (0.1 m cells, origin -6,-8), tap to go, keys, drag to look
const bits = Uint8Array.from(atob('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAAAAAAAAAAAAAAB//AAAAAAAAAAAAAAAAAAAAH//////gAAAAAAAAAAAAAAD//gAAAAAAAAAAAAAAAAAAAH//////wAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAH//////wAAAAAAAAAAAAAAD//4AAAAAAAAAAAAAAAAAAAH//////wAAAAAAAAAAAwAAD//8AAAAAAAAAAAAAAAAAAAH//////gAAAAAAAAAAB/8AD//+AAAAAAAAAAAAAAAAAAAH4AAAHwAAAAAAAAAAAB//BB///AAAAAAAAAAAAAAAAAAAH4AAADwAAAAAAAAAAAD//fgAA/gAAAAAAAAAAAAAAAAAAH/+AADgAAAAAAAAAAAD///gAA/gAAAAAAAAAAAAAAAAAAH/+AAAAAAAAAAAAAAAD///wAA/gAAAAAAAAAAAAAAAAAAH/+AAAAAAAAAAAAAAAD///wAA/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAAAD///wAA/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAAAD///wAA/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAAAD///4AA/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAAAAH+/wAA/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAAAAAA/AAA/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAAH/wAQAB4/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAA//4AAAD8/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAB//4AAAP8/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAD//8AAAf8/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAH//8AAA/4/gAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAP//+AAB/wfAAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAAf//+AAD/AAAAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAA///+AAH+AAAAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAB///+AAP4AAAAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAB///8AAPwAAAAAAAAAAAAAAAAAAAAAH//AAAAAAAAAAAAB///gAAfwAAAAAAAAAAAAAAAAAAAAAH/+AAAAAAAAAAAAB//+AAAfgAAAAAAAAAAAAAAAAAAAAAH/+AAAAAAAAAAAAA//wAAA/AAAAAAAAAAAAAAAAAAAAAAH/+AAeAAAAAAAAAA//AAAA/AAAAAAAAAAAAAAAAAAAAAAH/+AAeAAAAAAD/gAf4AAAB+AAAAAAAAAAAAAAAAAAAAAAH/8AAeAAAAAAP/4AfgAAAB+AAAAAAAAAAAAAAAAAAAAAAH/8AA+AAAAAA//+AMAAAAB+AAAAAAAAAAAAAAAAAAAAAAH/8AB8AAAAAB///AAAAAAB8AAAAAAAAAAAAAAAAAAAAAAH/8AB8AAAAAD///gAAAAAD8AAAAAAAAAAAAAAAAAAAAAAH/8AD4AAAHwH///wAAAAAD8AAAAAAAAAAAAAAAAAAAAAAH/8ADwAAAP4P///4AAAAAD8AAAAAAAAAAAAAAAAAAAAAAH/8ADwAAAP8f///8AAAAAD8AAAAAAAAAAAAAAAAAAAAAAH/8AAAAAAP8f///8PgAAAD8AAAAAAAAAAAAAAAAAAAAAAH//AAAAAAP8////+fwAAAD8AAAAAAAAAAAAAAAAAAAAAAH//wAAAAAP4////+f4AAAD8AAAAAAAAAAAAAAAAAAAAAAH//8AAAAAHw////+f4AAAB8AAAAAAAAAAAAAAAAAAAAAAH//8AAAAAAA////+f4AAAB8AAAAAAAAAAAAAAAAAAAAAAH//+AAAAAAB/////fwAAAB+AAAAAAAAAAAAAAAAAAAAAAH//+AAAAAAB/////PgAAAB+AAAAAAAAAAAAAAAAAAAAAAH//+AAAAAAB/////AAAAAB+AAAAAAAAAAAAAAAAAAAAAAH//+AAAAAAB/////AAAAAA/AAAAAAAAAAAAAAAAAAAAAAH///AAAAAAA////+AAAAAA/AAAAAAAAAAAAAAAAAAAAAAH///AAAAAAA////+AAAAAAfgAAAAAAAAAAAAAAAAAAAAAH///AAAAAAA////+AAAAAAfwAAAAAAAAAAAAAAAAAAAAAH///AAAAAAA////+AAAAAAP4AAAAAAAAAAAAAAAAAAAAAH///AAAAAAAf///8AAAAAAP8AAAAAAAAAAAAAAAAAAAAAH///AAAAAAAf///8AAAAAAH+AAAAAAAAAAAAAAAAAAAAAH///AAAAAAAP///4AAAAAAD/AAAAAAAAAAAAAAAAAAAAAH///AAAfgAAH///wAAAAAAB/gAAAAAAAAAAAAAAAAAAAAH///AAA/wAAD///gAAAAAAA/wAAAAAAAAAAAAAAAAAAAAH///AAA/wAAB///AAAAAAAAfwAAAAAAAAAAAAAAAAAAAAH///AAA/wAAA//+AAAAAAAAPwAAAAAAAAAAAAAAAAAAAAH///AAA/wAAAP/4AAAAAAAADgAAAAAAAAAAAAAAAAAAAAH///AAA/zgAAD/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//+AAA/3gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//+AAA//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//+AAA//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//+AAA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//+AAA//+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//8AAA///AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//8AAA///gAAAAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAH//8AAA///wAAAAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAH//8AAA///4AAAAAAP8AAAAAAAAAAAAAAAAAAAAAAAAAAH//4AAA///+AAAAABv8AAAAAAAAAAAAAAAAAAAAAAAAAAH//wAAA////gAAAAH/8AAAAAAAAAAAAAAAAAAAAAAAAAAH//AAAAAP//4AAAAf/8AAAAAAAAAAAAAAAAAAAAAAAAAAH/+AAAAAH//+AAAB//8AAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAD///wAAP//8AAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAB////gH///8AAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAA/////////8AAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAf////////8AAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAP////////8AAAAAAAAAAAAAAAAAAAAAAAAAAH4AAAAAAAD////////8AAAAAAAAAAAAAAAAAAAAAAAAAAH4f8AAAAAB////////8AAAAAAAAAAAAAAAAAAAAAAAAAAH5/+AAAAAAf///////8AAAAAAAAAAAAAAAAAAAAAAAAAAH7//AAAAAAH//////v8AAAAAAAAAAAAAAAAAAAAAAAAAAH7//gAAAAAB/////+AAAAAAAAAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAP////wAAAAAAAAAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAB///+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAD//AAAAAAAAPAAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAAAAAAAAADAfgAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAAAAAAAAAPw/wAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAH8AAAAAAAAf5/4AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAH8AAAAAAAA/5/4AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAH+AAAAAAAA///4AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAH+AAAAAAAA///4AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAH8AAAAAAAA///4AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAH8AHgAAAAA///wAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAAfwAAAAAf//gAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAA/4fgAAAP/+AAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAA/8/wAAAD//AAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAA/9/wAAAB//wAAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAA///4AAAH//4AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAA///4AAAP//8AAAAAAAAAAAAAAAAAAAAH7//gAAAAAAAAA///4AAAf//8AAAAAAAAAAAAAAAAAAAAH7//AAAAAAADgAf//4AAAf//8AAAAAAAAAAAAAAAAAAAAH5/+AAAAABgP4AP//wAAAf//8AAAAAAAAAAAAAAAAAAAAH4f8AAAAAH4f8AH//gAAAf+f8AAAAAAAAAAAAAAAAAAAAH4AAAAAAAP8f8Af//AAAAf+f4AAAAAAAAAAAAAAAAAAAAH4AAAAAAAP+/+A//8AAAAP8PwAAAAAAAAAAAAAAAAAAAAH/nAAAAAAf//+B//+AAAAH4DAAAAAAAAAAAAAAAAAAAAAH//wAAAAAf//8D///AAAADwAAAAAAAAAAAAAAAAAAAAAAH//4AAAAAf//8D///gAAADwAAAAAAAAAAAAAAAAAAAAAAH//8AAAAAP//4D///gAAAH8AAAAAAAAAAAAAAAAAAAAAAH//8AAAAAP//wD///gAAAP+PwAAAAAAAAAAAAAAAAAAAAH//+AAAAAH//gB/3/gAAAf+f4AAAAAAAAAAAAAAAAAAAAH//+AAAAAB//wB/n/gAAAf+f8AAAAAAAAAAAAAAAAAAAAH//+AAAAAA//8A/D/gAAAf//8AAAAAAAAAAAAAAAAAAAAH//8AAAAAB//+AAB/AAAAf//8AAAAAAAAAAAAAAAAAAAAH//8AAAAAD//+AAA8AAAAP//8AAAAAAAAAAAAAAAAAAAAH//4AAAAAH///AAAAAAAAP//8AAAAAAAAAAAAAAAAAAAAH//wAAAAAH///AAAAAAAAD//8AAAAAAAAAAAAAAAAAAAAH/3AAAAAAP///AAAAAAAAB//4AAAAAAAAAAAAAAAAAAAAH/wAAAAAAP/v+AAAAAAAAH//gAAAAAAAAAAAAAAAAAAAAH/3AAAAAAH/H+AAAAAAAAf/+AAAAAAAAAAAAAAAAAAAAAH//wAAAAAH/D8AAAAAAAA///AAAAAAAAAAAAAAAAAAAAAH//4AAAAAD+AwAAAAAAAA///wAAAAAAAAAAAAAAAAAAAAH//8AAAAAA4AAAAAAAAAA///wOAAAAAAAAAAAAAAAAAAAH//8AAAAAAAAAAAAAAAAA///4fAAAAAAAAAAAAAAAAAAAH//+AAAAAAAAAAAAAAAAA///4fAAAAAAAAAAAAAAAAAAAH//+AAAAAAAAAAAAAAAAA/5/4fAAAAAAAAAAAAAAAAAAAH//+AAAAAAAAAAAAAAAAAf5/4fAAAAAAAAAAAAAAAAAAAH//8AAAAAAAAAAAAAAAAAPx/wfAAAAAAAAAAAAAAAAAAAH//8AAAAAAAAAAAAAAAAAAA/gfAAAAAAAAAAAAAAAAAAAH//4AAAAAAAAAAAAAAAAAAAPAfAAAAAAAAAAAAAAAAAAAH//wAAAAAAAAAAAAAAAAAAAPwfAAAAAAAAAAAAAAAAAAAH/nAAAAAAAAAAAAAAAAAAHwf4fAAAAAAAAAAAAAAAAAAAH//8AAAAAAAAAAAAAAAAAP8/8fAAAAAAAAAAAAAAAAAAAH///8AAAAAAAAAAAAAAAAf8/8fAAAAAAAAAAAAAAAAAAAH////gAAAAAAAAAAAAAAAf+/8fAAAAAAAAAAAAAAAAAAAH////4AAAAAAAAAAAAAAAf//8fAAAAAAAAAAAAAAAAAAAH////8AAAAAAAAAAAAAAAf//8fAAAAAAAAAAAAAAAAAAAH////+AAAAAAAAAAAAAAAf//4fAAAAAAAAAAAAAAAAAAAH/////AAAAAAAAAAAAAAAf//4fAAAAAAAAAAAAAAAAAAAH/////gAAAAAAAAAAAAAAP//gfAAAAAAAAAAAAAAAAAAAH/////wAAAAAAAAAAAAAAH//AfAAAAAAAAAAAAAAAAAAAH/////wAAAAAAAAAAAAAAA//4fAAAAAAAAAAAAAAAAAAAH/////5wAAAHAAAAcAAABx//8fAAAAAAAAAAAAAAAAAAAH/////74AAAPgAAA+AAAD///+fAAAAAAAAAAAAAAAAAAAH//////4/+APj/4f+P/h////+fAAAAAAAAAAAAAAAAAAAH/////////4P////////////+fAAAAAAAAAAAAAAAAAAAH/////////8P////////////+fAAAAAAAAAAAAAAAAAAAH/////////8P///////////f+fAAAAAAAAAAAAAAAAAAAH/////////8P///////////P+fAAAAAAAAAAAAAAAAAAAH/////////8P///////////P8fAAAAAAAAAAAAAAAAAAAH/////////8P//////////+D4fAAAAAAAAAAAAAAAAAAAH/////////8P///w////D78AAfAAAAAAAAAAAAAAAAAAAH/////////8P///w////D4AAAfAAAAAAAAAAAAAAAAAAAH/////////4P///g///+D4AAAfAAAAAAAAAAAAAAAAAAAH//////4AAAPgAAA+AAAD/////AAAAAAAAAAAAAAAAAAAH//////4AAAPgAAA+AAAD/////AAAAAAAAAAAAAAAAAAAH//////4AAAPgAAA+AAAD////+AAAAAAAAAAAAAAAAAAAH/////////////////////////gAAAAAAAAAAAAAAAAAAH/////////////////////////wAAAAAAAAAAAAAAAAAAH/////////////////////////wAAAAAAAAAAAAAAAAAAH/////////////////////////wAAAAAAAAAAAAAAAAAAH/////////////////////////wAAAAAAAAAAAAAAAAAAD/////////////////////////gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='), c => c.charCodeAt(0));
const blocked = (x, y) => { const i = Math.floor((x + 6) / .1), j = Math.floor((y + 8) / .1); if (i < 0 || j < 0 || i >= 270 || j >= 250) return true; const n = j * 270 + i; return !!(bits[n >> 3] >> (7 - (n & 7)) & 1); };
const floorZ = (x, y) => (x < 0 || x > 15 || y < 0 || y > 16) ? 0 : (x > 6.3 && x < 8.1 && y < 1.2) ? .1 * y / 1.2 : (y > 6.5 && y < 8.3 && x > 13.8) ? .1 * (15 - x) / 1.2 : .1;
const ROUTE = [[7.2, 1.25], [7.1, 1.77], [6.82, 2.2], [6.32, 2.36], [5.8, 2.48], [5.31, 2.67], [4.82, 2.89], [4.38, 3.18], [4.04, 3.58], [3.8, 4.06], [3.63, 4.56], [3.48, 5.07], [3.38, 5.59], [3.31, 6.12], [3.24, 6.64], [3.17, 7.17], [3.11, 7.7], [3.06, 8.22], [3.05, 8.76], [3.05, 9.29], [3.08, 9.82], [3.14, 10.34], [3.27, 10.86], [3.44, 11.36], [3.66, 11.84], [3.97, 12.27], [4.38, 12.62], [4.83, 12.89], [5.32, 13.09], [5.83, 13.23], [6.36, 13.3], [6.89, 13.33], [7.42, 13.32], [7.95, 13.3], [8.48, 13.28], [9.01, 13.24], [9.54, 13.15], [10.04, 12.98], [10.47, 12.68], [10.83, 12.29], [11.09, 11.83], [11.23, 11.32], [11.27, 10.79], [11.29, 10.26], [11.31, 9.73], [11.33, 9.2], [11.34, 8.67], [11.35, 8.14], [11.34, 7.61], [11.32, 7.07], [11.3, 6.54], [11.32, 6.01], [11.4, 5.49], [11.76, 5.16], [12.11, 5.52], [12.31, 6.01], [12.56, 6.48], [12.85, 6.92], [13.23, 7.29], [13.75, 7.4]];
let walking = false, yaw = 0, pitch = 0, goal = null, pos = {x: 7.2, y: -1}; const keys = {};
const HINT = 'Drag to orbit, scroll or pinch to zoom. Tap a zone to open it.';
const press = id => $(id).getAttribute('aria-pressed') === 'true', setPress = (id, v) => $(id).setAttribute('aria-pressed', v);
function startWalk(x = 7.2, y = -1.4, ya = 0) { fly = null; walking = true; crowd(true); O.enabled = false; pos = {x, y}; yaw = ya; pitch = -.03; goal = null; setPress('walk', true); $('hint').textContent = small ? 'Tap the floor to move there. Drag to look around.' : 'Click the floor to move there, or use W A S D or the arrow keys. Drag to look around.'; }
function stopWalk() { walking = false; touring = 0; setPress('walk', false); setPress('tour', false); $('hint').textContent = HINT; O.enabled = true; const d = new THREE.Vector3(); cam.getWorldDirection(d); O.target.copy(cam.position).addScaledVector(d, 3); }
function step(dx, dy) { if (!blocked(pos.x + dx, pos.y)) pos.x += dx; if (!blocked(pos.x, pos.y + dy)) pos.y += dy; }
let touring = 0, tourS = 0, at = null; const STOPS = [[3, -1], [10, 0], [18, 1], [24, 2], [28, 3], [32, 4], [36, 5], [40, 6], [46, 6], [54, 7], [57, 8]]; const LOOK = {'-1': [7.4, 6.5], 0: [.9, 5], 1: [1, 9], 2: [.6, 11.9], 3: [5, 15.8], 4: [7.8, 15.8], 5: [10.6, 15.8], 6: [13.4, 15.8], 7: [13.1, 4.6], 8: [13.2, 2.8]};
function tourStep(dt) { tourS += dt * 1.15; const i = Math.min(ROUTE.length - 1.001, tourS), k = Math.floor(i), f = i - k, a = ROUTE[k], b = ROUTE[k + 1]; pos.x = a[0] + (b[0] - a[0]) * f; pos.y = a[1] + (b[1] - a[1]) * f; let n = STOPS[0][1]; for (const s of STOPS) if (i >= s[0] - 4) n = s[1]; if (n !== at) { at = n; $('hint').textContent = n < 0 ? 'Tour: the curved LED wall and 95 podium.' : 'Tour, stop ' + (n + 1) + ' of 9: ' + ZONES[n][1] + '. ' + ZONES[n][4]; lit = n; } const L = LOOK[n]; const want = Math.atan2(L[0] - pos.x, L[1] - pos.y); let dy = ((want - yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; yaw += dy * Math.min(1, dt * 1.6); pitch += (-.04 - pitch) * dt; if (tourS >= ROUTE.length - 1.1) { stopWalk(); view('home'); } }

// ---- zone highlights: glowing floor outline, numbered marker
let lit = -1, marks = true; const HL = ZONES.map((z, i) => {
  const g = new THREE.Group(), pts = POLY[i + 1], sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  const fillM = new THREE.MeshBasicMaterial({color: '#ff5a55', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), fillM); f.rotation.x = -Math.PI / 2; f.position.y = .125; g.add(f);
  const edgeM = new THREE.MeshBasicMaterial({color: '#fff0da', transparent: true, opacity: 0, toneMapped: false}); const path = new THREE.CurvePath(); pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; path.add(new THREE.LineCurve3(P(p[0], p[1], .135), P(q[0], q[1], .135))); }); const e = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 24, .022, 5, false), edgeM); g.add(e);
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0] / pts.length; cy += p[1] / pts.length; }
  const k = document.createElement('canvas'); k.width = k.height = 128; const c = k.getContext('2d'); c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fillStyle = '#9c1f2e'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#fff5e6'; c.stroke(); c.fillStyle = '#fff5e6'; c.font = '700 66px Montserrat,Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 64, 69);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, toneMapped: false, sizeAttenuation: false})); s.position.copy(P(cx, cy, 3.95)); s.renderOrder = 10; s.userData.zone = i; g.add(s);
  const st = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P(cx, cy, .13), P(cx, cy, 3.8)]), new THREE.LineBasicMaterial({color: '#fff5e6', transparent: true, opacity: .7, toneMapped: false})); g.add(st);
  S.add(g); return {f: fillM, e: edgeM, s, st};
});
const routeM = new THREE.ShaderMaterial({transparent: true, depthTest: false, uniforms: {t: {value: 0}}, vertexShader: 'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float u;uniform float t;void main(){float d=fract(u*7.-t*.45);vec3 c=mix(vec3(.61,.12,.18),vec3(1.,.96,.9),smoothstep(.55,.95,d));gl_FragColor=vec4(c,1.);}'});
const routeL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[7.2, -1.2], ...ROUTE, [15.8, 7.4]].map(p => P(p[0], p[1], .3))), 400, .12, 8), routeM); routeL.renderOrder = 7; routeL.visible = false; S.add(routeL);

// ---- page state
let fly = null, tab = 'home', chap = 0, zone = -1, spin = false;
const wideView = v => v === 'home' || v === 'top';
function view(v, now) {
  if (walking) stopWalk(); const [fw, fh] = free(); const t = P(...V[v][1]), p = P(...V[v][0]);
  if (wideView(v) || v === 'front' || v === 'corner') { const k = Math.max(1, (v === 'front' || v === 'corner' ? 1.35 : 1.2) / Math.max(.62, fw / fh)); p.sub(t).multiplyScalar(k).add(t); }
  spin = false; O.autoRotate = false; fly = {p0: cam.position.clone(), t0: O.target.clone(), p, t, s: now || still ? 1 : 0, arc: wideView(v) ? 0 : 1, spin: v === 'home' && tab === 'home'};
  crowd(wideView(v) || v === 'front' || v === 'corner');
}
function crowd(v) { v = v && press('people') && !frameOn; if (layers['90']?.[0]?.visible !== v) { show('90', v); R.shadowMap.needsUpdate = true; } }
function scene(o = {}) { if (frameOn !== !!o.frame) setFrame(!!o.frame); setPress('frame', !!o.frame); DG.visible = !!o.dims; setPress('dims', !!o.dims); routeL.visible = !!o.route; marks = !!o.marks; lit = o.zone ?? -1; if ((o.led || 0) !== mode) setLED(o.led || 0); }
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
function open(t, i = -1, hash = true) {
  if (walking) stopWalk(); tab = t; document.body.dataset.tab = t; for (const b of $('tabs').children) b.setAttribute('aria-current', b.dataset.t === t ? 'page' : 'false'); for (const s of ['home', 'story', 'zones', 'explore']) $(s).hidden = s !== t;
  if (t === 'home') { scene({marks: 1}); view('home'); }
  if (t === 'story') { chap = Math.max(0, i); const [h, x, v, o] = STORY[chap]; $('sn').textContent = 'Part ' + (chap + 1) + ' of ' + STORY.length; $('sh').textContent = h; $('sp').textContent = x; $('sw').hidden = !o.swatch; [...$('dots').children].forEach((d, k) => d.setAttribute('aria-current', k === chap ? 'step' : 'false')); $('sback').disabled = !chap; $('snext').textContent = chap === STORY.length - 1 ? 'See the zones' : 'Next'; scene(o); view(v); }
  if (t === 'zones') {
    zone = i; [...$('keys').children].forEach((b, k) => { b.setAttribute('aria-current', k === i ? 'true' : 'false'); if (k === i && innerWidth <= 900) $('keys').scrollTo({left: b.offsetLeft - 60, behavior: still ? 'auto' : 'smooth'}); }); $('zone').hidden = i < 0; $('zall').hidden = i >= 0;
    if (i < 0) { scene({marks: 1}); view('home'); } else { const z = ZONES[i]; $('zh').textContent = z[1]; $('za').textContent = z[3] + ' m²'; $('zp').textContent = z[4]; $('zl').replaceChildren(...z[5].map(x => el('li', '', x))); scene({zone: i}); view(z[0]); }
  }
  if (t === 'explore') { scene({marks: 1}); view('home'); $('hint').textContent = HINT; }
  $('body').scrollTop = 0; size();
  if (hash) { const h = '#' + (t === 'zones' && i >= 0 ? 'zone-' + ZONES[i][0] : t === 'story' ? 'story-' + (chap + 1) : t); if (location.hash !== h) location.hash = h; }
}
function route() { const h = location.hash.slice(1), z = ZONES.findIndex(q => 'zone-' + q[0] === h), s = /^story-(\d)$/.exec(h); if (z >= 0) { if (tab !== 'zones' || zone !== z) open('zones', z, false); } else if (s && +s[1] <= STORY.length && +s[1] > 0) { if (tab !== 'story' || chap !== s[1] - 1) open('story', s[1] - 1, false); } else if (['home', 'story', 'zones', 'explore', ''].includes(h) && (tab !== (h || 'home') || (h === 'zones' && zone >= 0))) open(h || 'home', -1, false); }
addEventListener('hashchange', route);
for (const b of document.querySelectorAll('[data-t]')) b.onclick = () => open(b.dataset.t);
$('keys').append(...ZONES.map((z, i) => { const b = el('button'); b.id = 'k' + (i + 1); b.append(el('b', '', String(i + 1)), el('span', '', z[1])); b.onclick = () => open('zones', i); return b; }));
$('dots').append(...STORY.map((s, i) => { const b = el('button'); b.id = 'd' + (i + 1); b.setAttribute('aria-label', 'Part ' + (i + 1) + ', ' + s[0]); b.onclick = () => open('story', i); return b; }));
$('sback').onclick = () => open('story', chap - 1); $('snext').onclick = () => chap === STORY.length - 1 ? open('zones') : open('story', chap + 1);
$('zback').onclick = () => open('zones', (zone + 8) % 9); $('znext').onclick = () => open('zones', (zone + 1) % 9); $('zshow').onclick = () => open('zones');
$('views').append(...[['home', 'Overview'], ['front', 'Front'], ['corner', 'Corner'], ['led', 'LED wall'], ['timeline', 'Timeline'], ['lounge', 'Lounge'], ['top', 'Top']].map(([v, n]) => { const b = el('button', '', n); b.id = 'v-' + v; b.onclick = () => { marks = wideView(v); lit = -1; view(v); }; return b; }));
$('walk').onclick = () => { if (walking) { stopWalk(); view('home'); } else { scene({dims: press('dims')}); startWalk(); } };
$('tour').onclick = () => { if (touring) { stopWalk(); lit = -1; view('home'); } else { scene({}); startWalk(...ROUTE[0], 0); tourS = 0; touring = 1; at = null; setPress('walk', false); setPress('tour', true); } };
$('led').onclick = () => { setLED((mode + 1) % MODES.length); if (!walking) { marks = false; view('led'); } };
$('frame').onclick = () => { const v = !press('frame'); setPress('frame', v); setFrame(v); if (!v) crowd(true); };
$('dims').onclick = () => { const v = !press('dims'); setPress('dims', v); DG.visible = v; marks = !v; if (!walking) view('home'); };
$('people').onclick = () => { setPress('people', !press('people')); crowd(true); };
$('hide').onclick = () => { const w = document.body.classList.toggle('wide'); $('hide').textContent = w ? 'Show panel' : 'Hide panel'; $('hide').setAttribute('aria-expanded', !w); size(); };

const ray = new THREE.Raycaster(); let down = null;
canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: 0}; spin = false; O.autoRotate = false; if (walking) canvas.setPointerCapture(e.pointerId); else fly = null; });
canvas.addEventListener('wheel', () => { spin = false; O.autoRotate = false; if (!walking) fly = null; }, {passive: true});
canvas.addEventListener('pointermove', e => { if (!down) return; down.m = Math.max(down.m, Math.hypot(e.clientX - down.x, e.clientY - down.y)); if (walking && !touring) { yaw -= (e.clientX - down.lx) * .0032; pitch = Math.max(-1.1, Math.min(1, pitch + (e.clientY - down.ly) * .0032)); } down.lx = e.clientX; down.ly = e.clientY; });
canvas.addEventListener('pointercancel', () => { down = null; });
canvas.addEventListener('pointerup', e => {
  const d = down; down = null; if (!d || d.m > 6) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
  if (marks) { const m = ray.intersectObjects(HL.map(q => q.s), false)[0]; if (m) return open('zones', m.object.userData.zone); }
  const list = Object.entries(layers).filter(([k]) => k !== '90').flatMap(([, v]) => v).filter(o => o.visible); const h = ray.intersectObjects([...list, hall], false)[0]; if (!h) return;
  if (h.object.userData.led) return setLED((mode + 1) % MODES.length);
  const k = h.object.userData.k;
  if (walking) { if (!touring && (h.object === hall || ['01', '09'].includes(k)) && h.point.y < .2) goal = {x: h.point.x, y: -h.point.z}; return; }
  const i = ZONES.findIndex(z => z[2] === k); if (i >= 0) open('zones', i);
});
const MAP = {ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd'};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const n = +e.key; if (n >= 1 && n <= 9) return open('zones', n - 1);
  if (!walking && e.key === 'ArrowRight' && tab === 'story' && chap < STORY.length - 1) return open('story', chap + 1); if (!walking && e.key === 'ArrowLeft' && tab === 'story' && chap) return open('story', chap - 1);
  if (!walking && tab === 'zones' && zone >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) return open('zones', (zone + (e.key === 'ArrowRight' ? 1 : 8)) % 9);
  if (walking && !touring) { const k = MAP[e.key] || e.key.toLowerCase(); if (k.length === 1 && 'wasd'.includes(k)) { keys[k] = 1; e.preventDefault(); } } if (e.key === 'Escape' && walking) { stopWalk(); view('home'); }
});
addEventListener('keyup', e => { delete keys[MAP[e.key] || e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

// ---- loop
let last = performance.now(), T = 0;
function highlight(dt) {
  T += dt; const inside = walking, pulse = still ? .8 : .65 + .35 * Math.sin(T * 3), on = marks && !inside && !frameOn && !(fly && fly.arc); 
  HL.forEach((q, i) => { const sel = lit === i; const f = sel ? .10 + .10 * pulse : on ? .42 : 0, e = sel ? pulse : on ? .9 : 0, k = Math.min(1, dt * 6); q.f.opacity += (f - q.f.opacity) * k; q.e.opacity += (e - q.e.opacity) * k; q.s.visible = q.st.visible = on; const z = innerWidth <= 900 ? .055 : .047; q.s.scale.set(z, z, 1); });
  routeM.uniforms.t.value += still ? 0 : dt;
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; highlight(dt);
  if (!still) LED.uniforms.t.value += dt;
  if (mix < 1) { mix = Math.min(1, mix + dt * 1.6); for (const k of 'abc') LED.uniforms[k].value.copy(from[k]).lerp(new THREE.Vector3(...MODES[mode][k]), mix); LED.uniforms.s.value += (MODES[mode].s - LED.uniforms.s.value) * mix; }
  if (walking) {
    if (touring) tourStep(dt);
    else {
      const f = (keys.w || 0) - (keys.s || 0), r = (keys.d || 0) - (keys.a || 0), v = 2.1 * dt;
      if (f || r) { goal = null; step((Math.sin(yaw) * f + Math.cos(yaw) * r) * v, (Math.cos(yaw) * f - Math.sin(yaw) * r) * v); }
      else if (goal) { const dx = goal.x - pos.x, dy = goal.y - pos.y, l = Math.hypot(dx, dy), ox = pos.x, oy = pos.y; if (l > .08) step(dx / l * Math.min(l, v * 1.3), dy / l * Math.min(l, v * 1.3)); if (l <= .08 || Math.hypot(pos.x - ox, pos.y - oy) < v * .15) goal = null; }
    }
    if (walking) { cam.position.copy(P(pos.x, pos.y, floorZ(pos.x, pos.y) + 1.62)); cam.lookAt(cam.position.x + Math.sin(yaw) * Math.cos(pitch), cam.position.y + Math.sin(pitch), cam.position.z - Math.cos(yaw) * Math.cos(pitch)); }
  } else if (fly) {
    fly.s = Math.min(1, fly.s + dt / 1.6); const s = fly.s, e = s * s * s * (s * (6 * s - 15) + 10); cam.position.lerpVectors(fly.p0, fly.p, e); O.target.lerpVectors(fly.t0, fly.t, e); const far = fly.p0.distanceTo(fly.p); if (fly.arc && far > 3) cam.position.y += Math.sin(Math.PI * e) * Math.min(4, far * .35); cam.lookAt(O.target); if (s === 1) { spin = fly.spin && !still; fly = null; O.update(); }
  } else { O.autoRotate = spin; O.autoRotateSpeed = .45; O.update(); }
  comp ? comp.render() : R.render(S, cam);
  requestAnimationFrame(frame);
}

// ---- load with real progress
async function bytes() {
  if (window.__ASSETS?.glb) return Uint8Array.from(atob(window.__ASSETS.glb), c => c.charCodeAt(0)).buffer;
  const r = await fetch('model.glb'); if (!r.ok) throw new Error(r.status); const rd = r.body.getReader(), parts = [], all = 8117568; let n = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; $('bar').firstElementChild.style.width = Math.min(100, n / all * 100) + '%'; $('lt').textContent = 'Loading the 3D pavilion, ' + (n / 1048576).toFixed(1) + ' of ' + (all / 1048576).toFixed(1) + ' MB'; }
  return new Blob(parts).arrayBuffer();
}
try {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await bytes(), '');
  setup(g.scene); buildDims(); cam.position.copy(P(-13, -19, 13)); O.target.copy(P(7.5, 8, 1)); tab = ''; route(); if (!tab) open('home', -1, false);
  if (new URLSearchParams(location.search).has('test')) window.X = {open, cam, O, pos: () => pos, layers, startWalk};
  requestAnimationFrame(frame); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
} catch (e) { $('lt').textContent = 'The 3D model could not load here. Try a current Chrome, Edge or Safari with WebGL on.'; $('bar').hidden = true; console.error(e); }
