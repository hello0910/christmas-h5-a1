"use strict";
/* 引擎做成可反复启动/销毁的函数：买家直达时自动启动一次；
   卖家预览在页内启动、返回目录时销毁，全程不跳转不 reload。 */
window.__startEngine = function (__styleObj, __engineParams) {
STYLE = __styleObj;
const __ac = new AbortController();
let __disposed = false, __rafId = 0;
const __on = function (target, type, fn) { target.addEventListener(type, fn, { signal: __ac.signal }); };
/* 重置舞台 DOM：上一款的文字/状态不带进下一款 */
(function resetStageDom() {
  document.body.classList.remove("opening-meteor", "opening-nebula", "opening-silhouette");
  const stage = document.getElementById("stage");
  stage.removeAttribute("style");
  const intro = document.getElementById("intro");
  intro.classList.remove("gone"); intro.style.display = "";
  document.getElementById("lightBtn").style.pointerEvents = "";
  document.getElementById("introText").removeAttribute("style");
  const ending = document.getElementById("ending");
  ending.classList.remove("show", "signed", "long-blessing");
  const blessing = document.getElementById("endingBlessing");
  blessing.innerHTML = ""; blessing.removeAttribute("style");
  document.getElementById("endingSign").removeAttribute("style");
  document.getElementById("touchHint").classList.remove("show");
  document.getElementById("fallback").style.display = "none";
})();
/* ============================================================
   粒子圣诞树 H5（竖屏手机版，原创代码与素材）· 60 款共用引擎，款式见上方 STYLES 配置
   创意主线「名字被极光唤醒」，三套开场用 ?opening= 切换（默认 meteor），
   第一帧就是成立的画面，点击后共用同一条主线：
   A meteor 流星破空：流星斜划夜空、星尘洒落点亮雪地与极光预辉，余烬汇成微光核；
      点击后光核爆发、星尘逐层长成树。
   B nebula 星云漩涡：银蓝暖金星云已在画面上方旋转、雪地有倒影光；
      点击后旋臂收束落下、逐层成树。
   C silhouette 树影剪影：胖树暗色剪影占满画面、银蓝轮廓光、极光在树后缓流、
      挂饰光点呼吸、树顶微星；点击后整树逐层点亮。
   共用主线：逐层成树 → 金色粒子汇聚成收件人的名字 → 名字收束进树顶星 →
   树顶星点亮、极光横贯天空 → 祝福逐字浮现、落款最后出现。
   接单改名：改下面 APP_CONFIG，或在链接后加参数覆盖：
   ?to=小明&from=小红&year=2026&heart=1&music=1&blessing=祝福语
   （msg= 是 blessing= 的旧别名；sign= 可整句定制落款，如 sign=永远爱你的小红）
   名字支持 1–6 字中文与长英文名（如 Alexander），过长自动缩放/分两行；
   祝福最多两行自动缩字号。空值与超长值都有安全回退。
   卖家预览：?formed=1 直接看成型画面；?frame=600x600 按指定尺寸预览；
   ?stage=intro|tornado|growing|name|climax|peak|hint|quiet 定格验收（intro 可加 &introT=秒 定格开场）；
   ?quality=0..3 强制画质档。开场切换：?opening=meteor|nebula|silhouette（可与定制参数叠加）
   ============================================================ */
const APP_CONFIG = {
  to: "小明",
  from: "小红",
  introText: "Merry Christmas", /* 开场只留这行小字，收件人名字成型后由粒子汇聚出现 */
  blessingText: "愿这个冬天，所有的光都为你亮起",
  blessing: "送给 {to} · 来自 {from}",
  year: "2026",
  showHeart: true,
  autoPlayMusic: true,
};

const params = __engineParams;
/* 开场方案：meteor 流星破空（默认）/ nebula 星云漩涡 / silhouette 树影剪影 */
const OPENING = ["meteor", "nebula", "silhouette"].indexOf(params.get("opening")) >= 0
  ? params.get("opening") : STYLE.opening;
document.body.classList.add("opening-" + OPENING);
/* 卖家定格开场某一秒验收（买家链接不用）：?stage=intro&introT=0.4 */
const INTRO_T = params.has("introT") ? Math.max(0, parseFloat(params.get("introT")) || 0) : null;
/* 定制文本清洗：去控制字符与尖括号、合并空白、按字素截断；
   空值/纯符号回退到安全文案，超长截断但不溢出画面 */
function sanitizeText(value, maxChars, fallback) {
  const cleaned = String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f<>\\]/g, "")
    .replace(/\s+/g, " ").trim();
  if (!cleaned || !/[A-Za-z0-9\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(cleaned)) return fallback;
  return Array.from(cleaned).slice(0, maxChars).join("").trim() || fallback;
}
if (params.has("to")) APP_CONFIG.to = sanitizeText(params.get("to"), 18, "你");
if (params.has("from")) APP_CONFIG.from = sanitizeText(params.get("from"), 18, "我");
if (params.has("year")) APP_CONFIG.year = (params.get("year") || "").replace(/[^0-9]/g, "").slice(0, 4) || "2026";
if (params.get("heart") !== null) APP_CONFIG.showHeart = params.get("heart") !== "0";
if (params.get("music") !== null) APP_CONFIG.autoPlayMusic = params.get("music") !== "0";
if (params.has("msg")) APP_CONFIG.blessingText = sanitizeText(params.get("msg"), 42, APP_CONFIG.blessingText);
if (params.has("blessing")) APP_CONFIG.blessingText = sanitizeText(params.get("blessing"), 42, APP_CONFIG.blessingText);
if (params.has("sign")) APP_CONFIG.blessing = sanitizeText(params.get("sign"), 30, APP_CONFIG.blessing);
APP_CONFIG.to = sanitizeText(APP_CONFIG.to, 18, "你");
APP_CONFIG.from = sanitizeText(APP_CONFIG.from, 18, "我");
APP_CONFIG.blessingText = sanitizeText(APP_CONFIG.blessingText, 42, "愿这个冬天，所有的光都为你亮起");

const fill = (s) => s.replace("{to}", APP_CONFIG.to).replace("{from}", APP_CONFIG.from);
(function () {
  document.getElementById("introText").textContent = APP_CONFIG.introText;
  const signEl = document.getElementById("endingSign");
  signEl.textContent = fill(APP_CONFIG.blessing);
  const signLen = Array.from(signEl.textContent).length;
  if (signLen > 14) {
    signEl.style.letterSpacing = signLen > 22 ? "0.10em" : "0.18em";
    signEl.style.textIndent = signEl.style.letterSpacing;
    signEl.style.fontSize = signLen > 22 ? "11px" : "12px";
  }
  const wrap = document.getElementById("endingBlessing");
  const blessingChars = Array.from(fill(APP_CONFIG.blessingText));
  if (blessingChars.length > 18) { // 长祝福：缩字号收字距，最多两行、不压落款
    document.getElementById("ending").classList.add("long-blessing");
    wrap.style.fontSize = blessingChars.length > 30 ? "12.5px" : "13.5px";
    wrap.style.letterSpacing = blessingChars.length > 30 ? "0.08em" : "0.14em";
    wrap.style.textIndent = wrap.style.letterSpacing;
  }
  blessingChars.forEach(function (ch, i) {
    const sp = document.createElement("span");
    sp.style.setProperty("--i", i);
    sp.textContent = ch === " " ? "\u00a0" : ch;
    wrap.appendChild(sp);
  });
})();
if (document.fonts && document.fonts.load) document.fonts.load('48px "Great Vibes"');

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 指定尺寸预览（?frame=600x600），正常打开时全屏 */
const frameMatch = /^(\d{3,4})x(\d{3,4})$/.exec(params.get("frame") || "");
const FRAME = frameMatch ? { w: +frameMatch[1], h: +frameMatch[2] } : null;
if (FRAME) {
  const st = document.getElementById("stage").style;
  st.inset = "auto"; st.left = "50%"; st.top = "50%";
  st.width = FRAME.w + "px"; st.height = FRAME.h + "px";
  st.transform = "translate(-50%,-50%)";
}

/* ---------- 性能分级 ---------- */
const ua = navigator.userAgent || "";
const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
const cores = navigator.hardwareConcurrency || 4;
const mem = navigator.deviceMemory || 4;
const lowEnd = cores <= 4 || mem <= 3;
const isWeChat = /MicroMessenger/i.test(ua);
const softwareGL = (function () { /* 软件渲染探测：这类设备粒子量与像素比直接降到底，先保流畅 */
  try {
    const probe = document.createElement("canvas").getContext("webgl2") ||
      document.createElement("canvas").getContext("webgl");
    if (!probe) return true;
    const dbg = probe.getExtension("WEBGL_debug_renderer_info");
    const name = dbg ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "") : "";
    const lose = probe.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return /swiftshader|llvmpipe|software|angle \(google/i.test(name);
  } catch (e) { return false; }
})();
const QUALITY = softwareGL ? 0.34 : lowEnd ? 0.62 : isMobile ? 0.82 : 1; // 性能轮：初始生成量按设备降档，初始化不堵主线程；运行时再分级抽稀/升档
const COUNT = (n) => Math.max(120, Math.round(n * QUALITY));

/* ---------- 自适应画质（售卖前 P0） ----------
   四档：像素比、树粒子、环境粒子、雪、烟花量一起分级。
   降级靠 drawRange 渐进抽稀（粒子生成顺序随机，抽稀不塌树形），
   名字/年份/爱心/彩灯不抽稀，保证记忆点在任何档位都清晰。
   降档阈值 42fps、升档要 57fps 持续 15 秒且冷却 20 秒，不反复横跳。 */
const QUALITY_LEVELS = [
  { pr: 2.0,  tree: 1.00, ambient: 1.00, snow: 1.00, fire: 1.00 },
  { pr: 1.6,  tree: 0.84, ambient: 0.76, snow: 0.70, fire: 0.75 },
  { pr: 1.3,  tree: 0.66, ambient: 0.56, snow: 0.45, fire: 0.55 },
  { pr: 1.05, tree: 0.50, ambient: 0.40, snow: 0.28, fire: 0.38 },
];
const forcedQuality = /^[0-3]$/.test(params.get("quality") || "") ? +params.get("quality") : null;
let qualityLevel = forcedQuality !== null ? forcedQuality
  : softwareGL ? 3 : (lowEnd && isWeChat) ? 2 : (lowEnd || isWeChat || isMobile) ? 1 : 0; /* 手机先稳帧，流畅后自动升档 */
const densityGroups = { tree: [], ambient: [], snow: [] };
let densityCurrent = Object.assign({}, QUALITY_LEVELS[qualityLevel]);
let densityTarget = Object.assign({}, QUALITY_LEVELS[qualityLevel]);
const DPR_CAP = softwareGL ? 1.0 : (isWeChat && /Android/i.test(ua)) ? 1.3 : /Android/i.test(ua) ? 1.6 : 2.0; /* 安卓高 DPR 是填充率杀手 */
let pixelRatioTarget = Math.min(window.devicePixelRatio || 1, QUALITY_LEVELS[qualityLevel].pr, DPR_CAP);
let lastQualityChangeAt = 0;
let measuredFps = 0;
function applyDensity() {
  ["tree", "ambient", "snow"].forEach(function (kind) {
    const f = densityCurrent[kind];
    densityGroups[kind].forEach(function (item) {
      item.geo.setDrawRange(0, Math.max(40, Math.floor(item.full * f)));
    });
  });
}
function setQualityLevel(level) {
  level = Math.min(3, Math.max(0, Math.round(level)));
  if (level === qualityLevel && forcedQuality === null) return qualityLevel;
  qualityLevel = level;
  densityTarget = Object.assign({}, QUALITY_LEVELS[level]);
  pixelRatioTarget = Math.min(window.devicePixelRatio || 1, QUALITY_LEVELS[level].pr, DPR_CAP);
  lastQualityChangeAt = performance.now();
  return qualityLevel;
}
/* 卖家/探针验收用（买家页不可见）：读当前档位与帧率，或强制切档看降级是否平滑 */
window.__h5Quality = {
  get level() { return qualityLevel; },
  get fps() { return Math.round(measuredFps); },
  get density() { return Object.assign({}, densityCurrent); },
  get pixelRatio() { return typeof pixelRatio === "number" ? pixelRatio : pixelRatioTarget; },
  get fireworks() { return typeof fireworks !== "undefined" ? fireworks.length : 0; },
  setLevel: setQualityLevel,
};

/* ---------- 基础场景 ----------
   不用整屏 Bloom 后期：上一版树在真机上被辉光糊成一团白光，
   而且不同手机表现不一致。辉光改成每颗粒子/挂饰/光线自带，
   亮度在任何设备上都和验收时看到的一样。 */
const canvas = document.getElementById("gl");
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: false,
    antialias: !(/Android/i.test(ua) && (lowEnd || isWeChat)), /* 安卓低端/微信关 MSAA，粒子画面几乎无损 */
    powerPreference: lowEnd ? "default" : "high-performance",
    failIfMajorPerformanceCaveat: false });
} catch (e) {
  document.getElementById("fallback").style.display = "flex";
  document.getElementById("intro").style.display = "none";
  throw e;
}
renderer.setClearColor(themedHex(0x010208), 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(41, 0.5, 0.1, 200);

/* 树形胖瘦退回 v3 各款比例（见 STYLES 数值表，04 最胖、02 高挑），
   conePow 0.64 + belly 0.05 让中段仍有鼓腹但不塌成一坨，
   顶部再单独收一截成尖汇入树顶星（尖角保留，不随胖瘦退回）。 */
const TREE_H = STYLE.treeH;
const TREE_BASE_Y = 0.15;
const TREE_R = STYLE.treeR;
const TV = topVariantOf(STYLE); /* 顶部样板预览时非空，6 款/买家为 null 走现行轮廓 */
const STAR_Y = TREE_BASE_Y + TREE_H + (TV ? TV.starOffset : 0.34);
const coneR = (t) => coneRadiusFor(STYLE, t); /* 与目录封面同一条树形数学 */

/* 相机取景：距离由宽高比反推，保证树、螺旋线、年份、爱心都不被裁。
   NEED_H = 成型画面在 z=0 平面至少要露出的半高，NEED_W = 至少半宽。 */
const LOOK_BASE = 3.0, NEED_H = 5.40 + (STYLE.treeH - 6.55) * 0.5, NEED_W = Math.max(3.04, STYLE.treeR + 0.38);
let LOOK_Y = LOOK_BASE;
const CAM_A = { pos: new THREE.Vector3(0, 5.1, 16.5), look: new THREE.Vector3(0, 1.12, 0) };
const CAM_B = { pos: new THREE.Vector3(0, 4.3, 12.5), look: new THREE.Vector3(0, LOOK_Y, 0) };
let viewHalfW = 3, viewHalfH = 5.6;
camera.position.copy(CAM_A.pos);
camera.lookAt(CAM_A.look);

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/* 全流程统一更柔的缓动：五次 smootherstep 两端速度都贴近零，
   阶段之间是化开而不是切换；相机用三次 easeInOut，起停都不顿挫 */
const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
const easeInOut = (v) => { v = clamp01(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // -1..1，中间密

/* ---------- 共用贴图（Canvas 原创绘制） ---------- */
function makeGlowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.45)");
  grad.addColorStop(0.65, "rgba(255,255,255,0.1)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
/* 树顶星去图形化：没有五角星轮廓，只有暖金实体小核 + 多层柔光晕 +
   极短细芒，像一团凝住的光，和树尖粒子簇自然融合，不像图标贴纸 */
function makeStarTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  // 多层光晕：外层极淡的银蓝、中层暖金、内层亮核前的一圈柔光
  [[128, "rgba(168,196,255,0.10)", "rgba(168,196,255,0)"],
   [92, "rgba(255,224,168,0.20)", "rgba(255,224,168,0)"],
   [56, "rgba(255,238,200,0.34)", "rgba(255,238,200,0)"]].forEach(function (layer) {
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, layer[0]);
    grad.addColorStop(0, layer[1]);
    grad.addColorStop(0.55, layer[1].replace(/0\.\d+\)$/, "0.05)"));
    grad.addColorStop(1, layer[2]);
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  });
  // 极短细芒：横竖略长、对角更短更淡，末端完全化开
  [[128, 66, 128, 190, 0.55], [66, 128, 190, 128, 0.55],
   [88, 88, 168, 168, 0.20], [168, 88, 88, 168, 0.20]].forEach(function (l) {
    const lg = g.createLinearGradient(l[0], l[1], l[2], l[3]);
    lg.addColorStop(0, "rgba(255,244,214,0)");
    lg.addColorStop(0.5, "rgba(255,244,214," + l[4] + ")");
    lg.addColorStop(1, "rgba(255,244,214,0)");
    g.strokeStyle = lg; g.lineWidth = 1.7; g.lineCap = "round";
    g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke();
  });
  // 暖金实体小核：中心近白、向外化成金色，边缘没有硬轮廓
  const core = g.createRadialGradient(128, 128, 0, 128, 128, 30);
  core.addColorStop(0, "rgba(255,255,250,1)");
  core.addColorStop(0.32, "rgba(255,246,222,0.96)");
  core.addColorStop(0.62, "rgba(255,226,166,0.62)");
  core.addColorStop(0.86, "rgba(246,198,110,0.20)");
  core.addColorStop(1, "rgba(246,198,110,0)");
  g.fillStyle = core;
  g.beginPath(); g.arc(128, 128, 30, 0, Math.PI * 2); g.fill();
  return new THREE.CanvasTexture(c);
}
/* 四角闪光（树上的小星芒） */
function makeSparkleTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 34);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  [[64, 2, 64, 126], [2, 64, 126, 64]].forEach(function (l) {
    const lg = g.createLinearGradient(l[0], l[1], l[2], l[3]);
    lg.addColorStop(0, "rgba(255,255,255,0)");
    lg.addColorStop(0.5, "rgba(255,255,255,0.72)");
    lg.addColorStop(1, "rgba(255,255,255,0)");
    g.strokeStyle = lg; g.lineWidth = 2;
    g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke();
  });
  return new THREE.CanvasTexture(c);
}
/* 细枝雪花：线条细、边缘柔，不要贴纸感 */
function makeSnowflakeTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 160;
  const g = c.getContext("2d");
  g.translate(80, 80);
  g.strokeStyle = "rgba(255,255,255,0.78)";
  g.lineCap = "round";
  g.shadowColor = "rgba(205,228,255,0.75)"; g.shadowBlur = 6;
  for (let arm = 0; arm < 6; arm++) {
    g.save(); g.rotate((arm * Math.PI) / 3);
    g.lineWidth = 2.1;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -70); g.stroke();
    [[-56, 15], [-40, 20], [-22, 15]].forEach(function (pair) {
      const y = pair[0], len = pair[1];
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, y); g.lineTo(-len * 0.7, y - len * 0.72);
      g.moveTo(0, y); g.lineTo(len * 0.7, y - len * 0.72);
      g.stroke();
    });
    g.beginPath();
    g.moveTo(0, -76); g.lineTo(-6, -66); g.lineTo(6, -66); g.closePath();
    g.fillStyle = "rgba(255,255,255,0.78)"; g.fill();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 2);
  g.fillStyle = "#ffffff"; g.fill();
  return new THREE.CanvasTexture(c);
}
const glowTex = makeGlowTexture();
const starTex = makeStarTexture();
const sparkleTex = makeSparkleTexture();
const flakeTex = makeSnowflakeTexture();

/* 小粒子的片元：实心小核 + 很快衰减的边，颗粒数得清、不糊 */
const FRAG_DOT = `
  varying vec3 vColor; varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 2.0) * 0.72 + smoothstep(0.78, 0.0, d) * 0.48;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }`;
const NOISE_GLSL = `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p){
    float v = 0.0; float a = 0.55;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
    return v;
  }`;

function pointsObject(geo, mat, order, densityKind) {
  const p = new THREE.Points(geo, mat);
  p.frustumCulled = false;
  p.renderOrder = order || 0;
  scene.add(p);
  if (densityKind && densityGroups[densityKind]) {
    densityGroups[densityKind].push({ geo: geo, full: geo.attributes.position.count });
    geo.setDrawRange(0, Math.max(40, Math.floor(geo.attributes.position.count * densityCurrent[densityKind])));
  }
  return p;
}
function shaderMat(opts) {
  return themedShaderMaterial(Object.assign({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }, opts));
}

/* ---------- 天空 + 极光（屏幕空间） ----------
   深蓝天顶 → 青蓝地平线的细腻渐变，叠极淡星云与一道斜尘光；
   uHorizon 随相机从开场（地平线高、天空占上部）化到成树机位，
   背景与远山/雪原始终是同一个世界，不换图。加抖动防渐变色带。 */
const backdropMat = themedShaderMaterial({
  depthWrite: false, depthTest: false,
  uniforms: { uAurora: { value: 0 }, uSweep: { value: -0.25 }, uTime: { value: 0 }, uHorizon: { value: 0.64 }, uPre: { value: 1 }, uRes: { value: new THREE.Vector2(800, 1200) } },
  vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `
    uniform float uAurora; uniform float uSweep; uniform float uTime; uniform float uHorizon; uniform float uPre; uniform vec2 uRes;
    ${NOISE_GLSL}
    // 极光去几何化：没有画出来的弧线——光幕的走向由多层噪声决定，
    // 疏密不一的细丝缓慢流动，边缘大面积羽化，像空气中的光而不是贴图。
    // feather 越大越弥散（开场预辉只剩若有若无的层次，没有明确轮廓）
    vec3 auroraBand(vec2 s, float aspect, float base, float seed, float gain, float feather) {
      float t = uTime * 0.022;
      float wave = base
        + (noise(vec2(s.x * 1.7 + seed * 3.1 + t * 0.55, seed)) - 0.5) * 0.085
        + (noise(vec2(s.x * 4.3 - seed * 1.7 - t * 0.38, seed * 2.3)) - 0.5) * 0.042
        + 0.010 * sin(s.x * 3.1 + seed + t * 1.1)
        - (s.x - 0.52) * 0.022;
      float d = s.y - wave;
      // 明暗沿光幕缓慢横向流动，整片光像在呼吸（幅度收小，不抢树身）
      float flow = 0.88 + 0.22 * noise(vec2(s.x * 2.0 - uTime * 0.020 + seed * 7.0, seed * 1.7));
      // 中央略让位给树顶星：偏心、渐变，不形成对称的几何缺口
      float centerGap = mix(0.58, 1.0, smoothstep(0.04, 0.40, abs(s.x - 0.54)));
      float coreW = mix(0.045, 0.105, feather);
      float core = exp(-pow(d / coreW, 2.0)) * mix(0.74, 1.0, smoothstep(0.04, 0.40, abs(s.x - 0.54)));
      float rim = exp(-pow((d + 0.020) / mix(0.020, 0.055, feather), 2.0)) * centerGap * (1.0 - feather * 0.85);
      // 细丝：横坐标先被低频噪声扭曲、再随垂落弯折，疏密成束、缓慢漂移，
      // 对比压得很低——是光的纹理，不是规整竖纹
      float warp = (noise(vec2(s.x * 2.3 + seed * 5.0, s.y * 0.9 - t * 0.6)) - 0.5) * 0.055
                 + (wave - s.y) * 0.10;
      float rays = noise(vec2((s.x + warp) * 64.0 * max(aspect, 0.55) + seed * 20.0 + uTime * 0.05, s.y * 0.65));
      rays = 0.86 + 0.22 * pow(rays, 1.6);
      rays *= 0.82 + 0.30 * noise(vec2(s.x * 6.5 - uTime * 0.028, seed * 3.0));
      rays = mix(rays, 1.0, feather * 0.65);
      float drop = mix(4.0, 2.4, feather) + 4.6 * noise(vec2(s.x * 3.4 + seed * 3.0, seed * 2.0));
      float curtain = (d < 0.0 ? exp(d * drop) : exp(-d * mix(12.0, 6.0, feather))) * centerGap;
      // 上方弥散的紫与粉，羽化范围拉大，自然过渡
      float purple = exp(-pow((d - 0.085) / mix(0.085, 0.14, feather), 2.0));
      float pink = exp(-pow((d - 0.175) / mix(0.070, 0.12, feather), 2.0));
      // 绿色降饱和向青蓝靠，紫粉接上：极光是背景光幕，不比树身艳
      vec3 col = vec3(0.13, 0.52, 0.42) * core * (0.100 + 0.090 * rays)
               + vec3(0.38, 0.78, 0.66) * rim * (0.020 + 0.032 * rays)
               + vec3(0.08, 0.38, 0.40) * curtain * rays * 0.092
               + vec3(0.10, 0.30, 0.48) * curtain * 0.038
               + vec3(0.34, 0.20, 0.62) * purple * (0.095 + 0.060 * rays)
               + vec3(0.58, 0.28, 0.50) * pink * 0.045;
      return col * gain * flow;
    }
    void main() {
      vec2 s = gl_FragCoord.xy / uRes;          // y: 0 底部 → 1 顶部
      float aspect = uRes.x / uRes.y;
      float hz = uHorizon;
      // 天空纵深：地平线青蓝微光 → 中空深蓝 → 天顶近黑靛蓝
      vec3 col = mix(vec3(0.052, 0.108, 0.158), vec3(0.020, 0.048, 0.098), smoothstep(hz, hz + 0.17, s.y));
      col = mix(col, vec3(0.014, 0.030, 0.066), smoothstep(hz + 0.15, 0.88, s.y));
      col = mix(col, vec3(0.009, 0.016, 0.040), smoothstep(0.84, 1.0, s.y));
      col = mix(vec3(0.007, 0.014, 0.034), col, smoothstep(hz - 0.30, hz, s.y));
      // 极淡星云：大尺度蓝紫云气缓慢漂移，只给天空空气感，不成形、不抢戏
      float skyMask = smoothstep(hz + 0.01, hz + 0.26, s.y) * (1.0 - smoothstep(0.88, 1.0, s.y));
      float neb = fbm(vec2(s.x * 3.1 + 7.0 + uTime * 0.004, s.y * 2.3 - 2.0));
      float neb2 = fbm(vec2(s.x * 4.6 - 3.0 - uTime * 0.003, s.y * 3.4 + 5.0));
      col += vec3(0.019, 0.038, 0.084) * smoothstep(0.46, 0.86, neb) * skyMask * 0.62;
      col += vec3(0.034, 0.017, 0.058) * smoothstep(0.56, 0.92, neb2) * skyMask * 0.52;
      // 一道斜落的星尘光带（银河的影子），被噪声打碎、若有若无
      float lane = exp(-pow((s.y - (1.02 - 0.42 * s.x)) / 0.17, 2.0));
      col += vec3(0.020, 0.030, 0.058) * lane * smoothstep(0.44, 0.82, fbm(s * vec2(5.0, 3.2) + 3.7)) * skyMask * 0.55;
      // 地平线一线青蓝微光，山脊剪影就压在这层光上
      col += vec3(0.030, 0.068, 0.088) * exp(-pow((s.y - hz) / 0.050, 2.0));
      col += vec3(0.012, 0.040, 0.032) * uAurora * exp(-pow((s.y - hz - 0.02) / 0.11, 2.0));
      // 未点燃的极光预辉：开场顶部只有若有若无的青紫层次，没有弧线轮廓
      col += auroraBand(s, aspect, 0.90, 1.3, 0.39, 1.0) * max(0.0, 1.0 - uAurora) * uPre;
      // 极光被树顶星点燃后横贯天空：三层不规则光幕叠加，前沿只是一道化开的微光
      float sweepMask = 1.0 - smoothstep(uSweep - 0.52, uSweep + 0.06, s.x);
      col += auroraBand(s, aspect, 0.895, 1.3, 1.0, 0.0) * uAurora * sweepMask;
      col += auroraBand(s, aspect, 0.965, 4.7, 0.42, 0.45) * uAurora * sweepMask;
      col += auroraBand(s, aspect, 0.825, 8.9, 0.30, 0.7) * uAurora * sweepMask;
      float leadD = (s.x - uSweep) / 0.16;
      float lead = exp(-leadD * leadD)
                 * smoothstep(0.42, 0.74, s.y) * (1.0 - smoothstep(0.90, 1.0, s.y));
      col += (vec3(0.10, 0.40, 0.34) + vec3(0.16, 0.08, 0.30)) * lead * uAurora * 0.14;
      // 柔暗角 + 抖动（防大面积渐变在手机上出现色带）
      float vig = 1.0 - 0.30 * pow(length((s - vec2(0.5, 0.46)) * vec2(1.10, 0.92)), 2.4);
      col = col * vig + (hash(gl_FragCoord.xy) - 0.5) * 0.006;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), backdropMat);
backdrop.position.set(0, 14, -46);
backdrop.renderOrder = -10;
scene.add(backdrop);

/* ---------- 远山：三层柔和剪影 ----------
   圆润山包 + 多频细节，山脊 alpha 羽化、带极淡雪光，层间靠雾过渡；
   开场就存在于地平线，相机下降时自然让位给树——同一个世界。 */
function ridgeMesh(z, peaks, baseY, tone, seed, feather, order) {
  const W = 84, SEG = 280;
  const heightAt = (x) => {
    let y = baseY;
    peaks.forEach((pk) => {
      const d = Math.abs(x - pk[0]) / pk[2];
      if (d < 1) y += pk[1] * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * d), 1.28);
    });
    const elev = Math.min(1, Math.max(0, (y - baseY) / 2.0));
    y += (Math.sin(x * 1.13 + seed * 3.1) * 0.50
        + Math.sin(x * 2.71 - seed * 1.7) * 0.30
        + Math.sin(x * 5.30 + seed * 5.3) * 0.14) * 0.10 * elev
       + Math.sin(x * 0.37 + seed) * 0.05;
    return y;
  };
  const pos = [], top = [], hgt = [], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const x = -W / 2 + (i / SEG) * W;
    const hy = heightAt(x);
    pos.push(x, hy, 0, x, -3.2, 0);
    top.push(1, 0);
    hgt.push(hy, hy);
    if (i < SEG) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("aTop", new THREE.BufferAttribute(new Float32Array(top), 1));
  geo.setAttribute("aHeight", new THREE.BufferAttribute(new Float32Array(hgt), 1));
  geo.setIndex(idx);
  const mat = themedShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTone: { value: themedColor(tone) }, uSeed: { value: seed },
      uAurora: { value: 0 }, uReveal: { value: 1 }, uFeather: { value: feather },
    },
    vertexShader: `
      attribute float aTop; attribute float aHeight;
      varying float vTop; varying vec2 vP; varying float vH;
      void main(){ vTop = aTop; vP = position.xy; vH = aHeight;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying float vTop; varying vec2 vP; varying float vH;
      uniform vec3 uTone; uniform float uSeed; uniform float uAurora;
      uniform float uReveal; uniform float uFeather;
      ${NOISE_GLSL}
      void main() {
        float below = max(vH - vP.y, 0.0);           // 距山脊的垂距
        float edge = smoothstep(0.0, uFeather, below); // 山脊羽化，不硬切
        vec3 col = uTone * (0.60 + 0.40 * exp(-below / 1.7));
        float n = fbm(vP * vec2(0.85, 1.45) + uSeed * 7.0);
        float n2 = noise(vP * vec2(3.4, 5.2) + uSeed * 13.0);
        col *= 0.90 + 0.20 * n;
        // 雪面：细碎、越靠山脊越多，边缘被噪声打碎，不成斑块
        float snow = smoothstep(0.52, 0.86, n * 0.55 + n2 * 0.45) * exp(-below / 1.25);
        col = mix(col, vec3(0.165, 0.230, 0.355), snow * 0.30);
        // 山脊一线极淡雪光：宽晕 + 窄芯，都化开
        col += vec3(0.30, 0.42, 0.62) * exp(-below / 0.20) * 0.20;
        col += vec3(0.42, 0.55, 0.78) * exp(-below / 0.050) * 0.18;
        // 极光亮起后山体染上青紫
        col += vec3(0.014, 0.058, 0.046) * uAurora * exp(-below / 1.3) * 0.8;
        col += vec3(0.040, 0.016, 0.068) * uAurora * exp(-below / 0.55) * 0.6;
        // 山脚沉进雾与雪原：颜色和透明度一起化开，没有底边
        col = mix(vec3(0.034, 0.062, 0.102), col, smoothstep(-2.7, 0.15, vP.y));
        float a = uReveal * edge * mix(0.45, 1.0, smoothstep(-3.2, -0.7, vP.y));
        gl_FragColor = vec4(col, a);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = z;
  mesh.renderOrder = order;
  scene.add(mesh);
  mat.userData.mesh = mesh;
  return mat;
}
const ridgeFarMat = ridgeMesh(-28,
  [[-20, 3.4, 6.2], [-13, 4.4, 4.8], [-7.5, 2.6, 3.9], [-3.0, 1.15, 3.0], [3.2, 1.35, 3.2], [8, 2.9, 4.1], [13.5, 4.6, 5.0], [20, 3.5, 6.2]],
  0.15, themedHex(0x27466e), 1.7, 0.42, -7);
const ridgeMidMat = ridgeMesh(-23.5,
  [[-17, 2.4, 5.2], [-10.5, 3.2, 4.1], [-5.5, 1.45, 3.3], [5.8, 1.65, 3.5], [11, 3.3, 4.3], [17.5, 2.5, 5.4]],
  -0.05, themedHex(0x1a3357), 4.2, 0.32, -6);
const ridgeNearMat = ridgeMesh(-19.5,
  [[-15, 1.5, 4.8], [-9, 2.1, 3.7], [-5.0, 0.95, 2.9], [5.2, 1.05, 3.1], [9.5, 2.2, 3.9], [15.5, 1.6, 5.0]],
  -0.30, themedHex(0x0f213d), 7.9, 0.24, -4.6);
const ridgeMats = [ridgeFarMat, ridgeMidMat, ridgeNearMat];

/* ---------- 薄雾：层间云气 ----------
   fbm 团块缓慢横移，上下左右全部羽化、被噪声打碎——是空气，不是横带。 */
function makeMist(z, y, w, h, strength, order, seed) {
  const mat = themedShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTime: { value: 0 }, uAurora: { value: 0 },
      uStrength: { value: strength }, uSeed: { value: seed }, uReveal: { value: 1 },
    },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime; uniform float uAurora; uniform float uStrength; uniform float uSeed; uniform float uReveal;
      ${NOISE_GLSL}
      void main() {
        float n = fbm(vec2(vUv.x * 5.5 + uSeed + uTime * 0.0075, vUv.y * 1.55 + uSeed * 2.0));
        float n2 = fbm(vec2(vUv.x * 12.0 - uTime * 0.0048 + uSeed * 3.0, vUv.y * 2.9));
        float shape = smoothstep(0.36, 0.80, n * 0.68 + n2 * 0.32);
        float vert = smoothstep(0.0, 0.44, vUv.y) * smoothstep(1.0, 0.36, vUv.y);
        float horiz = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
        float a = shape * vert * horiz * uStrength * uReveal;
        vec3 col = mix(vec3(0.150, 0.205, 0.330), vec3(0.120, 0.245, 0.285), uAurora * 0.55);
        col += vec3(0.045, 0.028, 0.008) * exp(-pow((vUv.x - 0.5) / 0.20, 2.0)) * vert;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(0, y, z);
  mesh.renderOrder = order;
  scene.add(mesh);
  mat.userData.mesh = mesh;
  mat.userData.baseY = y;
  return mat;
}
const mistBackMat = makeMist(-25.5, 0.80, 82, 3.6, 0.23, -6.5, 2.3);
const mistFarMat = makeMist(-16.5, 0.55, 64, 2.7, 0.19, -5, 5.1);
const mistNearMat = makeMist(-6.5, 0.34, 34, 1.6, 0.10, -2, 8.4);
const mistMats = [mistBackMat, mistFarMat, mistNearMat];

/* ---------- 雪原地面 ----------
   柔和起伏的真实几何（中央树脚压平），漂移明暗、细碎雪光、
   中央一池暖金光（开场就沉睡着，点亮后涨满），远处化进地平线雾色。 */
function snowHeight(x, z) {
  const r = Math.hypot(x, z);
  const amp = smooth((r - 2.3) / 5.5) * (1 - smooth((r - 15) / 9) * 0.75);
  return amp * (0.115 * Math.sin(x * 0.30 + 1.7) * Math.sin(z * 0.26 - 0.6)
              + 0.068 * Math.sin(x * 0.68 - z * 0.44 + 2.1)
              + 0.034 * Math.sin(x * 1.28 + z * 0.86));
}
const groundMat = themedShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uAurora: { value: 0 }, uTime: { value: 0 }, uGlow: { value: 0 }, uBreath: { value: 1 }, uTextDim: { value: 0 },
    uPool: { value: new THREE.Color(...(STYLE.pool || remapRgb(0.205, 0.128, 0.050))) } },
  vertexShader: `
    attribute float aH; varying vec2 vP; varying float vH;
    void main(){ vP = position.xz; vH = aH;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    varying vec2 vP; varying float vH;
    uniform float uAurora; uniform float uTime; uniform float uGlow; uniform float uBreath; uniform float uTextDim;
    uniform vec3 uPool;
    ${NOISE_GLSL}
    void main() {
      float r = length(vP);
      float depth = -vP.y;                       // >0 远处（地平线），<0 前景
      // 雪面基色：前景深蓝 → 中景银蓝 → 远处化进地平线青蓝雾色
      vec3 col = mix(vec3(0.019, 0.033, 0.064), vec3(0.033, 0.056, 0.099), smoothstep(-10.0, 2.0, depth));
      col = mix(col, vec3(0.054, 0.092, 0.134), smoothstep(3.0, 17.0, depth));
      // 雪丘漂移：横向拉长的明暗带 + 起伏高光，地面不再是平涂
      float drift = fbm(vec2(vP.x * 0.22 + 3.0, vP.y * 0.34));
      float drift2 = fbm(vP * vec2(0.50, 0.85) + 7.0);
      col *= 0.87 + 0.26 * drift;
      col += vec3(0.015, 0.021, 0.035) * smoothstep(0.56, 0.86, drift2) * smoothstep(-5.0, 8.0, depth);
      col *= 0.93 + vH * 1.15;
      col += vec3(0.032, 0.044, 0.062) * smoothstep(0.04, 0.17, vH);
      // 中央暖金光池：开场已有沉睡的余温，点亮后随树光涨满、缓慢呼吸。
      // 池形不规则（椭圆 + 噪声扰边），像雪面反射的树光，不像画出来的光圈；
      // 结尾文字出现时前景中央的光池主动让位压暗，文字不浮在亮斑上
      float pool = 0.42 + 0.58 * uGlow;
      float dapple = 0.78 + 0.44 * fbm(vP * 0.85 + 3.0);
      float poolR = length(vec2(vP.x * 0.94, vP.y * 1.14)) + (fbm(vP * 0.42 + 11.0) - 0.5) * 1.25;
      float textMask = smoothstep(-0.2, -3.4, depth) * smoothstep(4.8, 1.7, abs(vP.x));
      float poolYield = 1.0 - uTextDim * (0.16 + 0.42 * textMask);
      col += vec3(0.048, 0.072, 0.122) * exp(-r * r / 30.0) * (0.55 + 0.45 * uGlow);
      col += uPool * 0.86 * exp(-poolR * poolR / 15.0) * pool * uBreath * dapple * poolYield;
      col += uPool * 0.58 * exp(-poolR * poolR / 3.6) * pool * uBreath * (1.0 - 0.24 * uTextDim);
      // 树脚接触影：裙边外一圈极淡的沉降暗带 + 内侧雪面微隆的亮边，
      // 树是长在雪原上的，不是插在光圈里
      float skirt = exp(-pow((r - ${TREE_R.toFixed(2)}) / 0.92, 2.0));
      col *= 1.0 - 0.16 * skirt * uGlow;
      col += vec3(0.020, 0.026, 0.040) * exp(-pow((r - ${(TREE_R + 0.83).toFixed(2)}) / 0.75, 2.0)) * uGlow;
      // 雪面上缓慢漂移的薄雾斑块
      float fog = fbm(vec2(vP.x * 0.11 + uTime * 0.005, vP.y * 0.26 + 5.0));
      col += vec3(0.040, 0.058, 0.092) * smoothstep(0.52, 0.86, fog)
           * smoothstep(2.5, 7.0, r) * smoothstep(19.0, 9.0, r);
      // 细碎雪光：极少数雪晶偶尔锐闪一下（格内一个光点，边缘化开）
      vec2 gp = vP * 5.0;
      vec2 cell = floor(gp);
      float g = hash(cell);
      vec2 gCenter = vec2(hash(cell + 19.1), hash(cell + 47.7));
      float gDist = length(fract(gp) - gCenter);
      float tw = pow(0.5 + 0.5 * sin(uTime * (0.35 + g * 0.8) + g * 83.0), 10.0);
      float glint = smoothstep(0.13, 0.015, gDist) * step(0.93, g) * tw;
      col += vec3(0.42, 0.48, 0.56) * glint * 0.09 * smoothstep(15.0, 3.0, r);
      // 极光在雪面上的倒影：成片的绿与紫，慢慢流动
      float n1 = noise(vec2(vP.x * 0.22 + uTime * 0.02, vP.y * 0.5));
      float n2 = noise(vec2(vP.x * 0.18 - uTime * 0.015 + 9.0, vP.y * 0.42));
      float fall = smoothstep(15.0, 3.0, r);
      col += vec3(0.015, 0.13, 0.10) * smoothstep(0.45, 0.85, n1) * uAurora * fall * 0.18;
      col += vec3(0.10, 0.03, 0.18) * smoothstep(0.5, 0.88, n2) * uAurora * fall * 0.17;
      // 前景沉下去拉开纵深，边缘化进雾色不留圆盘边
      col *= mix(0.78, 1.0, smoothstep(-17.0, -3.0, depth));
      float a = 1.0 - smoothstep(15.5, 25.0, r);
      gl_FragColor = vec4(col, a);
    }`,
});
const groundGeo = new THREE.PlaneGeometry(56, 56, 110, 110);
groundGeo.rotateX(-Math.PI / 2);
{
  const gp = groundGeo.attributes.position;
  const gh = new Float32Array(gp.count);
  for (let i = 0; i < gp.count; i++) {
    const h = snowHeight(gp.getX(i), gp.getZ(i));
    gp.setY(i, h - 0.02);
    gh[i] = h;
  }
  groundGeo.setAttribute("aH", new THREE.BufferAttribute(gh, 1));
}
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.renderOrder = -4;
scene.add(ground);

