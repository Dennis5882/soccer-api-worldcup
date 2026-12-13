# Changelog

축구공(절단 정이십면체) 구조물 자동 생성 데모의 변경 이력입니다.

버전 형식은 시맨틱 버전 `vMAJOR.MINOR.PATCH`. 헤더에 표시되는 버전·날짜는
[js/app.js](js/app.js)의 `APP_VERSION` / `APP_UPDATED` 상수 **한 곳**에서 관리합니다.
버전을 올릴 때는 그 두 상수를 수정하고, 아래에 항목을 추가하세요.

## v2.2.9 (2026-12-14)

**한국어**
- 모바일·태블릿(iPad) 화면 대응: 좁은 화면에서는 사이드바를 본문 아래로 옮기고, 입력칸·카드를 화면 폭에 맞게 재배치
- iPad에서는 Advance 실시간 3D 미리보기를 본문 오른쪽에 고정
- 폰에서 단계 이동 시 현재 단계 탭이 보이도록 자동 스크롤, iOS에서 입력칸 선택 시 화면이 확대되는 문제 수정

**English**
- Mobile and tablet (iPad) layout: on narrow screens the sidebars move below the main content, and inputs and cards fit the screen width
- On iPad, the Advance live 3D preview stays pinned to the right of the main content
- On phones, the current step tab scrolls into view when moving between steps, and iOS no longer zooms in when an input is tapped

**繁體中文**
- 支援手機與平板（iPad）畫面：窄螢幕時側邊欄移至主內容下方，輸入欄位與卡片依螢幕寬度重新排列
- 在 iPad 上，Advance 即時 3D 預覽固定於主內容右側
- 手機切換步驟時自動捲動至目前步驟分頁，並修正 iOS 點選輸入欄位時畫面放大的問題

**简体中文**
- 支持手机和平板（iPad）屏幕：窄屏时侧边栏移到主内容下方，输入框和卡片按屏幕宽度重新排列
- 在 iPad 上，Advance 实时 3D 预览固定在主内容右侧
- 手机切换步骤时自动滚动到当前步骤标签，并修复 iOS 点击输入框时页面放大的问题

## v2.2.8 (2026-12-13)

**한국어**
- 보안: 서버가 호출하는 Base URL을 `https://*.midasit.com`만 허용 (그 외 주소는 연결 단계에서 안내 메시지 표시)
- 모델 생성 시 경간 수(최대 50)·계단 단 수(최대 100) 범위 검사, 입력칸에도 최소/최대값 적용
- MIDAS 서버가 오류 페이지를 돌려줄 때 "Unexpected token" 대신 HTTP 상태를 표시
- 모델 생성 후 하중 케이스 이름을 바꿔도 해석 결과를 정상 조회
- MIT TOKEN 점수에서 실패 로그는 제외
- 데스크톱 앱: 4173 포트가 사용 중이어도 정상 실행, 앱 화면에 필요한 파일만 제공

**English**
- Security: the server only calls Base URLs under `https://*.midasit.com` (other addresses show a message at the connection step)
- Model generation checks span count (max 50) and stair step count (max 100); the inputs carry the same min/max
- When the MIDAS server returns an error page, the HTTP status is shown instead of "Unexpected token"
- Analysis results load correctly even if load case names are changed after generating the model
- Failed log lines no longer count toward the MIT TOKEN score
- Desktop app: starts even when port 4173 is in use, and serves only the files the app needs

**繁體中文**
- 安全性：伺服器僅呼叫 `https://*.midasit.com` 底下的 Base URL（其他網址會在連線步驟顯示提示）
- 建立模型時檢查跨數（最多 50）與樓梯階數（最多 100），輸入欄位也套用相同的最小/最大值
- MIDAS 伺服器回傳錯誤頁面時，改為顯示 HTTP 狀態，而非「Unexpected token」
- 建立模型後即使修改載重工況名稱，仍可正常查詢分析結果
- MIT TOKEN 分數不再計入失敗的紀錄
- 桌面版：4173 連接埠被占用時也能正常啟動，且只提供應用程式所需的檔案

