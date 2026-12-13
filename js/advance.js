// ════════════════════════════════════════════════════════════════
// Advance 전용 로직 — 형태 선택(STEP 3) + 동적 파라미터 폼(STEP 4).
// 나머지 단계(제품선택/API연결/경계조건/하중/3D미리보기/모델생성/해석)는
// js/app.js를 그대로 공유한다 (SHAPES 레지스트리 덕분에 shape-agnostic).
// ════════════════════════════════════════════════════════════════
let selectedShape = null;

// Advance에 노출할 형태 목록
const ADVANCE_SHAPE_IDS = ['soccer', 'girder', 'streetlight', 'pedbridge', 'billboard', 'stairs', 'windturbine', 'solar'];

function renderShapeGrid() {
  const grid = document.getElementById('shapeGrid');
  grid.style.gridTemplateColumns = `repeat(${Math.min(ADVANCE_SHAPE_IDS.length, 3)}, 1fr)`;
  grid.innerHTML = ADVANCE_SHAPE_IDS.map(id => {
    const s = SHAPES[id];
    return `
      <div class="prod-card" id="shapeCard-${id}" onclick="selectShape('${id}')">
        <div class="prod-check">✓</div>
        <div style="font-size:64px;margin-bottom:14px">${s.icon}</div>
        <div class="prod-name" data-i18n="${s.nameKey}"></div>
        <div class="prod-desc" data-i18n="${s.descKey}"></div>
      </div>`;
  }).join('');
  // 방금 생성한 요소들의 data-i18n을 즉시 채움 (setLang이 다음에 불릴 때까지 기다릴 필요 없음)
  grid.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
}

function selectShape(id) {
  selectedShape = id;
  document.querySelectorAll('#shapeGrid .prod-card').forEach(c => c.classList.remove('selected'));
  document.getElementById(`shapeCard-${id}`).classList.add('selected');
  document.getElementById('shapeAlert').classList.add('hidden');
}

function confirmShape() {
  if (!selectedShape) { showAlert('shapeAlert', 'error', t('selectShapeFirst')); return; }
  currentShapeId = selectedShape; // app.js 전역 변수 갱신 — 이후 모든 단계가 이 shape로 동작
  renderGeomParamsForm();
  goTo(4);
}

function renderGeomParamsForm() {
  const shape = SHAPES[currentShapeId];
  const lbl = document.getElementById('dynGeomLabel');
  if (lbl) lbl.textContent = `${shape.icon} ${t(shape.nameKey)}`;
  const wrap = document.getElementById('dynGeomParams');
  if (!wrap) return;
  wrap.innerHTML = shape.paramsSchema.map(f => `
    <div class="form-group">
      <label>${t(f.labelKey)}</label>
      <input id="${f.id}" type="number" value="${f.default}" step="${f.step || 1}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}>
    </div>`).join('');
}

renderShapeGrid();

// ════════════════════════════════════════════════════════════════
// 실시간 3D 미리보기 — 파라미터/경계조건/하중(STEP 4~6) 동안 우측에
// 계속 떠 있으면서, 값을 바꾸는 즉시 지오메트리를 다시 그린다.
// ════════════════════════════════════════════════════════════════
const LIVE_PREVIEW_STEPS = [4, 5, 6];
let livePreviewTimer = null;

function scheduleLivePreview() {
  clearTimeout(livePreviewTimer);
  livePreviewTimer = setTimeout(renderLivePreview, 150);
}

function renderLivePreview() {
  const panel = document.getElementById('livePreviewPanel');
  if (!panel || panel.classList.contains('hidden')) return;
  renderPlot('livePlot');
}

function updateLivePreviewVisibility(step) {
  const panel = document.getElementById('livePreviewPanel');
  const container = document.getElementById('advanceThreeCol');
  if (!panel || !container) return;
  const show = LIVE_PREVIEW_STEPS.includes(step);
  panel.classList.toggle('hidden', !show);
  container.classList.toggle('with-live-preview', show);
  container.classList.toggle('two-col', !show);
  if (show) renderLivePreview();
}

// app.js의 goTo()는 Standard/Advance 공용이라 직접 손대지 않고, 여기서 감싸서
// "단계 이동 시 실시간 미리보기 패널 표시 여부"만 Advance에 추가한다.
const _advanceGoTo = goTo;
goTo = function(step) {
  _advanceGoTo(step);
  updateLivePreviewVisibility(step);
};

// STEP 4(파라미터)/5(경계조건)/6(하중) 영역 안에서의 입력·클릭을 모두 감지해
// 디바운스 후 실시간 미리보기를 다시 그린다 (동적 파라미터 폼, 지지조건 탭,
// DOF 체크박스, 하중 케이스 추가/삭제/탭 전환 등 전부 포함).
document.addEventListener('input', e => {
  if (e.target.closest('#page4, #page5, #page6')) scheduleLivePreview();
});
document.addEventListener('click', e => {
  if (e.target.closest('#page4, #page5, #page6')) scheduleLivePreview();
});

// ════════════════════════════════════════════════════════════════
// API 사용 점수 (재미 요소) — 실제 API 호출 결과를 가로채서 집계한다.
// 모델 생성: 서버가 돌려준 성공/진행 로그 한 줄당 +10점 (호출 1건 ≈ 로그 1줄, 실패 로그는 제외).
// 해석 실행: 성공 시 1회 실행 자체로 +100점.
// ════════════════════════════════════════════════════════════════
let apiScore = 0;

function addApiScore(points) {
  if (!points) return;
  apiScore += points;
  const el = document.getElementById('apiScoreValue');
  if (!el) return;
  el.textContent = apiScore.toLocaleString();
  el.classList.remove('pop');
  void el.offsetWidth; // 리플로우 강제 — 같은 애니메이션을 연속으로 재생하기 위함
  el.classList.add('pop');
}

const _advanceFetch = window.fetch;
window.fetch = function(url, opts) {
  return _advanceFetch(url, opts).then(res => {
    if (typeof url === 'string' && url.endsWith('/api/generate')) {
      res.clone().json().then(data => { if (data?.logs) addApiScore(data.logs.filter(l => l.type !== 'err').length * 10); }).catch(()=>{});
    } else if (typeof url === 'string' && url.endsWith('/api/analyze')) {
      res.clone().json().then(data => { if (data?.ok) addApiScore(100); }).catch(()=>{});
    }
    return res;
  });
};

const _advanceResetAll = resetAll;
resetAll = function() {
  _advanceResetAll();
  apiScore = 0;
  const el = document.getElementById('apiScoreValue');
  if (el) el.textContent = '0';
};