/* ---------- 天空星点 ----------
   大量极小暗星 + 少数亮星，色温有别；越靠地平线越被大气吃掉，
   闪烁只是呼吸式微明微暗，不是整片开关。 */
function makeSkyStars() {
  const n = COUNT(950);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-27, 27);
    pos[i * 3 + 1] = 1.7 + Math.pow(Math.random(), 1.35) * 13.5;
    pos[i * 3 + 2] = rand(-27, -14);
    seed[i] = Math.random() * 100;
    const roll = Math.random();
    size[i] = roll < 0.72 ? rand(0.022, 0.042) : roll < 0.95 ? rand(0.042, 0.068) : rand(0.068, 0.105);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        float temp = fract(aSeed * 0.37);
        vColor = temp < 0.55 ? mix(vec3(0.70, 0.82, 1.0), vec3(0.88, 0.93, 1.0), temp * 1.8)
                             : mix(vec3(0.95, 0.96, 1.0), vec3(1.0, 0.90, 0.76), (temp - 0.55) * 2.2);
        float base = 0.14 + 0.52 * pow(fract(aSeed * 0.173), 2.1);
        float extinction = mix(0.30, 1.0, smoothstep(1.7, 7.5, position.y));
        float tw = 0.90 + 0.10 * sin(uTime * (0.22 + fract(aSeed) * 0.5) + aSeed);
        vAlpha = base * extinction * tw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, -5, "ambient");
  return mat;
}
const skyStarMat = makeSkyStars();

/* 天上极少数带十字光芒的亮星，错峰一闪一闪 */
function makeSkySparkles() {
  const n = 18;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-21, 21);
    pos[i * 3 + 1] = rand(4.2, 14.5);
    pos[i * 3 + 2] = rand(-22, -14);
    seed[i] = Math.random() * 100;
    size[i] = rand(0.20, 0.42);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uMap: { value: sparkleTex } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float cyc = 0.5 + 0.5 * sin(uTime * (0.22 + fract(aSeed * 0.41) * 0.32) + aSeed * 6.3);
        float tw = 0.10 + 0.42 * pow(cyc, 5.0);
        gl_PointSize = aSize * (0.7 + 0.5 * tw) * uScale / -mv.z;
        vAlpha = tw * 0.34;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vec3(0.88, 0.93, 1.0), tex.a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, -5, "ambient");
  return mat;
}
const skySparkleMat = makeSkySparkles();

/* ---------- 地面星尘（沉睡在雪地里的星光） ----------
   不是完整的同心圆环：几圈断续的弧段 + 成簇散布的金银星尘，
   细、暗、疏密有变化，没有科幻传送门感。点亮后被抽起长成树。 */
function makeGroundRings() {
  const n = COUNT(11500);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const seed = new Float32Array(n), size = new Float32Array(n);
  const gold = themedColor(0.93, 0.73, 0.43);
  const silver = themedColor(0.74, 0.84, 1.0);
  const warm = themedColor(0.98, 0.90, 0.74);
  const bands = [2.05, 2.80, 3.65, 4.65, 5.85, 7.25, 8.85, 10.60];
  const arcs = bands.map(function () {
    const segs = [];
    const count = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < count; k++) segs.push([Math.random() * Math.PI * 2, rand(0.55, 1.75)]);
    return segs;
  });
  const clusters = [];
  for (let k = 0; k < 10; k++) clusters.push(Math.random() * Math.PI * 2);
  for (let i = 0; i < n; i++) {
    let r, a;
    if (Math.random() < 0.48) {
      const bi = Math.min(bands.length - 1, Math.floor(Math.pow(Math.random(), 0.82) * bands.length));
      const seg = pick(arcs[bi]);
      a = seg[0] + Math.random() * seg[1];
      r = bands[bi] + gauss() * (0.075 + bands[bi] * 0.013);
    } else {
      r = 0.65 + Math.pow(Math.random(), 1.38) * 10.9;
      a = Math.random() < 0.38 ? pick(clusters) + gauss() * 0.38 : Math.random() * Math.PI * 2;
    }
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    pos[i * 3] = x;
    pos[i * 3 + 1] = snowHeight(x, z) + rand(0.015, 0.06);
    pos[i * 3 + 2] = z;
    const c = Math.random() < 0.44 ? gold : (Math.random() < 0.55 ? silver : warm);
    const bright = (0.26 + Math.pow(Math.random(), 2.0) * 0.88) * Math.max(0.34, 1.06 - r / 15);
    col[i * 3] = c.r * bright; col[i * 3 + 1] = c.g * bright; col[i * 3 + 2] = c.b * bright;
    seed[i] = Math.random() * 100;
    size[i] = Math.random() < 0.06 ? rand(0.027, 0.040) : rand(0.011, 0.026);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uDim: { value: 0.29 }, uAwake: { value: 0 }, uClick: { value: -1 },
      uHead: { value: new THREE.Vector3(0, 1, 0) }, uHeadOn: { value: 0 }, uMusic: { value: 0 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uDim; uniform float uAwake; uniform float uClick;
      uniform vec3 uHead; uniform float uHeadOn; uniform float uMusic;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec3 p = position;
        float ang = uTime * 0.0035;
        float ca = cos(ang), sa = sin(ang);
        p.xz = mat2(ca, -sa, sa, ca) * p.xz;
        // 唤醒：六成多星尘被龙卷抽离地面，收拢、高速旋升去卷成风沙柱
        float liftSel = step(fract(aSeed * 0.371), 0.64);
        float lp = clamp(uAwake * 1.5 - fract(aSeed * 0.613) * 0.9, 0.0, 1.0);
        lp = lp * lp * lp * (lp * (lp * 6.0 - 15.0) + 10.0) * liftSel;
        float lang = lp * (2.7 + fract(aSeed * 0.29) * 2.3);
        float lca = cos(lang), lsa = sin(lang);
        p.xz = mat2(lca, -lsa, lsa, lca) * p.xz;
        p.xz *= mix(1.0, 0.20, lp * lp);
        p.y += lp * lp * (1.4 + fract(aSeed * 0.83) * 5.8);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * (1.0 + uMusic * 0.08) * uScale / -mv.z);
        float tw = 0.74 + 0.26 * (0.5 + 0.5 * sin(uTime * (0.34 + fract(aSeed * 0.61) * 0.6) + aSeed * 3.7));
        // 一圈微光从树脚极缓慢向外扩散，约 19 秒一轮；成树后星尘退场、只剩这道涟漪
        float rr = length(position.xz);
        float wavePos = 1.7 + mod(uTime * 0.55, 10.5);
        float ripple = exp(-pow((rr - wavePos) / 0.60, 2.0)) * (1.0 - (wavePos - 1.7) / 10.5);
        // 点击瞬间的一圈涟漪：手指落下星尘立刻回应，不等动画自己开始
        float clickWave = 0.0;
        if (uClick >= 0.0) {
          float clickR = 0.35 + uClick * 4.4;
          float clickD = (rr - clickR) / 0.34;
          clickWave = exp(-clickD * clickD) * exp(-uClick * 1.9);
        }
        // 流星扫过时，雪地星尘在它下方被唤醒亮起——光是被流星带醒的
        float headD = length(position.xz - uHead.xz);
        float headGlow = exp(-headD * headD / 1.15) * uHeadOn;
        vColor = aColor * (1.0 + ripple * 0.55 + clickWave * 1.3 + lp * (1.0 - lp) * 2.4 + headGlow * 1.7);
        vAlpha = tw * (uDim * (1.0 + uMusic * 0.22) + ripple * 0.42 + clickWave * 0.85 + headGlow * 0.55) * (1.0 - smoothstep(0.72, 1.0, lp) * 0.88);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 1, "ambient");
  return mat;
}
const ringMat = makeGroundRings();

/* ---------- 雪原碎钻（成树后铺满地面的金银闪点） ---------- */
function makeGroundGlitter() {
  const n = COUNT(10000);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const seed = new Float32Array(n), size = new Float32Array(n);
  const palette = [
    themedColor(1.0, 0.82, 0.50), themedColor(0.82, 0.90, 1.0),
    themedColor(1.0, 0.94, 0.80), themedColor(0.62, 0.88, 0.78),
    themedColor(0.72, 0.62, 0.95),
  ];
  for (let i = 0; i < n; i++) {
    const r = 0.6 + Math.pow(Math.random(), 0.62) * 16.5;
    const a = Math.random() * Math.PI * 2;
    const gx = Math.cos(a) * r, gz = Math.sin(a) * r * 0.92;
    pos[i * 3] = gx;
    pos[i * 3 + 1] = snowHeight(gx, gz) + rand(0.01, 0.045);
    pos[i * 3 + 2] = gz;
    const roll = Math.random();
    const c = roll < 0.42 ? palette[0] : roll < 0.74 ? palette[1] : roll < 0.88 ? palette[2] : roll < 0.95 ? palette[3] : palette[4];
    const bright = (0.30 + Math.pow(Math.random(), 1.9) * 0.98) * Math.max(0.3, 1.10 - r / 20);
    col[i * 3] = c.r * bright; col[i * 3 + 1] = c.g * bright; col[i * 3 + 2] = c.b * bright;
    seed[i] = Math.random() * 100;
    size[i] = rand(0.012, 0.030);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0.20 }, uTextDim: { value: 0 }, uMusic: { value: 0 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn; uniform float uTextDim; uniform float uMusic;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        // 结尾文字区（前景中央）的星尘退后，底部只剩氛围底衬、不和祝福抢
        float textMask = smoothstep(0.4, 3.4, position.z) * smoothstep(4.8, 1.7, abs(position.x));
        float tw = 0.58 + 0.42 * pow(0.5 + 0.5 * sin(uTime * (0.45 + fract(aSeed * 0.43) * 0.8) + aSeed * 5.1), 2.0);
        // 碎钻偶尔锐利地闪一下
        float flash = pow(max(0.0, sin(uTime * (0.18 + fract(aSeed * 0.67) * 0.3) + aSeed * 9.7)), 12.0);
        vColor = aColor * (1.0 + flash * 0.7 + uMusic * 0.20);
        vAlpha = uOn * min(1.0, tw + flash) * (1.0 - 0.58 * uTextDim * textMask);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 1, "ambient");
  return mat;
}
const glitterMat = makeGroundGlitter();

/* ---------- 圣诞树粒子 ----------
   关键结构：粒子只住在锥体表面壳层，分 9 层裙边、每层按枝条成簇，
   层间和枝间留暗缝；内部只有少量暗蓝粒子。单颗小、亮度随机拉开，
   背面粒子自动压暗——叠加永远叠不出一团死白。 */
