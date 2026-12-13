const { resolveBase, setCors, midasFetch } = require('./_midas');

// ── Geometry ────────────────────────────────────────────────────
// (Standard=soccer가 기본값이라 params.shape 미지정 시 기존과 100% 동일하게 동작)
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
    const len = Math.sqrt(v[0]**2 + v[1]**2 + v[2]**2);
    return [v[0]/len*radius+cx, v[1]/len*radius+cy, v[2]/len*radius+cz];
  });
}

function dist3(a, b) {
  return Math.sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2);
}

function soccerEdges(verts, tol=0.05) {
  const n = verts.length;
  let minD = Infinity;
  for (let i=0; i<n; i++) for (let j=i+1; j<n; j++) {
    const d = dist3(verts[i], verts[j]);
    if (d < minD) minD = d;
  }
  const edges = [];
  for (let i=0; i<n; i++) for (let j=i+1; j<n; j++) {
    if (dist3(verts[i], verts[j]) < minD*(1+tol)) edges.push([i,j]);
  }
  return edges;
}

// 거더교 (선형 보 — 교각 + 데크). numSpans개 경간, mm 단위.
function girderVerts(spanLength, numSpans, pierHeight) {
  const verts = [];
  const numPiers = numSpans + 1;
  for (let i = 0; i < numPiers; i++) {
    const x = i * spanLength;
    verts.push([x, 0, 0]);
    verts.push([x, 0, pierHeight]);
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

// 가로등 (기둥 + 캔틸레버 암). mm 단위.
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

// 인도교 (보행자 트러스교 — 상/하현재 + 수직재 + 사재). mm 단위.
function pedbridgeVerts(spanLength, numSpans, deckHeight) {
  const panelsPerSpan = 2;
  const totalPanels = numSpans * panelsPerSpan;
  const panelLen = spanLength / panelsPerSpan;
  const verts = [];
  for (let i = 0; i <= totalPanels; i++) verts.push([i * panelLen, 0, 0]);
  for (let i = 0; i <= totalPanels; i++) verts.push([i * panelLen, 0, deckHeight]);
  return verts;
}
function pedbridgeEdges(numSpans) {
  const panelsPerSpan = 2;
  const totalPanels = numSpans * panelsPerSpan;
  const n = totalPanels + 1;
  const edges = [];
  for (let i = 0; i < totalPanels; i++) edges.push([i, i + 1]);
  for (let i = 0; i < totalPanels; i++) edges.push([n + i, n + i + 1]);
  for (let i = 0; i < n; i++) edges.push([i, n + i]);
  for (let i = 0; i < totalPanels; i++) {
    if (i % 2 === 0) edges.push([i, n + i + 1]);
    else edges.push([i + 1, n + i]);
  }
  return edges;
}

// 광고판 (기둥 2개 + 상단 패널 프레임). mm 단위.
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

// 계단 (단 수만큼 반복되는 지그재그 스트링거). mm 단위.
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

// 태양광 패널 (경사 프레임 — 전면/후면 지지대 높이 차로 기울기 형성). mm 단위.
function solarVerts(frontHeight, backHeight, panelWidth, panelDepth) {
  return [
    [0, 0, frontHeight],
    [panelWidth, 0, frontHeight],
    [0, panelDepth, backHeight],
    [panelWidth, panelDepth, backHeight],
    [0, 0, 0],
    [panelWidth, 0, 0],
    [0, panelDepth, 0],
    [panelWidth, panelDepth, 0],
  ];
}
function solarEdges() {
  return [[0,1],[1,3],[3,2],[2,0], [0,4],[1,5],[2,6],[3,7]];
}

// 풍력발전기 (타워 + 허브 + 블레이드 3개). mm 단위.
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

// shape id -> { build(params) => {verts,edges}, tolBasis(params) }
// tolBasis = "최하단 절점" 판정에 쓰는 z-오차 허용 범위의 기준값 (형태별로 의미가 다름)
const SHAPE_GENERATORS = {
  soccer: {
    build(p) {
      const verts = soccerVerts(+p.radius, +p.cx, +p.cy, +p.cz);
      return { verts, edges: soccerEdges(verts) };
    },
    tolBasis(p) { return +p.radius; },
  },
  girder: {
    build(p) {
      const verts = girderVerts(+p.spanLength, +p.numSpans, +p.pierHeight);
      return { verts, edges: girderEdges(+p.numSpans) };
    },
    tolBasis(p) { return +p.pierHeight; },
  },
  streetlight: {
    build(p) {
      const verts = poleArmVerts(+p.poleHeight, +p.armLength, +p.armHeight);
      return { verts, edges: poleArmEdges() };
    },
    tolBasis(p) { return +p.poleHeight; },
  },
  pedbridge: {
    build(p) {
      const verts = pedbridgeVerts(+p.spanLength, +p.numSpans, +p.deckHeight);
      return { verts, edges: pedbridgeEdges(+p.numSpans) };
    },
    tolBasis(p) { return +p.deckHeight; },
  },
  billboard: {
    build(p) {
      const verts = billboardVerts(+p.postHeight, +p.postSpacing, +p.panelHeight);
      return { verts, edges: billboardEdges() };
    },
    tolBasis(p) { return +p.postHeight; },
  },
  stairs: {
    build(p) {
      const verts = stairsVerts(+p.stepCount, +p.stepWidth, +p.stepHeight);
      return { verts, edges: stairsEdges(+p.stepCount) };
    },
    tolBasis(p) { return +p.stepHeight; },
  },
  windturbine: {
    build(p) {
      const verts = windturbineVerts(+p.towerHeight, +p.bladeLength);
      return { verts, edges: windturbineEdges() };
    },
    tolBasis(p) { return +p.towerHeight; },
  },
  solar: {
    build(p) {
      const verts = solarVerts(+p.frontHeight, +p.backHeight, +p.panelWidth, +p.panelDepth);
      return { verts, edges: solarEdges() };
    },
    tolBasis(p) { return +p.frontHeight; },
  },
};

function bottomNodeIndices(verts, toleranceBasis, tol=0.05) {
  const minZ  = Math.min(...verts.map(v => v[2]));
  const range = toleranceBasis * tol;
  return verts.map((v,i) => v[2] <= minZ+range ? i : -1).filter(i => i >= 0);
}

// ── MIDAS API helper ────────────────────────────────────────────
// ep 앞에 '/'가 있으면 절대경로(예: /doc/new), 없으면 db 테이블(/db/<ep>)
const midas = (base, key, method, ep, body) =>
  midasFetch(base, key, method, ep.startsWith('/') ? ep : `/db/${ep}`, body);

// ── Input limits ────────────────────────────────────────────────
// 개수형 파라미터 상한 — 큰 값이 오면 함수 메모리 폭주 + MIDAS로 대량 노드 전송이 되므로 차단.
// (js/shapes.js paramsSchema의 min/max와 같은 값 유지)
const COUNT_LIMITS = { numSpans: 50, stepCount: 100 };
const MAX_NODES = 2000;

function validateShapeParams(p) {
  for (const [k, max] of Object.entries(COUNT_LIMITS)) {
    if (!(k in p)) continue;
    const n = Number(p[k]);
    if (!Number.isInteger(n) || n < 1 || n > max) return `${k} must be an integer between 1 and ${max} (got ${p[k]})`;
  }
  return null;
}

function validateGeometry(verts) {
  if (verts.length > MAX_NODES) return `Too many nodes (${verts.length} > ${MAX_NODES})`;
  if (verts.some(v => v.some(c => !Number.isFinite(c)))) return 'Invalid geometry parameters (non-numeric value)';
  return null;
}

function fail(res, status, msg) {
  return res.status(status).json({ ok: false, error: msg, logs: [{ msg: `Error: ${msg}`, type: 'err' }] });
}

// ── Handler ─────────────────────────────────────────────────────
module.exports = async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST')   return res.status(405).end();

  const { product, apiKey, params, baseUrl } = req.body || {};
  if (!apiKey || !params) return fail(res, 400, 'Missing fields');
  const { base, error } = resolveBase(product, baseUrl);
  if (!base) return fail(res, 400, error);

  const logs = [];
  const log  = (msg, type='ok') => logs.push({ msg, type });

  try {
    const {
      shape = 'soccer',
      matName, elast, poisn, den,
      sectName, sectH, sectB,
      clearModel, nodeMode, manualNodes, constraint,
      loadCases = []
    } = params;

    const shapeGen = SHAPE_GENERATORS[shape];
    if (!shapeGen) return fail(res, 400, `Unknown shape: ${shape}`);
    const paramErr = validateShapeParams(params);
    if (paramErr) return fail(res, 400, paramErr);
    const { verts, edges } = shapeGen.build(params);
    const geomErr = validateGeometry(verts);
    if (geomErr) return fail(res, 400, geomErr);
    const tolBasis = shapeGen.tolBasis(params);

    // Clear existing model
    // 항목별 DELETE(8회) 대신 doc/new 1회로 문서 전체를 초기화.
    // → 각 DELETE가 유발하던 Gen NX 알림음("띵동")·"참조 중 삭제" 경고 제거.
    //   단 doc/new는 단위를 리셋하므로 직후 단위(N, MM)를 재설정. (story 사례 참고)
    if (clearModel) {
      await midas(base, apiKey, 'POST', '/doc/new', {});
      await midas(base, apiKey, 'PUT', 'unit', {
        Assign: { 1: { FORCE:'N', DIST:'MM', HEAT:'KJ', TEMPER:'C' } }
      });
      log('Existing data cleared');
    }

    // Material
    const mr = await midas(base, apiKey, 'PUT', 'matl', {
      Assign: { 1: { TYPE:'STEEL', NAME:matName, DAMP_RAT:0.05,
        PARAM:[{ P_TYPE:2, ELAST:+elast, POISN:+poisn, THERMAL:1.2e-5, DEN:+den, MASS:0 }] } }
    });
    mr?.error
      ? log(`Material failed: ${mr.error.message}`, 'err')
      : log(`Material: ${matName}`);

    // Section
    const sr = await midas(base, apiKey, 'PUT', 'sect', {
      Assign: { 1: { SECTTYPE:'DBUSER', SECT_NAME:sectName,
        SECT_BEFORE:{ SHAPE:'SB', DATATYPE:2,
          SECT_I:{ vSIZE:[+sectH,+sectB,0,0,0,0,0] },
          USE_SHEAR_DEFORM:true, USE_WARPING_EFFECT:false } } }
    });
    sr?.error
      ? log(`Section failed: ${sr.error.message}`, 'err')
      : log(`Section: ${sectName} (${sectH}x${sectB} mm)`);

    // Nodes
    const na = {};
    verts.forEach((pt, i) => na[i+1] = { X:+pt[0].toFixed(4), Y:+pt[1].toFixed(4), Z:+pt[2].toFixed(4) });
    const nr = await midas(base, apiKey, 'PUT', 'node', { Assign: na });
    nr?.error
      ? log(`Node creation failed: ${nr.error.message}`, 'err')
      : log(`Created ${verts.length} nodes`);

    // Elements
    const ea = {};
    edges.forEach(([i,j], idx) => ea[idx+1] = { TYPE:'BEAM', MATL:1, SECT:1, NODE:[i+1,j+1], ANGLE:0, STYPE:0 });
    const er = await midas(base, apiKey, 'PUT', 'elem', { Assign: ea });
    er?.error
      ? log(`Element creation failed: ${er.error.message}`, 'err')
      : log(`Created ${edges.length} beam elements`);

    // Boundary conditions
    const supIdx = nodeMode === 'auto'
      ? bottomNodeIndices(verts, tolBasis)
      : (manualNodes || '').split(',').map(s => parseInt(s.trim())-1).filter(i => i >= 0 && i < verts.length);

    if (supIdx.length > 0) {
      const ca = {};
      supIdx.forEach((i, k) => ca[i+1] = { ITEMS:[{ ID:k+1, CONSTRAINT:constraint, GROUP_NAME:'' }] });
      const cr = await midas(base, apiKey, 'PUT', 'cons', { Assign: ca });
      cr?.error
        ? log(`Boundary condition failed: ${cr.error.message}`, 'err')
        : log(`Boundary conditions: ${supIdx.length} nodes`);
    } else {
      log('Boundary conditions: none', 'info');
    }

    // Load cases
    let lcIdx = 1;
    for (const lc of loadCases) {
      await midas(base, apiKey, 'PUT', 'stld', {
        Assign: { [lcIdx]: { NO:lcIdx, NAME:lc.name, TYPE:lc.type, DESC:'' } }
      });
      log(`Load case: [${lc.type}] ${lc.name}`);

      if (lc.isSW) {
        const fv = lc.swDir==='X' ? [lc.swVal,0,0] : lc.swDir==='Y' ? [0,lc.swVal,0] : [0,0,lc.swVal];
        const wr = await midas(base, apiKey, 'PUT', 'BODF', {
          Assign: { [lcIdx]: { LCNAME:lc.name, GROUP_NAME:'', FV:fv } }
        });
        wr?.error
          ? log(`Self-weight failed: ${wr.error.message}`, 'err')
          : log(`  Self-weight (${lc.swDir} x ${lc.swVal})`);
      } else {
        let nlNodes;
        if      (lc.nlMode === 'all')    nlNodes = verts.map((_,i) => i);
        else if (lc.nlMode === 'bottom') nlNodes = bottomNodeIndices(verts, tolBasis);
        else    nlNodes = (lc.nlNodes||'').split(',').map(s => parseInt(s.trim())-1).filter(i => i >= 0 && i < verts.length);

        if (nlNodes.length > 0) {
          const nlA = {};
          nlNodes.forEach((ni,k) => nlA[ni+1] = {
            ITEMS:[{ ID:k+1, LCNAME:lc.name, GROUP_NAME:'',
              FX:lc.nlFx, FY:lc.nlFy, FZ:lc.nlFz, MX:lc.nlMx, MY:lc.nlMy, MZ:lc.nlMz }]
          });
          const nlr = await midas(base, apiKey, 'PUT', 'CNLD', { Assign: nlA });
          nlr?.error
            ? log(`Nodal load failed: ${nlr.error.message}`, 'err')
            : log(`  Nodal loads: ${nlNodes.length} nodes (Fz=${lc.nlFz} N)`);
        } else {
          log('  Nodal loads: no target nodes', 'info');
        }
      }
      lcIdx++;
    }

    await midas(base, apiKey, 'POST', '/view/ANGLE', { Argument: { HORIZONTAL: 30, VERTICAL: 15 } });
    log('View set to ISO (H=30, V=15)');

    const productName = product === 'gen' ? 'Gen NX' : 'Civil NX';
    log(`${productName} model generated!`);
    return res.json({ ok: true, logs });

  } catch (e) {
    log(`Error: ${e.message}`, 'err');
    return res.json({ ok: false, error: e.message, logs });
  }
};
