# Ragmon Merge Drop - 개발 현황

## 프로젝트 개요
라그나로크 온라인 포링 테마의 머지드랍(수박게임) 웹게임.
순수 바닐라 JavaScript, 빌드/번들링 없이 3개 파일로 구성.

## 파일 구조
```
Ragmon_mini/
├── index.html   - 메인 / 게임 / 게임오버 3개 화면
├── style.css    - 밝은 톤 픽셀아트 스타일 (하늘색 + 핑크 포링 테마)
├── game.js      - 게임 로직, 물리 엔진, 렌더링 전체
└── DEVLOG.md    - 이 문서
```

## 실행 방법
```bash
npx serve .
# 또는
python -m http.server 8000
```
브라우저에서 `http://localhost:8000` 접속

## 구현 완료 기능

### 게임 플레이
- **머지드랍 규칙**: 같은 레벨 포링끼리 충돌 시 합체 → 다음 레벨 포링 생성
- **물리 엔진**: 중력(980px/s²), 벽/바닥 충돌, 볼-볼 충돌, 반발(0.15)/마찰(0.75) 처리
- **드롭 조작**: 마우스 클릭/터치로 위치 지정 후 드롭 (550ms 쿨다운)
- **게임오버**: 위험선(y=15px) 초과 상태 약 1.5초(90프레임) 지속 시 발동
- **Best Score**: localStorage 영구 저장 (key: `ragmonMergeSave`)

### 캐릭터 10단계 (포링 패밀리)
| Lv | 이름 | 색상 | 점수 | 특수 장식 |
|----|------|------|------|-----------|
| 0 | PORING | 핑크 | 1 | - |
| 1 | DROPS | 오렌지 | 3 | - |
| 2 | POPORING | 초록 | 6 | - |
| 3 | MARIN | 파랑 | 10 | - |
| 4 | GHOSTRING | 흰색 | 15 | 반투명 이펙트 |
| 5 | METALING | 회색 | 21 | - |
| 6 | ANGELING | 밝은노랑 | 28 | 후광(Halo) |
| 7 | DEVILING | 보라 | 36 | 뿔(Horns) |
| 8 | MASTERING | 금색 | 45 | 왕관(Crown) |
| 9 | KING PORING | 핑크 | 55 | 보석왕관 |

### 부스터
- **NEXT 변경** (3회): 다음 드롭 캐릭터를 랜덤으로 교체
- **폭탄** (1회): 클릭한 위치 반경 70px 내 캐릭터 전부 제거

### 렌더링
- **캐릭터**: Canvas 기반 픽셀아트 포링 (젤리 형태 + 눈 + 하이라이트 + 캐릭터별 장식)
- **부스터 아이콘**: Canvas 픽셀아트 (순환 화살표, 폭탄)
- **이미지 교체**: `char_0.png` ~ `char_9.png` 파일 배치 시 자동으로 외부 이미지 사용
- **배경**: 하늘색 그라디언트 + 격자 패턴 + 핑크 테두리
- **파티클**: 합체 시 POP! 텍스트 + 사각 파티클 버스트
- **SFX**: Web Audio API 합성음 (드롭, 합체, 게임오버, 폭탄)

### UI/UX
- **화면 구성**: 메인(PLAY+BEST SCORE) → 게임(스코어+스테이지바+캔버스+부스터) → 게임오버(점수+RETRY/HOME)
- **반응형 스케일링**: 360×640 기준, CSS transform scale로 화면 비율 유지
- **타이틀**: RAGMON 텍스트 위 포링 캔버스 1마리
- **스테이지 바**: 10단계 캐릭터 미리보기
- **NEXT 프리뷰**: 우측 상단 다음 캐릭터 표시

### 콤보 시스템
- 1.8초 윈도우 내 연쇄 합체 시 `comboCount` 누적
- 보너스 점수 = `round(basePts * (combo - 1) * 0.5)` (combo ≥ 2일 때)
- `COMBO xN!` 팝업 + 골드 파티클 + 상승 아르페지오 SFX
- 윈도우 만료 시 자동 리셋

### 위험선 경고
- 공이 위험선(y=15) 위에서 0.5초(30프레임) 이상 머무르면 빨간 펄스 외곽선
- 위험선 자체도 가장 오래 노출된 공의 타이머에 비례해 두께/색상/배경 글로우 펄스 강화