const TIERS = STYLE.tiers;
const TIER_STEP = 0.92 / TIERS, TIER_SPAN = TIER_STEP * 2;
function treeSurfacePoint() {
  // 按层面积抽层：下层大、粒子多
  let k = 0, roll = Math.random(), acc = 0;
  const weights = [];
  let sum = 0;
  for (let i = 0; i < TIERS; i++) { const w = coneR(i * TIER_STEP) + 0.22; weights.push(w); sum += w; }
  for (let i = 0; i < TIERS; i++) { acc += weights[i] / sum; if (roll <= acc) { k = i; break; } k = i; }
  const t0 = k * TIER_STEP;
  const v = Math.pow(Math.random(), k >= TIERS - 3 ? 1.85 : 1.50); // 0 裙边 → 1 层顶；顶部三层更聚裙边，暗隙更干净
  const t = Math.min(0.995, t0 + v * TIER_SPAN);
  const branches = 14 + Math.round(coneR(t0) * 5);
  const branch = Math.floor(Math.random() * branches);
  const spread = (Math.PI * 2 / branches) *
    ((TV && TV.aurora && t0 > 0.55) ? (0.40 + 0.32 * (1 - v)) : (0.34 + 0.27 * (1 - v))); /* 枝簇收窄成团，枝间暗缝更干净 */
  const a = (branch / branches) * Math.PI * 2 + k * 0.61 + gauss() * spread;
  // 裙边微微外翻：最外一截再向外张一点，层缘蓬松不死板
  const flare = Math.pow(1 - v, 3) * 0.082 * (STYLE.skirt || 1) * coneR(t0);
  let r = coneR(t0) * (1 - v * 0.42) + flare + gauss() * ((TV && TV.aurora && t0 > 0.55) ? 0.066 : 0.050);
  r = Math.min(Math.max(0.02, r), coneR(t) * 1.12 + 0.05); // 不许粒子探出轮廓：尖顶收得住，裙边外翻不受影响
  // 裙边下垂：越靠外、越靠裙边，垂得越多
  const droop = (1 - v) * (1 - v) * 0.165 * (STYLE.skirt || 1) * (0.6 + coneR(t0) * 0.20) *
    ((TV && t0 > 0.55) ? (TV.key === "A" ? 1.18 : TV.key === "C" ? 0.82 : 1.42) : 1);
  // 枝簇疏密：每根枝条有自己的密度/亮度，有些枝整段偏暗，层间留出暗部间隙，
  // 树才不像均匀填充的数学锥体
  const clusterHash = Math.sin((branch + 1) * 12.9898 + k * 78.233) * 43758.5453;
  const clusterFrac = clusterHash - Math.floor(clusterHash);
  let cluster = 0.08 + clusterFrac * 1.72;
  if (clusterFrac < 0.24) cluster *= 0.10;          // 暗枝更暗：枝簇成团、枝间留暗缝
  if (clusterFrac > 0.84) cluster *= 1.55;          // 亮枝尖更亮（峰值收敛）
  if (TV && TV.aurora && t0 > 0.55) {               // B 顶部枝簇对比加深，与封面同参数
    cluster = 0.20 + clusterFrac * 1.32;
    if (clusterFrac < 0.20) cluster *= 0.16;
    if (clusterFrac > 0.87) cluster *= 1.45;
  }
  return {
    x: Math.cos(a) * r,
    y: TREE_BASE_Y + t * TREE_H - droop + gauss() * 0.030,
    z: Math.sin(a) * r,
    t: t, v: v, r: r, a: a, k: k, cluster: cluster,
  };
}
function makeTreeParticles() {
  const n = COUNT(88000); // 粒子再增强一档：76,000→88,000；自适应分级抽稀比例不变，低档自动回落
  const start = new Float32Array(n * 3), target = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), seed = new Float32Array(n);
  const size = new Float32Array(n), delay = new Float32Array(n), soft = new Float32Array(n);
  const silver = themedColor(0.78, 0.87, 1.0);
  const ice = themedColor(0.60, 0.80, 1.0);
  const white = themedColor(0.94, 0.97, 1.0);
  const gold = themedColor(1.0, 0.86, 0.60);
  const deep = themedColor(0.44, 0.60, 0.88);
  for (let i = 0; i < n; i++) {
    const sr = rand(1.2, 7.5), sa = Math.random() * Math.PI * 2;
    start[i * 3] = Math.cos(sa) * sr;
    start[i * 3 + 1] = rand(0.02, 0.12);
    start[i * 3 + 2] = Math.sin(sa) * sr;

    const roll = Math.random();
    let p, c, bright, sizeMul = 1;
    if (roll < 0.012) {
      // 柔光体积层（压到1.2%只垫底，颗粒才是主角，不再雾蒙蒙洗白）：大而极暗的银蓝光斑垫在颗粒下面，树才有饱满的实体感，
      // 单颗亮度压得非常低，叠加再厚也只是银灰、不会死白
      // 不按枝条成簇、均匀铺满锥面，体积层才是一整片银灰而不是一堆亮斑
      const tt = 1 - Math.pow(Math.random(), 0.62);
      const rr = coneR(tt) * rand(0.80, 0.99);
      const aa = Math.random() * Math.PI * 2;
      p = { x: Math.cos(aa) * rr, y: TREE_BASE_Y + tt * TREE_H + gauss() * 0.09, z: Math.sin(aa) * rr, t: tt, v: 0.5 };
      // 体积层下半部带一点暖金（树心透出的暖光），上半部银蓝
      c = tt < 0.38 && Math.random() < 0.42 ? gold : (Math.random() < 0.7 ? silver : ice);
      const bandPhase = (tt * TIERS) % 1;
      bright = rand(0.008, 0.019) * (1.12 - 0.85 * Math.pow(bandPhase, 2)); // 体积层也带层间暗带
      soft[i] = 1;
    } else if (roll < 0.106) {
      // 内部暗蓝填充 + 暖金树心 9.4%：给树一点体积，但绝不抢亮（占比让给壳层枝簇）
      const t = Math.pow(Math.random(), 0.88);
      const r = coneR(t) * rand(0.10, 0.78);
      const a = Math.random() * Math.PI * 2;
      p = { x: Math.cos(a) * r, y: TREE_BASE_Y + t * TREE_H + gauss() * 0.08, z: Math.sin(a) * r, t: t, v: 0.5 };
      c = Math.random() < 0.46 ? gold : deep;   // 暖金树心更透更暖
      bright = rand(0.24, 0.64);
    } else if (roll < 0.106 + (TV ? TV.tipShare : 0.08)) {
      // 树尖粒子簇：补密顶部一截，树尖不再稀疏发虚，螺旋线和星都有落点；
      // 颗粒偏小、亮度克制，簇得密也不叠成白团
      const aa = Math.random() * Math.PI * 2, cr = Math.random();
      if (TV && TV.aurora) { // B 树尖簇 5.0%：尖脊 18% 汇入树顶星，其余带层带明暗，与封面同参数
        const spine = Math.random() < TV.spineShare;
        const tt = spine ? 0.88 + 0.18 * Math.pow(Math.random(), 0.85)
                         : 0.845 + 0.155 * Math.pow(Math.random(), 0.72);
        const rr = coneR(Math.min(1, tt)) * (spine ? rand(0.0, 0.26)
          : rand(0.12, 1.02) * (1 - 0.35 * smoothstep01(0.92, 1.0, tt)));
        p = { x: Math.cos(aa) * rr, y: TREE_BASE_Y + tt * TREE_H + gauss() * 0.040, z: Math.sin(aa) * rr, t: tt, v: 0.5 };
        c = cr < 0.30 ? gold : cr < 0.72 ? white : silver;
        const band = (tt * TIERS) % 1;
        bright = spine ? rand(0.62, 1.12) : rand(0.42, 0.86) * (1.45 - 1.20 * band * band);
        sizeMul = 0.72;
      } else if (TV && TV.key === "A") { // A：分层尖顶簇，尖脊12%
        const spine = Math.random() < TV.spineShare;
        const tt = spine ? 0.84 + 0.20 * Math.pow(Math.random(), 0.85)
                         : 0.66 + 0.34 * Math.pow(Math.random(), 0.78);
        const rr = coneR(Math.min(1, tt)) * (spine ? rand(0.0, 0.30) : rand(0.10, 0.98));
        p = { x: Math.cos(aa) * rr, y: TREE_BASE_Y + tt * TREE_H + gauss() * 0.030, z: Math.sin(aa) * rr, t: tt, v: 0.5 };
        c = cr < 0.34 ? gold : cr < 0.66 ? silver : white;
        bright = rand(0.55, 1.08) * (spine ? 1.15 : 1); sizeMul = 0.78;
        if (Math.random() < 0.06) { bright *= 1.6; sizeMul = 1.35; }
      } else if (TV && TV.key === "C") { // C：尖脊45%成线汇入大星
        const spine = Math.random() < TV.spineShare;
        const tt = spine ? 0.78 + 0.285 * Math.pow(Math.random(), 0.90)
                         : 0.70 + 0.30 * Math.pow(Math.random(), 0.82);
        const rr = coneR(Math.min(1, tt)) * (spine ? rand(0.0, 0.16) : rand(0.05, 0.92));
        p = { x: Math.cos(aa) * rr, y: TREE_BASE_Y + tt * TREE_H + gauss() * 0.024, z: Math.sin(aa) * rr, t: tt, v: 0.5 };
        c = cr < 0.40 ? gold : cr < 0.72 ? white : silver;
        bright = spine ? rand(0.85, 1.45) : rand(0.50, 1.00);
        sizeMul = spine ? 0.58 : 0.72;
        if (Math.random() < 0.05) { bright *= 1.6; sizeMul = 1.30; }
      } else {
        const spine = Math.random() < 0.20;
        const tt = spine ? 0.86 + 0.185 * Math.pow(Math.random(), 0.80)
                         : 0.78 + 0.22 * Math.pow(Math.random(), 0.68);
        const rr = coneR(Math.min(1, tt)) * (spine ? rand(0.0, 0.34) : rand(0.05, 0.98));
        p = { x: Math.cos(aa) * rr, y: TREE_BASE_Y + tt * TREE_H + gauss() * 0.028, z: Math.sin(aa) * rr, t: tt, v: 0.5 };
        c = cr < 0.34 ? gold : cr < 0.66 ? silver : white;
        bright = rand(0.58, 1.18) * (spine ? 1.25 : 1);
        sizeMul = 0.62;
        if (Math.random() < 0.08) { bright *= 1.8; sizeMul = 1.45; }
      }
    } else {
      p = treeSurfacePoint();
      const cr = Math.random();
      const tierFrac = TIERS > 1 ? p.k / (TIERS - 1) : 0; // 0 底层 → 1 顶层
      // 冷暖叙事：靠树心/层内侧偏暖金，裙边边缘银蓝发亮；底层偏暖、顶层偏冷亮
      const warmProb = 0.07 + p.v * 0.24 + (1 - tierFrac) * 0.10;
      c = cr < warmProb ? gold : cr < warmProb + 0.52 ? silver : cr < warmProb + 0.68 ? white : (Math.random() < 0.5 ? deep : ice);
      // 亮度拉开：多数是暗银，少数亮点；裙边尖端更亮；枝簇决定整段明暗
      bright = (0.31 + Math.pow(Math.random(), 3.3) * 1.18 + (1 - p.v) * 0.28) * (p.cluster || 1);
      const topness = Math.min(1, Math.max(0, (p.k - (TIERS - 4)) / 3)); // 顶部三层 0.33/0.67/1，与封面同参数
      bright *= (0.80 + 0.52 * tierFrac) *
        (p.k % 2 ? 0.92 - 0.10 * topness : 1.08 + 0.10 * topness); // 梯度0.80→1.32；奇偶差顶部×1.18/0.82
      /* 层间暗隙：裙边最亮、层顶最暗，顶部三层再拉开 */
      const gapK = Math.min(1, Math.max(0, (p.v - 0.30) / 0.70));
      bright *= (1.60 + 0.26 * topness) - (1.40 + 0.36 * topness) * gapK * gapK; // 裙边1.60→层顶0.20，顶部1.86→0.10：分层仍清、暗隙有细节
      if (Math.random() < 0.25) { c = deep; bright *= 0.14; }  // 暗部颗粒25%：暗隙保留细节不死黑
      if (Math.abs(Math.cos(p.a)) > 0.82) bright *= 1.45;      // 侧缘轮廓光 ×1.45
      if (Math.random() < 0.11) { bright *= 1.80; sizeMul = 2.35; } // 大亮粒11%：粒径×2.35、亮度×1.80，峰值压低不过曝
    }
    target[i * 3] = p.x; target[i * 3 + 1] = p.y; target[i * 3 + 2] = p.z;
    col[i * 3] = c.r * bright; col[i * 3 + 1] = c.g * bright; col[i * 3 + 2] = c.b * bright;
    seed[i] = Math.random() * 100;
    size[i] = (soft[i] ? rand(0.08, 0.13) : 0.010 + Math.pow(Math.random(), 3.6) * 0.145) * sizeMul; // 粒径0.010–0.155，大亮粒最大约0.45，细粒与大粒差距拉开
    delay[i] = p.t * 0.60 + Math.random() * 0.16; // 随机时差拉开，粒子不是整齐划一地同时移动；成型时仍全部到位
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(start, 3));
  geo.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
  geo.setAttribute("aSoft", new THREE.BufferAttribute(soft, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uProgress: { value: 0 },
      uFormT: { value: 0 }, uTornadoOn: { value: OPENING === "meteor" ? 1 : 0 },
      uWaveY: { value: 0 }, uDim: { value: 1 },
      uPulseY: { value: -1 }, uPulseAmp: { value: 0 },
      uFinaleY: { value: -1 }, uFinaleAmp: { value: 0 },
      uTouch: { value: new THREE.Vector2(0, 0) }, uTouchR: { value: 0 }, uTouchAmp: { value: 0 },
      uMusic: { value: 0 }, uSpin: { value: 0 } },
    vertexShader: `
      attribute vec3 aTarget; attribute vec3 aColor;
      attribute float aSeed; attribute float aSize; attribute float aDelay; attribute float aSoft;
      uniform float uTime; uniform float uScale; uniform float uProgress;
      uniform float uFormT; uniform float uTornadoOn;
      uniform float uWaveY; uniform float uDim;
      uniform float uPulseY; uniform float uPulseAmp;
      uniform float uFinaleY; uniform float uFinaleAmp;
      uniform vec2 uTouch; uniform float uTouchR; uniform float uTouchAmp;
      uniform float uMusic; uniform float uSpin;
      varying vec3 vColor; varying float vAlpha; varying float vSoft;
      void main() {
        float tNorm = clamp((aTarget.y - 0.15) / ${TREE_H.toFixed(2)}, 0.0, 1.0);
        float p = clamp((uProgress - aDelay) / 0.24, 0.0, 1.0);
        p = p * p * p * (p * (p * 6.0 - 15.0) + 10.0); // 落位两端速度贴近零，化开不顿挫
        /* 龙卷风风沙成型（流星开场）：地面星尘先被抽向轴心、卷起成一根
           比树身更宽的旋转柱（底半径约 4.05、顶约 1.75、高约 7.6，
           树宽半径只有 2.90），外层切向转速约 3.5 rad/s、内层约
           1.2 rad/s（外层快、内层稳，不晕），柱身带螺旋风沙带；
           随后粒子自下而上逐层脱离龙卷、旋着落位长成树。 */
        float seedA = fract(aSeed * 0.371);
        float seedB = fract(aSeed * 0.613);
        float seedC = fract(aSeed * 0.829);
        float rise = clamp((uFormT - 0.18 - tNorm * 1.05 - seedB * 0.38) / 1.15, 0.0, 1.0);
        rise = rise * rise * rise * (rise * (rise * 6.0 - 15.0) + 10.0);
        float torEnv = rise * (1.0 - p) * uTornadoOn;
        float shellK = clamp(length(aTarget.xz) / max(0.35, 2.90 * pow(max(0.0, 1.0 - tNorm), 0.70)), 0.0, 1.0);
        float layerK = clamp(0.30 + 0.70 * shellK + (seedC - 0.5) * 0.34, 0.12, 1.0);
        float colR = mix(4.05, 1.75, pow(tNorm, 0.82));
        colR *= 0.92 + 0.13 * sin(tNorm * 22.0 - uFormT * 3.4 + seedA * 2.0); // 螺旋风沙带沿柱身上行
        float torR = colR * layerK;
        float omega = (1.05 + layerK * 2.45) * (1.12 - 0.28 * tNorm);
        float spinT = max(uFormT - 0.18, 0.0);
        float torAng = atan(position.z, position.x)
          + omega * spinT * (0.35 + 0.65 * smoothstep(0.0, 1.0, spinT))
          + tNorm * 2.6 + uSpin; // 柱身整体扭转；uSpin 是音乐节拍积分出的附加转角，起伏不跳变
        vec3 torPos = vec3(cos(torAng) * torR,
          0.12 + tNorm * 7.45 + sin(uFormT * 2.2 + seedA * 40.0) * 0.07,
          sin(torAng) * torR);
        vec3 suckPos = position; // 被卷起前先贴地旋向轴心，雪地星尘整片被抽走
        float suckAng = rise * (1.7 + seedB * 1.5);
        float sca = cos(suckAng), ssa = sin(suckAng);
        suckPos.xz = mat2(sca, -ssa, ssa, sca) * suckPos.xz;
        suckPos.xz *= mix(1.0, 0.42, rise);
        suckPos.y += rise * rise * 0.35;
        vec3 torPath = mix(mix(suckPos, torPos, rise), aTarget, p);
        float landSwirl = (1.0 - p) * p * 2.2; // 脱离龙卷落位时还带着切向惯性旋入
        float lca = cos(landSwirl), lsa = sin(landSwirl);
        torPath.xz = mat2(lca, -lsa, lsa, lca) * torPath.xz;
        vec3 oldPath = mix(position, aTarget, p);
        float swirl = (1.0 - p) * p * 4.0;
        float ang = swirl * (1.1 + fract(aSeed * 0.29) * 1.6);
        float ca = cos(ang), sa = sin(ang);
        oldPath.xz = mat2(ca, -sa, sa, ca) * oldPath.xz;
        float arc = sin(p * 3.14159);
        oldPath.x += arc * (fract(aSeed * 0.17) - 0.5) * 0.65;
        oldPath.z += arc * (fract(aSeed * 0.43) - 0.5) * 0.45;
        oldPath.y += arc * 0.5 * (0.35 + fract(aSeed * 0.53));
        vec3 pos = mix(oldPath, torPath, uTornadoOn);
        pos.x += sin(uTime * 0.45 + aSeed) * 0.010 * p;
        pos.y += cos(uTime * 0.38 + aSeed * 1.7) * 0.010 * p;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = max(1.0, aSize * (1.0 + torEnv * (0.55 + 0.45 * layerK) * clamp(0.055 / max(aSize, 0.055), 0.18, 1.0)) * uScale / -mv.z); // 细粒放大成沙、大亮粒不胀成光球
        // 逐层点亮的光波前沿：波前最亮，波前之上还没被点亮、压暗
        float wfD = (tNorm - uWaveY) / 0.085;
        float waveFront = exp(-wfD * wfD);
        float lit = mix(0.30, 1.0, 1.0 - smoothstep(uWaveY - 0.10, uWaveY + 0.05, tNorm));
        // 互动：松手后的光脉冲沿树身上升；轻点树身的波纹从触点扩散
        float puD = (tNorm - uPulseY) / 0.075;
        float pulse = exp(-puD * puD) * uPulseAmp;
        float touchDist = length(aTarget.xy - uTouch);
        float riD = (touchDist - uTouchR) / 0.30;
        float ripple = exp(-riD * riD) * uTouchAmp;
        // 结尾光波：树顶星释放的一圈柔光自上而下扫过整棵树
        float fiD = (tNorm - uFinaleY) / 0.105;
        float finale = exp(-fiD * fiD) * uFinaleAmp;
        vColor = aColor * uDim * mix(1.0, lit, p) * (1.0 + torEnv * 0.95 + waveFront * 0.50 + pulse * 0.75 + ripple * 0.65 + finale * 0.65 + uMusic * 0.05);
        float twinkle = 0.86 + 0.14 * sin(uTime * (0.45 + fract(aSeed * 0.71) * 0.75) + aSeed * 5.3); /* 护眼轮：粒子闪烁幅度与频率近乎减半 */
        float flash = pow(max(0.0, sin(uTime * (0.20 + fract(aSeed * 0.67) * 0.3) + aSeed * 9.7)), 10.0);
        vColor *= 1.0 + flash * 0.75 * (1.0 - aSoft); // 护眼轮：闪点峰值 1.90→0.75，不刺眼
        // 背面粒子压暗：树的纵深和通透感都从这里来
        float facing = 0.30 + 0.70 * smoothstep(-2.4, 1.7, pos.z); // 背面压暗留细节，纵深和暗隙都出来
        float vis = max(smoothstep(0.0, 0.18, p), rise * uTornadoOn);
        vAlpha = vis * (0.62 + 0.38 * max(p, torEnv)) * twinkle * mix(mix(1.0, 0.72, torEnv), facing, p) * (1.0 + finale * 0.22)
          * clamp(12.5 / max(-mv.z, 1.0), 0.72, 1.05); // 景深：远处粒子更暗更小、近处清晰
        vSoft = aSoft;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha; varying float vSoft;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        float a = vSoft > 0.5 ? pow(1.0 - smoothstep(0.0, 1.0, d), 2.0)
          : pow(max(0.0, 1.0 - d), 3.4) * 0.50 + smoothstep(0.55, 0.0, d) * 0.72; // 护眼轮：颗粒核柔化成真实光点，不刺不糊
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, 3, "tree");
  return mat;
}
const treeMat = makeTreeParticles();

/* 树后的环境光晕：宽的银蓝 + 低的暖金，让树从夜空里浮出来（自带辉光，不是整屏 Bloom） */
function makeHalo(color, w, h, y, z) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: color, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0,
  }));
  sp.position.set(0, y, z);
  sp.scale.set(w, h, 1);
  sp.renderOrder = 2;
  scene.add(sp);
  return sp;
}
const haloCool = makeHalo(themedHex(0x3d66b4), 11.5, 10.0, 3.6, -1.8);
const haloWarm = makeHalo(themedHex(0xc98a3e), 7.6, 4.6, 1.25, -1.1);
let sceneGlow = 0;
let textDimAmt = 0; // 结尾文字出现程度：驱动光池/星尘让位


/* ---------- 螺旋光线（一条真正的细线，不是粒子带） ---------- */
const SPIRAL_TURNS = STYLE.spiralTurns; // 树变矮变胖，圈数减一点，环距才不挤
function spiralPoint(t) {
  const a = -1.15 + t * SPIRAL_TURNS * Math.PI * 2;
  // 末端向上收：最后一段离开树身、汇入树顶星正下方，不再在树尖外侧勾出细钩
  const tipLift = Math.pow(clamp01((t - 0.90) / 0.10), 2) * (TV ? TV.spiralLift : 0.20);
  const y = 0.38 + t * (TREE_H - 0.18) + tipLift;
  // 按这条线实际高度对应的锥体半径走，贴着树身盘绕，不再甩成悬空椭圆；
  // 靠近树尖半径加速收拢，线自然并进树尖粒子簇
  const tipTaper = 1 - (TV ? TV.spiralTaper : 0.62) * Math.pow(clamp01((t - 0.86) / 0.14), 2);
  const r = (coneR(Math.min(1, Math.max(0, (y - TREE_BASE_Y) / TREE_H))) * 0.945 + 0.02) * tipTaper;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
}
function makeSpiralLine(radius, opacity, order, widen, dimAmt) {
  const curve = new THREE.Curve();
  curve.getPoint = (t) => spiralPoint(t);
  const geo = new THREE.TubeGeometry(curve, 720, radius, 6, false);
  const mat = shaderMat({
    uniforms: {
      uTime: { value: 0 }, uReveal: { value: 0 }, uOpacity: { value: opacity },
      uSoft: { value: 0 }, uWiden: { value: widen }, uDimAmt: { value: dimAmt },
      uSpiralA: { value: new THREE.Color(STYLE.spiral[0], STYLE.spiral[1], STYLE.spiral[2]) },
      uSpiralB: { value: new THREE.Color(STYLE.spiral[0] * 0.82, STYLE.spiral[1] * 0.82, STYLE.spiral[2] * 0.9) },
      uMusic: { value: 0 }, uMusicY: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv; varying float vZ; varying vec3 vNormal; varying vec3 vViewDir;
      uniform float uSoft; uniform float uWiden;
      void main() {
        vUv = uv; vZ = position.z;
        // 低画质（树粒子变稀）时沿法线把光带撑宽：保持「光带」而不是一根细线
        vec3 pos = position + normal * (uSoft * uWiden);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        vNormal = normalMatrix * normal;
        vViewDir = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec2 vUv; varying float vZ; varying vec3 vNormal; varying vec3 vViewDir;
      uniform float uTime; uniform float uReveal; uniform float uOpacity;
      uniform float uSoft; uniform float uDimAmt; uniform vec3 uSpiralA; uniform vec3 uSpiralB;
      uniform float uMusic; uniform float uMusicY;
      void main() {
        float shown = smoothstep(uReveal, uReveal - 0.055, vUv.x); // 线头化开，不硬切
        if (shown <= 0.001) discard;
        // 线上跑动的一道微光（低画质时对比收小，不闪成细线上的亮点）
        float run = mix(0.90 + 0.16 * pow(0.5 + 0.5 * sin(vUv.x * 36.0 - uTime * 0.9), 3.0), 0.94, uSoft * 0.55)
          * (1.0 + uMusic * 0.22 * pow(0.5 + 0.5 * sin((vUv.x - uMusicY) * 12.566), 2.0)); // 中频亮度波沿螺旋缓行
        // 绕到树背后的那段自动变暗
        float facing = 0.22 + 0.78 * smoothstep(-2.6, 1.8, vZ);
        float ends = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.935, vUv.x); // 末端化进星光里
        // 低画质边缘羽化：轮廓处 alpha 化开，光带没有硬边
        float rim = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float feather = mix(1.0, pow(rim, 0.55), uSoft * 0.88);
        vec3 col = mix(uSpiralA, uSpiralB, uSoft);
        gl_FragColor = vec4(col * run, uOpacity * mix(1.0, uDimAmt, uSoft) * shown * facing * ends * feather);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  return mat;
}
/* 高画质保持现有质感；uSoft 随自适应降档平滑升起：芯线降亮加宽、
   外晕更宽更淡，树变稀时螺旋仍是一条柔光带 */
const spiralGlowMat = makeSpiralLine(0.028 * (STYLE.spiralW || 1), 0.055, 4, 0.030, 1.12);
const spiralMat = makeSpiralLine(0.0095 * (STYLE.spiralW || 1), 0.38, 5, 0.007, 0.36); /* 护眼轮：螺旋芯线去霓虹 */

/* 螺旋珠串：贴着树身的一串小光珠，和细芯线一起读作灯链，不是霓虹管 */
const spiralBeadsMat = (function () {
  const n = 460;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = spiralPoint(t);
    pos[i * 3] = p.x * 1.012; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z * 1.012;
    seed[i] = t; size[i] = 0.028 + 0.024 * Math.sin(t * 40.0) * Math.sin(t * 40.0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aT", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uReveal: { value: 0 }, uMusic: { value: 0 }, uMusicY: { value: 0 },
      uColor: { value: new THREE.Color(STYLE.spiral[0], STYLE.spiral[1], STYLE.spiral[2]) } },
    vertexShader: `
      attribute float aT; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uReveal;
      uniform float uMusic; uniform float uMusicY;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        float shown = smoothstep(uReveal, uReveal - 0.05, aT);
        float facing = 0.18 + 0.82 * smoothstep(-2.6, 1.8, position.z);
        float tw = 0.90 + 0.16 * sin(uTime * 1.0 - aT * 36.0)
          + uMusic * 0.24 * pow(0.5 + 0.5 * sin((aT - uMusicY) * 12.566), 2.0);
        vA = shown * facing * tw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vA;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 1.6);
        gl_FragColor = vec4(uColor * 1.05, a * vA * 0.85);
      }`,
  });
  pointsObject(geo, mat, 6, "ambient");
  return mat;
})();

/* ---------- 树上的星芒与雪花挂饰 ---------- */
function makeTreeSprites(count, tex, sizeMin, sizeMax, frontOnly, flashy) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count), size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    let p = treeSurfacePoint();
    let guard = 0;
    while (frontOnly && p.z < 0.1 && guard++ < 24) p = treeSurfacePoint();
    pos[i * 3] = p.x * 1.02; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z * 1.02 + 0.03;
    seed[i] = Math.random() * 100;
    size[i] = rand(sizeMin, sizeMax);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 }, uMap: { value: tex }, uFlashy: { value: flashy ? 1 : 0 },
      uFinaleY: { value: -1 }, uFinaleAmp: { value: 0 }, uMusic: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn; uniform float uFlashy;
      uniform float uFinaleY; uniform float uFinaleAmp; uniform float uMusic;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float cyc = 0.5 + 0.5 * sin(uTime * (0.32 + fract(aSeed * 0.37) * 0.45) + aSeed * 4.3);
        // 星芒：大多数时间很暗，偶尔一颗锐利地闪一下；雪花挂饰：安静常亮
        float pulse = uFlashy > 0.5 ? 0.16 + 0.55 * pow(cyc, 6.0) : 0.54 + 0.13 * cyc;
        // 结尾光波扫到哪一层，哪一层的星芒就被点亮
        float tNorm = clamp((position.y - 0.15) / ${TREE_H.toFixed(2)}, 0.0, 1.0);
        float fiD = (tNorm - uFinaleY) / 0.11;
        float finale = exp(-fiD * fiD) * uFinaleAmp;
        pulse = min(1.15, pulse + finale * 0.60);
        gl_PointSize = aSize * (0.70 + 0.42 * pulse) * (1.0 + uMusic * 0.08) * uScale / -mv.z;
        vAlpha = uOn * min(1.15, (0.20 + 0.68 * pulse) * (1.0 + uMusic * 0.22));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, 7, "ambient");
  return mat;
}
const sparkleMat = makeTreeSprites(140, sparkleTex, 0.15, 0.42, false, true);
const treeFlakeMat = makeTreeSprites(16, flakeTex, 0.18, 0.32, true, false);

/* ---------- 彩色挂饰：少数大彩球（球面明暗+光晕）+ 小彩灯 ---------- */
function makeBaubles() {
  const spots = [];
  const colors = STYLE.ornHues
    ? STYLE.ornHues.map(function (h) { const c = hslToRgb(h, 0.62, 0.60); return new THREE.Color(c[0], c[1], c[2]); })
    : [ // 彩球降饱和，像玻璃而不是塑料
        themedColor(0.90, 0.34, 0.40), themedColor(0.96, 0.74, 0.38),
        themedColor(0.38, 0.70, 0.96), themedColor(0.94, 0.56, 0.76),
        themedColor(0.44, 0.86, 0.72), themedColor(0.68, 0.56, 0.95),
      ];
  const ornMix = STYLE.ornMix || [1, 0, 0, 0, 0]; /* 球/星/铃/雪花/礼物/爱心比例 */
  const pickShape = function () {
    let roll = Math.random();
    for (let i = 0; i < ornMix.length; i++) { if (roll < ornMix[i]) return i; roll -= ornMix[i]; }
    return 0;
  };
  // 大彩球手工排布高度，避免扎堆；角度随机偏正面
  const bigT = [0.09, 0.15, 0.22, 0.29, 0.36, 0.43, 0.50, 0.57, 0.64, 0.71, 0.78, 0.85, 0.19, 0.47, 0.61, 0.33, 0.12, 0.54]
    .filter((t) => !TV || t <= (TV.key === "C" ? 0.71 : 0.78)); /* 样板顶部不挂大彩球 */
  bigT.forEach((t, i) => {
    const a = Math.PI / 2 + (i % 2 === 0 ? 1 : -1) * rand(0.25, 1.25);
    const r = coneR(t) * rand(0.82, 0.94);
    spots.push({ x: Math.cos(a) * r, y: TREE_BASE_Y + t * TREE_H - 0.10, z: Math.sin(a) * r + 0.04, c: colors[i % colors.length], s: rand(0.23, 0.33), t: t, sh: pickShape() });
  });
  for (let i = 0; i < 100; i++) {
    const t = rand(0.05, TV ? (TV.key === "C" ? 0.76 : 0.82) : 0.94);
    const a = Math.PI / 2 + rand(-1.9, 1.9);
    const r = coneR(t) * rand(0.80, 0.98);
    spots.push({ x: Math.cos(a) * r, y: TREE_BASE_Y + t * TREE_H - 0.06, z: Math.sin(a) * r + 0.03, c: pick(colors), s: rand(0.08, 0.135), t: t, sh: pickShape() });
  }
  const n = spots.length;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const seed = new Float32Array(n), delay = new Float32Array(n), size = new Float32Array(n), shape = new Float32Array(n);
  spots.forEach((p, i) => {
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    col[i * 3] = p.c.r; col[i * 3 + 1] = p.c.g; col[i * 3 + 2] = p.c.b;
    seed[i] = Math.random() * 100;
    delay[i] = (p.t || 0) * 0.72 + Math.random() * 0.28; // 彩灯随光波由下而上逐层亮起
    size[i] = p.s;
    shape[i] = p.sh || 0;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aShape", new THREE.BufferAttribute(shape, 1));
  const mat = shaderMat({
    blending: THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 }, uDim: { value: 1 }, uSoft: { value: 0 },
      uPulseY: { value: -1 }, uPulseAmp: { value: 0 },
      uFinaleY: { value: -1 }, uFinaleAmp: { value: 0 },
      uTouch: { value: new THREE.Vector2(0, 0) }, uTouchR: { value: 0 }, uTouchAmp: { value: 0 },
      uMusic: { value: 0 }, uMusicY: { value: 0 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSeed; attribute float aDelay; attribute float aSize; attribute float aShape;
      uniform float uTime; uniform float uScale; uniform float uOn; uniform float uDim; uniform float uSoft;
      uniform float uPulseY; uniform float uPulseAmp;
      uniform float uFinaleY; uniform float uFinaleAmp;
      uniform vec2 uTouch; uniform float uTouchR; uniform float uTouchAmp;
      uniform float uMusic; uniform float uMusicY;
      varying vec3 vColor; varying float vAlpha; varying float vPulse; varying float vSoft; varying float vShape;
      void main() {
        float on = clamp((uOn - aDelay * 0.75) / 0.25, 0.0, 1.0);
        on = on * on * on * (on * (on * 6.0 - 15.0) + 10.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        // 彩灯错峰呼吸：各自的相位和速度，不齐闪
        vPulse = 0.86 + 0.24 * pow(0.5 + 0.5 * sin(uTime * (0.5 + fract(aSeed * 0.43) * 0.7) + aSeed * 4.1), 2.0);
        // 互动光波扫过彩灯：上升脉冲 + 触点波纹，彩灯跟着一圈圈亮
        float tNorm = clamp((position.y - 0.15) / ${TREE_H.toFixed(2)}, 0.0, 1.0);
        float puD = (tNorm - uPulseY) / 0.09;
        float riD = (length(position.xy - uTouch) - uTouchR) / 0.34;
        float fiD = (tNorm - uFinaleY) / 0.10;
        float finale = exp(-fiD * fiD) * uFinaleAmp;
        float wave = exp(-puD * puD) * uPulseAmp + exp(-riD * riD) * uTouchAmp + finale * 1.15;
        vPulse = mix(vPulse, 0.92, uSoft * 0.45); // 低画质呼吸对比收小，不孤立跳闪
        float muD = (tNorm - uMusicY) / 0.24;
        vPulse *= uDim * (1.0 + wave * 1.15 + exp(-muD * muD) * uMusic * 0.26); // 中频波扫过哪一层，哪层挂饰微微亮一档
        vSoft = uSoft;
        gl_PointSize = aSize * mix(1.0, 0.88, uSoft) * uScale / -mv.z * on * (1.0 + wave * 0.35);
        vColor = aColor;
        vShape = aShape;
        vAlpha = on;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha; varying float vPulse; varying float vSoft; varying float vShape;
      float shapeMask(vec2 uv, float shape) {
        float r = length(uv);
        if (shape < 0.5) return smoothstep(0.50, 0.44, r * 2.0);
        if (shape < 1.5) { vec2 q = abs(uv);
          float spike = pow(max(0.0, 1.0 - q.x * 6.5), 2.0) * pow(max(0.0, 1.0 - q.y * 2.0), 1.5)
                      + pow(max(0.0, 1.0 - q.y * 6.5), 2.0) * pow(max(0.0, 1.0 - q.x * 2.0), 1.5);
          return clamp(spike * 1.6, 0.0, 1.0); }
        if (shape < 2.5) { float w = mix(0.14, 0.29, pow(smoothstep(-0.30, 0.26, uv.y), 1.7));
          float bell = smoothstep(w, w - 0.07, abs(uv.x)) * smoothstep(0.36, 0.30, abs(uv.y - 0.02));
          return clamp(bell + smoothstep(0.10, 0.07, length(uv - vec2(0.0, 0.38))), 0.0, 1.0); }
        if (shape < 3.5) { float arm = pow(abs(cos(atan(uv.y, uv.x) * 3.0)), 16.0);
          return clamp(arm * smoothstep(0.48, 0.28, r) + smoothstep(0.11, 0.05, r), 0.0, 1.0); }
        if (shape < 4.5) return smoothstep(0.32, 0.27, max(abs(uv.x), abs(uv.y - 0.02)));
        vec2 hp = vec2(uv.x * 2.85, -uv.y * 2.85 + 0.40);
        float ha = hp.x * hp.x + hp.y * hp.y - 1.0;
        return smoothstep(0.10, -0.10, ha * ha * ha - hp.x * hp.x * hp.y * hp.y * hp.y);
      }
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        // 低画质降饱和：彩球向银灰靠，和稀疏的树身融在一起而不是孤立彩点
        float lum = dot(vColor, vec3(0.299, 0.587, 0.114));
        vec3 baseCol = mix(vColor, vec3(lum) * vec3(0.92, 0.97, 1.08), vSoft * 0.42);
        // 球体：半径 0.46，左上高光、右下暗部、底部一圈反光（低画质球缘更柔）
        float ball = smoothstep(mix(0.50, 0.55, vSoft), mix(0.44, 0.33, vSoft), d);
        vec2 n = uv / 0.235;
        float nz = sqrt(max(0.0, 1.0 - dot(n, n)));
        float diff = clamp(dot(normalize(vec3(n.x, -n.y, nz)), normalize(vec3(-0.45, 0.55, 0.75))), 0.0, 1.0);
        vec3 col = baseCol * (0.22 + 0.92 * diff) * vPulse;
        float spec = pow(clamp(dot(normalize(vec3(n.x, -n.y, nz)), normalize(vec3(-0.38, 0.48, 0.85))), 0.0, 1.0), 30.0);
        col += vec3(1.0) * spec * mix(0.55, 0.30, vSoft); /* 护眼轮：挂饰高光收敛 */
        col += baseCol * pow(1.0 - nz, 3.0) * 0.42;
        // 球外彩色光晕（低画质更宽更柔，把彩球化进树光里）
        float halo = smoothstep(1.0, mix(0.42, 0.16, vSoft), d) * mix(0.16, 0.24, vSoft) * vPulse;
        float mask = shapeMask(uv, vShape);
        vec3 shapeCol = baseCol * (0.74 + 0.52 * mask) * vPulse
          + vec3(1.0) * pow(mask, 3.0) * 0.10 * vPulse;
        if (vShape > 3.5 && vShape < 4.5) { float ribbon = max(step(abs(uv.x), 0.06), step(abs(uv.y - 0.02), 0.06));
          shapeCol = mix(shapeCol, vec3(0.92) * vPulse, ribbon * 0.55); }
        vec3 outCol = vShape < 0.5 ? mix(baseCol, col, ball) : shapeCol;
        float a = max(vShape < 0.5 ? ball : mask, halo) * vAlpha;
        if (a <= 0.003) discard;
        gl_FragColor = vec4(outCol, a);
      }`,
  });
  pointsObject(geo, mat, 8);
  return mat;
}
const ornamentMat = makeBaubles();

/* ---------- 树顶星 + 螺旋上升的引星 ---------- */
const topStar = new THREE.Sprite(new THREE.SpriteMaterial({
  map: starTex, transparent: true, depthWrite: false,
  color: STYLE.star ? new THREE.Color(STYLE.star[0], STYLE.star[1], STYLE.star[2]) : new THREE.Color(1, 1, 1),
  blending: THREE.AdditiveBlending, opacity: 0,
}));
topStar.position.set(0, STAR_Y, 0);
topStar.scale.set(0.1, 0.1, 1);
topStar.renderOrder = 9;
scene.add(topStar);
/* 星外一层大而极淡的暖光晕：名字收束进来时平滑增强，
   星是凝住的光而不是贴上去的图标，和树尖粒子簇融成一团 */
const topStarHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: STYLE.star ? new THREE.Color(STYLE.star[0], STYLE.star[1], STYLE.star[2]) : themedHex(0xffd9a0),
  transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0,
}));
topStarHalo.position.set(0, STAR_Y, -0.15);
topStarHalo.scale.set(2.4, 2.4, 1);
topStarHalo.renderOrder = 8;
scene.add(topStarHalo);

const comet = new THREE.Sprite(new THREE.SpriteMaterial({
  map: starTex, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0.95,
}));
comet.scale.set(0.52, 0.52, 1);
comet.position.set(0, 1.0, 0);
comet.renderOrder = 9;
scene.add(comet);

const TRAIL_N = 340; // 拖尾够长，流星绕雪地画出的光圈能完整留在画面里慢慢化开
const trailPos = new Float32Array(TRAIL_N * 3);
const trailCol = new Float32Array(TRAIL_N * 3);
const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3));
trailGeo.setAttribute("color", new THREE.BufferAttribute(trailCol, 3));
const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({
  size: 0.085, map: glowTex, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, vertexColors: true, sizeAttenuation: true,
}));
trail.frustumCulled = false;
trail.renderOrder = 6;
scene.add(trail);
const trailHistory = [];

