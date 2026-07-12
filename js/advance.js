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
      <input id="${f.id}" type="number" value="${f.default}" step="${f.step || 1}">
    </div>`).join('');
}

renderShapeGrid();