### 키보드 조작 (PC)
- **← / → (또는 A / D)**: 드롭 위치 좌우 이동. 누르고 있는 동안 매 프레임 `KEY_MOVE_SPEED=280px/s`로 부드럽게 이동
- **Space / Enter**: 현재 캐릭터 즉시 드롭
- 게임 화면(`#gameScreen.active`)에서만 활성화 → 메인/게임오버 화면 입력은 무시
- 게임오버·폭탄모드·드롭 쿨다운 중에는 키 입력 게이트
- `Game.start()`에서 `keys` 상태 리셋 → 화면 전환으로 keyup이 유실되는 케이스 방지
- `keydown`에서 `preventDefault()` → Space로 인한 페이지 스크롤·버튼 더블 트리거 차단

### 사운드 ON/OFF
- 메인 우상단 + 게임 헤더 우측 토글 버튼 (캔버스 픽셀 아이콘)
- ON: 핑크/블루 음파 / OFF: 빨간 X
- `SaveData.soundEnabled` localStorage 저장 → 재방문 시 유지
- `SFX._getCtx()`가 enabled=false일 때 null 반환 → 모든 효과음 게이트

### 종료 확인 팝업
- 게임 화면 좌상단 뒤로가기(◀) 버튼 클릭 시 즉시 메인 복귀하지 않고 확인 팝업 표시
- 문구: `QUIT GAME?` / `Are you sure you want to quit the game?` (모두 영문)
- `YES`(핑크) → 메인 화면 복귀 + 베스트 스코어 갱신
- `NO`(블루) → 팝업 닫고 게임 루프 재개 (`Game.resumeLoop()`)
- 팝업 표시 동안 `cancelAnimationFrame`으로 루프 일시정지 → 사용자가 고민하는 사이 공이 떨어지는 사고 방지
- `resumeLoop()`는 `gameOver=true`면 재시작 안 함 (가드)
- 디자인: 반투명 backdrop + `.pixel-panel` 박스, fade-in/pop-in 애니메이션, 기존 픽셀 테마 컬러 변수 재사용

### 도움말 (?) 팝업
- 게임 헤더 뒤로가기(◀) 버튼 옆에 `?` 미니 버튼 (`#helpBtn`) 배치
- 클릭 시 `HOW TO PLAY` 팝업 표시 — 종료 확인 팝업과 동일한 `.quit-overlay` + `.pixel-panel` 톤 재사용 (반투명 backdrop, fade-in/pop-in)
- 구성: 3개 섹션 — `GAME`(머지 규칙), `CONTROLS`(키보드/마우스/터치 키 박스), `BOOSTERS`(CHANGE/BOMB 설명)
- 키 표시는 `.key` 인라인 박스 (밝은 배경 + 블루 텍스트)로 픽셀 톤 유지
- 팝업 표시 동안 `cancelAnimationFrame`으로 루프 일시정지 → `OK` 클릭 시 `Game.resumeLoop()`로 재개 (종료 팝업과 동일 패턴)
- `OK` 버튼은 종료 팝업의 `NO` 버튼과 동일한 블루 톤

### NEW BEST 연출
- 게임 도중 이전 베스트 첫 돌파 시 1회: 화면 중앙 `NEW BEST!` 배너 + 골드 파티클 + 트라이엄프 아르페지오 SFX
- 게임오버 화면에서 신기록 시 `★ NEW BEST ★` 배지 (CSS 팝/글로우 애니메이션)

### 외부 통신 (postMessage)
호스트 페이지(부모 frame 또는 opener)로 다음 메시지를 송신.
모든 메시지는 `{ source: 'ragmon-merge', type, ts, ...payload }` 구조.

| type | 시점 | 추가 필드 |
|------|------|-----------|
| `gameStart` | 새 게임 시작 시 1회 | `previousBest` |
| `scoreUpdate` | 점수 변화 시 | `score`, `bestScore`, `combo`, `highestTier` |
| `newBest` | 게임 중 이전 베스트 첫 돌파 | `score`, `previousBest` |
| `gameOver` | 게임오버 확정 시 1회 | `score`, `bestScore`, `previousBest`, `isNewBest`, `highestTier` |

호스트 측 수신 예:
```js
window.addEventListener('message', (e) => {
  if (e.data?.source !== 'ragmon-merge') return;
  if (e.data.type === 'gameOver') {
    // 서버 랭킹 등록 등
    submitScore(e.data.score, e.data.highestTier);
  }
});
```

## 참고
- SNK IP Mini Game의 Merge Drop 로직을 기반으로 재구현
- Sort Battle, Shop, Ranking, Season 등 부가 화면은 제외