/* ---------- 雪：少量细枝雪花 + 细雪粒，近大远小、半透明 ---------- */
function makeSnow() {
  const n = Math.max(30, Math.round(150 * (STYLE.snow || 1)));
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-8, 8);
    pos[i * 3 + 1] = rand(0, 12);
    pos[i * 3 + 2] = rand(-5, 3.5);
    seed[i] = Math.random() * 100;
    const roll = Math.random();
    size[i] = roll < 0.06 ? rand(0.17, 0.24) : roll < 0.38 ? rand(0.10, 0.16) : rand(0.05, 0.10);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = themedShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uSnow: { value: 0 }, uMap: { value: flakeTex }, uMusic: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale;
      varying float vAlpha; varying float vRot;
      void main() {
        vec3 p = position;
        float speed = 0.26 + fract(aSeed * 0.37) * 0.34;
        p.y = mod(p.y - uTime * speed, 12.0);
        p.x += sin(uTime * (0.30 + fract(aSeed * 0.61) * 0.35) + aSeed) * 0.4;
        p.z += cos(uTime * 0.26 + aSeed * 1.3) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        vRot = aSeed + uTime * (0.10 + fract(aSeed * 0.83) * 0.25) * (fract(aSeed * 0.19) > 0.5 ? 1.0 : -1.0);
        vAlpha = 0.12 + 0.26 * fract(aSeed * 0.47);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uSnow; uniform float uMusic;
      varying float vAlpha; varying float vRot;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float ca = cos(vRot), sa = sin(vRot);
        uv = mat2(ca, -sa, sa, ca) * uv + 0.5;
        vec4 tex = texture2D(uMap, uv);
        gl_FragColor = vec4(vec3(0.93, 0.96, 1.0), tex.a * vAlpha * uSnow * (1.0 + uMusic * 0.16));
      }`,
  });
  pointsObject(geo, mat, 11, "snow");
  return mat;
}
const snowMat = makeSnow();

function makeSnowDust() {
  const n = Math.max(80, Math.round(420 * (STYLE.snow || 1)));
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-9, 9);
    pos[i * 3 + 1] = rand(0, 12);
    pos[i * 3 + 2] = rand(-6, 4);
    seed[i] = Math.random() * 100;
    size[i] = rand(0.016, 0.040);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uSnow: { value: 0 }, uMusic: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uSnow; uniform float uMusic;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * (0.20 + fract(aSeed * 0.31) * 0.30), 12.0);
        p.x += sin(uTime * 0.4 + aSeed) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        vColor = vec3(${(STYLE.snowTint || [0.88, 0.92, 1.0]).map(function (v) { return v.toFixed(3); }).join(", ")});
        vAlpha = uSnow * (0.10 + 0.24 * fract(aSeed * 0.53)) * (1.0 + uMusic * 0.20);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 10, "snow");
  return mat;
}
const snowDustMat = makeSnowDust();

/* 前景大而虚的雪花光斑：离镜头近、低透明、飘得慢，和中景雪花、背景星点拉开三层纵深 */
function makeBokehSnow() {
  const n = Math.max(8, Math.round(24 * (STYLE.snow || 1)));
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(-7.5, 7.5);
    pos[i * 3 + 1] = rand(0, 11);
    pos[i * 3 + 2] = rand(3.5, 8.0);
    seed[i] = Math.random() * 100;
    size[i] = rand(0.45, 1.05); // 前景雪光更大更虚，拉开纵深
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uSnow: { value: 0 }, uMap: { value: glowTex } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uSnow;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * (0.10 + fract(aSeed * 0.31) * 0.12), 11.0);
        p.x += sin(uTime * 0.16 + aSeed) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        vAlpha = uSnow * (0.020 + 0.042 * fract(aSeed * 0.53));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(vec3(${(STYLE.snowTint || [0.86, 0.92, 1.0]).map(function (v) { return v.toFixed(3); }).join(", ")}), tex.a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, 12, "snow");
  return mat;
}
const bokehMat = makeBokehSnow();

/* ---------- 点阵年份 + 双线爱心 ---------- */
function dottedPoints(items, size, gain) {
  const n = items.length;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = new Float32Array(n);
  items.forEach((p, i) => {
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z || 0;
    col[i * 3] = p.c.r; col[i * 3 + 1] = p.c.g; col[i * 3 + 2] = p.c.b;
    seed[i] = Math.random() * 100;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 }, uSize: { value: size }, uGain: { value: gain || 1 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSeed;
      uniform float uTime; uniform float uScale; uniform float uOn; uniform float uSize; uniform float uGain;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(1.0, uSize * uScale / -mv.z);
        vColor = aColor;
        // 每颗星按自己的时差亮起/熄灭，像远处星座一闪而过，不整片开关
        float stag = fract(aSeed * 0.37) * 0.45;
        float appear = smoothstep(stag, stag + 0.55, uOn);
        vAlpha = appear * uGain * (0.82 + 0.18 * sin(uTime * 0.7 + aSeed * 3.1));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  const points = pointsObject(geo, mat, 6);
  return { mat: mat, points: points };
}
function makeYearDots() {
  const year = (APP_CONFIG.year || "2026").replace(/[^0-9]/g, "") || "2026";
  // 用真实字体栅格化再采样成 LED 点阵，数字形状才正
  const c = document.createElement("canvas");
  c.width = 720; c.height = 200;
  const g = c.getContext("2d");
  g.font = '800 158px "Helvetica Neue", Arial, "PingFang SC", sans-serif';
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.fillText(year, 360, 104);
  const img = g.getImageData(0, 0, 720, 200).data;
  const textW = Math.min(700, g.measureText(year).width);
  const WORLD_W = 1.76; // 年份再收一档，不与极光、树顶星并列抢戏
  const scale = WORLD_W / textW;
  const stops = [ // 柔和的粉彩渐变，不再是 LED 彩虹
    themedColor(0.95, 0.80, 0.52), themedColor(0.68, 0.88, 0.66),
    themedColor(0.58, 0.80, 0.92), themedColor(0.92, 0.68, 0.80),
  ];
  const items = [];
  const step = 8;
  for (let y = 4; y < 200; y += step) {
    for (let x = 4; x < 720; x += step) {
      if (img[(y * 720 + x) * 4 + 3] < 130) continue;
      const u = clamp01((x - (360 - textW / 2)) / textW);
      const seg = Math.min(2, Math.floor(u * 3));
      const cMix = stops[seg].clone().lerp(stops[seg + 1], u * 3 - seg);
      items.push({ x: (x - 360) * scale, y: (100 - y) * scale, z: rand(-0.03, 0.03), c: cMix });
    }
  }
  const obj = dottedPoints(items, 0.036, 0.66);
  obj.width = WORLD_W; obj.height = 200 * scale * 0.82;
  return obj;
}
function makeHeartDots() {
  const items = [];
  const s = 0.026; // 爱心再小一号、再淡一档，只是远处一闪而过的星座
  [[1, 170, themedColor(0.88, 0.56, 0.64)], [0.76, 130, themedColor(0.90, 0.70, 0.76)]].forEach((ring) => {
    const shrink = ring[0], count = ring[1], color = ring[2];
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      items.push({ x: x * s * shrink, y: (y * shrink + 1.5) * s, z: rand(-0.03, 0.03), c: color });
    }
  });
  const obj = dottedPoints(items, 0.030, 0.52);
  obj.width = 32 * s; obj.height = 30 * s;
  return obj;
}
const yearObj = makeYearDots();
const heartObj = APP_CONFIG.showHeart ? makeHeartDots() : null;
const yearMat = yearObj.mat;
const heartMat = heartObj ? heartObj.mat : null;

/* ============================================================
   标志性瞬间：金色粒子汇聚成收件人的名字
   名字用真实字体栅格化采样（中文名可读），粒子从树身/光环飞来
   按从左到右的顺序拼出名字，停留后整体向上收束进树顶星。
   ============================================================ */
let NAME_Y = 5.16;
const NAME_Z = 1.35;
const nameCenter = new THREE.Vector3(0, NAME_Y, NAME_Z);
let nameShade = null;
/* 极端名字排布：1–6 字中文与 Alexander 这类长英文名单行缩放；
   带空格的长英文名、7 字以上中文、14 字母以上英文名分两行粒子排布 */
function splitNameLines(name) {
  const chars = Array.from(name);
  if (name.indexOf(" ") > 0 && chars.length > 11) {
    const words = name.split(" ").filter(Boolean);
    let first = "", rest = words.slice();
    while (rest.length > 1 && Array.from(first).length < chars.length / 2) {
      first = first ? first + " " + rest.shift() : rest.shift();
    }
    return [first, rest.join(" ")].filter(Boolean);
  }
  const cjk = chars.filter((ch) => /[\u3400-\u9fff]/.test(ch)).length;
  if (cjk >= 7 || chars.length > 13) {
    const cut = Math.ceil(chars.length / 2);
    return [chars.slice(0, cut).join(""), chars.slice(cut).join("")].filter(Boolean);
  }
  return [name];
}
function makeNameParticles() {
  const name = sanitizeText(APP_CONFIG.to, 18, "你");
  const lines = splitNameLines(name);
  const twoLines = lines.length > 1;
  NAME_Y = twoLines ? 4.90 : 5.16;
  nameCenter.y = NAME_Y;
  const c = document.createElement("canvas");
  c.width = 1100; c.height = twoLines ? 620 : 360;
  const g = c.getContext("2d");
  const isLatin = /^[A-Za-z][A-Za-z .'-]*$/.test(name);
  const useScript = isLatin && document.fonts && document.fonts.check('100px "Great Vibes"');
  let fontSize = twoLines ? 215 : (useScript ? 250 : 235);
  const fontOf = (sz) => useScript
    ? sz + 'px "Great Vibes", "Snell Roundhand", cursive'
    : '700 ' + sz + 'px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  g.font = fontOf(fontSize);
  const widest = Math.max.apply(null, lines.map((line) => g.measureText(line).width));
  if (widest > 1000) { fontSize = Math.max(72, Math.floor(fontSize * 1000 / widest)); g.font = fontOf(fontSize); }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#fff";
  lines.forEach(function (line, i) {
    const cy = twoLines ? (i === 0 ? 168 : 452) : (useScript ? 196 : 186);
    g.fillText(line, 550, cy);
  });
  const img = g.getImageData(0, 0, c.width, c.height).data;
  let pts = [];
  let minX = c.width, maxX = 0, minY = c.height, maxY = 0;
  const sampleStep = (twoLines || Array.from(name).length > 6) ? 3 : 4; // 长名字细采样，笔画不断
  for (let y = 2; y < c.height; y += sampleStep) {
    for (let x = 2; x < c.width; x += sampleStep) {
      if (img[(y * c.width + x) * 4 + 3] < 120) continue;
      pts.push([x, y]);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (!pts.length) { pts = [[550, c.height / 2]]; minX = maxX = 550; minY = maxY = c.height / 2; }
  // 粒子数：长名字/两行给更多粒子保证笔画密度，名字不参与画质抽稀
  const TARGET = (twoLines || Array.from(name).length > 7) ? 5600 : 4200;
  if (pts.length > TARGET) {
    const stride = pts.length / TARGET, picked = [];
    for (let i = 0; i < TARGET; i++) picked.push(pts[Math.floor(i * stride)]);
    pts = picked;
  }
  const bw = Math.max(8, maxX - minX), bh = Math.max(8, maxY - minY);
  // 自适应缩放：短名字放大成主角，长名字收进画面宽度（z=1.35 处可见半宽约 2.8）
  const maxW = 4.65, maxH = twoLines ? 1.78 : 1.45;
  let worldH = twoLines ? 1.62 : (useScript ? 1.02 : 1.14);
  let worldW = worldH * bw / bh;
  const minW = twoLines ? 2.55 : 2.35;
  if (worldW < minW) { worldW = minW; worldH = worldW * bh / bw; }
  if (worldW > maxW) { worldW = maxW; worldH = worldW * bh / bw; }
  if (worldH > maxH) { worldH = maxH; worldW = worldH * bw / bh; }
  const nameSizeMul = Array.from(name).length <= 4 ? 1 : Array.from(name).length <= 6 ? 0.88 : 0.78;
  const n = Math.max(pts.length, 1600);
  const pos = new Float32Array(n * 3), start = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), seed = new Float32Array(n);
  const size = new Float32Array(n), delay = new Float32Array(n);
  const goldDeep = themedColor(1.0, 0.60, 0.16);
  const goldMid = themedColor(1.0, 0.80, 0.38);
  const warmWhite = themedColor(1.0, 0.93, 0.70);
  for (let i = 0; i < n; i++) {
    const src = pts[i % pts.length];
    const dup = i >= pts.length;
    const jx = dup ? gauss() * 2.4 : gauss() * 1.0;
    const jy = dup ? gauss() * 2.4 : gauss() * 1.0;
    const u = (src[0] - minX) / bw, v = (src[1] - minY) / bh;
    pos[i * 3] = (u - 0.5) * worldW + jx / bw * worldW;
    pos[i * 3 + 1] = NAME_Y + (0.5 - v) * worldH + jy / bh * worldH;
    pos[i * 3 + 2] = NAME_Z + gauss() * 0.045;
    // 起点：大多从树身螺旋光流里飞出，少数从地面光环升起——名字是这棵树长出来的
    if (Math.random() < 0.22) {
      const r = rand(1.9, 4.2), a = Math.random() * Math.PI * 2;
      start[i * 3] = Math.cos(a) * r;
      start[i * 3 + 1] = rand(0.05, 0.5);
      start[i * 3 + 2] = Math.sin(a) * r * 0.7 + 0.5;
    } else {
      const t = Math.pow(Math.random(), 0.8);
      const a = -1.15 + t * SPIRAL_TURNS * Math.PI * 2 + gauss() * 0.9;
      const r = coneR(t) * rand(0.85, 1.25) + 0.15;
      start[i * 3] = Math.cos(a) * r;
      start[i * 3 + 1] = TREE_BASE_Y + t * TREE_H + gauss() * 0.2;
      start[i * 3 + 2] = Math.sin(a) * r + 0.35;
    }
    const cc = v > 0.55 ? goldDeep.clone().lerp(goldMid, (1 - v) * 1.4)
                        : goldMid.clone().lerp(warmWhite, (0.55 - v) * 1.5);
    const bright = rand(0.78, 1.10);
    col[i * 3] = cc.r * bright; col[i * 3 + 1] = cc.g * bright; col[i * 3 + 2] = cc.b * bright;
    seed[i] = Math.random() * 100;
    size[i] = rand(0.030, 0.056) * nameSizeMul;
    // 单行从左到右逐字拼出；两行先上行后下行
    delay[i] = twoLines
      ? (v < 0.5 ? u * 0.30 : 0.34 + u * 0.30) + Math.random() * 0.26
      : u * 0.62 + Math.random() * 0.30;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aDelay", new THREE.BufferAttribute(delay, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 },
      uGather: { value: 0 }, uConverge: { value: 0 }, uOn: { value: 0 }, uRain: { value: 0 },
      uStar: { value: new THREE.Vector3(0, STAR_Y, 0.15) } },
    vertexShader: `
      attribute vec3 aStart; attribute vec3 aColor;
      attribute float aSeed; attribute float aSize; attribute float aDelay;
      uniform float uTime; uniform float uScale;
      uniform float uGather; uniform float uConverge; uniform float uOn; uniform float uRain;
      uniform vec3 uStar;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float gp = clamp((uGather - aDelay * 0.52) / 0.48, 0.0, 1.0);
        gp = gp * gp * gp * (gp * (gp * 6.0 - 15.0) + 10.0);
        vec3 pos = mix(aStart, position, gp);
        float arc = sin(gp * 3.14159);
        pos.y += arc * 0.42 * (0.40 + fract(aSeed * 0.41));
        pos.x += arc * (fract(aSeed * 0.19) - 0.5) * 0.55; // 汇聚走弧线，不走直线
        pos.z += arc * (fract(aSeed * 0.57) - 0.5) * 0.35;
        pos.x += sin(aSeed * 3.1 + uTime * 0.7) * 0.012 * gp;
        pos.y += cos(aSeed * 2.3 + uTime * 0.6) * 0.012 * gp;
        // 收束进树顶星：带一点旋涡弧线，不是直线吸走
        float cp = clamp((uConverge - aDelay * 0.34) / 0.66, 0.0, 1.0);
        cp = cp * cp * cp * (cp * (cp * 6.0 - 15.0) + 10.0);
        vec3 starPos = uStar + vec3(sin(aSeed * 7.0) * 0.05, cos(aSeed * 5.0) * 0.05, 0.0);
        pos = mix(pos, starPos, cp);
        float swirl = sin(cp * 3.14159);
        pos.x += swirl * (fract(aSeed * 0.73) - 0.5) * 0.85;
        pos.y += swirl * 0.30;
        // 隐藏彩蛋：名字光点如星尘雨缓缓落下（uRain 只在摇一摇彩蛋时驱动）
        float rainP = clamp(uRain * 1.25 - fract(aSeed * 0.37) * 0.25, 0.0, 1.0);
        pos.y -= rainP * rainP * (2.6 + fract(aSeed * 0.53) * 2.4);
        pos.x += sin(uTime * 0.9 + aSeed * 3.0) * 0.10 * rainP;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = max(1.0, aSize * (0.55 + 0.45 * gp) * (1.0 - 0.5 * cp) * uScale / -mv.z);
        float twinkle = 0.92 + 0.08 * sin(uTime * (0.8 + fract(aSeed * 0.67) * 0.9) + aSeed * 4.7);
        vColor = aColor * (1.0 + cp * 0.55); // 收束进星时只温柔变亮，不闪白
        vAlpha = uOn * smoothstep(0.0, 0.16, gp) * (1.0 - smoothstep(0.80, 1.0, cp)) * twinkle * (1.0 - rainP * 0.88);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, 10);
  // 名字背后一层极淡的暗晕，压住树光，名字才读得清（不是文字贴纸底板）
  nameShade = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: themedHex(0x01030c), transparent: true, depthWrite: false, opacity: 0,
  }));
  nameShade.position.set(0, NAME_Y, NAME_Z - 0.28);
  nameShade.scale.set(worldW + 1.7, worldH + 1.15, 1);
  nameShade.renderOrder = 7;
  scene.add(nameShade);
  return mat;
}
const nameMat = makeNameParticles();

/* ---------- 螺旋光流：光环粒子升起后沿树身盘旋上升的可见光流 ---------- */
function makeLightStream() {
  const n = COUNT(2400);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  const size = new Float32Array(n), jitter = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    seed[i] = Math.random() * 100;
    size[i] = rand(0.024, 0.052);
    jitter[i * 2] = gauss() * 0.16;
    jitter[i * 2 + 1] = gauss() * 0.35;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aJitter", new THREE.BufferAttribute(jitter, 2));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uStream: { value: 0 }, uFront: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize; attribute vec2 aJitter;
      uniform float uTime; uniform float uScale; uniform float uStream; uniform float uFront;
      varying vec3 vColor; varying float vAlpha;
      ${topConeGlsl(STYLE)}
      void main() {
        float t = fract(fract(aSeed * 0.618) + uTime * (0.100 + fract(aSeed * 0.31) * 0.040));
        float y = 0.28 + t * ${(TREE_H - 0.10).toFixed(2)};
        float tt = clamp((y - 0.15) / ${TREE_H.toFixed(2)}, 0.0, 1.0);
        float r = coneR(tt) * 0.99 + 0.10 + aJitter.x;
        float a = -1.15 + t * ${SPIRAL_TURNS.toFixed(2)} * 6.28318 + aJitter.y;
        vec3 pos = vec3(cos(a) * r, y, sin(a) * r);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        vColor = mix(vec3(1.0, 0.82, 0.48), vec3(0.82, 0.90, 1.0), fract(aSeed * 0.47));
        float facing = 0.35 + 0.65 * smoothstep(-2.4, 1.7, pos.z);
        vAlpha = uStream * sin(3.14159 * t) * (0.30 + 0.70 * fract(aSeed * 0.53)) * facing
               * (1.0 - smoothstep(uFront, uFront + 0.16, t)); // 光流只到生长前沿，不提前画完整棵树
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 6, "ambient");
  return mat;
}
const streamMat = makeLightStream();

/* ---------- 互动光尘：拖动时向手指聚拢的雪光 ---------- */
function makeTouchDust() {
  const n = COUNT(850);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = treeSurfacePoint();
    pos[i * 3] = p.x * rand(0.9, 1.25);
    pos[i * 3 + 1] = p.y + rand(-0.3, 0.9);
    pos[i * 3 + 2] = Math.abs(p.z) * 0.55 + rand(0.55, 1.7);
    seed[i] = Math.random() * 100;
    size[i] = rand(0.022, 0.050);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 },
      uGather: { value: 0 }, uTouch: { value: new THREE.Vector3(0, 4, 1.4) } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn;
      uniform float uGather; uniform vec3 uTouch;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec3 home = position;
        home.x += sin(uTime * 0.32 + aSeed) * 0.10;
        home.y += cos(uTime * 0.26 + aSeed * 1.4) * 0.08;
        float dist = length(uTouch - home);
        float pull = uGather * exp(-dist * dist / 3.4);
        vec3 orbit = uTouch + vec3(sin(aSeed * 9.0 + uTime * 1.6) * 0.16,
                                   cos(aSeed * 7.0 + uTime * 1.3) * 0.16,
                                   sin(aSeed * 5.0) * 0.08);
        vec3 pos = mix(home, orbit, pull * 0.90);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = max(1.0, aSize * (1.0 + pull * 0.9) * uScale / -mv.z);
        vColor = mix(vec3(0.84, 0.90, 1.0), vec3(1.0, 0.85, 0.52), pull);
        vAlpha = uOn * (0.10 + pull * 0.85) * (0.6 + 0.4 * sin(uTime * 1.3 + aSeed * 3.0));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 10, "ambient");
  return mat;
}
const dustMat = makeTouchDust();

/* ---------- 结尾金色星尘雨：从树顶洒落 ----------
   树顶星释放光波后，金色粒子如星尘雨缓缓洒过树身落向雪地；
   峰值后不完全退场，定格画面里留一层淡淡的持续洒落，密度不掉。 */
function makeFinaleRain() {
  const n = COUNT(1600);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed[i] = Math.random() * 100;
    size[i] = Math.random() < 0.08 ? rand(0.045, 0.065) : rand(0.018, 0.042);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 }, uAge: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn; uniform float uAge;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float ang = fract(aSeed * 0.731) * 6.28318;
        float r0 = mix(0.12, 2.55, pow(fract(aSeed * 0.53), 0.72));
        float startY = ${STAR_Y.toFixed(2)} - r0 * 0.52;
        float dur = 3.1 + fract(aSeed * 0.83) * 2.3;
        float phase = fract(uAge / dur + fract(aSeed * 0.618));
        vec3 p = vec3(cos(ang) * r0 * (0.92 + phase * 0.30),
                      startY - phase * (startY - 0.12),
                      sin(ang) * r0 * 0.55 + 0.38);
        p.x += sin(uTime * 0.65 + aSeed * 2.0) * 0.09 * phase;
        p.z += cos(uTime * 0.50 + aSeed * 1.6) * 0.05 * phase;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        float warm = fract(aSeed * 0.47);
        vColor = warm < 0.78 ? vec3(1.0, 0.83, 0.50) : vec3(0.85, 0.91, 1.0);
        float tw = 0.62 + 0.38 * sin(uTime * (1.0 + fract(aSeed * 0.61) * 1.5) + aSeed * 4.9);
        float gate = smoothstep(fract(aSeed * 0.29) * 1.5, fract(aSeed * 0.29) * 1.5 + 0.7, uAge);
        vAlpha = uOn * gate * pow(sin(3.14159 * phase), 0.75) * tw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 7, "ambient");
  return mat;
}
const rainMat = makeFinaleRain();

/* ---------- 龙卷风沙带 + 尘雾层 ----------
   树粒子之外再加一层专职风沙：每颗沙粒带 3 截切向拖尾（同一颗沙
   稍早一刻的角度位置），转起来是成带的风沙而不是散点；尘雾层是
   大而极暗的柔粒垫在柱身里给体积。两层都随落位前沿自下而上退场，
   树长成后完全消失。参与自适应画质抽稀（ambient 组）。 */
function makeTornadoLayer(n, trails, soft) {
  const total = n * trails;
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3);
  const seed = new Float32Array(total), size = new Float32Array(total), trailI = new Float32Array(total);
  const palette = [
    themedColor(0.82, 0.90, 1.0), themedColor(1.0, 0.85, 0.54),
    themedColor(0.62, 0.80, 1.0), themedColor(0.95, 0.97, 1.0),
  ];
  for (let i = 0; i < n; i++) {
    const sd = Math.random() * 100;
    const roll = Math.random();
    const c = roll < 0.40 ? palette[0] : roll < 0.68 ? palette[1] : roll < 0.88 ? palette[2] : palette[3];
    const bright = soft ? rand(0.05, 0.11) : 0.55 + Math.pow(Math.random(), 1.8) * 1.15;
    const sz = soft ? rand(0.12, 0.26)
      : (Math.random() < 0.09 ? rand(0.050, 0.075) : rand(0.022, 0.052));
    for (let k = 0; k < trails; k++) {
      const j = i * trails + k;
      col[j * 3] = c.r * bright; col[j * 3 + 1] = c.g * bright; col[j * 3 + 2] = c.b * bright;
      seed[j] = sd; size[j] = sz; trailI[j] = k;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aTrail", new THREE.BufferAttribute(trailI, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uFormT: { value: 0 },
      uSoft: { value: soft ? 1 : 0 }, uOn: { value: OPENING === "meteor" ? 1 : 0 }, uSpin: { value: 0 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSeed; attribute float aSize; attribute float aTrail;
      uniform float uTime; uniform float uScale; uniform float uFormT;
      uniform float uSoft; uniform float uOn; uniform float uSpin;
      varying vec3 vColor; varying float vAlpha; varying float vSoft;
      void main() {
        float hf = pow(fract(aSeed * 0.731), 1.22);        // 高度分布下密上疏
        float layerK = 0.34 + 0.66 * pow(fract(aSeed * 0.613), 0.72); // 偏外层，风沙带在柱壁
        float rise = clamp((uFormT - 0.14 - hf * 1.05 - fract(aSeed * 0.29) * 0.36) / 1.05, 0.0, 1.0);
        rise = rise * rise * (3.0 - 2.0 * rise);
        // 落位前沿自下而上推进，风沙在它身后退场、柱顶最后化开
        float landFront = clamp((uFormT - 2.35) / 3.10, 0.0, 1.0);
        float remain = 1.0 - smoothstep(hf - 0.04, hf + 0.24, landFront);
        float omega = (1.05 + layerK * 2.45) * (1.12 - 0.28 * hf);
        float tt = max(uFormT - 0.14 - aTrail * 0.050, 0.0); // 拖尾 = 稍早一刻的角度
        float ang = aSeed * 6.28318 + omega * tt * (0.35 + 0.65 * smoothstep(0.0, 1.0, tt)) + hf * 2.6 + uSpin;
        float colR = mix(4.05, 1.75, pow(hf, 0.82));
        colR *= 0.92 + 0.13 * sin(hf * 22.0 - uFormT * 3.4 + fract(aSeed * 0.371) * 2.0);
        float r = colR * layerK * mix(1.58, 1.0, rise) * (1.0 + aTrail * 0.018);
        vec3 p = vec3(cos(ang) * r,
          (0.10 + hf * 7.50) * rise * rise + sin(uTime * 1.7 + aSeed * 9.0) * 0.06 * rise - aTrail * 0.045,
          sin(ang) * r);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * (1.0 - aTrail * 0.16) * uScale / -mv.z);
        float tw = 0.72 + 0.28 * sin(uTime * (1.4 + fract(aSeed * 0.53) * 1.8) + aSeed * 7.0);
        float facing = 0.30 + 0.70 * smoothstep(-3.6, 2.2, p.z);
        vColor = aColor * (1.0 + (1.0 - aTrail * 0.20) * 0.35);
        vAlpha = uOn * rise * remain * tw * facing
          * (uSoft > 0.5 ? 0.07 : 0.88) * pow(0.62, aTrail);
        vSoft = uSoft;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha; varying float vSoft;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        float a = vSoft > 0.5 ? pow(1.0 - smoothstep(0.0, 1.0, d), 2.0)
          : pow(max(0.0, 1.0 - d), 5.2) * 0.42 + smoothstep(0.34, 0.0, d) * 1.00;
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, soft ? 2 : 4, "ambient");
  return mat;
}
const tornadoSandMat = makeTornadoLayer(COUNT(12000), 4, false); // 沙粒 12,000 × 4 截拖尾
const tornadoMistMat = makeTornadoLayer(COUNT(2400), 1, true);  // 尘雾 2,400 大柔粒


/* ---------- 星云：被流星唤醒的星尘旋成一团，再落下长成树 ----------
   粒子从雪地星尘的位置升起、旋进一盘倾斜的螺旋星云（银蓝为主、
   中心偏暖金、边缘缀一点青与紫，预告极光），停留一瞬后整体落下
   化开，树粒子随即逐层长起——星云是树的胚胎，不是独立特效。
   亮度压得克制、中心不叠白；参与自适应画质抽稀（ambient 组）。 */
function makeNebula() {
  const n = COUNT(13500);
  const ground = new Float32Array(n * 3), neb = new Float32Array(n * 3);
  const col = new Float32Array(n * 3), seed = new Float32Array(n);
  const size = new Float32Array(n), soft = new Float32Array(n);
  const silver = themedColor(0.72, 0.83, 1.0);
  const ice = themedColor(0.58, 0.76, 1.0);
  const gold = themedColor(1.0, 0.84, 0.55);
  const teal = themedColor(0.45, 0.85, 0.78);
  const violet = themedColor(0.62, 0.52, 0.95);
  for (let i = 0; i < n; i++) {
    const ga = Math.random() * Math.PI * 2;
    const gr = 0.7 + Math.pow(Math.random(), 0.75) * 6.2;
    const gx = Math.cos(ga) * gr, gz = Math.sin(ga) * gr * 0.9;
    ground[i * 3] = gx;
    ground[i * 3 + 1] = snowHeight(gx, gz) + rand(0.02, 0.07);
    ground[i * 3 + 2] = gz;
    // 三条旋臂的星云盘：半径越小越密、臂的扭转随半径增加，边缘被高斯打散
    const arm = Math.floor(Math.random() * 3);
    const rr = 0.22 + Math.pow(Math.random(), 0.72) * 2.78;
    const ang = arm * (Math.PI * 2 / 3) + rr * 1.02 + gauss() * 0.25 * (0.40 + rr * 0.22);
    neb[i * 3] = Math.cos(ang) * rr;
    neb[i * 3 + 1] = gauss() * 0.135 * Math.max(0.35, 1.15 - rr * 0.20);
    neb[i * 3 + 2] = Math.sin(ang) * rr;
    const roll = Math.random();
    let c;
    if (roll < 0.36 - rr * 0.075) c = gold;            // 星云心偏暖金，和树顶星呼应
    else if (roll < 0.82) c = Math.random() < 0.62 ? silver : ice;
    else if (roll < 0.91) c = teal;
    else c = violet;
    const bright = (0.34 + Math.pow(Math.random(), 1.8) * 0.82) * Math.max(0.42, 1.08 - rr / 4.4);
    col[i * 3] = c.r * bright; col[i * 3 + 1] = c.g * bright; col[i * 3 + 2] = c.b * bright;
    seed[i] = Math.random() * 100;
    soft[i] = Math.random() < 0.20 ? 1 : 0;            // 一层大而极暗的柔光体积
    size[i] = soft[i] ? rand(0.11, 0.22) : 0.018 + Math.pow(Math.random(), 2.2) * 0.046;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(ground, 3));
  geo.setAttribute("aNeb", new THREE.BufferAttribute(neb, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geo.setAttribute("aSoft", new THREE.BufferAttribute(soft, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 },
      uForm: { value: 0 }, uFade: { value: 0 }, uSpin: { value: 0 }, uDissolve: { value: 0 },
      uContract: { value: 1 }, uBright: { value: 1 },
      uCenter: { value: new THREE.Vector3(0, 3.15, -0.15) } },
    vertexShader: `
      attribute vec3 aNeb; attribute vec3 aColor;
      attribute float aSeed; attribute float aSize; attribute float aSoft;
      uniform float uTime; uniform float uScale;
      uniform float uForm; uniform float uFade; uniform float uSpin; uniform float uDissolve;
      uniform float uContract; uniform float uBright;
      uniform vec3 uCenter;
      varying vec3 vColor; varying float vAlpha; varying float vSoft;
      void main() {
        float p = clamp((uForm - fract(aSeed * 0.371) * 0.42) / 0.58, 0.0, 1.0);
        p = p * p * p * (p * (p * 6.0 - 15.0) + 10.0);
        vec3 disk = aNeb;
        disk.xz *= uContract;                            // 收束：旋臂向中心拢
        float spin = uSpin + uTime * 0.030;             // 星云缓慢自转，不晕
        float cs = cos(spin), sn = sin(spin);
        disk.xz = mat2(cs, -sn, sn, cs) * disk.xz;
        // 盘面倾斜：近缘沉、远缘抬，像一盘星光斜对着镜头
        float ty = disk.y * 0.913 - disk.z * 0.408;
        float tz = disk.y * 0.408 + disk.z * 0.913;
        disk = vec3(disk.x, ty, tz) + uCenter;
        vec3 pos = mix(position, disk, p);
        // 升起途中多旋一截再 unwind，粒子是被卷上去的，不是直升
        float morphAng = sin(p * 3.14159) * (0.85 + fract(aSeed * 0.29) * 0.85);
        float mc = cos(morphAng), ms = sin(morphAng);
        pos.xz = mat2(mc, -ms, ms, mc) * pos.xz;
        pos.y += sin(p * 3.14159) * 0.35;
        // 落下长树：星云整体下沉、微微扩散，化进正在长起的树身
        pos.y -= uDissolve * (0.45 + fract(aSeed * 0.31) * 1.9) * p;
        pos.xz *= 1.0 + uDissolve * 0.16 * p;
        pos.y += sin(uTime * 0.5 + aSeed) * 0.02 * p;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = max(1.0, aSize * (0.70 + 0.50 * p) * uScale / -mv.z);
        float twinkle = 0.90 + 0.10 * sin(uTime * (0.55 + fract(aSeed * 0.67) * 0.8) + aSeed * 4.1);
        vColor = aColor;
        vAlpha = uFade * uBright * smoothstep(0.03, 0.38, p) * twinkle * (aSoft > 0.5 ? 0.18 : 0.92);
        vSoft = aSoft;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha; varying float vSoft;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        float a = vSoft > 0.5 ? pow(1.0 - smoothstep(0.0, 1.0, d), 2.0)
          : pow(max(0.0, 1.0 - d), 3.4) * 0.50 + smoothstep(0.55, 0.0, d) * 0.72; // 护眼轮：颗粒核柔化成真实光点，不刺不糊
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`,
  });
  pointsObject(geo, mat, 2);
  return mat;
}
const nebulaMat = makeNebula();
/* 星云心一层极淡的银蓝光晕，让星云有体积而不是一盘散点 */
const nebulaHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: themedHex(0x647fd8), transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0,
}));
nebulaHalo.position.set(0, 3.15, -0.55);
nebulaHalo.scale.set(6.8, 3.9, 1);
nebulaHalo.renderOrder = 2;
scene.add(nebulaHalo);

