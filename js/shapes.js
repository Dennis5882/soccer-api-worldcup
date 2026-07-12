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
      { id:'numSpans', labelKey:'lblNumSpans', default:4, step:1 },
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
};
