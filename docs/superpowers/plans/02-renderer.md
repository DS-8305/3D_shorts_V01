# 02 · 공통 렌더러와 맥북 이식 · S011–S020

[기술 계획](./2026-12-14-3d-ad-studio.md) · [100단계 표](../../../MASTER_PLAN.md) · [진행 기록](../../../PROGRESS.md) · [인수인계](../../../HANDOFF.md)

**목표**  맥북이 첫 번째 제품 모듈로 동작하고, 기준 영상과 나란히 비교할 수 있다.

> 이 파일은 계획 부록이다. 사용자에게 개발을 요청받은 뒤 지정한 카드만 수행한다. 하루가 끝나면 같은 카드 안에서도 멈출 수 있다. [규칙](../../../RULES.md)과 [시험 기준](../../../TESTS.md)을 따른다.

## 파일과 책임

경로는 향후 개발 폴더 기준이다. 처음 사용하는 경로에는 새 파일을 만들고, 이미 있는 파일은 내용을 확인한 후 필요한 부분만 변경한다. 검사 진입점은 `test/plan/02-renderer.test.mjs`이다. 무거운 시나리오는 표의 별도 파일에 두고 진입점에서 호출한다.

| 카드 | 책임 | 대상 파일 또는 폴더 |
| --- | --- | --- |
| [S011](#s011) | 렌더링 상태를 인스턴스별로 분리 | `src/engine/context.js` · `src/engine/surface.js` |
| [S012](#s012) | 제품 등록 규격 확정 | `src/products/registry.js` · `src/products/contract.js` |
| [S013](#s013) | 공통 형상 도구 분리 | `src/engine/geometry.js` |
| [S014](#s014) | 맥북 본체와 힌지 이식 | `src/products/macbook/index.js` · `src/products/macbook/body.js` · `src/products/macbook/keyboard.js` |
| [S015](#s015) | 부팅과 화면 반사 복원 | `src/products/macbook/screen.js` · `src/products/macbook/desktop.js` · `src/products/macbook/reflection.js` |
| [S016](#s016) | 화면 비율과 제품 구도 맞춤 | `src/engine/framing.js` |
| [S017](#s017) | 스튜디오 조명과 접지감 | `src/engine/lighting.js` · `src/engine/floor.js` |
| [S018](#s018) | 피사계 심도와 모션 블러 | `src/engine/optics.js` · `src/engine/shutter.js` |
| [S019](#s019) | 미리보기·출력의 공통 그리기 경로 | `src/engine/studio.js` · `src/engine/quality.js` |
| [S020](#s020) | 맥북 V2와 동등성 검수 | `src/products/macbook/reference.js` · `tools/compare-reference.mjs` |

## 카드 진행 방법

검사 이름은 카드 번호와 공백으로 시작한다. 각 카드에 적힌 조건을 먼저 검증하도록 구성하고, 변경 전후 같은 명령을 사용한다. 대상 검사 0건은 미실행이다. 숫자·파일과 눈으로 볼 장면을 모두 확인한 뒤에만 체크한다. 각 구간 마지막에는 해당 구간 검사 전체와 관련 이전 검사를 함께 확인한다.

## S011

### 렌더링 상태를 인스턴스별로 분리 · B / 나눠서

- **입력과 의존성**  [S010](01-baseline.md#s010)
- **예정 인터페이스**  `createContext(canvas, quality) → RenderContext`
- **할 일**  V2 surface.js의 전역 U와 텍스처 소유권을 장면별로 분리한다. 공유 가능한 기하 정보와 변경 가능한 셰이더 값을 구분한다.
- **완료 검사**  두 캔버스에서 다른 시각과 금속색을 지정한다. 하나를 바꾸거나 닫은 뒤에도 다른 쪽의 색·시간·뷰포트가 유지된다.
- **검사 이름**  `S011 렌더링 상태를 인스턴스별로 분리`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S011 " test/plan/02-renderer.test.mjs`
- **남길 증거**  두 캔버스 상태 독립. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S012

### 제품 등록 규격 확정 · B / 나눠서

- **입력과 의존성**  [S011](02-renderer.md#s011)
- **예정 인터페이스**  `registerProduct(definition) → void / createProduct(id, context, options) → ProductInstance`
- **할 일**  제품 식별자, 옵션 검사, 치수, 촬영 지점, 가능한 동작, 자원 해제 계약을 만든다. 단순 도형으로 먼저 시험한다.
- **완료 검사**  중복 ID·없는 제품·누락된 전체 촬영 지점은 구체적 오류를 낸다. 기본 도형은 노트북 없이 생성되고 해제된다.
- **검사 이름**  `S012 제품 등록 규격 확정`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S012 " test/plan/02-renderer.test.mjs`
- **남길 증거**  간단한 모형으로 제품 교체. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S013

### 공통 형상 도구 분리 · B / 나눠서

- **입력과 의존성**  [S011](02-renderer.md#s011) · [S012](02-renderer.md#s012)
- **예정 인터페이스**  `billet(w,d,h,r,upper,lower,steps,scoop,dish) → BufferGeometry / batch(parent) → void`
- **할 일**  V2의 절삭 모서리·평면·원통·묶음 처리에서 제품 의존성을 제거한다. 좌표축과 크기 단위를 문서화하고 움직이는 그룹은 따로 보존한다.
- **완료 검사**  둥근 판과 오목한 키 형상의 인덱스 범위·법선·양쪽 면 방향을 확인한다. 병합 뒤에도 움직이는 덮개가 고정되지 않는다.
- **검사 이름**  `S013 공통 형상 도구 분리`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S013 " test/plan/02-renderer.test.mjs`
- **남길 증거**  모서리·법선·관절 보존. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S014

### 맥북 본체와 힌지 이식 · C / 여러 회차

- **입력과 의존성**  [S012](02-renderer.md#s012) · [S013](02-renderer.md#s013)
- **예정 인터페이스**  `macbook.create(context, options) → ProductInstance`
- **할 일**  V2 machine.js와 keyboard.js를 본체·상판·키보드로 분리한다. 포트·키·화면·전체 지점을 등록하고 힌지 개폐를 정규화한다.
- **완료 검사**  닫힘·절반·열림을 순방향과 역방향으로 평가한다. 힌지 축의 틈이나 겹침이 없고 포트와 키 촬영 지점이 실제 표면을 따라간다.
- **검사 이름**  `S014 맥북 본체와 힌지 이식`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S014 " test/plan/02-renderer.test.mjs`
- **남길 증거**  개폐 세 자세와 촬영 지점. 여러 회차로 나누면 입력·형상 또는 로직·실제 검증 중 어느 부분까지 확인했는지 남긴다.

## S015

### 부팅과 화면 반사 복원 · C / 여러 회차

- **입력과 의존성**  [S014](02-renderer.md#s014)
- **예정 인터페이스**  `updateDisplay(instance, sample) → ScreenPass`
- **할 일**  V2 화면 애니메이션과 저해상도 반사광, 키보드 반사 카메라를 맥북 모듈에만 둔다. 화면 꺼짐에서 밝은 바탕화면까지 빛을 연결한다.
- **완료 검사**  기준 5.06·6.61·11.75·13.23초에서 키보드 반사, 부팅, 앱, 팜레스트 반사광을 비교한다. 다른 모형에는 화면용 패스가 생성되지 않는다.
- **검사 이름**  `S015 부팅과 화면 반사 복원`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S015 " test/plan/02-renderer.test.mjs`
- **남길 증거**  네 시점의 화면·반사광. 여러 회차로 나누면 입력·형상 또는 로직·실제 검증 중 어느 부분까지 확인했는지 남긴다.

## S016

### 화면 비율과 제품 구도 맞춤 · B / 나눠서

- **입력과 의존성**  [S012](02-renderer.md#s012) · [S014](02-renderer.md#s014)
- **예정 인터페이스**  `fitCamera(bounds, anchor, profile, safeArea) → CameraPose`
- **할 일**  V2의 고정 16:9 투영을 실제 폭과 높이에 맞춘다. 움직이는 전체 경계와 제목 여백을 고려하고 의도적인 확대 컷은 별도로 취급한다.
- **완료 검사**  화면비 4종에서 열린 맥북의 전체 컷 모서리와 브랜드 상자가 안전 영역에 들어온다. 세로 전환 시 원형이 타원이 되지 않는다.
- **검사 이름**  `S016 화면 비율과 제품 구도 맞춤`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S016 " test/plan/02-renderer.test.mjs`
- **남길 증거**  네 비율에서 형태·여백 유지. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S017

### 스튜디오 조명과 접지감 · B / 나눠서

- **입력과 의존성**  [S011](02-renderer.md#s011) · [S013](02-renderer.md#s013) · [S016](02-renderer.md#s016)
- **예정 인터페이스**  `lightStudio(context, look, bounds) → LightingRig`
- **할 일**  하이라이트용 면광원, 접촉 그림자, 바닥 반사를 제품 크기에 맞춘다. 반사 렌더링이 다시 반사를 호출하지 않게 한다.
- **완료 검사**  작은 원통과 맥북의 바닥 높이를 달리해도 그림자가 접점에 붙는다. 반사를 끄면 해당 패스만 사라지고 본체는 유지된다.
- **검사 이름**  `S017 스튜디오 조명과 접지감`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S017 " test/plan/02-renderer.test.mjs`
- **남길 증거**  제품 크기별 접촉 그림자. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S018

### 피사계 심도와 모션 블러 · C / 여러 회차

- **입력과 의존성**  [S015](02-renderer.md#s015) · [S016](02-renderer.md#s016) · [S017](02-renderer.md#s017)
- **예정 인터페이스**  `shutterRange(sample, cut, profile) → Interval / renderLens(context, pass) → void`
- **할 일**  힌지 전용 속도 처리를 일반 물체와 카메라의 전후 자세로 확장한다. 셔터 구간을 해당 컷에 한정하고 정지 화면에 잔상이 남지 않게 한다.
- **완료 검사**  컷 전후 한 프레임씩 검사한다. 구간을 넘는 표본이 없고 정지한 물체는 선명하다. 뚜껑과 카메라가 동시에 움직여도 이중 윤곽이 남지 않는다.
- **검사 이름**  `S018 피사계 심도와 모션 블러`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S018 " test/plan/02-renderer.test.mjs`
- **남길 증거**  컷 경계 잔상 및 정지 초점 검사. 여러 회차로 나누면 입력·형상 또는 로직·실제 검증 중 어느 부분까지 확인했는지 남긴다.

## S019

### 미리보기·출력의 공통 그리기 경로 · B / 나눠서

- **입력과 의존성**  [S015](02-renderer.md#s015) · [S016](02-renderer.md#s016) · [S017](02-renderer.md#s017) · [S018](02-renderer.md#s018)
- **예정 인터페이스**  `createStudio(canvas, project, quality) → Studio`
- **할 일**  drawFrame·resize·dispose를 묶고 미리보기만 해상도와 렌즈 샘플을 조절한다. 장면 변경 시 GPU 자원을 소유한 쪽에서 해제한다.
- **완료 검사**  두 품질에서 같은 프레임의 자세·카메라·문구가 같다. 창 크기를 바꿔도 출력 픽셀은 고정되고 여러 번 닫아도 오류가 없다.
- **검사 이름**  `S019 미리보기·출력의 공통 그리기 경로`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S019 " test/plan/02-renderer.test.mjs`
- **남길 증거**  품질 전환 시 연출 불변. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S020

### 맥북 V2와 동등성 검수 · B / 나눠서

- **입력과 의존성**  [S004](01-baseline.md#s004) · [S010](01-baseline.md#s010) · [S019](02-renderer.md#s019)
- **예정 인터페이스**  `referenceSample(seconds) → SceneSample / compareReference(frames, baseline) → Review`
- **할 일**  V2 원래 시간표를 비교 전용으로 연결한다. 기준 11장과 새 렌더를 같은 크기로 나란히 놓고 전체 재생도 확인한다.
- **완료 검사**  2492장 시간표와 10컷 순서가 같다. 11개 시점의 차이 수치, 키보드·포트·화면·제목의 육안 판정, 의도한 차이의 이유를 제출한다. 설명 못 한 회귀는 보류한다.
- **검사 이름**  `S020 맥북 V2와 동등성 검수`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S020 " test/plan/02-renderer.test.mjs`
- **남길 증거**  기준 11장 대조와 전체 재생. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## 구간 인계

**검수 질문**  화면 반사·키보드·힌지·블러가 기존 맥북의 표현을 유지하는가?

- 구간 명령은 `node --test test/plan/02-renderer.test.mjs`이다. 열 카드에 해당하는 실제 검사의 통과·실패·생략 수를 확인한다.
- 다음 담당자에게 맥북 기준 장면표, 두 캔버스 상태 비교와 회귀 차이 보고서를 전달한다. 사용자와 합의한 범위 외의 파일을 전송하지 않는다.
- 다음 구간은 [S021–S030 · 자동 연출과 카메라](03-direction.md)이다. 진행 허용 범위를 확인한 후 이어간다.