/* ---------- 开场共用件：光核 / 洒落余烬 / 树影剪影 ---------- */
/* 光核：流星余烬汇成的暖金微光（meteor），也是星云心的暖光（nebula） */
const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: themedHex(0xffc98a), transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0,
}));
coreGlow.position.set(0, 1.45, 0.1);
coreGlow.scale.set(2.2, 2.2, 1);
coreGlow.renderOrder = 6;
scene.add(coreGlow);
const coreHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: glowTex, color: themedHex(0x8fb4ff), transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0,
}));
coreHalo.position.set(0, 1.45, -0.2);
coreHalo.scale.set(5.2, 3.6, 1);
coreHalo.renderOrder = 2;
scene.add(coreHalo);

/* 洒落余烬：沿流星斜划的轨迹带缓缓飘落的金银星尘，颗粒分明、不糊成雾。
   每颗有自己的落速与横漂，落到雪地附近化开；uOn 控制整体强弱。 */
function makeEmbers() {
  const n = COUNT(1500);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;
    seed[i] = Math.random() * 100;
    size[i] = Math.random() < 0.10 ? rand(0.052, 0.080) : rand(0.022, 0.048);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float s = fract(aSeed * 0.371);                  // 沿流星轨迹的位置
        float cyc = fract(uTime * (0.055 + fract(aSeed * 0.53) * 0.075) + aSeed * 0.618);
        vec3 start = vec3(mix(-3.5, 0.35, s) + (fract(aSeed * 0.19) - 0.5) * 0.5,
                          mix(8.5, 1.9, s) + (fract(aSeed * 0.43) - 0.5) * 0.45,
                          mix(-3.4, 0.1, s) + (fract(aSeed * 0.67) - 0.5) * 0.8);
        vec3 p = start;
        p.y -= cyc * (2.6 + fract(aSeed * 0.83) * 3.4);  // 缓缓洒落
        p.x += cyc * (0.35 + fract(aSeed * 0.29) * 0.55) + sin(uTime * 0.7 + aSeed) * 0.05;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        float warm = fract(aSeed * 0.47);
        vColor = warm < 0.62 ? vec3(1.0, 0.82, 0.50) : vec3(0.82, 0.90, 1.0);
        float tw = 0.55 + 0.45 * sin(uTime * (1.1 + fract(aSeed * 0.61) * 1.6) + aSeed * 4.9);
        vAlpha = uOn * sin(3.14159 * cyc) * tw * 1.0;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 6, "ambient");
  return mat;
}
const emberMat = makeEmbers();

/* 树影剪影（silhouette 开场）：与粒子树同一条锥体轮廓、带裙边波纹的暗色实体，
   边缘一线银蓝轮廓光，内部极淡的层间明暗——极光在它身后流动，它是前景的影。
   点击后随逐层点亮化开，粒子树从影子里长出来。 */
function makeSilhouette() {
  const SEG = 150, pos = [], uv = [], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const y = 0.10 + t * (TREE_H + 0.28);
    const tt = Math.min(1, t * 1.03);
    let r = coneR(tt);
    r *= 1 + 0.038 * Math.sin(t * 57.0) * (1 - t) + 0.020 * Math.sin(t * 23.0 + 1.3);
    if (t > 0.985) r *= (1 - t) / 0.015 * 0.9 + 0.1;   // 树尖收成一点
    pos.push(-r, y, -0.12, r, y, -0.12);
    uv.push(-1, t, 1, t);
    if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("aUv", new THREE.BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(idx);
  const mat = themedShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uOn: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `
      attribute vec2 aUv; varying vec2 vUv;
      void main(){ vUv = aUv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uOn; uniform float uTime;
      void main() {
        float ax = abs(vUv.x);
        // 暗色实体：底部略带暖意、向上沉进深蓝，层间有极淡的明暗带
        vec3 col = mix(vec3(0.016, 0.026, 0.052), vec3(0.006, 0.012, 0.034), vUv.y);
        col += vec3(0.030, 0.018, 0.004) * exp(-vUv.y * 3.2) * (1.0 - ax);
        col *= 0.92 + 0.08 * sin(vUv.y * 56.5);
        // 银蓝轮廓光：贴着边缘一线、向内化开，缓慢呼吸
        float rim = pow(ax, 5.0);
        float breath = 0.86 + 0.14 * sin(uTime * 0.45 + vUv.y * 2.2);
        col += vec3(0.34, 0.50, 0.82) * rim * 0.34 * breath;
        col += vec3(0.55, 0.70, 1.0) * pow(ax, 14.0) * 0.38 * breath;
        float a = uOn * (0.94 - 0.30 * smoothstep(0.86, 1.0, ax)) * (0.25 + 0.75 * smoothstep(0.0, 0.05, vUv.y));
        gl_FragColor = vec4(col, a);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2.6;
  scene.add(mesh);
  return mat;
}
const silhouetteMat = makeSilhouette();

/* ---------- 烟花（长拖尾版） ----------
   发射：0.55 秒升空拖尾（火星沿上升轨迹拉成一串）→ 绽放：每颗火星
   带 8 截轨迹拖尾（间隔 0.085 秒，拖尾总长约 0.68 秒）→ 余烬雨：
   单颗寿命 4.6–6.8 秒、重力放缓，后段缓落成雨，不一闪而过。 */
const fireworks = [];
const FIREWORK_COLORS = [
  [themedColor(1.0, 0.84, 0.48), themedColor(1.0, 0.60, 0.30)],
  [themedColor(1.0, 0.62, 0.86), themedColor(0.80, 0.50, 1.0)],
  [themedColor(0.58, 0.82, 1.0), themedColor(0.78, 0.94, 1.0)],
  [themedColor(0.62, 1.0, 0.82), themedColor(1.0, 0.94, 0.62)],
];
let pointScale = 600;
function launchFirework(origin, scale, colorIdx) {
  const n0 = Math.max(60, Math.round(COUNT(380) * densityTarget.fire)), TRAILS = 9, n = n0 * TRAILS;
  const vel = new Float32Array(n * 3), seed = new Float32Array(n), trailI = new Float32Array(n);
  for (let i = 0; i < n0; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(rand(-1, 1));
    const sp = (0.62 + 0.38 * Math.pow(Math.random(), 0.35)) * 1.95 * (scale || 1);
    const vx = Math.sin(ph) * Math.cos(th) * sp;
    const vy = Math.cos(ph) * sp;
    const vz = Math.sin(ph) * Math.sin(th) * sp * 0.4;
    const sd = Math.random() * 100;
    for (let k = 0; k < TRAILS; k++) {
      const j = i * TRAILS + k;
      vel[j * 3] = vx; vel[j * 3 + 1] = vy; vel[j * 3 + 2] = vz;
      seed[j] = sd; trailI[j] = k; // 每颗火星带 8 截拖尾，轨迹拉成长带
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("aVel", new THREE.BufferAttribute(vel, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aTrail", new THREE.BufferAttribute(trailI, 1));
  const pair = colorIdx !== undefined ? FIREWORK_COLORS[colorIdx % FIREWORK_COLORS.length] : pick(FIREWORK_COLORS);
  const mat = shaderMat({
    uniforms: {
      uT: { value: 0 }, uScale: { value: pointScale },
      uOrigin: { value: origin.clone() },
      uColorA: { value: pair[0] }, uColorB: { value: pair[1] },
    },
    vertexShader: `
      attribute vec3 aVel; attribute float aSeed; attribute float aTrail;
      uniform float uT; uniform float uScale; uniform vec3 uOrigin;
      uniform vec3 uColorA; uniform vec3 uColorB;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        // 发射段：少数火星沿上升轨迹拉成一串长拖尾，0.55 秒后在顶点绽放
        float riseP = clamp(uT / 0.55, 0.0, 1.0);
        float riseE = 1.0 - pow(1.0 - riseP, 2.2);
        vec3 pA = uOrigin + vec3((fract(aSeed * 0.19) - 0.5) * 0.07,
          -2.70 * (1.0 - riseE) - aTrail * 0.17,
          (fract(aSeed * 0.43) - 0.5) * 0.07);
        // 绽放段：拖尾就是同一颗火星稍早一刻的位置，天然顺着轨迹弯
        float burstT = max(uT - 0.55, 0.0);
        float tt = max(burstT - aTrail * 0.085, 0.0);
        float drag = 1.0 - exp(-tt * 1.15);
        vec3 pB = uOrigin + aVel * drag / 1.15;
        pB.y -= 0.16 * tt * tt + 0.05 * pow(max(tt - 2.5, 0.0), 2.0); // 重力放缓，余烬成雨缓落到雪地
        float burstK = smoothstep(0.52, 0.66, uT);
        vec3 p = mix(pA, pB, burstK);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, (0.044 + fract(aSeed * 0.31) * 0.042)
          * (1.0 - aTrail * 0.085) * mix(0.62, 1.0, burstK) * uScale / -mv.z);
        vColor = mix(uColorA, uColorB, fract(aSeed * 0.57));
        float lifeSpan = 4.6 + fract(aSeed * 0.91) * 2.2; // 单颗寿命 4.6–6.8 秒，参差熄灭
        float life = clamp(1.0 - burstT / lifeSpan, 0.0, 1.0);
        float tw = 0.62 + 0.38 * sin(uT * (7.0 + fract(aSeed * 0.37) * 6.0) + aSeed * 7.0);
        float burstAlpha = min(1.0, pow(life, 1.12) * tw * 1.28)
          * (1.0 - aTrail * 0.13) * step(aTrail * 0.085, burstT) * burstK;
        float ascentAlpha = step(fract(aSeed * 0.77), 0.055)
          * (1.0 - burstK) * (1.0 - aTrail * 0.11) * (0.35 + 0.65 * riseP);
        vAlpha = max(burstAlpha, ascentAlpha);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  const points = pointsObject(geo, mat, 6);
  // 绽放瞬间的一团柔光，迅速散掉
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: pair[0], transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.42,
  }));
  flash.position.copy(origin);
  flash.scale.setScalar(1.1 * (scale || 1));
  flash.renderOrder = 6;
  scene.add(flash);
  fireworks.push({ points: points, mat: mat, age: 0, flash: flash, flashScale: scale || 1 });
}
function updateFireworks(dt) {
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i];
    f.age += dt;
    f.mat.uniforms.uT.value = f.age;
    const burstAge = Math.max(0, f.age - 0.55); // 闪光等升空到顶才亮
    f.flash.material.opacity = f.age < 0.55 ? 0 : 0.40 * Math.exp(-burstAge * 1.9);
    f.flash.scale.setScalar((1.15 + Math.min(burstAge, 1.3) * 1.9) * f.flashScale);
    if (f.age > 7.4) { // 含升空与最长余烬，峰值后缓落收尾
      scene.remove(f.points);
      scene.remove(f.flash);
      f.points.geometry.dispose();
      f.mat.dispose();
      f.flash.material.dispose();
      fireworks.splice(i, 1);
    }
  }
}


/* ---------- 隐藏小彩蛋（买家页无任何提示，靠自己发掘） ----------
   1 摇一摇 / 连点树顶星三下：爱心烟花 + 名字再汇聚化星尘雨 + 隐藏祝福
   2 连点挂饰 5 次：金色光雨 + 挂饰逐层点亮波 + 随机暖心小字
   3 天空画圈拖动：光尘聚成爱心 / 星形轮廓停留几秒
   4 连点天空空白 6 次：星点连成收件人名字首字星座
   5 长按不动重播（已有互动，见下方长按逻辑）
   全部只在定格后触发、各自节流防连触卡顿、幅度护眼；
   导出单款由引擎源码拼装，彩蛋自动跟随。 */
function makeHeartGlowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  g.translate(128, 132); g.scale(7.2, 7.2);
  g.beginPath();
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    if (i === 0) g.moveTo(x * 0.62, y * 0.62); else g.lineTo(x * 0.62, y * 0.62);
  }
  g.closePath();
  g.shadowColor = "rgba(255,150,190,0.95)"; g.shadowBlur = 26;
  g.fillStyle = "rgba(255,190,215,0.55)"; g.fill(); g.fill();
  g.shadowBlur = 10;
  g.fillStyle = "rgba(255,235,244,0.75)"; g.fill();
  return new THREE.CanvasTexture(c);
}
const eggHeartHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: makeHeartGlowTexture(), transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0,
}));
eggHeartHalo.position.set(0, STAR_Y + 0.06, 0.12);
eggHeartHalo.scale.set(1.55, 1.55, 1);
eggHeartHalo.renderOrder = 9;
scene.add(eggHeartHalo);

