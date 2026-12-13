// ════════════════════════════════════════════════════════════════
// 지오메트리 계산 — 형태별 좌표/요소 생성 함수 + SHAPES 레지스트리
// (Standard=index.html은 currentShapeId가 항상 'soccer'로 고정되어
//  기존 동작과 100% 동일하게 유지된다. Advance=advance.html에서만
//  형태 선택으로 다른 shape id를 사용한다.)
// ════════════════════════════════════════════════════════════════

// ── 축구공 (절단 정이십면체) ──────────────────────────────────
const PHI = (1 + Math.sqrt(5)) / 2;

function soccerVerts(radius, cx, cy, cz) {
  const raw = [];
  for (const s1 of [1,-1]) for (const s2 of [1,-1]) {
    raw.push([0,s1,s2*3*PHI],[s1,s2*3*PHI,0],[s2*3*PHI,0,s1]);
  }
  for (const s1 of [1,-1]) for (const s2 of [1,-1]) for (const s3 of [1,-1]) {
    raw.push([s1,s2*(2+PHI),s3*2*PHI],[s2*(2+PHI),s3*2*PHI,s1],[s3*2*PHI,s1,s2*(2+PHI)]);
    raw.push([s1*2,s2*(1+2*PHI),s3*PHI],[s2*(1+2*PHI),s3*PHI,s1*2],[s3*PHI,s1*2,s2*(1+2*PHI)]);
  }
  return raw.map(v => {
    const len = Math.sqrt(v[0]**2+v[1]**2+v[2]**2);
    return [v[0]/len*radius+cx, v[1]/len*radius+cy, v[2]/len*radius+cz];
  });
}