**简体中文**
- 安全性：服务器仅调用 `https://*.midasit.com` 下的 Base URL（其他地址会在连接步骤显示提示）
- 生成模型时检查跨数（最多 50）和楼梯级数（最多 100），输入框也应用相同的最小/最大值
- MIDAS 服务器返回错误页面时，显示 HTTP 状态而不是"Unexpected token"
- 生成模型后即使修改荷载工况名称，也能正常查询分析结果
- MIT TOKEN 分数不再计入失败的日志
- 桌面版：4173 端口被占用时也能正常启动，并且只提供应用所需的文件

## v2.2.7 (2026-07-15)
- API 사용 점수 라벨을 "MIT TOKEN"으로 변경 (6개 언어)
- (2026-08-05, 버전 변경 없음) Electron 데스크톱 패키징 추가 — `npm run electron` / `npm run dist:win`

## v2.2.6 (2026-07-14)
- Advance: API 사용 점수(게임 요소) 카드 추가

## v2.2.5 (2026-07-14)
- Advance: 파라미터·경계조건·하중 단계에서 실시간 3D 미리보기 패널 추가

## v2.2.4 (2026-07-14)
- 수정: Civil NX 연결 시 항상 "Gen NX가 실행 중이 아님"으로 표시되던 문제

## v2.2.3 (2026-07-12)
- Advance: 태양광 패널 형태 추가

## v2.2.2 (2026-07-12)
- Advance: 인도교·광고판·계단·풍력발전기 형태 추가

## v2.2.1 (2026-07-12)
- Advance 페이지(`advance.html`) 추가 — 형태 선택(축구공·거더교·가로등) + 형태별 파라미터 폼
- pre-commit 훅으로 `APP_VERSION`/`APP_UPDATED` 자동 갱신

## v2.1.0 (2026-06-27)
- 모델 생성 완료 후 자동으로 ISO 뷰 설정 — `POST /view/ANGLE` (H=30, V=15), Gen/Civil NX 공통 적용
- `index.html` 리팩터링: CSS → `css/style.css`, 다국어 → `js/strings.js`, 로직 → `js/app.js` 분리 (2269줄 → 464줄)

## v2.0.0 (2026-06-27)
- 버전 표기를 시맨틱 버전(`vX.X.X`) 형식으로 전환 (v2.0.0부터 시작)
- 모델 초기화를 항목별 DELETE(8회) → `POST /doc/new`(1회)로 교체 — Gen NX 알림음·삭제 경고 제거, 단위(N,MM) 재설정 추가
- 다국어 6개 언어 지원: 日本語·简体中文·ไทย 추가 (기존 한/영/번체) — 전 언어 249키 완전 일치
- 기본 언어를 영어로 변경, 언어 전환을 버튼 → 드롭다운(select)으로 교체
- 언어 설정을 `LANGS` 배열로 일원화 (새 언어 = `LANGS` 1줄 + `STRINGS` 1블록)
- 버전·업데이트 날짜를 헤더에 함께 표시, 단일 상수(`APP_VERSION`/`APP_UPDATED`)로 일원화
- API 연결 단계에 **Base URL 입력칸** 추가 — 제품(Gen/Civil) 기본값 자동 채움 + 수정 가능
- 연결 테스트를 `/mapikey/verify` 방식으로 교체 (`keyVerified:true` 기준)
- 연결 실패 원인을 코드(`disconnected`/`mismatch`/`http`)로 구분해 언어별 안내 메시지 표시
  (제품 미실행, 제품 불일치 등) — "HTTP HTTP" 중복 표기 제거
- 백엔드 호출을 상대경로로 전환 (Vercel 프로젝트명 변경에 영향 없음, CORS 불필요)

## V260509 (2026-05-09)
- 초기 릴리스: 제품 선택 → API 연결 → 파라미터 → 경계/하중 → 3D 미리보기 → 모델 생성 → 해석 워크플로우