/* 爱心形烟花：火星升空后落到爱心曲线（含内层小爱心）上，缓落成雨 */
function launchHeartFirework(origin, scale) {
  const TRAILS = 5;
  const rings = [1, 0.72, 0.45];
  const per = Math.max(70, Math.round(COUNT(240) * densityTarget.fire));
  const n0 = per * rings.length, n = n0 * TRAILS;
  const target = new Float32Array(n * 3), seed = new Float32Array(n), trailI = new Float32Array(n);
  let idx = 0;
  rings.forEach(function (ring, ri) {
    for (let i = 0; i < per; i++) {
      const t = (i / per) * Math.PI * 2 + ri * 0.05;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.062 * ring * (scale || 1);
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
        * 0.062 * ring * (scale || 1) + 0.10 * ring;
      const sd = Math.random() * 100;
      for (let k = 0; k < TRAILS; k++) {
        const j = idx * TRAILS + k;
        target[j * 3] = hx + gauss() * 0.02;
        target[j * 3 + 1] = hy + gauss() * 0.02;
        target[j * 3 + 2] = gauss() * 0.10;
        seed[j] = sd; trailI[j] = k;
      }
      idx++;
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("aTarget", new THREE.BufferAttribute(target, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aTrail", new THREE.BufferAttribute(trailI, 1));
  const mat = shaderMat({
    uniforms: {
      uT: { value: 0 }, uScale: { value: pointScale },
      uOrigin: { value: origin.clone() },
      uColorA: { value: themedColor(1.0, 0.62, 0.82) },
      uColorB: { value: themedColor(1.0, 0.85, 0.55) },
    },
    vertexShader: `
      attribute vec3 aTarget; attribute float aSeed; attribute float aTrail;
      uniform float uT; uniform float uScale; uniform vec3 uOrigin;
      uniform vec3 uColorA; uniform vec3 uColorB;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float riseP = clamp(uT / 0.55, 0.0, 1.0);
        float riseE = 1.0 - pow(1.0 - riseP, 2.2);
        vec3 pA = uOrigin + vec3((fract(aSeed * 0.19) - 0.5) * 0.07,
          -2.70 * (1.0 - riseE) - aTrail * 0.17,
          (fract(aSeed * 0.43) - 0.5) * 0.07);
        float burstT = max(uT - 0.55 - aTrail * 0.07, 0.0);
        float form = 1.0 - exp(-burstT * 2.1);
        vec3 pB = uOrigin + aTarget * form;
        pB.y -= 0.10 * pow(max(burstT - 1.6, 0.0), 2.0); // 爱心停留片刻再缓落
        pB.x += sin(uT * 1.1 + aSeed * 3.0) * 0.015 * form;
        float burstK = smoothstep(0.52, 0.66, uT);
        vec3 p = mix(pA, pB, burstK);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, (0.040 + fract(aSeed * 0.31) * 0.036)
          * (1.0 - aTrail * 0.14) * mix(0.62, 1.0, burstK) * uScale / -mv.z);
        vColor = mix(uColorA, uColorB, fract(aSeed * 0.57));
        float life = clamp(1.0 - max(uT - 0.55, 0.0) / 4.4, 0.0, 1.0);
        float tw = 0.72 + 0.28 * sin(uT * (5.0 + fract(aSeed * 0.37) * 4.0) + aSeed * 7.0);
        float burstAlpha = min(1.0, pow(life, 0.9) * tw * 1.15)
          * (1.0 - aTrail * 0.16) * step(aTrail * 0.07, max(uT - 0.55, 0.0)) * burstK;
        float ascentAlpha = step(fract(aSeed * 0.77), 0.06)
          * (1.0 - burstK) * (1.0 - aTrail * 0.11) * (0.35 + 0.65 * riseP);
        vAlpha = max(burstAlpha, ascentAlpha);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  const points = pointsObject(geo, mat, 6);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: themedColor(1.0, 0.70, 0.85), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0.36,
  }));
  flash.position.copy(origin);
  flash.scale.setScalar(1.0 * (scale || 1));
  flash.renderOrder = 6;
  scene.add(flash);
  fireworks.push({ points: points, mat: mat, age: 0, flash: flash, flashScale: scale || 1 });
}

/* 彩蛋金色光雨：比结尾雨更密一档，只在连点挂饰时洒几秒 */
function makeEggRain() {
  const n = COUNT(2100);
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seed[i] = Math.random() * 100;
    size[i] = Math.random() < 0.12 ? rand(0.055, 0.082) : rand(0.024, 0.052);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 }, uAge: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn; uniform float uAge;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float ang = fract(aSeed * 0.731) * 6.28318;
        float r0 = mix(0.15, 2.65, pow(fract(aSeed * 0.53), 0.70));
        float startY = ${(STAR_Y + 0.55).toFixed(2)} - r0 * 0.42;
        float dur = 2.7 + fract(aSeed * 0.83) * 1.9;
        float phase = fract(uAge / dur + fract(aSeed * 0.618));
        vec3 p = vec3(cos(ang) * r0 * (0.94 + phase * 0.22),
                      startY - phase * (startY - 0.10),
                      sin(ang) * r0 * 0.55 + 0.42);
        p.x += sin(uTime * 0.7 + aSeed * 2.0) * 0.08 * phase;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        float warm = fract(aSeed * 0.47);
        vColor = warm < 0.82 ? vec3(1.0, 0.82, 0.46) : vec3(1.0, 0.92, 0.72);
        float tw = 0.66 + 0.34 * sin(uTime * (1.1 + fract(aSeed * 0.61) * 1.6) + aSeed * 4.9);
        vAlpha = uOn * pow(sin(3.14159 * phase), 0.8) * tw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  pointsObject(geo, mat, 7, "ambient");
  return mat;
}
const eggRainMat = makeEggRain();

/* 画圈彩蛋的光尘轮廓：爱心 / 五角星交替，位置随画圈中心走 */
const EGG_SHAPE_N = 900;
const eggShapeGeo = new THREE.BufferGeometry();
eggShapeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(EGG_SHAPE_N * 3), 3));
eggShapeGeo.setAttribute("aFrom", new THREE.BufferAttribute(new Float32Array(EGG_SHAPE_N * 3), 3));
{
  const seed = new Float32Array(EGG_SHAPE_N), size = new Float32Array(EGG_SHAPE_N);
  for (let i = 0; i < EGG_SHAPE_N; i++) {
    seed[i] = Math.random() * 100;
    size[i] = Math.random() < 0.12 ? rand(0.05, 0.075) : rand(0.024, 0.05);
  }
  eggShapeGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  eggShapeGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
}
const eggShapeMat = shaderMat({
  uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 }, uAge: { value: 0 } },
  vertexShader: `
    attribute vec3 aFrom; attribute float aSeed; attribute float aSize;
    uniform float uTime; uniform float uScale; uniform float uOn; uniform float uAge;
    varying vec3 vColor; varying float vAlpha;
    void main() {
      float gp = clamp((uAge - fract(aSeed * 0.37) * 0.45) / 0.85, 0.0, 1.0);
      gp = gp * gp * (3.0 - 2.0 * gp);
      vec3 p = mix(aFrom, position, gp);
      p.x += sin(uTime * 0.9 + aSeed * 3.1) * 0.018 * gp;
      p.y += cos(uTime * 0.8 + aSeed * 2.3) * 0.018 * gp;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = max(1.0, aSize * (0.6 + 0.4 * gp) * uScale / -mv.z);
      vColor = mix(vec3(1.0, 0.78, 0.88), vec3(1.0, 0.88, 0.58), fract(aSeed * 0.47));
      float tw = 0.74 + 0.26 * sin(uTime * (1.2 + fract(aSeed * 0.61)) + aSeed * 4.9);
      vAlpha = uOn * (0.25 + 0.75 * gp) * tw;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: FRAG_DOT,
});
pointsObject(eggShapeGeo, eggShapeMat, 8, "ambient");
function setEggShape(kind, center) {
  const pos = eggShapeGeo.attributes.position.array;
  const from = eggShapeGeo.attributes.aFrom.array;
  for (let i = 0; i < EGG_SHAPE_N; i++) {
    const inner = i >= EGG_SHAPE_N * 0.72;
    const ring = inner ? rand(0.55, 0.8) : rand(0.94, 1.04);
    let x, y;
    if (kind === 0) { /* 爱心轮廓 */
      const t = Math.random() * Math.PI * 2;
      x = 16 * Math.pow(Math.sin(t), 3) * 0.058 * ring;
      y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.058 * ring + 0.08;
    } else { /* 五角星轮廓 */
      const seg = Math.floor(Math.random() * 10);
      const f = Math.random();
      const a0 = -Math.PI / 2 + seg * Math.PI / 5, a1 = a0 + Math.PI / 5;
      const r0 = seg % 2 === 0 ? 0.98 : 0.42, r1 = seg % 2 === 0 ? 0.42 : 0.98;
      x = (Math.cos(a0) * r0 + (Math.cos(a1) * r1 - Math.cos(a0) * r0) * f) * ring;
      y = -(Math.sin(a0) * r0 + (Math.sin(a1) * r1 - Math.sin(a0) * r0) * f) * ring;
    }
    pos[i * 3] = center.x + x + gauss() * 0.02;
    pos[i * 3 + 1] = center.y + y + gauss() * 0.02;
    pos[i * 3 + 2] = center.z + gauss() * 0.06;
    from[i * 3] = center.x + gauss() * 1.5;
    from[i * 3 + 1] = center.y + gauss() * 1.2;
    from[i * 3 + 2] = center.z + gauss() * 0.3;
  }
  eggShapeGeo.attributes.position.needsUpdate = true;
  eggShapeGeo.attributes.aFrom.needsUpdate = true;
}

/* 首字星座：收件人名字第一个字采样成星点，淡线连成星座 */
const eggConst = (function makeConstellation() {
  const ch = Array.from(APP_CONFIG.to || "你")[0] || "你";
  const c = document.createElement("canvas"); c.width = c.height = 420;
  const g = c.getContext("2d");
  g.font = '700 300px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
  g.fillText(ch, 210, 218);
  let pts = [];
  try {
    const img = g.getImageData(0, 0, 420, 420).data;
    for (let y = 4; y < 420; y += 7) {
      for (let x = 4; x < 420; x += 7) {
        if (img[(y * 420 + x) * 4 + 3] > 120) pts.push([x, y]);
      }
    }
  } catch (e) { pts = []; }
  if (pts.length > 650) {
    const stride = pts.length / 650, picked = [];
    for (let i = 0; i < 650; i++) picked.push(pts[Math.floor(i * stride)]);
    pts = picked;
  }
  if (!pts.length) pts = [[210, 210]];
  const n = pts.length;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), size = new Float32Array(n);
  pts.forEach(function (p, i) {
    pos[i * 3] = (p[0] - 210) / 210 * 0.78;
    pos[i * 3 + 1] = (210 - p[1]) / 210 * 0.78;
    pos[i * 3 + 2] = gauss() * 0.05;
    seed[i] = Math.random() * 100;
    size[i] = Math.random() < 0.10 ? rand(0.055, 0.08) : rand(0.026, 0.05);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = shaderMat({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 } },
    vertexShader: `
      attribute float aSeed; attribute float aSize;
      uniform float uTime; uniform float uScale; uniform float uOn;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.5 + aSeed * 2.0) * 0.012;
        p.y += cos(uTime * 0.45 + aSeed * 1.7) * 0.012;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.0, aSize * uScale / -mv.z);
        vColor = mix(vec3(0.85, 0.92, 1.0), vec3(1.0, 0.90, 0.66), fract(aSeed * 0.47));
        float tw = 0.62 + 0.38 * sin(uTime * (1.0 + fract(aSeed * 0.61) * 1.4) + aSeed * 5.3);
        vAlpha = uOn * tw;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: FRAG_DOT,
  });
  const points = pointsObject(geo, mat, 6);
  /* 星座连线：相邻采样点之间极淡的线，星点为主、线为辅 */
  const linePos = [];
  for (let i = 0; i + 1 < n; i += 3) {
    const dx = pos[i * 3] - pos[(i + 1) * 3], dy = pos[i * 3 + 1] - pos[(i + 1) * 3 + 1];
    if (dx * dx + dy * dy > 0.045) continue;
    linePos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2],
      pos[(i + 1) * 3], pos[(i + 1) * 3 + 1], pos[(i + 1) * 3 + 2]);
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(linePos), 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: themedHex(0xaac8ff), transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  lines.renderOrder = 5;
  scene.add(lines);
  return { points: points, lines: lines, mat: mat, lineMat: lineMat };
})();

const eggState = {
  shakeAt: -1e9, ornAt: -1e9, circleAt: -1e9, constAt: -1e9,
  boost: 0, shapeKind: 0, ornPulse2At: 0,
};
/* 彩蛋时钟按帧累计（与烟花同一口径）：慢设备帧率低时效果按画面进度走，
   不会还没画出来就按墙钟过期；切后台自动暂停。 */
let eggClock = 0;
let eggTextEl = null, eggTextTimer = 0;
function showEggText(text, ms) {
  if (!eggTextEl) {
    eggTextEl = document.createElement("div");
    eggTextEl.setAttribute("aria-hidden", "true");
    eggTextEl.style.cssText = "position:absolute;left:0;right:0;top:15.5%;z-index:6;" +
      "text-align:center;pointer-events:none;opacity:0;" +
      "font-size:14px;font-weight:300;letter-spacing:0.34em;text-indent:0.34em;" +
      "color:rgba(255,240,224,0.96);" +
      "text-shadow:0 0 16px rgba(255,190,150,0.55),0 0 34px rgba(255,150,190,0.30)," +
      "0 2px 12px rgba(0,2,14,0.95);transition:opacity 1.3s ease;";
    document.getElementById("stage").appendChild(eggTextEl);
  }
  eggTextEl.textContent = text;
  eggTextEl.style.opacity = "0";
  void eggTextEl.offsetWidth; /* 先落初始透明度，淡入才成立 */
  eggTextEl.style.opacity = "1";
  clearTimeout(eggTextTimer);
  eggTextTimer = setTimeout(function () {
    if (eggTextEl) eggTextEl.style.opacity = "0";
  }, ms || 4200);
}
const EGG_WARM_LINES = [
  "愿你的冬天，一直有人惦记",
  "所有的光，都在向你靠近",
  "圣诞快乐，要一直开心呀",
  "把烦恼留在今年，好运带去明年",
  "你笑起来的样子，比星星还亮",
];
function eggReady(lastAt, gapSec) {
  return phase === "formed" && eggClock - lastAt >= gapSec;
}
function triggerShakeEgg() {
  if (!eggReady(eggState.shakeAt, 9)) return false;
  eggState.shakeAt = eggClock;
  const soft = reducedMotion ? 0.62 : 1;
  launchHeartFirework(new THREE.Vector3(0, STAR_Y + 1.42, -1.7), 1.12 * soft);
  if (APP_CONFIG.autoPlayMusic) MusicBox.swell(); /* 律动同步一个小高潮 */
  eggState.boost = 1;
  showEggText("被你发现啦，圣诞快乐", 5400);
  return true;
}
function triggerOrnamentEgg() {
  if (!eggReady(eggState.ornAt, 9)) return false;
  eggState.ornAt = eggClock;
  eggState.ornPulse2At = eggState.ornAt + 1.5;
  pulseStart = performance.now(); /* 挂饰逐层点亮波（与手指脉冲同一条） */
  pulseStrength = reducedMotion ? 0.55 : 1.05;
  eggState.boost = Math.max(eggState.boost, 0.7);
  showEggText(EGG_WARM_LINES[Math.floor(Math.random() * EGG_WARM_LINES.length)], 5400);
  return true;
}
function triggerCircleEgg(center) {
  if (!eggReady(eggState.circleAt, 8)) return false;
  eggState.circleAt = eggClock;
  const c = center || new THREE.Vector3(0, STAR_Y + 0.9, 0.4);
  c.x = Math.max(-viewHalfW + 1.0, Math.min(viewHalfW - 1.0, c.x));
  c.y = Math.max(STAR_Y - 0.4, Math.min(LOOK_Y + viewHalfH - 0.95, c.y));
  setEggShape(eggState.shapeKind % 2, c);
  eggState.shapeKind++;
  eggState.boost = Math.max(eggState.boost, 0.55);
  return true;
}
function triggerConstellationEgg() {
  if (!eggReady(eggState.constAt, 10)) return false;
  eggState.constAt = eggClock;
  const x = -Math.min(viewHalfW * 0.52, viewHalfW - 0.95);
  const y = Math.min(STAR_Y + 1.30, LOOK_Y + viewHalfH - 0.90);
  eggConst.points.position.set(x, y, -1.2);
  eggConst.lines.position.set(x, y, -1.25);
  eggState.boost = Math.max(eggState.boost, 0.5);
  showEggText(APP_CONFIG.to + " 的星座", 5400);
  return true;
}
function updateEggs(dt) {
  eggClock += dt;
  const now = performance.now();
  eggState.boost = Math.max(0, eggState.boost - dt * 0.32);
  /* 彩蛋 1：树顶星爱心光晕 + 名字再汇聚、化星尘雨落下 */
  const shakeAge = eggClock - eggState.shakeAt;
  if (shakeAge < 6.2) {
    const env = Math.sin(Math.min(1, shakeAge / 4.6) * Math.PI);
    eggHeartHalo.material.opacity = (reducedMotion ? 0.30 : 0.52) * env;
    const hs = 1.45 + 0.22 * env + 0.04 * Math.sin(now * 0.002);
    eggHeartHalo.scale.set(hs, hs, 1);
    if (!reducedMotion) {
      if (shakeAge < 1.7) {
        nameMat.uniforms.uConverge.value = 1 - smooth((shakeAge - 0.35) / 1.25);
        nameMat.uniforms.uRain.value = 0;
      } else if (shakeAge < 4.9) {
        nameMat.uniforms.uConverge.value = 0;
        nameMat.uniforms.uRain.value = smooth((shakeAge - 2.05) / 2.3);
      } else {
        nameMat.uniforms.uConverge.value = 1;
        nameMat.uniforms.uRain.value = 0;
      }
      nameMat.uniforms.uOn.value = 1;
      if (nameShade) {
        nameShade.material.opacity = 0.34 * smooth((shakeAge - 0.5) / 1.0)
          * (1 - smooth((shakeAge - 2.2) / 1.8));
      }
    }
  } else if (eggHeartHalo.material.opacity !== 0) {
    eggHeartHalo.material.opacity = 0;
  }
  /* 彩蛋 2：金色光雨包络 + 第二道挂饰点亮波 */
  const ornAge = eggClock - eggState.ornAt;
  eggRainMat.uniforms.uAge.value = Math.max(0, ornAge);
  eggRainMat.uniforms.uOn.value = ornAge < 5.2
    ? (reducedMotion ? 0.45 : 0.85) * Math.sin(Math.min(1, ornAge / 5.2) * Math.PI) : 0;
  if (eggState.ornPulse2At && eggClock >= eggState.ornPulse2At) {
    eggState.ornPulse2At = 0;
    if (phase === "formed") { pulseStart = now; pulseStrength = reducedMotion ? 0.45 : 0.85; }
  }
  /* 彩蛋 3：光尘轮廓聚拢、停留、化开 */
  const circleAge = eggClock - eggState.circleAt;
  eggShapeMat.uniforms.uAge.value = Math.max(0, circleAge);
  eggShapeMat.uniforms.uOn.value = circleAge < 5.4
    ? (reducedMotion ? 0.55 : 0.92) * smooth(circleAge / 0.7) * (1 - smooth((circleAge - 4.2) / 1.2)) : 0;
  /* 彩蛋 4：星座浮现、停留、熄灭 */
  const constAge = eggClock - eggState.constAt;
  const constEnv = constAge < 6.4
    ? smooth(constAge / 1.1) * (1 - smooth((constAge - 5.0) / 1.4)) : 0;
  eggConst.mat.uniforms.uOn.value = (reducedMotion ? 0.6 : 0.95) * constEnv;
  eggConst.lineMat.opacity = 0.16 * constEnv;
}
/* 验收/卖家调试（买家不可见）：逐个模拟触发彩蛋 */
window.__eggs = {
  trigger: function (name) {
    if (name === "shake") return triggerShakeEgg();
    if (name === "ornaments") return triggerOrnamentEgg();
    if (name === "circle") return triggerCircleEgg(null);
    if (name === "constellation") return triggerConstellationEgg();
    return false;
  },
  get boost() { return eggState.boost; },
  state: eggState,
  get uniforms() { return {
    shapeOn: eggShapeMat.uniforms.uOn.value,
    constOn: eggConst.mat.uniforms.uOn.value,
    rainOn: eggRainMat.uniforms.uOn.value,
    nameConverge: nameMat.uniforms.uConverge.value,
    nameRain: nameMat.uniforms.uRain.value,
    halo: eggHeartHalo.material.opacity,
  }; },
};

/* ---------- 流星：成树后偶尔一颗，间隔长、不抢戏 ---------- */
const METEOR_N = 26;
const meteorPos = new Float32Array(METEOR_N * 3);
const meteorCol = new Float32Array(METEOR_N * 3);
const meteorGeo = new THREE.BufferGeometry();
meteorGeo.setAttribute("position", new THREE.BufferAttribute(meteorPos, 3));
meteorGeo.setAttribute("color", new THREE.BufferAttribute(meteorCol, 3));
const meteorTrail = new THREE.Points(meteorGeo, new THREE.PointsMaterial({
  size: 0.10, map: glowTex, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, vertexColors: true, sizeAttenuation: true,
}));
meteorTrail.frustumCulled = false;
meteorTrail.renderOrder = 6;
meteorTrail.visible = false;
scene.add(meteorTrail);
const meteorHead = new THREE.Sprite(new THREE.SpriteMaterial({
  map: sparkleTex, transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, opacity: 0,
}));
meteorHead.scale.setScalar(0.55);
meteorHead.renderOrder = 6;
scene.add(meteorHead);
const meteor = { active: false, nextAt: 0, t0: 0, dur: 1.6, from: new THREE.Vector3(), to: new THREE.Vector3() };
function updateMeteor(now) {
  if (reducedMotion || phase !== "formed") { meteorTrail.visible = false; meteorHead.material.opacity = 0; return; }
  if (!meteor.active) {
    if (!meteor.nextAt) meteor.nextAt = now + rand(18000, 26000);
    if (now < meteor.nextAt) return;
    const z = -9;
    const k = (camera.position.z - z) / Math.max(1, camera.position.z);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const sx = -dir * viewHalfW * k * rand(0.15, 0.75);
    const sy = LOOK_Y + viewHalfH * k * rand(0.52, 0.86);
    meteor.from.set(sx, sy, z);
    meteor.to.set(sx + dir * viewHalfW * k * rand(0.85, 1.25), sy - viewHalfH * k * rand(0.20, 0.34), z);
    meteor.t0 = now;
    meteor.dur = rand(1.3, 1.9);
    meteor.active = true;
    meteorTrail.visible = true;
  }
  const t = (now - meteor.t0) / 1000 / meteor.dur;
  if (t >= 1) {
    meteor.active = false;
    meteor.nextAt = now + rand(24000, 38000);
    meteorTrail.visible = false;
    meteorHead.material.opacity = 0;
    return;
  }
  const e = t * t * 0.35 + t * 0.65;
  const fade = Math.sin(Math.min(1, t) * Math.PI);
  const head = meteor.from.clone().lerp(meteor.to, e);
  meteorHead.position.copy(head);
  meteorHead.material.opacity = fade * 0.95;
  for (let i = 0; i < METEOR_N; i++) {
    const back = Math.max(0, e - i * 0.011);
    const p = meteor.from.clone().lerp(meteor.to, back);
    meteorPos[i * 3] = p.x; meteorPos[i * 3 + 1] = p.y; meteorPos[i * 3 + 2] = p.z;
    const f = Math.pow(1 - i / METEOR_N, 1.8) * fade * 0.85;
    meteorCol[i * 3] = f * 0.85; meteorCol[i * 3 + 1] = f * 0.92; meteorCol[i * 3 + 2] = f;
  }
  meteorGeo.attributes.position.needsUpdate = true;
  meteorGeo.attributes.color.needsUpdate = true;
}

/* ---------- 尺寸与取景（任何宽高比都不裁切） ---------- */
let pixelRatio = pixelRatioTarget;
let lastW = 0, lastH = 0;
const allMats = [skyStarMat, skySparkleMat, ringMat, glitterMat, treeMat, sparkleMat, treeFlakeMat, spiralBeadsMat,
  ornamentMat, snowMat, snowDustMat, bokehMat, yearMat, heartMat, nameMat, streamMat, dustMat, rainMat, tornadoSandMat, tornadoMistMat, nebulaMat, emberMat, eggRainMat, eggShapeMat, eggConst.mat].filter(Boolean);
/* 树身组：树粒子/挂饰/螺旋/星芒/树顶星收进一组，音乐低频驱动整组呼吸微缩放，
   各层相对位置不散；缩放以地面为原点，树脚不动、树顶轻轻起伏。 */
const treeGroup = new THREE.Group();
scene.add(treeGroup);
[treeMat, ornamentMat, sparkleMat, treeFlakeMat, spiralMat, spiralGlowMat, spiralBeadsMat, streamMat]
  .forEach(function (m) {
    const obj = scene.children.find(function (o) { return o.material === m; });
    if (obj) treeGroup.add(obj);
  });
treeGroup.add(topStar);
treeGroup.add(topStarHalo);
let insetProbe = null;
function measureBottomInset() {
  if (!insetProbe) {
    insetProbe = document.createElement("div");
    insetProbe.style.cssText = "position:absolute;left:0;top:0;width:1px;height:0;visibility:hidden;pointer-events:none;padding-bottom:max(env(safe-area-inset-bottom,0px),var(--bottom-padding,0px))";
    document.body.appendChild(insetProbe);
  }
  return insetProbe.offsetHeight || 0;
}
function stageSize() {
  return FRAME ? { w: FRAME.w, h: FRAME.h } : { w: window.innerWidth, h: window.innerHeight };
}
function resize(force) {
  const size = stageSize();
  const w = size.w, h = size.h;
  if (!force && !FRAME && Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 90 && lastW > 0) return;
  lastW = w; lastH = h;
  document.documentElement.style.setProperty("--vmin", (Math.min(w, h) / 100) + "px");
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  backdropMat.uniforms.uRes.value.set(w * pixelRatio, h * pixelRatio);
  camera.aspect = w / h;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const inset = FRAME ? 0 : measureBottomInset();
  const effH = Math.max(h * 0.55, h - inset);
  // 距离取「可见高度装得下」和「装得下宽度」里更远的那个
  const dist = Math.max(NEED_H / (tanHalf * effH / h), NEED_W / (tanHalf * camera.aspect));
  /* 视线高度随可见高度走：高屏把树基放在约 74% 处（上留极光、下留光池和文字），
     矮屏/方屏则保住树顶星不被裁。 */
  const halfHNow = dist * tanHalf;
  LOOK_Y = Math.max(TREE_BASE_Y + 0.48 * halfHNow, STAR_Y + 0.92 - halfHNow);
  LOOK_Y -= (inset / 2 / h) * 2 * dist * tanHalf;
  CAM_B.look.y = LOOK_Y;
  CAM_B.pos.y = LOOK_Y + 0.95;
  CAM_B.pos.z = dist;
  CAM_A.pos.z = dist * 0.94;
  CAM_A.pos.y = LOOK_Y + 1.78;
  CAM_A.look.y = 1.12;
  viewHalfH = dist * tanHalf;
  viewHalfW = viewHalfH * camera.aspect;
  camera.updateProjectionMatrix();
  pointScale = (h * pixelRatio) / (2 * tanHalf);
  allMats.forEach((m) => { if (m.uniforms.uScale) m.uniforms.uScale.value = pointScale; });
  // 年份和爱心向内、向下移进安全区，并错开高度：年份低而大、爱心高而小，
  // 不再像左右同高贴在上沿的角落贴纸
  const topY = LOOK_Y + viewHalfH;
  const sideX = Math.min(viewHalfW, 5.7); // 宽屏上年份/爱心不飘到画面边缘
  yearObj.points.position.set(-sideX + yearObj.width / 2 + 0.55, topY - yearObj.height / 2 - 0.95, -0.6);
  if (heartObj) {
    heartObj.points.position.set(sideX - heartObj.width / 2 - 0.62, topY - heartObj.height / 2 - 0.58, -0.6);
  }
}
__on(window, "resize", () => resize(false));
__on(window, "orientationchange", () => setTimeout(() => { if (!__disposed) resize(true); }, 120));
resize(true);

/* ---------- 背景音乐：卖家选歌，买家链接 music 参数决定播哪首 ----------
   点击点亮从头播放，配龙卷成型→名字汇聚→烟花高潮（叙事全程约 17.7 秒）；
   播到尾段与下一遍开头交叉淡化无缝循环，配定格画面；
   长按重播同步从头；双击暂停/继续；切后台暂停、回前台续播。
   音频内嵌页面资源不读 assets：本地 file:// 打开目录能选歌导出，
   导出单款只内嵌所选那首（占位符在导出时替换），离线双击打开有音乐。
   律动：双音轨经 WebAudio Analyser 实时分低/中/高频，驱动光池星尘环、
   挂饰螺旋亮度波、树顶星与雪尘闪点、树身呼吸和龙卷转速；三首歌同一套，
   暂停/切后台时律动随音乐一起停。分析器接不上时音乐照常直出、不律动。 */
const MusicBox = (() => {
  const BGM_SRC = (window.__SONGS &&
      (window.__SONGS[params.get("music")] || window.__SONGS.s1)) || "__BGM_SRC__";
  const TARGET_VOL = 0.85;  // 三首响度已统一，适中不爆
  const CROSSFADE = 1.6;    // 循环衔接交叉淡化秒数
  let decks = null, cur = 0, playing = false, userPaused = false;
  let wasPlayingBeforeHidden = false, tickTimer = null;
  let crossfading = false, crossfadeFailed = false, swellUntil = 0;
  let lastTickAt = 0;
  /* 律动分析：两条音轨各接一个 MediaElementSource 汇入同一 Analyser 再出声，
     交叉淡化时两轨能量自然叠加；包络攻击快、释放慢并限幅，有节拍感不闪不晕 */
  let audioCtx = null, analyser = null, freqData = null;
  const pulse = { bass: 0, mid: 0, high: 0, level: 0, playing: false };
  function ensureAnalyser(list) {
    if (audioCtx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.72; /* 护眼轮：频谱先重平滑，无快速跳变 */
      analyser.minDecibels = -88;
      analyser.maxDecibels = -28;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      analyser.connect(audioCtx.destination);
      list.forEach(function (a) { audioCtx.createMediaElementSource(a).connect(analyser); });
    } catch (e) {
      /* 接不上就放弃律动：已接上的音轨仍经分析器出声，没接上的直出，音乐不断 */
      if (!analyser) { audioCtx = null; freqData = null; }
    }
    window.__musicAnalyser = analyser; // 验收采样用
  }
  function resumeCtx() {
    if (audioCtx && audioCtx.state === "suspended") {
      const pr = audioCtx.resume();
      if (pr && pr.catch) pr.catch(function () {});
    }
  }
  function bandLevel(loHz, hiHz) {
    const binHz = audioCtx.sampleRate / analyser.fftSize;
    const lo = Math.max(1, Math.floor(loHz / binHz));
    const hi = Math.min(freqData.length - 1, Math.ceil(hiHz / binHz));
    let sum = 0;
    for (let i = lo; i <= hi; i++) sum += freqData[i];
    return sum / ((hi - lo + 1) * 255);
  }
  function envelope(cur, target, dt, attack, release) {
    const tau = target > cur ? attack : release;
    return cur + (target - cur) * (1 - Math.exp(-dt / tau));
  }
  /* 自适应增益 + 频谱通量：三首歌频段能量差很多（流行段低频顶格、钢琴版
     高频很弱），每频段跟踪慢衰减峰值归一化电平，再叠加频谱正向变化量
     （起音瞬态）——律动跟节拍起伏走，不被持续大音量钉在顶格 */
  const bandPeak = { bass: 0.60, mid: 0.45, high: 0.10 };
  const fluxPeak = { bass: 0.12, mid: 0.08, high: 0.02 };
  let prevFreq = null;
  function bandFlux(loHz, hiHz) {
    if (!prevFreq) return 0;
    const binHz = audioCtx.sampleRate / analyser.fftSize;
    const lo = Math.max(1, Math.floor(loHz / binHz));
    const hi = Math.min(freqData.length - 1, Math.ceil(hiHz / binHz));
    let sum = 0;
    for (let i = lo; i <= hi; i++) {
      const d = freqData[i] - prevFreq[i];
      if (d > 0) sum += d;
    }
    return sum / ((hi - lo + 1) * 255);
  }
  function bandPulse(key, raw, flux, dt) {
    if (raw > bandPeak[key]) bandPeak[key] = raw;
    else bandPeak[key] += (raw - bandPeak[key]) * (1 - Math.exp(-dt / 9));
    if (flux > fluxPeak[key]) fluxPeak[key] = flux;
    else fluxPeak[key] += (flux - fluxPeak[key]) * (1 - Math.exp(-dt / 9));
    const peak = Math.max(bandPeak[key], 0.14);
    const level = Math.min(1, Math.max(0, (raw - peak * 0.58) / (peak * 0.42)));
    const onset = Math.min(1, flux / Math.max(fluxPeak[key] * 1.15, 0.020));
    return Math.min(0.72, Math.pow(level, 1.6) * 0.30 + onset * 0.42); /* 护眼轮：律动源头限幅 1→0.72、起音权重近乎减半 */
  }
  /* 每帧采样一次：播放中读频谱，暂停/未播时目标归零、律动平滑停下 */
  function samplePulse(dt) {
    let bT = 0, mT = 0, hT = 0, lT = 0;
    const step0 = Math.min(0.1, Math.max(0.001, dt || 0.016));
    if (playing && analyser && audioCtx && audioCtx.state === "running") {
      analyser.getByteFrequencyData(freqData);
      bT = bandPulse("bass", bandLevel(32, 180), bandFlux(32, 180), step0);
      mT = bandPulse("mid", bandLevel(280, 2600), bandFlux(280, 2600), step0);
      hT = bandPulse("high", bandLevel(2600, 9000), bandFlux(2600, 9000), step0);
      lT = Math.min(1, Math.max(0, (bandLevel(60, 8000) - 0.04) / 0.68));
      if (!prevFreq) prevFreq = new Uint8Array(freqData.length);
      prevFreq.set(freqData);
    }
    const step = Math.min(0.1, Math.max(0.001, dt || 0.016));
    pulse.bass = envelope(pulse.bass, bT, step, 0.140, 0.85);
    pulse.mid = envelope(pulse.mid, mT, step, 0.170, 1.00);
    pulse.high = envelope(pulse.high, hT, step, 0.120, 0.70);
    pulse.level = envelope(pulse.level, lT, step, 0.150, 0.90);
    pulse.playing = playing;
    return pulse;
  }

  function ensureDecks() {
    if (decks) return decks;
    decks = [0, 1].map((_, i) => {
      const a = new Audio(BGM_SRC);
      a.preload = i === 0 ? "auto" : "none"; /* 性能轮：只解码所选一首，第二轨交叉淡化前才加载 */
      a.volume = 0;
      return a;
    });
    window.__bgm = decks; // 验收/调试用：查看播放状态
    ensureAnalyser(decks);
    return decks;
  }
  function targetVolume() {
    return performance.now() < swellUntil ? 0.96 : TARGET_VOL;
  }
  function tick() {
    if (!decks || !playing) return;
    const a = decks[cur], b = decks[1 - cur];
    const tv = targetVolume();
    const nowMs = performance.now();
    const dtSec = Math.min(0.5, Math.max(0.01, (nowMs - lastTickAt) / 1000));
    lastTickAt = nowMs;
    if (!crossfading) {
      // 主音轨音量向目标靠拢：起播淡入 / 高潮抬升 / 回落（按真实时间步进，重载不拖慢）
      const step = dtSec / 0.7; // 约 0.7 秒淡满
      a.volume = Math.max(0, Math.min(1, a.volume + Math.max(-step, Math.min(step, tv - a.volume))));
      // 尾段触发交叉淡化：下一遍从头淡入，这一遍淡出
      if (!crossfadeFailed && a.duration && isFinite(a.duration) &&
          a.duration - a.currentTime <= CROSSFADE && !a.paused) {
        crossfading = true;
        b.currentTime = 0;
        b.volume = 0;
        const p = b.play();
        if (p && p.catch) p.catch(() => {
          // 第二音轨被系统拦截时退回单轨循环，音乐不断
          crossfadeFailed = true; crossfading = false; a.loop = true;
        });
      }
    } else {
      const remain = Math.max(0.05, (a.duration || CROSSFADE) - a.currentTime);
      const k = Math.min(1, dtSec / remain + 0.02);
      b.volume = Math.min(tv, b.volume + (tv - b.volume) * k + 0.01);
      a.volume = Math.max(0, a.volume - a.volume * k - 0.01);
      if (a.ended || a.currentTime >= (a.duration || 0) - 0.03 || a.volume <= 0.005) {
        a.pause(); a.currentTime = 0; a.volume = 0;
        cur = 1 - cur;
        crossfading = false;
      }
    }
    // 兜底：主音轨意外结束（后台节流等）立刻续上
    if (playing && decks[cur].ended && !crossfading) {
      decks[cur].currentTime = 0;
      const p = decks[cur].play();
      if (p && p.catch) p.catch(() => {});
    }
  }
  function startTick() { if (!tickTimer) tickTimer = setInterval(tick, 50); }
  function stopTick() { if (tickTimer) { clearInterval(tickTimer); tickTimer = null; } }
  function playDeck(d) { const p = d.play(); if (p && p.catch) p.catch(() => {}); }

  return {
    get playing() { return playing; },
    /* 从头播放：点亮 / 长按重播共用，与叙事同步 */
    start() {
      ensureDecks();
      resumeCtx(); // 点击手势里唤醒音频上下文，律动与出声同一拍开始
      userPaused = false;
      crossfading = false;
      crossfadeFailed = false;
      decks.forEach((d) => { d.pause(); d.loop = false; });
      cur = 0;
      const a = decks[0], b = decks[1];
      a.currentTime = 0;
      a.volume = 0;
      playDeck(a);
      // 趁这次点击手势解锁第二音轨，循环交叉淡化时 iOS/微信才放行
      b.volume = 0;
      const p2 = b.play();
      if (p2 && p2.then) p2.then(() => {
        if (!crossfading && cur === 0) { b.pause(); b.currentTime = 0; }
      }).catch(() => {});
      playing = true;
      startTick();
    },
    pause() {
      userPaused = true;
      playing = false;
      if (decks) decks.forEach((d) => d.pause());
      stopTick();
    },
    resume() {
      if (!decks) { this.start(); return; }
      resumeCtx();
      userPaused = false;
      playing = true;
      playDeck(decks[cur]);
      if (crossfading) playDeck(decks[1 - cur]);
      startTick();
    },
    stop() { this.pause(); },
    toggle() { playing ? this.pause() : this.resume(); },
    dispose() {
      playing = false;
      stopTick();
      if (decks) decks.forEach((d) => { try { d.pause(); } catch (e) { /* 已停 */ } });
      decks = null;
      window.__bgm = null;
      pulse.bass = pulse.mid = pulse.high = pulse.level = 0;
      pulse.playing = false;
      if (audioCtx) { try { audioCtx.close(); } catch (e) { /* 已关 */ } }
      audioCtx = null; analyser = null; freqData = null;
      window.__musicAnalyser = null;
    },
    pauseForVisibility() {
      wasPlayingBeforeHidden = playing;
      if (!playing) return;
      playing = false;
      if (decks) decks.forEach((d) => d.pause());
      stopTick();
    },
    resumeFromVisibility() {
      if (!wasPlayingBeforeHidden || userPaused || !decks) return;
      resumeCtx();
      wasPlayingBeforeHidden = false;
      playing = true;
      playDeck(decks[cur]);
      if (crossfading) playDeck(decks[1 - cur]);
      startTick();
    },
    sample: samplePulse,
    get pulse() { return pulse; },
    get analyser() { return analyser; },
    cue() { /* 叙事音符已由整段歌曲替代，不再叠合成音 */ },
    // 结尾高潮：音量缓抬一档再回落，和三发烟花/极光涌浪同一口呼吸
    swell() { swellUntil = performance.now() + 2600; },
  };
})();

/* ---------- 状态与时间线 ---------- */
const introEl = document.getElementById("intro");
const endingEl = document.getElementById("ending");
const lightBtn = document.getElementById("lightBtn");
const hintEl = document.getElementById("touchHint");
let hintState = 0; // 0 待出现 1 显示中 2 已结束（只出现一次）
let hintShownAt = 0;
let nextSweepAt = 0; // 静默第二幕：彩灯层扫的下一次时刻
let pulseStrength = 0.95;
let musicSpin = 0; // 龙卷转速随节拍起伏的积分附加角，重播时归零
let clickRippleStart = -100000;

let phase = "intro";
let camBlendFrom = null; // 点击/重播瞬间相机位置，成树开场从这里化开，不顿挫
let phaseT = 0;
let formStartAt = 0;
let formedAt = 0;
let nextFireworkAt = 0;
let lastCueT = -1;
let previewT = -1;
/* 叙事时间线（秒，点击后，三套开场共用后半段）：
   meteor：0–0.9 光核爆发 → 0.2–3.4 地面星尘被卷起成龙卷风沙柱
   （底半径 4.05 > 树宽 2.90、高约 7.6，外层转速约 3.5 rad/s）→
   2.35–5.45 粒子自下而上逐层脱离龙卷落位长成树
   nebula：0–2.6 星云旋臂收束落下 → 1.9 起逐层成树
   silhouette：0.15–3.3 树影逐层点亮、剪影化开
   共用：→ 7.15–8.5 名字汇聚、停留 → 9.85–10.95 名字收束进树顶星 →
   结尾编排约 6.5 秒：11.0–11.45 树顶星收束变亮 → 11.5 释放光波自上而下
   扫过整棵树（挂饰逐层波浪点亮）→ 三发长拖尾烟花拉开间隔
   11.6 小 → 12.8 中（极光三层幕布增亮涌浪）→ 14.0 大 + 歌曲
   高潮段与音量抬升（情绪峰值），每发升空 0.55 秒、余烬雨
   4.6–6.8 秒缓落 → 金色星尘雨洒落、地面星尘弧与光池呼吸增亮、
   2026/爱心星座在峰值清晰浮现 → 14.75 祝福逐字浮现（金光扫过）→
   16.05 落款 → 镜头缓慢拉回全景定格 → 17.7 进入静谧循环，
   定格画面保持浓郁（极光/树光/星尘雨残留），循环里烟花与层扫保持克制 */
let nebulaSpinBase = 0;                    // 点击瞬间星云自转相位，过渡不跳
const burstFrom = new THREE.Vector3(0, 1.45, 0.25); // 点击瞬间流星/光核位置
const TREE_START = OPENING === "meteor" ? 2.35 : OPENING === "nebula" ? 1.90 : 0.15; // meteor：龙卷主体 0.2–3.4，2.35 起逐层落位
const GUIDE_START = OPENING === "meteor" ? 2.35 : OPENING === "nebula" ? 2.05 : 2.55;
const FORM = { total: 17.7 };
const CUES = [
  [0.55, 659.25, 0.13], [1.35, 783.99, 0.14], [2.25, 880.0, 0.16],
  [3.60, 659.25, 0.15], [4.40, 783.99, 0.15], [5.20, 880.0, 0.16],
  [6.00, 987.77, 0.16], [6.70, 1046.5, 0.17],
  [7.50, 880.0, 0.15], [8.10, 1046.5, 0.16], [8.70, 1318.5, 0.19],
  [10.00, 1046.5, 0.14], [10.50, 1318.5, 0.16],
  [11.60, 1318.5, 0.17], [12.80, 1568.0, 0.19],
];

/* 引星轨迹（纯函数：真实播放与定格预览共用同一条路）：
   开场各异（光核爆发 / 星云心沉降 / 树顶微星）→ 落到树脚盘旋引路成树 →
   停在名字中心 → 随名字收束成树顶星 */
function cometStateAt(t) {
  const pos = new THREE.Vector3();
  let opacity = 0.95, scale = 0.55;
  if (t < GUIDE_START) {
    if (OPENING === "meteor") {
      // 光核爆发后凝成引星，贴着龙卷柱壁盘旋上升，落位开始再转去引路成树
      const burst = smooth(t / 0.55);
      const orbitK = smooth((t - 0.45) / 1.10);
      const oa = 0.6 + t * 2.35, orad = 3.55 - 1.15 * orbitK;
      const orbit = new THREE.Vector3(Math.cos(oa) * orad,
        0.62 + 0.85 * orbitK + Math.sin(t * 2.1) * 0.08,
        Math.sin(oa) * orad * 0.72 + 0.35);
      pos.lerpVectors(burstFrom, new THREE.Vector3(0, 1.45, 0.25), burst);
      pos.lerp(orbit, orbitK);
      opacity = 0.98 - 0.35 * burst * (1 - orbitK);
      scale = 0.62 + 0.85 * burst * (1 - orbitK) - 0.05 * orbitK;
    } else if (OPENING === "nebula") {
      // 星云心随旋臂收束一起沉降，化作引星
      const u = easeInOut(clamp01(t / GUIDE_START));
      pos.set(0, 4.75 + (1.15 - 4.75) * u, -0.15 + 0.55 * u);
      opacity = 0.55 + 0.40 * u;
      scale = 0.85 - 0.30 * u;
    } else {
      // 树顶微星随逐层点亮化开，引星在树脚重新凝起
      if (t < 1.45) {
        pos.set(0, STAR_Y, 0.15);
        opacity = 0.90 * (1 - smooth((t - 0.45) / 1.0));
        scale = 0.48;
      } else {
        const sp0 = spiralPoint(0.02);
        pos.set(sp0.x, sp0.y + 0.15, sp0.z);
        opacity = 0.90 * smooth((t - 1.95) / 0.60);
        scale = 0.52;
      }
    }
  } else if (t < 7.05) {
    const cp = clamp01((t - GUIDE_START) / (7.05 - GUIDE_START));
    const e = easeInOut(cp);
    const p = spiralPoint(Math.min(0.92, e * 0.92));
    let from;
    if (OPENING === "nebula") from = new THREE.Vector3(0, 1.15, 0.40);
    else if (OPENING === "meteor") from = new THREE.Vector3(2.37, 1.40, 0.07); // 龙卷盘旋终点，接续不跳
    else { const s0 = spiralPoint(0.02); from = new THREE.Vector3(s0.x, s0.y + 0.15, s0.z); }
    pos.lerpVectors(from, new THREE.Vector3(p.x, p.y + 0.15, p.z), smooth(cp / 0.10));
    opacity = 0.90;
    scale = 0.52 + 0.10 * Math.sin(cp * Math.PI);
  } else if (t < 9.85) {
    const q = smooth((t - 7.05) / 0.85);
    const sp = spiralPoint(0.92);
    pos.lerpVectors(new THREE.Vector3(sp.x, sp.y + 0.15, sp.z), nameCenter, q);
    opacity = 0.90 - 0.63 * smooth((t - 7.45) / 1.2);
    scale = 0.52 - 0.18 * q;
  } else if (t < 11.0) {
    const q = smooth((t - 9.85) / 1.15);
    pos.lerpVectors(nameCenter, new THREE.Vector3(0, STAR_Y, 0.15), q);
    pos.x += Math.sin(q * Math.PI) * 0.22;
    opacity = 0.27 + 0.70 * q;
    scale = 0.34 + 0.40 * q;
  } else {
    pos.set(0, STAR_Y, 0.15);
    opacity = Math.max(0, 0.97 - (t - 11.0) * 1.5); // 化进星光，不突然消失
    scale = 0.74;
  }
  return { pos: pos, opacity: opacity, scale: scale };
}

/* 流星开场轨迹：左上斜划到画面中心上方，带一点弧度；
   u=0 时已在画面内（第一帧就有流星和拖尾），1.55 秒汇成光核 */
const METEOR_FROM = new THREE.Vector3(-3.15, 7.95, -3.1);
const METEOR_TO = new THREE.Vector3(0, 1.45, 0.25);
function meteorPosAt(u) {
  const e = u * u * 0.30 + u * 0.70;               // 先快后缓，落地不砸
  const p = METEOR_FROM.clone().lerp(METEOR_TO, e);
  p.y += Math.sin(clamp01(u) * Math.PI) * 0.55;    // 轨迹微微上拱
  p.x += Math.sin(clamp01(u) * Math.PI) * 0.30;
  return p;
}

/* ---------- 三套开场的第一帧 ----------
   共同标准：打开即是成立的画面，前 1 秒有动态钩子，文字融入画面。
   每帧按开场时钟重设全部状态，定格预览（introT）与真实播放同一条路。 */
function applyOpeningIntro(now) {
  const drift = reducedMotion ? 0 : 1;
  // 三套共用的雪夜底子：雪已在飘、远山薄雾在地平线上
  snowMat.uniforms.uSnow.value = 0.32;
  snowDustMat.uniforms.uSnow.value = 0.48;
  bokehMat.uniforms.uSnow.value = 0.68;
  ridgeMats.forEach(function (m) { m.uniforms.uReveal.value = 0.92; });
  mistMats.forEach(function (m) { m.uniforms.uReveal.value = 0.92; });
  backdropMat.uniforms.uAurora.value = 0;
  backdropMat.uniforms.uSweep.value = -0.30;
  textDimAmt = 0;
  groundMat.uniforms.uTextDim.value = 0;
  glitterMat.uniforms.uTextDim.value = 0;
  dustMat.uniforms.uOn.value = 0;
  rainMat.uniforms.uOn.value = 0;
  rainMat.uniforms.uAge.value = 0;
  [treeMat, ornamentMat, sparkleMat, treeFlakeMat].forEach(function (m) {
    m.uniforms.uFinaleAmp.value = 0;
  });
  nameMat.uniforms.uOn.value = 0;
  yearMat.uniforms.uOn.value = 0;
  if (heartMat) heartMat.uniforms.uOn.value = 0;
  streamMat.uniforms.uStream.value = 0;
  treeMat.uniforms.uFormT.value = 0;
  tornadoSandMat.uniforms.uFormT.value = 0;
  tornadoMistMat.uniforms.uFormT.value = 0;
  trail.material.size = 0.085;

  if (OPENING === "meteor") {
    /* 流星破空：第一帧流星已斜划在夜空、拖尾完整，星尘沿轨迹洒落；
       1.55 秒汇到中心成光核，雪地星尘弧与极光预辉被它一路点亮，
       镜头轻推；光核随后呼吸着等点击，余烬继续缓落。 */
    const u = clamp01(now / 1.55);
    const landed = smooth((now - 1.30) / 0.55);
    const push = easeInOut(clamp01(now / 2.6));
    camera.position.copy(CAM_A.pos);
    camera.position.z *= 1.06 - 0.115 * push;
    camera.position.y += 0.22 * (1 - push) + Math.sin(now * 0.11 + 0.8) * 0.04 * drift;
    camera.position.x += Math.sin(now * 0.07) * 0.10 * drift;
    camera.lookAt(0, 1.66 - 0.48 * push, 0);
    backdropMat.uniforms.uHorizon.value = 0.61;
    backdropMat.uniforms.uPre.value = 1.55 + 1.05 * smooth(now / 1.7);

    const mp = meteorPosAt(u);
    if (u >= 1) mp.y += Math.sin(now * 0.9) * 0.045 * drift; // 光核轻轻浮动
    comet.position.copy(mp);
    comet.material.opacity = 0.98;
    comet.scale.setScalar(u < 1 ? 1.18 - 0.30 * u : 0.80 + 0.05 * Math.sin(now * 1.6) * drift);
    trail.material.size = 0.135;
    // 光核辉光在流星接近中心时凝起
    coreGlow.position.set(mp.x, mp.y, mp.z - 0.15);
    coreGlow.material.opacity = 0.24 + 0.32 * landed + 0.05 * Math.sin(now * 1.6) * landed * drift;
    const cg = 1.9 + 1.0 * landed;
    coreGlow.scale.set(cg, cg, 1);
    coreHalo.position.set(0, 1.45, -0.2);
    coreHalo.material.opacity = 0.22 * landed;
    coreHalo.scale.set(5.2, 3.6, 1);
    emberMat.uniforms.uOn.value = 1.0 - 0.38 * landed;
    // 雪地星尘被流星扫过处点亮，整片弧光随它落地涨满
    ringMat.uniforms.uHead.value.set(mp.x * 0.85, 0, mp.z * 0.45);
    ringMat.uniforms.uHeadOn.value = 1 - 0.35 * landed;
    ringMat.uniforms.uAwake.value = 0;
    ringMat.uniforms.uDim.value = 0.34 + 0.24 * smooth(now / 1.6);
    glitterMat.uniforms.uOn.value = 0.30 + 0.30 * smooth(now / 1.8);
    sceneGlow = 0.22 + 0.26 * landed;
    groundMat.uniforms.uGlow.value = sceneGlow;
    groundMat.uniforms.uAurora.value = 0;
    ridgeMats.forEach(function (m) { m.uniforms.uAurora.value = 0; });
    mistMats.forEach(function (m) { m.uniforms.uAurora.value = 0; });
    treeMat.uniforms.uProgress.value = 0;
    ornamentMat.uniforms.uOn.value = 0;
    sparkleMat.uniforms.uOn.value = 0;
    treeFlakeMat.uniforms.uOn.value = 0;
    spiralMat.uniforms.uReveal.value = 0;
    spiralGlowMat.uniforms.uReveal.value = 0;
    nebulaMat.uniforms.uFade.value = 0;
    nebulaHalo.material.opacity = 0;
    silhouetteMat.uniforms.uOn.value = 0;
    topStar.material.opacity = 0;
    topStarHalo.material.opacity = 0;
  } else if (OPENING === "nebula") {
    /* 星云漩涡：银蓝暖金星云已在画面上方旋转，旋臂清晰、中心暖金，
       雪地有它的倒影光，镜头缓慢推近。 */
    const push = easeInOut(clamp01(now / 7.0));
    camera.position.copy(CAM_A.pos);
    camera.position.z *= 1.045 - 0.085 * push;
    camera.position.y += 0.16 * (1 - push) + Math.sin(now * 0.10 + 0.8) * 0.04 * drift;
    camera.position.x += Math.sin(now * 0.06) * 0.10 * drift;
    camera.lookAt(0, CAM_A.look.y + 1.05, 0);
    backdropMat.uniforms.uHorizon.value = 0.58;
    backdropMat.uniforms.uPre.value = 1.55;
    nebulaMat.uniforms.uForm.value = 1;
    nebulaMat.uniforms.uFade.value = 1;
    nebulaMat.uniforms.uBright.value = 1.15;
    nebulaMat.uniforms.uContract.value = 1.02;
    nebulaMat.uniforms.uDissolve.value = 0;
    nebulaMat.uniforms.uSpin.value = now * 0.05;
    nebulaMat.uniforms.uCenter.value.set(0, 4.75, -0.15);
    nebulaHalo.position.set(0, 4.75, -0.55);
    nebulaHalo.scale.set(8.2, 4.7, 1);
    nebulaHalo.material.opacity = 0.14;
    coreGlow.position.set(0, 4.75, -0.1);
    coreGlow.material.opacity = 0.24 + 0.04 * Math.sin(now * 0.8) * drift;
    coreGlow.scale.set(3.0, 3.0, 1);
    coreHalo.material.opacity = 0;
    emberMat.uniforms.uOn.value = 0;
    comet.material.opacity = 0;
    ringMat.uniforms.uHeadOn.value = 0;
    ringMat.uniforms.uAwake.value = 0;
    ringMat.uniforms.uDim.value = 0.44;
    glitterMat.uniforms.uOn.value = 0.72;      // 星云倒影碎在雪地上
    sceneGlow = 0.52;
    groundMat.uniforms.uGlow.value = sceneGlow;
    groundMat.uniforms.uAurora.value = 0.25;
    ridgeMats.forEach(function (m) { m.uniforms.uAurora.value = 0.15; });
    mistMats.forEach(function (m) { m.uniforms.uAurora.value = 0.15; });
    treeMat.uniforms.uProgress.value = 0;
    ornamentMat.uniforms.uOn.value = 0;
    sparkleMat.uniforms.uOn.value = 0;
    treeFlakeMat.uniforms.uOn.value = 0;
    spiralMat.uniforms.uReveal.value = 0;
    spiralGlowMat.uniforms.uReveal.value = 0;
    silhouetteMat.uniforms.uOn.value = 0;
    topStar.material.opacity = 0;
    topStarHalo.material.opacity = 0;
  } else {
    /* 树影剪影：胖树暗影占满画面，银蓝轮廓光勾边，极光在树后缓流，
       挂饰光点逐个呼吸，树顶一颗微星。 */
    camera.position.lerpVectors(CAM_A.pos, CAM_B.pos, 0.82);
    camera.position.x += Math.sin(now * 0.06) * 0.09 * drift;
    camera.position.y += Math.sin(now * 0.10 + 0.8) * 0.04 * drift;
    camera.lookAt(0, CAM_A.look.y + 1.90, 0);
    backdropMat.uniforms.uHorizon.value = 0.47;
    backdropMat.uniforms.uPre.value = 1.30;
    backdropMat.uniforms.uAurora.value = 0.48;
    backdropMat.uniforms.uSweep.value = 1.60;
    silhouetteMat.uniforms.uOn.value = 1;
    treeMat.uniforms.uProgress.value = 1;
    treeMat.uniforms.uWaveY.value = -0.12;
    treeMat.uniforms.uDim.value = 0.50;
    ornamentMat.uniforms.uOn.value = 0.38;
    ornamentMat.uniforms.uDim.value = 0.85;
    sparkleMat.uniforms.uOn.value = 0.30;
    treeFlakeMat.uniforms.uOn.value = 0.30;
    spiralMat.uniforms.uReveal.value = 0;
    spiralGlowMat.uniforms.uReveal.value = 0;
    topStar.position.set(0, STAR_Y, 0);
    topStar.scale.set(0.50, 0.50, 1);
    topStar.material.opacity = 0.88 + 0.08 * Math.sin(now * 0.9) * drift;
    topStarHalo.material.opacity = 0.07;
    topStarHalo.scale.set(1.8, 1.8, 1);
    comet.material.opacity = 0;
    coreGlow.material.opacity = 0;
    coreHalo.material.opacity = 0;
    emberMat.uniforms.uOn.value = 0;
    nebulaMat.uniforms.uFade.value = 0;
    nebulaHalo.material.opacity = 0;
    ringMat.uniforms.uHeadOn.value = 0;
    ringMat.uniforms.uAwake.value = 0;
    ringMat.uniforms.uDim.value = 0.32;
    glitterMat.uniforms.uOn.value = 0.46;
    sceneGlow = 0.35;
    groundMat.uniforms.uGlow.value = sceneGlow;
    groundMat.uniforms.uAurora.value = 0.62;
    ridgeMats.forEach(function (m) { m.uniforms.uAurora.value = 0.62; });
    mistMats.forEach(function (m) { m.uniforms.uAurora.value = 0.62; });
  }
  silhouetteMat.uniforms.uTime.value = now;
}

function applyTimeline(t) {
  const camP = easeInOut(clamp01((t - 0.2) / 11.2));
  camera.position.lerpVectors(CAM_A.pos, CAM_B.pos, camP);
  if (camBlendFrom !== null) {
    const blendK = 1 - smooth(t / 1.6);
    camera.position.x += (camBlendFrom.x - CAM_A.pos.x) * blendK;
    camera.position.y += (camBlendFrom.y - CAM_A.pos.y) * blendK;
    camera.position.z += (camBlendFrom.z - CAM_A.pos.z) * blendK;
  }
  const look = new THREE.Vector3().lerpVectors(CAM_A.look, CAM_B.look, camP);
  /* 镜头只做一件事：从开场机位缓缓推向成树机位，视线从开场焦点
     （光核 / 星云心 / 树影中段）化回树身。不旋、不摆，不晕。 */
  const lookLift = OPENING === "nebula" ? 1.05 : OPENING === "silhouette" ? 1.90 : 0.23;
  look.y += lookLift * (1 - smooth(t / 2.8));
  /* 结尾镜头：名字收束时轻轻推近树顶星，峰值后用约 2.6 秒缓慢拉回
     全景定格（树 + 极光 + 祝福完整构图），不旋不摆、不裁切 */
  const finalePush = smooth((t - 10.55) / 0.95) * (1 - smooth((t - 13.60) / 3.00));
  camera.position.z *= 1 - 0.048 * finalePush;
  look.y += 0.20 * finalePush;
  // 龙卷成型时镜头轻推一档、视线微抬，柱身占满画面；落位后化开
  const tornadoPush = OPENING === "meteor"
    ? smooth((t - 0.25) / 1.10) * (1 - smooth((t - 3.20) / 2.20)) : 0;
  camera.position.z *= 1 - 0.055 * tornadoPush;
  look.y += 0.18 * tornadoPush;
  camera.lookAt(look);
  // 地平线随相机化开：开场天空占上部，成树后沉到树后
  const introHorizon = OPENING === "silhouette" ? 0.47 : OPENING === "nebula" ? 0.58 : 0.61;
  backdropMat.uniforms.uHorizon.value = introHorizon + (0.43 - introHorizon) * camP;
  // 极光预辉在开场被点亮，点击后退回若有若无，高潮时再真正横贯
  const introPre = OPENING === "meteor" ? 2.6 : OPENING === "nebula" ? 1.55 : 1.30;
  backdropMat.uniforms.uPre.value = introPre + (1 - introPre) * smooth(t / 3.6);

  // 远山与薄雾开场就在地平线上，点亮后只是微微涨满——同一个世界
  const envReveal = 0.88 + 0.12 * smooth((t - 1.6) / 4.0);
  ridgeMats.forEach(function (m) { m.uniforms.uReveal.value = envReveal; });
  mistMats.forEach(function (m) { m.uniforms.uReveal.value = envReveal; });

  // 雪：开场以虚化雪光为主，图形雪花成树后才铺开
  snowMat.uniforms.uSnow.value = 0.32 + 0.68 * smooth((t - 0.8) / 3.6);
  snowDustMat.uniforms.uSnow.value = 0.48 + 0.52 * smooth((t - 0.8) / 3.6);
  bokehMat.uniforms.uSnow.value = 0.68 + 0.32 * smooth((t - 0.8) / 3.6);

  // 引星轨迹 + 流星唤醒星尘（星尘在流星扫过处亮起）
  const cometState = cometStateAt(t);
  comet.position.copy(cometState.pos);
  comet.material.opacity = cometState.opacity;
  comet.scale.setScalar(cometState.scale);
  ringMat.uniforms.uHead.value.copy(cometState.pos);
  ringMat.uniforms.uHeadOn.value = OPENING === "meteor"
    ? (1 - smooth((t - 0.9) / 1.1)) : 0;

  // 雪地星尘：开场已被点亮，点击后脱离地面旋升去长树，之后退到只剩涟漪
  const awakeStart = OPENING === "meteor" ? 0.10 : OPENING === "nebula" ? 1.10 : 0.40;
  ringMat.uniforms.uAwake.value = smooth((t - awakeStart) / (OPENING === "meteor" ? 1.7 : 2.3));
  const ringBase = OPENING === "meteor" ? 0.58 : OPENING === "nebula" ? 0.44 : 0.32;
  // 结尾地面星尘弧同步呼吸增亮，定格后留一层存在感（不再退到几乎看不见）
  const groundSurge = Math.exp(-Math.pow(t - 14.00, 2) / 1.7);
  const groundSettle = smooth((t - 13.30) / 2.60);
  ringMat.uniforms.uDim.value = ringBase + (0.07 - ringBase) * smooth((t - 0.8) / 5.2)
    + 0.30 * groundSurge + 0.21 * groundSettle;
  const glitterBase = OPENING === "meteor" ? 0.58 : OPENING === "nebula" ? 0.72 : 0.46;
  glitterMat.uniforms.uOn.value = Math.max(
    glitterBase * (1 - smooth((t - 2.0) / 3.0)),
    0.20 + 0.80 * smooth((t - 4.6) / 5.0))
    + 0.30 * groundSurge + 0.15 * groundSettle;

  // 开场过渡件：星云收束落下 / 光核爆发 / 树影化开（各自只在自己的方案里出现）
  if (OPENING === "nebula") {
    const contract = smooth(t / 2.3);
    nebulaMat.uniforms.uForm.value = 1;
    nebulaMat.uniforms.uContract.value = 1.02 - 0.50 * contract;
    nebulaMat.uniforms.uBright.value = 1.15 + 0.35 * contract;
    nebulaMat.uniforms.uFade.value = 1 - smooth((t - 2.15) / 1.45);
    nebulaMat.uniforms.uDissolve.value = smooth((t - 1.55) / 1.60);
    nebulaMat.uniforms.uSpin.value = nebulaSpinBase + t * 0.05 + contract * 0.85;
    nebulaMat.uniforms.uCenter.value.y = 4.75 - 2.15 * easeInOut(clamp01(t / 2.6));
    nebulaHalo.material.opacity = 0.20 * (1 - smooth((t - 1.9) / 1.4));
    nebulaHalo.position.y = nebulaMat.uniforms.uCenter.value.y;
    coreGlow.position.set(0, nebulaMat.uniforms.uCenter.value.y, -0.1);
    coreGlow.material.opacity = 0.24 * (1 - smooth((t - 1.6) / 1.2));
    const cg = 3.0 - 1.1 * contract;
    coreGlow.scale.set(cg, cg, 1);
  } else {
    nebulaMat.uniforms.uFade.value = 0;
    nebulaHalo.material.opacity = 0;
  }
  if (OPENING === "meteor") {
    // 光核爆发：一团暖光胀开化散，余烬被震得更密，随后一起退场让给树
    const burst = smooth(t / 0.85);
    coreGlow.position.set(0, 1.45, 0.1);
    coreGlow.material.opacity = (0.42 + 0.30 * Math.exp(-t * 2.6)) * (1 - smooth((t - 0.55) / 1.15));
    const cg = 2.3 + 3.4 * burst;
    coreGlow.scale.set(cg, cg, 1);
    coreHalo.position.set(0, 1.45, -0.2);
    coreHalo.material.opacity = 0.16 * (1 - smooth(t / 1.8));
    const ch = 5.2 + 2.6 * burst;
    coreHalo.scale.set(ch, ch * 0.69, 1);
    emberMat.uniforms.uOn.value = (0.42 + 0.58 * Math.exp(-t * 1.5)) * (1 - smooth((t - 1.7) / 1.8));
  } else if (OPENING === "silhouette") {
    coreGlow.material.opacity = 0;
    coreHalo.material.opacity = 0;
    emberMat.uniforms.uOn.value = 0;
  } else {
    coreHalo.material.opacity = 0;
    emberMat.uniforms.uOn.value = 0;
  }
  silhouetteMat.uniforms.uOn.value = OPENING === "silhouette"
    ? 1 - smooth((t - 0.75) / 2.65) : 0;

  // 逐层成树：粒子进度 + 由下而上的点亮光波前沿
  // silhouette 的树粒子开场就在影子里，进度恒为 1，只由光波逐层点亮
  treeMat.uniforms.uFormT.value = t;
  tornadoSandMat.uniforms.uFormT.value = t;
  tornadoMistMat.uniforms.uFormT.value = t;
  treeMat.uniforms.uProgress.value = OPENING === "silhouette"
    ? 1 : clamp01((t - TREE_START) / (OPENING === "meteor" ? 3.10 : 4.0));
  treeMat.uniforms.uWaveY.value = t > 7.6 ? 2.0
    : OPENING === "silhouette"
      ? -0.12 + clamp01((t - 0.15) / 3.15) * 1.18
      : clamp01((t - TREE_START) / (OPENING === "meteor" ? 3.10 : 4.0)) * 1.06 - 0.03;
  const revealStart = OPENING === "meteor" ? 2.75 : OPENING === "nebula" ? 2.20 : 0.60;
  const reveal = clamp01((t - revealStart) / (OPENING === "meteor" ? 2.70 : 3.6));
  spiralMat.uniforms.uReveal.value = reveal;
  spiralGlowMat.uniforms.uReveal.value = reveal;
  // 螺旋光流：成树时最盛，名字汇聚时收起，收束进星时再短暂出现
  streamMat.uniforms.uFront.value = clamp01((t - (TREE_START - 0.20)) / (OPENING === "meteor" ? 3.3 : 4.1));
  streamMat.uniforms.uStream.value =
    smooth((t - (TREE_START - 0.25)) / 1.2) * (1 - smooth((t - 6.6) / 1.2)) * 0.88
    + smooth((t - 9.7) / 0.7) * (1 - smooth((t - 10.8) / 0.9)) * 0.38;
  ornamentMat.uniforms.uOn.value = OPENING === "silhouette"
    ? 0.38 + 0.62 * smooth((t - 0.30) / 3.3)
    : smooth((t - (TREE_START + 1.05)) / (OPENING === "meteor" ? 2.6 : 3.0));

  // 名字时刻：树光让位，名字成为画面唯一主角
  const nameEnv = smooth((t - 7.15) / 1.3) * (1 - smooth((t - 9.75) / 1.1));
  const spark = Math.max(
    smooth((t - 6.3) / 1.4),
    OPENING === "silhouette" ? 0.30 * (1 - smooth(t / 2.5)) : 0) * (1 - 0.45 * nameEnv);
  // 定格画面浓郁度：树身/挂饰/星芒在结尾整体抬一档并保持，不随峰值回落到淡
  const finaleRich = smooth((t - 11.20) / 2.40);
  sparkleMat.uniforms.uOn.value = spark * (1 + 0.22 * finaleRich);
  treeFlakeMat.uniforms.uOn.value = spark * (1 + 0.18 * finaleRich);
  const treeDimBase = OPENING === "silhouette" ? 0.50 + 0.50 * smooth(t / 3.2) : 1;
  treeMat.uniforms.uDim.value = treeDimBase * (1 - 0.30 * nameEnv) + 0.20 * finaleRich;
  ornamentMat.uniforms.uDim.value = (1 - 0.38 * nameEnv) * (1 + 0.20 * finaleRich);
  /* 结尾光波：11.5 树顶星释放，主波自上而下扫过整棵树（挂饰逐层点亮），
     14.60 一道弱得多的回波再扫一遍，之后完全退场——静谧循环不再重复 */
  const waveMainP = clamp01((t - 11.50) / 1.65);
  const waveEchoP = clamp01((t - 14.60) / 1.45);
  const finaleWaveY = t < 14.60
    ? 1.10 - easeInOut(waveMainP) * 1.24
    : 1.10 - easeInOut(waveEchoP) * 1.24;
  const finaleWaveAmp = t < 14.60
    ? Math.sin(waveMainP * Math.PI) * 0.95
    : Math.sin(waveEchoP * Math.PI) * 0.38;
  [treeMat, ornamentMat, sparkleMat, treeFlakeMat].forEach(function (m) {
    m.uniforms.uFinaleY.value = finaleWaveY;
    m.uniforms.uFinaleAmp.value = reducedMotion ? 0 : finaleWaveAmp;
  });
  nameMat.uniforms.uGather.value = smooth((t - 7.15) / 1.35);
  nameMat.uniforms.uConverge.value = smooth((t - 9.85) / 1.1);
  nameMat.uniforms.uOn.value = smooth((t - 6.90) / 0.9);
  nameMat.uniforms.uRain.value = 0;
  if (nameShade) nameShade.material.opacity = 0.34 * nameEnv;

  // 树顶星点亮后，极光才被点燃并横贯天空
  // silhouette 开场树后已有极光缓流，点击后先退下，高潮再横贯
  /* 极光三层幕布：横贯展开后有一次缓慢的亮度涌浪（峰值约 13.1 秒，
     不是闪烁），随后沉到比从前更浓的定格亮度持续可见 */
  const auroraSurge = Math.exp(-Math.pow(t - 13.85, 2) / 1.55);
  const aurora = Math.max(
    smooth((t - 10.80) / 2.0) * (1 + 0.58 * auroraSurge + 0.24 * smooth((t - 13.20) / 2.50)),
    OPENING === "silhouette" ? 0.48 * (1 - smooth(t / 3.8)) : 0);
  backdropMat.uniforms.uAurora.value = aurora;
  backdropMat.uniforms.uSweep.value = t < 10.90 && OPENING === "silhouette"
    ? 1.60 + (-0.30 - 1.60) * smooth(t / 2.2)
    : -0.30 + easeInOut(clamp01((t - 10.90) / 1.80)) * 1.75;
  groundMat.uniforms.uAurora.value = aurora;
  ridgeMats.forEach(function (m) { m.uniforms.uAurora.value = aurora; });
  mistMats.forEach(function (m) { m.uniforms.uAurora.value = aurora; });
  sceneGlow = (OPENING === "silhouette"
    ? 0.35 + 0.65 * smooth(t / 3.4)
    : (OPENING === "meteor" ? 0.48 : 0.52)
      + (1 - (OPENING === "meteor" ? 0.48 : 0.52)) * smooth((t - 2.6) / 3.6))
    + 0.30 * groundSurge + 0.14 * groundSettle; // 光池与星尘弧同一口呼吸增亮
  groundMat.uniforms.uGlow.value = sceneGlow;
  // 祝福浮现前光池先让位：文字落下时前景亮斑已经退后（峰值时光池最盛）
  textDimAmt = smooth((t - 13.90) / 1.9);
  groundMat.uniforms.uTextDim.value = textDimAmt;
  glitterMat.uniforms.uTextDim.value = textDimAmt;
  dustMat.uniforms.uOn.value = smooth((t - 13.40) / 2.2);
  // 金色星尘雨：光波释放后洒落，峰值最密，定格后留淡淡一层持续洒落
  rainMat.uniforms.uAge.value = Math.max(0, t - 11.50);
  rainMat.uniforms.uOn.value = reducedMotion ? 0.22 * smooth((t - 12.0) / 2.0)
    : smooth((t - 11.55) / 1.10) * (1 - 0.70 * smooth((t - 15.40) / 1.90));
  // 螺旋光带在定格画面里清晰一档
  spiralMat.uniforms.uOpacity.value = 0.46 + 0.12 * finaleRich;
  spiralGlowMat.uniforms.uOpacity.value = 0.08 + 0.04 * finaleRich;

  // 星点亮是缓慢凝聚：名字收束时光晕先平滑增强，星核再化开成形，
  // 没有突然放大、没有闪白
  const starGather = smooth((t - 9.95) / 1.25);
  const starOn = smooth((t - 10.70) / 1.2);
  // 先收束变亮（星核微微缩紧、光晕凝起），11.5 释放光波时再胀开一圈
  const contract = smooth((t - 10.95) / 0.50) * (1 - smooth((t - 11.45) / 0.60));
  const swell = Math.exp(-Math.pow(t - 11.80, 2) / 0.60);
  const microStar = OPENING === "silhouette" ? 0.88 * (1 - smooth((t - 0.45) / 1.1)) : 0;
  const starScale = (TV && TV.aurora)
    ? Math.max((0.30 + 0.92 * starOn + 0.30 * swell) * (1 - 0.16 * contract),
        0.50 * (microStar > starOn ? 1 : 0)) /* B：极光星凝聚原式 */
    : Math.max(
        (0.28 + 0.66 * starOn + 0.22 * swell) * (1 - 0.16 * contract) * (TV ? TV.starFormed / 0.92 : 1),
        0.50 * (TV ? TV.starFormed / 0.92 : 1) * (microStar > starOn ? 1 : 0));
  topStar.scale.set(starScale, starScale, 1);
  topStar.material.opacity = Math.max(Math.min(1, starOn + 0.25 * contract), microStar);
  topStarHalo.material.opacity = (TV && TV.aurora)
    ? Math.max(0.05 * starGather + 0.17 * starOn + 0.10 * swell + 0.06 * contract, 0.07 * microStar)
    : Math.max(
        (0.03 * starGather + 0.10 * starOn + 0.06 * swell + 0.04 * contract) * (TV ? TV.haloOpacity / 0.12 : 1),
        0.05 * microStar);
  const haloScale = (TV && TV.aurora)
    ? 1.7 + 1.05 * starOn + 0.55 * swell - 0.30 * contract /* B：极光光晕原式 */
    : (1.25 + 0.70 * starOn + 0.38 * swell - 0.22 * contract) * (TV ? TV.haloFormed / 1.85 : 1);
  topStarHalo.scale.set(haloScale, haloScale, 1);

  // 年份与爱心：高潮后才以 faint 粒子星座短暂出现，爱心晚半拍、更淡，
  // 之后在 formed 阶段淡出
  yearMat.uniforms.uOn.value = smooth((t - 13.15) / 1.35);
  if (heartMat) heartMat.uniforms.uOn.value = smooth((t - 13.55) / 1.35);

  if (t > 14.75) endingEl.classList.add("show");
  if (t > 16.05) endingEl.classList.add("signed");

  // 声音与庆祝烟花只在真实播放时触发（定格预览/直接成型不触发）
  if (phase === "forming" && lastCueT >= 0 && t - lastCueT < 0.6) {
    CUES.forEach(function (cue) {
      if (lastCueT < cue[0] && t >= cue[0]) MusicBox.cue(cue[1], cue[2], 2.0);
    });
    if (lastCueT < 11.03 && t >= 11.03) {
      MusicBox.cue(1046.5, 0.22, 2.6);
      MusicBox.cue(1318.5, 0.17, 2.6);
      MusicBox.cue(1568.0, 0.12, 2.8);
    }
    // 情绪峰值：第三发大烟花与歌曲高潮段、音量抬升同一时刻
    if (lastCueT < 14.00 && t >= 14.00) {
      MusicBox.cue(1046.5, 0.25, 3.0);
      MusicBox.cue(1318.5, 0.21, 3.0);
      MusicBox.cue(1568.0, 0.17, 3.2);
      MusicBox.cue(2093.0, 0.11, 3.4);
      MusicBox.swell();
    }
    if (!reducedMotion) {
      // 两侧三发递进拉开间隔（1.2 秒一发）：小（左）→ 中（右）→ 大（左高），
      // 每发先升空拖尾 0.55 秒再绽放，余烬雨缓落、峰值后停留更久
      const fwX = Math.min(viewHalfW * 0.64, viewHalfW - 0.50);
      if (lastCueT < 11.60 && t >= 11.60)
        launchFirework(new THREE.Vector3(-fwX, LOOK_Y + viewHalfH * 0.48, -2.0), 0.72, 0);
      if (lastCueT < 12.80 && t >= 12.80)
        launchFirework(new THREE.Vector3(fwX, LOOK_Y + viewHalfH * 0.58, -2.2), 1.02, 1);
      if (lastCueT < 14.00 && t >= 14.00)
        launchFirework(new THREE.Vector3(-fwX * 0.92, LOOK_Y + viewHalfH * 0.68, -2.4), 1.34, 3);
    }
  }
  lastCueT = t;
}

function startForming() {
  nameMat.uniforms.uRain.value = 0; /* 重播清掉彩蛋残留 */
  eggHeartHalo.material.opacity = 0;
  if (eggTextEl) eggTextEl.style.opacity = "0";
  musicSpin = 0;
  treeMat.uniforms.uSpin.value = 0;
  tornadoSandMat.uniforms.uSpin.value = 0;
  tornadoMistMat.uniforms.uSpin.value = 0;
  camBlendFrom = camera.position.clone();
  burstFrom.copy(comet.position);          // 点击瞬间流星/光核在哪，爆发就从哪开始
  nebulaSpinBase = elapsed * 0.05;         // 星云自转相位接续，不跳
  phase = "forming";
  phaseT = 0;
  formStartAt = performance.now();
  lastCueT = -1;
  if (OPENING !== "meteor") trailHistory.length = 0; // 流星拖尾留作爆发余烬化开
  endingEl.classList.remove("show");
  endingEl.classList.remove("signed");
  hintEl.classList.remove("show");
  if (hintState === 1) hintState = 2;
  introEl.classList.add("gone");
  lightBtn.style.pointerEvents = "none";
}
function finishFormed() {
  phase = "formed";
  formedAt = performance.now();
  applyTimeline(FORM.total);
  endingEl.classList.add("show");
  endingEl.classList.add("signed");
  nextFireworkAt = performance.now() + rand(24000, 34000); // 高潮后烟花非常稀疏
  nextSweepAt = performance.now() + rand(18000, 24000);
}
function showFormedDirectly() {
  introEl.classList.add("gone");
  lightBtn.style.pointerEvents = "none";
  finishFormed();
  if (reducedMotion) {
    // 低动效：直接呈现成树 + 名字 + 祝福，无烟花流星，名字停留在树前
    nameMat.uniforms.uGather.value = 1;
    nameMat.uniforms.uConverge.value = 0;
    nameMat.uniforms.uOn.value = 1;
    nameMat.uniforms.uRain.value = 0;
    if (nameShade) nameShade.material.opacity = 0.34;
    treeMat.uniforms.uDim.value = 0.82;
    ornamentMat.uniforms.uDim.value = 0.78;
    comet.material.opacity = 0;
  }
}

__on(lightBtn, "pointerdown", () => {
  if (phase === "intro") clickRippleStart = performance.now(); // 按下即有涟漪反馈
});
__on(lightBtn, "click", () => {
  if (phase !== "intro") return;
  if (APP_CONFIG.autoPlayMusic) MusicBox.start();
  startForming();
});

/* ---------- 参与式互动（成树后） ----------
   拖动：附近雪光/光尘向手指聚拢；松手：光脉冲沿树身上升、彩灯波纹跟上。
   轻点树身：彩灯波从触点扩散；轻点天空：一朵小烟花。
   无移动长按：重播点亮；拖动不会误触发重播。 */
let pressAt = 0, longTimer = null, longFired = false;
let pressX = 0, pressY = 0, dragging = false;
let lastTapAt = 0; // 双击暂停/继续音乐
/* 隐藏彩蛋的触发计数（买家页无提示）：树顶星连点 / 挂饰连点 / 天空连点 / 画圈轨迹 */
let starTapTimes = [], ornTapTimes = [], skyTapTimes = [], dragPath = [];
let ornMusicWasPlaying = false;
/* 摇一摇：安卓/微信 DeviceMotion 直接可用；iOS 需授权的机型不主动弹窗
   （会暴露彩蛋），改走连点树顶星三下兜底。定格后才监听判定，节流在彩蛋内。 */
let lastAccel = null, shakeHits = [];
__on(window, "devicemotion", (e) => {
  if (phase !== "formed") { lastAccel = null; return; }
  const a = e.accelerationIncludingGravity || e.acceleration;
  if (!a || a.x === null || a.x === undefined) return;
  const now = performance.now();
  if (lastAccel) {
    const d = Math.hypot(a.x - lastAccel.x, a.y - lastAccel.y, a.z - lastAccel.z);
    if (d > 14) {
      shakeHits = shakeHits.filter((t) => now - t < 900);
      shakeHits.push(now);
      if (shakeHits.length >= 3) { shakeHits = []; triggerShakeEgg(); }
    }
  }
  lastAccel = { x: a.x, y: a.y, z: a.z };
});
let pulseStart = -10000, rippleStart = -10000;
const rippleCenter = new THREE.Vector2(0, 3);
let gatherAmt = 0, gatherTarget = 0;
const touchWorld = new THREE.Vector3(0, 4, 1.4);
function pointerWorld(e, zPlane) {
  const rect = canvas.getBoundingClientRect();
  const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  const vec = new THREE.Vector3(nx, ny, 0.5).unproject(camera);
  const dir = vec.sub(camera.position).normalize();
  const dist = (zPlane - camera.position.z) / dir.z;
  return camera.position.clone().add(dir.multiplyScalar(dist));
}
__on(canvas, "pointerdown", (e) => {
  pressAt = performance.now();
  pressX = e.clientX; pressY = e.clientY;
  longFired = false;
  dragging = false;
  dragPath = [{ x: e.clientX, y: e.clientY }];
  if (phase !== "formed") return;
  if (hintState !== 2) { hintState = 2; hintEl.classList.remove("show"); } // 已自己发现互动，提示不再出现
  touchWorld.copy(pointerWorld(e, 1.4));
  longTimer = setTimeout(() => {
    if (!dragging) { longFired = true; gatherTarget = 0; if (APP_CONFIG.autoPlayMusic) MusicBox.start(); startForming(); }
  }, 650);
});
__on(canvas, "pointermove", (e) => {
  if (phase !== "formed" || !pressAt) return;
  const moved = Math.hypot(e.clientX - pressX, e.clientY - pressY);
  if (moved > 14) {
    dragging = true;
    if (longTimer) { clearTimeout(longTimer); longTimer = null; }
    gatherTarget = 1;
  }
  if (dragging) {
    touchWorld.copy(pointerWorld(e, 1.4));
    /* 画圈彩蛋：天空区域拖动轨迹累计转角接近一整圈即触发 */
    const last = dragPath[dragPath.length - 1];
    if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) > 7) {
      dragPath.push({ x: e.clientX, y: e.clientY });
      if (dragPath.length > 120) dragPath.shift();
    }
    if (dragPath.length >= 24 && eggClock - eggState.circleAt > 8) {
      let cx = 0, cy = 0;
      dragPath.forEach((pt) => { cx += pt.x; cy += pt.y; });
      cx /= dragPath.length; cy /= dragPath.length;
      let turn = 0, pathLen = 0, radiusSum = 0, prevAng = null;
      for (let i = 0; i < dragPath.length; i++) {
        const pt = dragPath[i];
        radiusSum += Math.hypot(pt.x - cx, pt.y - cy);
        if (i > 0) pathLen += Math.hypot(pt.x - dragPath[i - 1].x, pt.y - dragPath[i - 1].y);
        const ang = Math.atan2(pt.y - cy, pt.x - cx);
        if (prevAng !== null) {
          let da = ang - prevAng;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          turn += da;
        }
        prevAng = ang;
      }
      const avgRadius = radiusSum / dragPath.length;
      if (Math.abs(turn) > 5.0 && pathLen > 240 && avgRadius > 42 &&
          cy < window.innerHeight * 0.62) {
        const center = pointerWorld({ clientX: cx, clientY: cy }, 0.4);
        dragPath = [];
        triggerCircleEgg(center);
      }
    }
  }
});
__on(canvas, "pointerup", (e) => {
  if (longTimer) { clearTimeout(longTimer); longTimer = null; }
  const wasDragging = dragging;
  const pressDur = pressAt ? performance.now() - pressAt : 0;
  dragging = false;
  gatherTarget = 0;
  pressAt = 0;
  if (longFired || phase !== "formed") return;
  if (wasDragging) {
    // 松手：聚拢的光化作脉冲冲向树顶
    pulseStart = performance.now();
    pulseStrength = 0.95;
    MusicBox.cue(1318.5, 0.14, 1.8);
    return;
  }
  if (pressDur > 450) return;
  const nowTap = performance.now();
  const p = pointerWorld(e, 0);
  const tNorm = (p.y - TREE_BASE_Y) / TREE_H;
  const onTree = tNorm > -0.05 && tNorm < 1.08 && Math.abs(p.x) < coneR(Math.min(1, Math.max(0, tNorm))) + 0.35;
  const nearStar = Math.abs(p.x) < 0.92 && Math.abs(p.y - STAR_Y) < 0.92;
  if (nearStar) {
    /* 彩蛋 1 兜底：连点树顶星三下（iOS/桌面摇不了时也能发掘） */
    starTapTimes = starTapTimes.filter((t) => nowTap - t < 1900);
    starTapTimes.push(nowTap);
    rippleCenter.set(p.x, p.y);
    rippleStart = performance.now();
    if (starTapTimes.length >= 3) { starTapTimes = []; triggerShakeEgg(); }
    lastTapAt = 0;
    return;
  }
  if (onTree) {
    /* 彩蛋 2：连点挂饰（树身）5 次；连点途中不再反复开关音乐 */
    if (!ornTapTimes.length) ornMusicWasPlaying = MusicBox.playing;
    ornTapTimes = ornTapTimes.filter((t) => nowTap - t < 4200);
    ornTapTimes.push(nowTap);
    if (ornTapTimes.length >= 5) {
      ornTapTimes = [];
      if (ornMusicWasPlaying && !MusicBox.playing && APP_CONFIG.autoPlayMusic) MusicBox.resume();
      triggerOrnamentEgg();
      lastTapAt = 0;
    } else if (ornTapTimes.length < 3) {
      if (nowTap - lastTapAt < 360) {
        lastTapAt = 0;
        if (APP_CONFIG.autoPlayMusic) MusicBox.toggle(); // 双击暂停/继续音乐
      } else lastTapAt = nowTap;
    } else lastTapAt = 0;
    rippleCenter.set(p.x, p.y);
    rippleStart = performance.now();
    MusicBox.cue(1046.5, 0.12, 1.6);
  } else {
    /* 彩蛋 4：连点天空空白 6 次，星点连成首字星座 */
    skyTapTimes = skyTapTimes.filter((t) => nowTap - t < 8000);
    skyTapTimes.push(nowTap);
    if (skyTapTimes.length >= 6) {
      skyTapTimes = [];
      triggerConstellationEgg();
      lastTapAt = 0;
    } else if (skyTapTimes.length < 4) {
      if (nowTap - lastTapAt < 360) {
        lastTapAt = 0;
        if (APP_CONFIG.autoPlayMusic) MusicBox.toggle();
      } else lastTapAt = nowTap;
    } else lastTapAt = 0;
    const sky = pointerWorld(e, -1.5);
    sky.y = Math.max(3.2, Math.min(9.2, sky.y));
    if (!reducedMotion) launchFirework(sky, skyTapTimes.length >= 3 ? 0.44 : 0.58);
    MusicBox.cue(1568.0, 0.10, 1.4);
  }
});
__on(canvas, "pointercancel", () => {
  if (longTimer) { clearTimeout(longTimer); longTimer = null; }
  dragging = false;
  gatherTarget = 0;
  pressAt = 0;
});

/* ---------- 主循环 ---------- */
const clock = new THREE.Clock();
let elapsed = 0;
const timedMats = allMats.concat([spiralMat, spiralGlowMat]);
/* 帧率监测：2 秒一窗。低于 42fps 连续两窗（或低于 26fps 立即）降一档；
   高于 57fps 持续 15 秒、且距上次切换 20 秒以上、且不在成树叙事中，才升一档 */
let fpsWindowTime = 0, fpsWindowFrames = 0, slowWindows = 0, goodFpsTime = 0;
let pixelRatioApplied = pixelRatio;
let pageHidden = false, hiddenAt = 0;
function monitorQuality(rawDt) {
  if (forcedQuality !== null || rawDt <= 0) return;
  fpsWindowTime += Math.min(rawDt, 0.5); // 极端卡顿也计入，帧率才不会被漏算成流畅
  fpsWindowFrames++;
  if (fpsWindowTime < 2) return;
  measuredFps = fpsWindowFrames / fpsWindowTime;
  const now = performance.now();
  if (measuredFps < 42) {
    slowWindows++;
    goodFpsTime = 0;
    if ((slowWindows >= 2 || measuredFps < 26) && qualityLevel < 3 && now - lastQualityChangeAt > 4000) {
      setQualityLevel(qualityLevel + 1);
      slowWindows = 0;
    }
  } else {
    slowWindows = 0;
    if (measuredFps > 57) {
      goodFpsTime += fpsWindowTime;
      if (goodFpsTime >= 15 && qualityLevel > 0 && phase !== "forming" && now - lastQualityChangeAt > 20000) {
        setQualityLevel(qualityLevel - 1);
        goodFpsTime = 0;
      }
    } else {
      goodFpsTime = 0;
    }
  }
  fpsWindowTime = 0;
  fpsWindowFrames = 0;
}
/* 画质过渡平滑：密度与像素比都缓慢靠向目标档，降级不跳变、树形不塌 */
function smoothQuality(dt) {
  let densityMoved = false;
  ["tree", "ambient", "snow"].forEach(function (kind) {
    const diff = densityTarget[kind] - densityCurrent[kind];
    if (Math.abs(diff) > 0.0015) {
      const step = Math.max(-dt * 0.10, Math.min(dt * 0.10, diff));
      densityCurrent[kind] += step;
      densityMoved = true;
    }
  });
  if (densityMoved) applyDensity();
  const prDiff = pixelRatioTarget - pixelRatio;
  if (Math.abs(prDiff) > 0.004) {
    pixelRatio += Math.max(-dt * 0.22, Math.min(dt * 0.22, prDiff));
    if (Math.abs(pixelRatio - pixelRatioApplied) > 0.04 || Math.abs(pixelRatioTarget - pixelRatio) <= 0.004) {
      pixelRatioApplied = pixelRatio;
      resize(true);
    }
  }
}
/* 切后台：暂停渲染、音乐与叙事计时；回前台把所有时刻整体平移，平滑续上 */
__on(document, "visibilitychange", function () {
  if (document.hidden) {
    pageHidden = true;
    hiddenAt = performance.now();
    if (longTimer) { clearTimeout(longTimer); longTimer = null; }
    dragging = false;
    gatherTarget = 0;
    MusicBox.pauseForVisibility();
  } else {
    const shift = hiddenAt ? performance.now() - hiddenAt : 0;
    if (shift > 0) {
      formStartAt += shift;
      if (formedAt) formedAt += shift;
      if (nextFireworkAt) nextFireworkAt += shift;
      if (nextSweepAt) nextSweepAt += shift;
      pulseStart += shift;
      rippleStart += shift;
      clickRippleStart += shift;
      if (hintState === 1) hintShownAt += shift;
      if (meteor.nextAt) meteor.nextAt += shift;
      if (meteor.active) meteor.t0 += shift;
      lastQualityChangeAt += shift;
    }
    hiddenAt = 0;
    pageHidden = false;
    clock.getDelta(); // 丢弃后台积压的时间差
    fpsWindowTime = 0; fpsWindowFrames = 0; slowWindows = 0;
    MusicBox.resumeFromVisibility();
  }
});

/* 音乐律动落到画面：低频推光池/星尘环脉动与树身呼吸微缩放，中频亮度波
   扫挂饰与螺旋，高频点树顶星与雪尘闪点，龙卷转速随低频轻微起伏。
   幅度全部限幅克制；低动效时关缩放与转速、亮度减半。暂停时采样归零，
   律动平滑停下，不留残影跳变。 */
function applyMusicPulse(dt) {
  const p = MusicBox.sample(dt);
  const soft = reducedMotion ? 0.35 : 1;
  let bass = Math.min(0.66, Math.max(0, (p.bass - 0.04) / 0.95));
  let mid = Math.min(0.62, Math.max(0, (p.mid - 0.04) / 0.95));
  let high = Math.min(0.58, Math.max(0, (p.high - 0.04) / 0.95));
  /* 隐藏彩蛋的小高潮：律动幅度短暂抬一档再平滑回落，护眼限幅不变 */
  const eggBoost = eggState.boost * (reducedMotion ? 0.35 : 1);
  bass = Math.min(0.80, bass + eggBoost * 0.30);
  mid = Math.min(0.76, mid + eggBoost * 0.26);
  high = Math.min(0.72, high + eggBoost * 0.24);
  const waveY = (elapsed * 0.085) % 1.24 - 0.12; // 护眼轮：亮度波约 14.6 秒自下而上缓扫一遍
  // 低频：光池呼吸（uBreath 每帧由慢呼吸重设，这里叠加节拍）+ 星尘环 + 暖光晕
  groundMat.uniforms.uBreath.value *= 1 + bass * 0.085 * soft;
  ringMat.uniforms.uMusic.value = bass * 0.55 * soft;
  haloWarm.material.opacity *= 1 + bass * 0.16 * soft;
  haloCool.material.opacity *= 1 + mid * 0.09 * soft;
  // 中频：挂饰/螺旋/珠串亮度波，树身整体微亮
  ornamentMat.uniforms.uMusic.value = mid * 0.55 * soft;
  ornamentMat.uniforms.uMusicY.value = waveY;
  spiralMat.uniforms.uMusic.value = mid * 0.55 * soft;
  spiralMat.uniforms.uMusicY.value = waveY;
  spiralGlowMat.uniforms.uMusic.value = mid * 0.55 * soft;
  spiralGlowMat.uniforms.uMusicY.value = waveY;
  spiralBeadsMat.uniforms.uMusic.value = mid * 0.55 * soft;
  spiralBeadsMat.uniforms.uMusicY.value = waveY;
  treeMat.uniforms.uMusic.value = mid * 0.55 * soft;
  // 高频：树顶星闪烁（缩放/光晕每帧由时间线或定格重设，叠加不累积）+ 星芒雪尘
  const starK = 1 + high * 0.035 * soft;
  topStar.scale.x *= starK;
  topStar.scale.y *= starK;
  topStarHalo.material.opacity = Math.min(0.38, topStarHalo.material.opacity * (1 + high * 0.26 * soft));
  topStarHalo.scale.x *= 1 + high * 0.02 * soft;
  topStarHalo.scale.y *= 1 + high * 0.02 * soft;
  sparkleMat.uniforms.uMusic.value = high * 0.5 * soft;
  treeFlakeMat.uniforms.uMusic.value = high * 0.5 * soft;
  glitterMat.uniforms.uMusic.value = high * 0.5 * soft;
  snowMat.uniforms.uMusic.value = high * 0.5 * soft;
  snowDustMat.uniforms.uMusic.value = high * 0.5 * soft;
  // 树身呼吸微缩放：低频强时整树轻轻胀一口气，幅度千分之几，不晕
  const treeScale = reducedMotion ? 1
    : Math.min(1.0008, Math.max(0.9992, 1 + (bass - 0.31) * 0.0016)); /* 护眼轮：树身呼吸缩放 ±0.75%→±0.08%，基本去掉 */
  treeGroup.scale.setScalar(treeScale);
  // 龙卷转速：附加转角按低频积分，节拍强时转得略快、弱时略慢，不跳变
  if (!reducedMotion && phase === "forming" && phaseT < 5.6 && p.playing) {
    musicSpin += (bass - 0.31) * 0.16 * dt;
  }
  treeMat.uniforms.uSpin.value = musicSpin;
  tornadoSandMat.uniforms.uSpin.value = musicSpin;
  tornadoMistMat.uniforms.uSpin.value = musicSpin;
  window.__musicPulse = { // 验收采样：频段能量与画面参数同帧对照
    bass: p.bass, mid: p.mid, high: p.high, level: p.level, playing: p.playing,
    bassPulse: bass, midPulse: mid, highPulse: high,
    treeScale: treeGroup.scale.x, spin: musicSpin,
    poolBreath: groundMat.uniforms.uBreath.value,
    ringMusic: ringMat.uniforms.uMusic.value,
    ornMusic: ornamentMat.uniforms.uMusic.value,
    spiralMusic: spiralMat.uniforms.uMusic.value,
    starScale: topStar.scale.x, starHalo: topStarHalo.material.opacity,
    snowMusic: snowDustMat.uniforms.uMusic.value,
  };
}

let bootHidden = false;
function animate() {
  if (__disposed) return;
  __rafId = requestAnimationFrame(animate);
  if (!bootHidden) { bootHidden = true; document.getElementById("bootHint").hidden = true; }
  if (pageHidden) return; // 后台不渲染
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.25);
  elapsed += dt;
  monitorQuality(rawDt);
  smoothQuality(dt);
  const clickAge = (performance.now() - clickRippleStart) / 1000;
  ringMat.uniforms.uClick.value = clickAge < 1.7 ? clickAge : -1;

  timedMats.forEach((m) => { if (m && m.uniforms.uTime) m.uniforms.uTime.value = elapsed; });
  backdropMat.uniforms.uTime.value = elapsed;
  groundMat.uniforms.uTime.value = elapsed;
  mistMats.forEach(function (m) { m.uniforms.uTime.value = elapsed; });
  // 光池和树后光晕同一口呼吸，周期约 14 秒，幅度很小
  const breath = reducedMotion ? 1 : 0.94 + 0.06 * Math.sin(elapsed * 0.38);
  groundMat.uniforms.uBreath.value = breath;
  haloCool.material.opacity = (0.016 + 0.052 * sceneGlow) * breath;
  haloWarm.material.opacity = (0.012 + 0.034 * sceneGlow) * breath * (1 - 0.20 * textDimAmt);
  // 低画质柔化量随树粒子密度平滑变化（降档过渡中同步，不跳变）
  const qualitySoft = Math.min(1, Math.max(0, (1 - densityCurrent.tree) / 0.5));
  spiralMat.uniforms.uSoft.value = qualitySoft;
  spiralBeadsMat.uniforms.uReveal.value = spiralMat.uniforms.uReveal.value;
  spiralBeadsMat.uniforms.uTime.value = elapsed;
  spiralGlowMat.uniforms.uSoft.value = qualitySoft;
  ornamentMat.uniforms.uSoft.value = qualitySoft;

  if (phase === "intro") {
    applyOpeningIntro(INTRO_T !== null ? INTRO_T : elapsed);
  } else if (phase === "forming") {
    phaseT = (performance.now() - formStartAt) / 1000; // 按真实时钟，慢设备也不拖长
    applyTimeline(phaseT);
    if (phaseT >= FORM.total) finishFormed();
  } else if (phase === "preview") {
    applyTimeline(previewT); // 卖家定格验收：画面活着（闪烁/雪），叙事停在该阶段
  } else {
    camera.position.copy(CAM_B.pos);
    const formedAge = (performance.now() - formedAt) / 1000;
    if (!reducedMotion) {
      // 成型后呼吸式微推微移：漂移幅度用数秒化开接入，和叙事相机无缝衔接
      const driftIn = smooth(formedAge / 7.0);
      camera.position.x = Math.sin(elapsed * 0.075) * 0.13 * driftIn;
      camera.position.y = CAM_B.pos.y + Math.sin(elapsed * 0.10 + 1.3) * 0.05 * driftIn;
      camera.position.z = CAM_B.pos.z + Math.sin(elapsed * 0.058 + 0.6) * 0.24 * driftIn;
    }
    camera.lookAt(CAM_B.look);
    // 星的呼吸：约 11 秒一口，亮度与光晕一起缓涨缓落
    const starBreath = reducedMotion ? 0 : Math.sin(elapsed * 0.45);
    const starScale = (TV ? TV.starFormed : 0.92) * (1 + 0.012 * starBreath);
    topStar.scale.set(starScale, starScale, 1);
    topStar.material.opacity = 0.96 + 0.025 * starBreath;
    topStarHalo.material.opacity = (TV ? TV.haloOpacity : 0.12) + 0.016 * starBreath;
    const haloBreathScale = (TV ? TV.haloFormed : 1.85) * (1 + 0.03 * starBreath);
    topStarHalo.scale.set(haloBreathScale, haloBreathScale, 1);
    // 年份/爱心星座：停留片刻后用四秒多慢慢熄灭，不长期和树抢画面
    const dotsAlpha = reducedMotion ? 0.55
      : (formedAge < 2.4 ? 1 : Math.max(0, 1 - (formedAge - 2.4) / 5.6));
    yearMat.uniforms.uOn.value = dotsAlpha;
    if (heartMat) heartMat.uniforms.uOn.value = dotsAlpha;
    /* 静默第二幕：极光约 45 秒一口慢呼吸；每 18–24 秒一层彩灯光缓慢扫过树身；
       雪与星芒照常，烟花退到 26–42 秒一朵，不靠烟花续命 */
    // 定格极光保持浓郁可见：安静呼吸，但密度与色彩不掉下去
    const auroraBreath = reducedMotion ? 1.24 : 1.24 + 0.09 * Math.sin(elapsed * 0.14);
    rainMat.uniforms.uAge.value = (FORM.total - 11.50) + formedAge;
    backdropMat.uniforms.uAurora.value = auroraBreath;
    groundMat.uniforms.uAurora.value = auroraBreath;
    ridgeMats.forEach(function (m) { m.uniforms.uAurora.value = auroraBreath; });
    mistMats.forEach(function (m) { m.uniforms.uAurora.value = auroraBreath; });
    backdropMat.uniforms.uHorizon.value = 0.43;
    const nowFormed = performance.now();
    if (!reducedMotion && nextSweepAt && nowFormed > nextSweepAt && nowFormed - pulseStart > 4000) {
      pulseStart = nowFormed;
      pulseStrength = 0.42; // 自动层扫比手指脉冲弱得多，只是画面活着
      nextSweepAt = nowFormed + rand(18000, 24000);
    }
    /* 互动提示：祝福完成后浮现一次淡字，约 4.6 秒后自动消失 */
    if (hintState === 0 && formedAge > 1.4) {
      hintState = 1;
      hintShownAt = nowFormed;
      hintEl.classList.add("show");
    } else if (hintState === 1 && nowFormed - hintShownAt > 4600) {
      hintState = 2;
      hintEl.classList.remove("show");
    }
    if (!reducedMotion && performance.now() > nextFireworkAt) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const fx = side * Math.min(viewHalfW * rand(0.62, 0.86), viewHalfW - 0.5);
      launchFirework(new THREE.Vector3(fx, LOOK_Y + viewHalfH * rand(0.42, 0.78), rand(-2.5, -1.2)), rand(0.6, 0.85));
      nextFireworkAt = performance.now() + rand(26000, 42000); // 静默第二幕：烟花非常稀疏
    }
  }

  if (phase === "intro" && OPENING === "meteor" && INTRO_T === null) {
    trailHistory.unshift(comet.position.clone());
    if (trailHistory.length > 175) trailHistory.pop();
  } else if (phase === "forming" && comet.material.opacity > 0.03) {
    trailHistory.unshift(comet.position.clone());
    if (trailHistory.length > TRAIL_N) trailHistory.pop();
  } else if (phase !== "preview" && phase !== "intro" && trailHistory.length) {
    trailHistory.length = Math.max(0, trailHistory.length - 14); // 成型后拖尾迅速化开
  }
  for (let i = 0; i < TRAIL_N; i++) {
    // 沿历史轨迹插值取点：帧率低时拖尾仍连续成带
    const fi = trailHistory.length > 1 ? Math.pow(i / (TRAIL_N - 1), 1.65) * (trailHistory.length - 1) : 0;
    const i0 = Math.floor(fi), i1 = Math.min(trailHistory.length - 1, i0 + 1);
    const p = trailHistory.length
      ? trailHistory[i0].clone().lerp(trailHistory[i1], fi - i0)
      : comet.position;
    trailPos[i * 3] = p.x + rand(-0.012, 0.012);
    trailPos[i * 3 + 1] = p.y + rand(-0.012, 0.012);
    trailPos[i * 3 + 2] = p.z + rand(-0.012, 0.012);
    const fade = trailHistory.length
      ? Math.pow(1 - i / TRAIL_N, 1.35) * 0.95 : 0;
    trailCol[i * 3] = fade; trailCol[i * 3 + 1] = fade * 0.95; trailCol[i * 3 + 2] = fade * 0.84;
  }
  trailGeo.attributes.position.needsUpdate = true;
  trailGeo.attributes.color.needsUpdate = true;

  // 互动光波：上升脉冲 + 触点波纹 + 光尘聚拢（平滑跟随手指）
  const nowMs = performance.now();
  const pulseAge = Math.min(10, (nowMs - pulseStart) / 1000);
  const pulseY = -0.05 + (pulseAge / 1.5) * 1.25;
  const pulseAmp = pulseAge < 1.8 ? Math.sin(Math.min(1, pulseAge / 1.8) * Math.PI) * pulseStrength : 0;
  const rippleAge = Math.min(10, (nowMs - rippleStart) / 1000);
  const rippleR = rippleAge * 2.7;
  const rippleAmp = rippleAge < 2.0 ? Math.exp(-rippleAge * 1.7) * 0.95 : 0;
  [treeMat, ornamentMat].forEach(function (m) {
    m.uniforms.uPulseY.value = pulseY;
    m.uniforms.uPulseAmp.value = pulseAmp;
    m.uniforms.uTouch.value.copy(rippleCenter);
    m.uniforms.uTouchR.value = rippleR;
    m.uniforms.uTouchAmp.value = rippleAmp;
  });
  gatherAmt += (gatherTarget - gatherAmt) * Math.min(1, dt * 4.5); // 聚光跟随带阻尼，不黏手不跳
  dustMat.uniforms.uGather.value = gatherAmt;
  dustMat.uniforms.uTouch.value.copy(touchWorld);

  applyMusicPulse(dt);
  updateFireworks(dt);
  updateEggs(dt);
  updateMeteor(performance.now());
  renderer.render(scene, camera);
}

const STAGE_T = { tornado: 2.7, growing: 5.4, name: 9.0, climax: 14.15, peak: 14.15, formed: FORM.total, hint: FORM.total };
if (params.get("stage") === "quiet") {
  showFormedDirectly(); // 静默第二幕验收：极光呼吸 + 彩灯层扫，提示已结束
  hintState = 2;
  nextSweepAt = performance.now() + 5000;
  nextFireworkAt = performance.now() + 60000;
} else if (params.get("stage") === "intro") {
  phase = "intro"; // 开场验收：配合 &introT=秒 定格某一帧，不加则实时播放开场
} else if (params.get("stage") && STAGE_T[params.get("stage")] !== undefined) {
  previewT = STAGE_T[params.get("stage")];
  phase = "preview";
  if (previewT > 0) { introEl.classList.add("gone"); lightBtn.style.pointerEvents = "none"; }
  applyTimeline(previewT);
  // 峰值定格预览补上三发烟花（小→中→大错开年龄），卖家验收能看到完整峰值帧
  if ((params.get("stage") === "peak" || params.get("stage") === "climax") && !reducedMotion) {
    const fwX = Math.min(viewHalfW * 0.64, viewHalfW - 0.50);
    launchFirework(new THREE.Vector3(-fwX, LOOK_Y + viewHalfH * 0.48, -2.0), 0.72, 0);
    launchFirework(new THREE.Vector3(fwX, LOOK_Y + viewHalfH * 0.58, -2.2), 1.02, 1);
    launchFirework(new THREE.Vector3(-fwX * 0.92, LOOK_Y + viewHalfH * 0.68, -2.4), 1.34, 3);
    fireworks[0].age = 2.55; fireworks[1].age = 1.35; fireworks[2].age = 0.80; // 小发已成余烬雨、大发刚绽放拖尾最长
    updateFireworks(0);
  }
  // 定格预览也合成引星拖尾，与真实播放同一条轨迹
  if (previewT > 0.12) {
    for (let i = 0; i < TRAIL_N; i++) {
      trailHistory.push(cometStateAt(Math.max(0, previewT - i * 0.016)).pos);
    }
  }
  if (params.get("stage") === "hint") hintEl.classList.add("show");
} else if (reducedMotion || params.get("formed") === "1") {
  showFormedDirectly();
}
if (OPENING === "meteor" && phase === "intro") {
  const u0 = clamp01((INTRO_T !== null ? INTRO_T : 0) / 1.55);
  for (let i = 0; i < 175; i++) {
    trailHistory.push(meteorPosAt(u0 - i * 0.0023));
  }
}
animate();
/* 销毁：停帧、摘监听、停音乐、释放 GPU 资源；画布本身保留给下一款复用 */
return function __stopEngine() {
  if (__disposed) return;
  __disposed = true;
  cancelAnimationFrame(__rafId);
  __ac.abort();
  if (longTimer) { clearTimeout(longTimer); longTimer = null; }
  try { MusicBox.dispose(); } catch (e) { /* 音乐已停 */ }
  if (insetProbe) { insetProbe.remove(); insetProbe = null; }
  try {
    scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
      mats.forEach(function (m) {
        if (m.uniforms) for (const k in m.uniforms) {
          const v = m.uniforms[k] && m.uniforms[k].value;
          if (v && v.isTexture) v.dispose();
        }
        for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); }
        m.dispose();
      });
    });
  } catch (e) { /* 资源释放失败不挡切回目录 */ }
  try { renderer.dispose(); } catch (e) { /* 同上 */ }
};
};
/* 不自动启动：目录页不加载引擎；预览/买家页由主脚本在 Three+引擎+所选歌曲
   全部就绪后显式调用 __startEngine，导出单款同样显式调用。 */