function dist3(a,b){ return Math.sqrt((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2); }

function soccerEdges(verts, tol=0.05) {
  const n = verts.length; let minD = Infinity;
  for (let i=0;i<n;i++) for (let j=i+1;j<n;j++) { const d=dist3(verts[i],verts[j]); if(d<minD)minD=d; }
  const edges=[];
  for (let i=0;i<n;i++) for (let j=i+1;j<n;j++) if(dist3(verts[i],verts[j])<minD*(1+tol)) edges.push([i,j]);
  return edges;
}

// ── 거더교 (선형 보 — 교각 + 데크) ────────────────────────────
// numSpans개 경간, 각 경간 길이 spanLength(mm), 교각 높이 pierHeight(mm)
function girderVerts(spanLength, numSpans, pierHeight) {
  const verts = [];
  const numPiers = numSpans + 1;
  for (let i = 0; i < numPiers; i++) {
    const x = i * spanLength;
    verts.push([x, 0, 0]);           // 교각 하단
    verts.push([x, 0, pierHeight]);  // 교각 상단 = 데크 절점
  }
  return verts;
}
function girderEdges(numSpans) {
  const edges = [];
  const numPiers = numSpans + 1;
  for (let i = 0; i < numPiers; i++) {
    const base = i * 2, top = i * 2 + 1;
    edges.push([base, top]);
    if (i < numPiers - 1) edges.push([top, top + 2]);
  }
  return edges;
}

// ── 가로등 (기둥 + 캔틸레버 암) ────────────────────────────────
function poleArmVerts(poleHeight, armLength, armHeight) {
  return [
    [0, 0, 0],
    [0, 0, armHeight],
    [0, 0, poleHeight],
    [armLength, 0, armHeight],
  ];
}
function poleArmEdges() {
  return [[0, 1], [1, 2], [1, 3]];
}

// ── 인도교 (보행자 트러스교 — 상/하현재 + 수직재 + 사재) ──────────
function pedbridgeVerts(spanLength, numSpans, deckHeight) {
  const panelsPerSpan = 2;
  const totalPanels = numSpans * panelsPerSpan;
  const panelLen = spanLength / panelsPerSpan;
  const verts = [];
  for (let i = 0; i <= totalPanels; i++) verts.push([i * panelLen, 0, 0]);            // 하현재
  for (let i = 0; i <= totalPanels; i++) verts.push([i * panelLen, 0, deckHeight]);   // 상현재
  return verts;
}
function pedbridgeEdges(numSpans) {
  const panelsPerSpan = 2;
  const totalPanels = numSpans * panelsPerSpan;
  const n = totalPanels + 1;
  const edges = [];
  for (let i = 0; i < totalPanels; i++) edges.push([i, i + 1]);         // 하현재
  for (let i = 0; i < totalPanels; i++) edges.push([n + i, n + i + 1]); // 상현재
  for (let i = 0; i < n; i++) edges.push([i, n + i]);                   // 수직재
  for (let i = 0; i < totalPanels; i++) {                               // 사재 (교대)
    if (i % 2 === 0) edges.push([i, n + i + 1]);
    else edges.push([i + 1, n + i]);
  }
  return edges;
}

// ── 광고판 (기둥 2개 + 상단 패널 프레임) ──────────────────────────
function billboardVerts(postHeight, postSpacing, panelHeight) {
  return [
    [0, 0, 0],
    [postSpacing, 0, 0],
    [0, 0, postHeight],
    [postSpacing, 0, postHeight],
    [0, 0, postHeight + panelHeight],
    [postSpacing, 0, postHeight + panelHeight],
  ];
}
function billboardEdges() {
  return [[0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]];
}

// ── 계단 (단 수만큼 반복되는 지그재그 스트링거) ────────────────────
function stairsVerts(stepCount, stepWidth, stepHeight) {
  const verts = [];
  let x = 0, z = 0;
  verts.push([x, 0, z]);
  for (let i = 0; i < stepCount; i++) {
    z += stepHeight;
    verts.push([x, 0, z]);
    x += stepWidth;
    verts.push([x, 0, z]);
  }
  return verts;
}
function stairsEdges(stepCount) {
  const edges = [];
  const n = stepCount * 2 + 1;
  for (let i = 0; i < n - 1; i++) edges.push([i, i + 1]);
  return edges;
}

// ── 태양광 패널 (경사 프레임 — 전면/후면 지지대 높이 차로 기울기 형성) ──
function solarVerts(frontHeight, backHeight, panelWidth, panelDepth) {
  return [
    [0, 0, frontHeight],              // 0 패널 전면-좌
    [panelWidth, 0, frontHeight],     // 1 패널 전면-우
    [0, panelDepth, backHeight],      // 2 패널 후면-좌
    [panelWidth, panelDepth, backHeight], // 3 패널 후면-우
    [0, 0, 0],                        // 4 전면-좌 기초
    [panelWidth, 0, 0],               // 5 전면-우 기초
    [0, panelDepth, 0],               // 6 후면-좌 기초
    [panelWidth, panelDepth, 0],      // 7 후면-우 기초
  ];
}
function solarEdges() {
  return [[0,1],[1,3],[3,2],[2,0], [0,4],[1,5],[2,6],[3,7]];
}

// ── 풍력발전기 (타워 + 허브 + 블레이드 3개) ─────────────────────
function windturbineVerts(towerHeight, bladeLength) {
  const hub = [0, 0, towerHeight];
  const verts = [[0, 0, 0], hub];
  for (let k = 0; k < 3; k++) {
    const theta = Math.PI / 2 + k * (2 * Math.PI / 3);
    verts.push([hub[0], hub[1] + bladeLength * Math.cos(theta), hub[2] + bladeLength * Math.sin(theta)]);
  }
  return verts;
}
function windturbineEdges() {
  return [[0, 1], [1, 2], [1, 3], [1, 4]];
}

// ── SHAPES 레지스트리 ──────────────────────────────────────────
// paramsSchema의 id는 실제 <input id="..."> 와 매칭된다 (고정 폼이든 동적 생성 폼이든).
const SHAPES = {
  soccer: {
    icon:'⚽', nameKey:'shapeSoccerName', descKey:'shapeSoccerDesc',
    metricKey:'metricRadius', aspectMode:'data',
    paramsSchema:[
      { id:'radius', labelKey:'lblRadius', default:5000, step:100 },
      { id:'cx', labelKey:'lblCx', default:0, step:100 },
      { id:'cy', labelKey:'lblCy', default:0, step:100 },
      { id:'cz', labelKey:'lblCz', default:0, step:100 },
    ],
    verts(p){ return soccerVerts(+p.radius, +p.cx, +p.cy, +p.cz); },
    edges(verts){ return soccerEdges(verts); },
    tolBasis(p){ return +p.radius; },
    metricValue(p){ return (+p.radius || 0).toLocaleString(); },
  },
  girder: {
    icon:'🌉', nameKey:'shapeGirderName', descKey:'shapeGirderDesc',
    metricKey:'metricSpan', aspectMode:'auto',
    paramsSchema:[
      { id:'spanLength', labelKey:'lblSpanLength', default:20000, step:1000 },
      { id:'numSpans', labelKey:'lblNumSpans', default:4, step:1, min:1, max:50 },
      { id:'pierHeight', labelKey:'lblPierHeight', default:6000, step:500 },
    ],
    verts(p){ return girderVerts(+p.spanLength, +p.numSpans, +p.pierHeight); },
    edges(verts,p){ return girderEdges(+p.numSpans); },
    tolBasis(p){ return +p.pierHeight; },
    metricValue(p){ return ((+p.spanLength||0) * (+p.numSpans||0)).toLocaleString(); },
  },
  streetlight: {
    icon:'💡', nameKey:'shapeStreetlightName', descKey:'shapeStreetlightDesc',
    metricKey:'metricHeight', aspectMode:'auto',
    paramsSchema:[
      { id:'poleHeight', labelKey:'lblPoleHeight', default:8000, step:500 },
      { id:'armLength', labelKey:'lblArmLength', default:3000, step:100 },
      { id:'armHeight', labelKey:'lblArmHeight', default:7000, step:500 },
    ],
    verts(p){ return poleArmVerts(+p.poleHeight, +p.armLength, +p.armHeight); },
    edges(){ return poleArmEdges(); },
    tolBasis(p){ return +p.poleHeight; },
    metricValue(p){ return (+p.poleHeight || 0).toLocaleString(); },
  },
  pedbridge: {
    icon:'🚶🌉', nameKey:'shapePedbridgeName', descKey:'shapePedbridgeDesc',
    metricKey:'metricSpan', aspectMode:'auto',
    paramsSchema:[
      { id:'spanLength', labelKey:'lblSpanLength', default:8000, step:500 },
      { id:'numSpans', labelKey:'lblNumSpans', default:2, step:1, min:1, max:50 },
      { id:'deckHeight', labelKey:'lblDeckHeight', default:1500, step:100 },
    ],
    verts(p){ return pedbridgeVerts(+p.spanLength, +p.numSpans, +p.deckHeight); },
    edges(verts,p){ return pedbridgeEdges(+p.numSpans); },
    tolBasis(p){ return +p.deckHeight; },
    metricValue(p){ return ((+p.spanLength||0) * (+p.numSpans||0)).toLocaleString(); },
  },
  billboard: {
    icon:'🪧', nameKey:'shapeBillboardName', descKey:'shapeBillboardDesc',
    metricKey:'metricTotalHeight', aspectMode:'auto',
    paramsSchema:[
      { id:'postHeight', labelKey:'lblPostHeight', default:6000, step:500 },
      { id:'postSpacing', labelKey:'lblPostSpacing', default:4000, step:500 },
      { id:'panelHeight', labelKey:'lblPanelHeight', default:3000, step:500 },
    ],
    verts(p){ return billboardVerts(+p.postHeight, +p.postSpacing, +p.panelHeight); },
    edges(){ return billboardEdges(); },
    tolBasis(p){ return +p.postHeight; },
    metricValue(p){ return ((+p.postHeight||0) + (+p.panelHeight||0)).toLocaleString(); },
  },
  stairs: {
    icon:'🪜', nameKey:'shapeStairsName', descKey:'shapeStairsDesc',
    metricKey:'metricTotalHeight', aspectMode:'auto',
    paramsSchema:[
      { id:'stepCount', labelKey:'lblStepCount', default:10, step:1, min:1, max:100 },
      { id:'stepWidth', labelKey:'lblStepWidth', default:300, step:50 },
      { id:'stepHeight', labelKey:'lblStepHeight', default:180, step:10 },
    ],
    verts(p){ return stairsVerts(+p.stepCount, +p.stepWidth, +p.stepHeight); },
    edges(verts,p){ return stairsEdges(+p.stepCount); },
    tolBasis(p){ return +p.stepHeight; },
    metricValue(p){ return ((+p.stepCount||0) * (+p.stepHeight||0)).toLocaleString(); },
  },
  windturbine: {
    icon:'🌬️', nameKey:'shapeWindturbineName', descKey:'shapeWindturbineDesc',
    metricKey:'metricTotalHeight', aspectMode:'auto',
    paramsSchema:[
      { id:'towerHeight', labelKey:'lblTowerHeight', default:15000, step:1000 },
      { id:'bladeLength', labelKey:'lblBladeLength', default:6000, step:500 },
    ],
    verts(p){ return windturbineVerts(+p.towerHeight, +p.bladeLength); },
    edges(){ return windturbineEdges(); },
    tolBasis(p){ return +p.towerHeight; },
    metricValue(p){ return (+p.towerHeight || 0).toLocaleString(); },
  },
  solar: {
    icon:'☀️', nameKey:'shapeSolarName', descKey:'shapeSolarDesc',
    metricKey:'metricTotalHeight', aspectMode:'auto',
    paramsSchema:[
      { id:'frontHeight', labelKey:'lblFrontHeight', default:500, step:100 },
      { id:'backHeight', labelKey:'lblBackHeight', default:1800, step:100 },
      { id:'panelWidth', labelKey:'lblPanelWidth', default:3000, step:100 },
      { id:'panelDepth', labelKey:'lblPanelDepth', default:2000, step:100 },
    ],
    verts(p){ return solarVerts(+p.frontHeight, +p.backHeight, +p.panelWidth, +p.panelDepth); },
    edges(){ return solarEdges(); },
    tolBasis(p){ return +p.frontHeight; },
    metricValue(p){ return (+p.backHeight || 0).toLocaleString(); },
  },
};
