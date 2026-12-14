# 06 · 스마트폰·향수·화장품·음료 캔 · S051–S060

[기술 계획](./2026-12-14-3d-ad-studio.md) · [100단계 표](../../../MASTER_PLAN.md) · [진행 기록](../../../PROGRESS.md) · [인수인계](../../../HANDOFF.md)

**목표**  서로 다른 재질의 네 제품을 추가해 누적 다섯 제품을 만든다.

> 이 파일은 계획 부록이다. 사용자에게 개발을 요청받은 뒤 지정한 카드만 수행한다. 하루가 끝나면 같은 카드 안에서도 멈출 수 있다. [규칙](../../../RULES.md)과 [시험 기준](../../../TESTS.md)을 따른다.

## 파일과 책임

경로는 향후 개발 폴더 기준이다. 처음 사용하는 경로에는 새 파일을 만들고, 이미 있는 파일은 내용을 확인한 후 필요한 부분만 변경한다. 검사 진입점은 `test/plan/06-everyday.test.mjs`이다. 무거운 시나리오는 표의 별도 파일에 두고 진입점에서 호출한다.

| 카드 | 책임 | 대상 파일 또는 폴더 |
| --- | --- | --- |
| [S051](#s051) | 스마트폰 프레임과 렌즈 | `src/products/phone/index.js` · `src/products/phone/body.js` |
| [S052](#s052) | 스마트폰 화면 켜짐과 뒤집기 | `src/products/phone/display.js` · `src/products/phone/actions.js` |
| [S053](#s053) | 향수병 유리와 내용물 | `src/products/perfume/index.js` · `src/products/perfume/glass.js` |
| [S054](#s054) | 향수 라벨과 캡 공개 연출 | `src/products/perfume/label.js` · `src/products/perfume/actions.js` |
| [S055](#s055) | 화장품 용기와 재질 선택 | `src/products/cosmetic/index.js` · `src/products/cosmetic/materials.js` |
| [S056](#s056) | 화장품 뚜껑 회전과 표면 접사 | `src/products/cosmetic/actions.js` · `src/products/cosmetic/label.js` |
| [S057](#s057) | 음료 캔 곡면과 손잡이 | `src/products/can/index.js` · `src/products/can/profile.js` |
| [S058](#s058) | 캔 인쇄면과 미세 물방울 | `src/products/can/label.js` · `src/products/can/drops.js` |
| [S059](#s059) | 제품 전환용 공통 옵션 화면 | `src/products/catalog.js` · `src/editor/options.js` |
| [S060](#s060) | 누적 다섯 제품 검수 | `test/flows/five-products.mjs` · `evidence/products/five.md` |

## 카드 진행 방법

검사 이름은 카드 번호와 공백으로 시작한다. 각 카드에 적힌 조건을 먼저 검증하도록 구성하고, 변경 전후 같은 명령을 사용한다. 대상 검사 0건은 미실행이다. 숫자·파일과 눈으로 볼 장면을 모두 확인한 뒤에만 체크한다. 각 구간 마지막에는 해당 구간 검사 전체와 관련 이전 검사를 함께 확인한다.

## S051

### 스마트폰 프레임과 렌즈 · B / 나눠서

- **입력과 의존성**  [S012](02-renderer.md#s012) · [S013](02-renderer.md#s013) · [S050](05-export.md#s050)
- **예정 인터페이스**  `phone.create(context, options) → ProductInstance`
- **할 일**  코드로 둥근 금속 테두리, 전면 유리, 돌출된 카메라와 렌즈 링을 만든다. 색상과 두께에 따라 촬영 지점과 경계를 다시 계산한다.
- **완료 검사**  정면·측면·후면에서 렌즈가 본체 속으로 묻히지 않는다. 두께 한계와 모서리 반경을 바꿔도 정점과 법선이 유효하다.
- **검사 이름**  `S051 스마트폰 프레임과 렌즈`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S051 " test/plan/06-everyday.test.mjs`
- **남길 증거**  세 방향 실루엣과 렌즈 위치. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S052

### 스마트폰 화면 켜짐과 뒤집기 · B / 나눠서

- **입력과 의존성**  [S021](03-direction.md#s021) · [S025](03-direction.md#s025) · [S028](03-direction.md#s028) · [S051](06-everyday.md#s051)
- **예정 인터페이스**  `samplePhone(instance, sample) → ProductPose`
- **할 일**  문자와 도형만으로 화면 켜짐을 그리고 앞뒤 회전과 렌즈 접사를 연결한다. 맥북 전용 화면이나 힌지를 참조하지 않는다.
- **완료 검사**  켜지기 전·중·후를 역순으로 탐색해도 화면 밝기와 방향이 같다. 세로 5초에서 렌즈와 문구가 모두 보인다.
- **검사 이름**  `S052 스마트폰 화면 켜짐과 뒤집기`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S052 " test/plan/06-everyday.test.mjs`
- **남길 증거**  스마트폰 5초 세로 미리보기. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S053

### 향수병 유리와 내용물 · C / 여러 회차

- **입력과 의존성**  [S013](02-renderer.md#s013) · [S017](02-renderer.md#s017) · [S050](05-export.md#s050)
- **예정 인터페이스**  `perfume.create(context, options) → ProductInstance`
- **할 일**  두께가 있는 외벽, 안쪽 액체, 목과 캡을 분리한다. 유리 반사와 흡수색을 조절하고 낮은 품질에서 쓸 간단한 표현을 둔다.
- **완료 검사**  빈 병과 30%·90% 채운 병을 검정·흰색 배경에서 본다. 표면이 깜박이지 않고 유리 두께와 액체 경계가 양쪽에서 구분된다.
- **검사 이름**  `S053 향수병 유리와 내용물`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S053 " test/plan/06-everyday.test.mjs`
- **남길 증거**  채움 3종과 배경 2종 비교. 여러 회차로 나누면 입력·형상 또는 로직·실제 검증 중 어느 부분까지 확인했는지 남긴다.

## S054

### 향수 라벨과 캡 공개 연출 · B / 나눠서

- **입력과 의존성**  [S009](01-baseline.md#s009) · [S024](03-direction.md#s024) · [S025](03-direction.md#s025) · [S053](06-everyday.md#s053)
- **예정 인터페이스**  `samplePerfume(instance, sample) → ProductPose`
- **할 일**  병 앞면 너비와 곡률에 맞춰 브랜드를 그리고 캡이 들어 올려지는 순간에 조명이 라벨을 스치게 한다.
- **완료 검사**  라벨의 좌우가 뒤집히지 않고 캡 이동 중 병목과 겹치지 않는다. 타임라인 역탐색 후 캡이 원래 위치로 정확히 돌아온다.
- **검사 이름**  `S054 향수 라벨과 캡 공개 연출`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S054 " test/plan/06-everyday.test.mjs`
- **남길 증거**  라벨 가독성과 캡 복귀. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S055

### 화장품 용기와 재질 선택 · B / 나눠서

- **입력과 의존성**  [S013](02-renderer.md#s013) · [S017](02-renderer.md#s017) · [S050](05-export.md#s050)
- **예정 인터페이스**  `cosmetic.create(context, options) → ProductInstance`
- **할 일**  크림 용기와 나사형 뚜껑을 별도 부품으로 만들고 무광·유광·금속 테두리를 선택하게 한다. 지름 변경 시 뚜껑 위치를 계산한다.
- **완료 검사**  작고 큰 용기에서 중심축과 접점이 일치한다. 세 재질의 하이라이트가 구분되고 광택을 바꿔도 형태·브랜드 색상값은 유지된다.
- **검사 이름**  `S055 화장품 용기와 재질 선택`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S055 " test/plan/06-everyday.test.mjs`
- **남길 증거**  용기 크기와 세 재질 대조. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S056

### 화장품 뚜껑 회전과 표면 접사 · B / 나눠서

- **입력과 의존성**  [S024](03-direction.md#s024) · [S025](03-direction.md#s025) · [S055](06-everyday.md#s055)
- **예정 인터페이스**  `sampleCosmetic(instance, sample) → ProductPose`
- **할 일**  회전량에 비례해 뚜껑 높이를 이동하고 내부 표면과 상단 각인을 촬영 지점으로 연결한다. 개방 전에는 내부를 가린다.
- **완료 검사**  닫힘·절반·열림 상태에서 뚜껑이 용기를 통과하지 않는다. 정사각형 전체 컷과 상단 접사에서 각인 방향을 확인한다.
- **검사 이름**  `S056 화장품 뚜껑 회전과 표면 접사`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S056 " test/plan/06-everyday.test.mjs`
- **남길 증거**  나사 회전과 상단 글자 방향. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S057

### 음료 캔 곡면과 손잡이 · B / 나눠서

- **입력과 의존성**  [S013](02-renderer.md#s013) · [S017](02-renderer.md#s017) · [S050](05-export.md#s050)
- **예정 인터페이스**  `can.create(context, options) → ProductInstance`
- **할 일**  회전 단면으로 어깨·말린 테두리·오목한 바닥을 만들고 상단 손잡이를 별도 부품으로 둔다. 지름과 높이의 최소·최대 비율을 제한한다.
- **완료 검사**  얇은 캔과 일반 캔을 각각 한 바퀴 회전한다. 이음새가 벌어지지 않고 상단이 겹쳐 깜박이지 않으며 바닥이 떠 보이지 않는다.
- **검사 이름**  `S057 음료 캔 곡면과 손잡이`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S057 " test/plan/06-everyday.test.mjs`
- **남길 증거**  캔 2종의 360도 형상. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S058

### 캔 인쇄면과 미세 물방울 · B / 나눠서

- **입력과 의존성**  [S007](01-baseline.md#s007) · [S009](01-baseline.md#s009) · [S057](06-everyday.md#s057)
- **예정 인터페이스**  `decorateCan(instance, brand, seed) → SurfaceDetail`
- **할 일**  캔 둘레에 코드로 그린 그래픽과 텍스트를 감고 앞면의 주요 글자를 피해서 물방울을 분포시킨다. 미리보기의 개수를 제한한다.
- **완료 검사**  같은 시드는 같은 물방울 위치를 만들고 이름을 바꿔도 뒷면 접합선에 글자가 끊기지 않는다. 물방울을 꺼도 인쇄면이 남는다.
- **검사 이름**  `S058 캔 인쇄면과 미세 물방울`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S058 " test/plan/06-everyday.test.mjs`
- **남길 증거**  반복 가능한 물방울과 이음새. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S059

### 제품 전환용 공통 옵션 화면 · B / 나눠서

- **입력과 의존성**  [S035](04-editor.md#s035) · [S039](04-editor.md#s039) · [S052](06-everyday.md#s052) · [S054](06-everyday.md#s054) · [S056](06-everyday.md#s056) · [S058](06-everyday.md#s058)
- **예정 인터페이스**  `describeOptions(productId) → OptionSpec[] / switchProduct(project, id) → Project`
- **할 일**  다섯 제품의 옵션·단위·기본값을 카탈로그에서 읽어 폼을 생성한다. 공통 문구와 스타일을 유지하고 제품에 맞지 않는 키 변경을 안내한다.
- **완료 검사**  맥북→향수→캔→맥북 순으로 바꾼다. 액체 높이가 캔에 섞이지 않고 공통 문구가 남는다. 취소와 다시 열기에도 잘못된 키가 생기지 않는다.
- **검사 이름**  `S059 제품 전환용 공통 옵션 화면`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S059 " test/plan/06-everyday.test.mjs`
- **남길 증거**  다섯 제품 간 옵션 격리. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S060

### 누적 다섯 제품 검수 · B / 나눠서

- **입력과 의존성**  [S046](05-export.md#s046) · [S050](05-export.md#s050) · [S059](06-everyday.md#s059)
- **예정 인터페이스**  `checkCatalog(ids, profiles) → CatalogReport`
- **할 일**  제품마다 5초 광고를 하나씩 만들고 가로·세로·정사각·4:5의 대표 프레임을 비교한다. 첫 화면·끝 화면과 재질 차이를 표에 기록한다.
- **완료 검사**  다섯 MP4의 길이·크기를 확인하고 대표 이미지 20장에서 잘림, 제품명 혼입, 미지원 동작 오류가 없어야 한다. 맥북 기준 장면도 재확인한다.
- **검사 이름**  `S060 누적 다섯 제품 검수`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S060 " test/plan/06-everyday.test.mjs`
- **남길 증거**  실제 영상 5편과 대표 이미지 20장. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## 구간 인계

**검수 질문**  금속·유리·액체·인쇄면이 서로 구별되며 맥북 연출이 다른 제품에 섞이지 않는가?

- 구간 명령은 `node --test test/plan/06-everyday.test.mjs`이다. 열 카드에 해당하는 실제 검사의 통과·실패·생략 수를 확인한다.
- 다음 담당자에게 다섯 제품의 옵션 목록, 대표 이미지 대조표, 미지원 동작 항목을 전달한다. 사용자와 합의한 범위 외의 파일을 전송하지 않는다.
- 다음 구간은 [S061–S070 · 스마트워치·이어버드·아날로그 시계](07-wearables.md)이다. 진행 허용 범위를 확인한 후 이어간다.
