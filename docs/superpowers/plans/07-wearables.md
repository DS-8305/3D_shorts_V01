# 07 · 스마트워치·이어버드·아날로그 시계 · S061–S070

[기술 계획](./2026-12-14-3d-ad-studio.md) · [100단계 표](../../../MASTER_PLAN.md) · [진행 기록](../../../PROGRESS.md) · [인수인계](../../../HANDOFF.md)

**목표**  다관절과 좌우 대칭을 지원해 누적 여덟 제품을 만든다.

> 이 파일은 계획 부록이다. 사용자에게 개발을 요청받은 뒤 지정한 카드만 수행한다. 하루가 끝나면 같은 카드 안에서도 멈출 수 있다. [규칙](../../../RULES.md)과 [시험 기준](../../../TESTS.md)을 따른다.

## 파일과 책임

경로는 향후 개발 폴더 기준이다. 처음 사용하는 경로에는 새 파일을 만들고, 이미 있는 파일은 내용을 확인한 후 필요한 부분만 변경한다. 검사 진입점은 `test/plan/07-wearables.test.mjs`이다. 무거운 시나리오는 표의 별도 파일에 두고 진입점에서 호출한다.

| 카드 | 책임 | 대상 파일 또는 폴더 |
| --- | --- | --- |
| [S061](#s061) | 스마트워치 본체와 스트랩 | `src/products/smartwatch/index.js` · `src/products/smartwatch/band.js` |
| [S062](#s062) | 스마트워치 문자판과 화면 전환 | `src/products/smartwatch/face.js` · `src/products/smartwatch/actions.js` |
| [S063](#s063) | 이어버드 좌우 형상 | `src/products/earbuds/index.js` · `src/products/earbuds/bud.js` |
| [S064](#s064) | 충전 케이스와 덮개 궤적 | `src/products/earbuds/case.js` · `src/products/earbuds/hinge.js` |
| [S065](#s065) | 이어버드 순차 공개 연출 | `src/products/earbuds/actions.js` |
| [S066](#s066) | 아날로그 시계 케이스와 눈금 | `src/products/watch/index.js` · `src/products/watch/dial.js` |
| [S067](#s067) | 아날로그 시침·분침·초침 | `src/products/watch/hands.js` · `src/products/watch/actions.js` |
| [S068](#s068) | 금속 링크와 가죽 밴드 | `src/products/shared/strap.js` · `src/products/watch/band.js` |
| [S069](#s069) | 세 제품 옵션과 추천 컷 등록 | `src/products/catalog.js` · `src/presets/wearables.js` |
| [S070](#s070) | 누적 여덟 제품 동작 검수 | `test/flows/eight-products.mjs` · `evidence/products/eight.md` |

## 카드 진행 방법

검사 이름은 카드 번호와 공백으로 시작한다. 각 카드에 적힌 조건을 먼저 검증하도록 구성하고, 변경 전후 같은 명령을 사용한다. 대상 검사 0건은 미실행이다. 숫자·파일과 눈으로 볼 장면을 모두 확인한 뒤에만 체크한다. 각 구간 마지막에는 해당 구간 검사 전체와 관련 이전 검사를 함께 확인한다.

## S061

### 스마트워치 본체와 스트랩 · B / 나눠서

- **입력과 의존성**  [S013](02-renderer.md#s013) · [S059](06-everyday.md#s059) · [S060](06-everyday.md#s060)
- **예정 인터페이스**  `smartwatch.create(context, options) → ProductInstance`
- **할 일**  둥근 사각 본체·크라운·굴곡진 밴드를 만든다. 두께와 밴드 색·길이 조정에 맞춰 결합점과 전체 범위를 다시 계산한다.
- **완료 검사**  가장 짧은 밴드와 긴 밴드 모두 본체에 연결되고 바닥을 뚫지 않는다. 크라운의 회전축이 중심에 유지된다.
- **검사 이름**  `S061 스마트워치 본체와 스트랩`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S061 " test/plan/07-wearables.test.mjs`
- **남길 증거**  밴드 길이에 따른 결합점 확인. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S062

### 스마트워치 문자판과 화면 전환 · B / 나눠서

- **입력과 의존성**  [S007](01-baseline.md#s007) · [S028](03-direction.md#s028) · [S061](07-wearables.md#s061)
- **예정 인터페이스**  `sampleSmartwatch(instance, sample) → ProductPose`
- **할 일**  고정 시작 시각과 영상 시각으로 디지털 숫자와 원형 표시를 그린다. 화면 점등과 크라운 회전을 한 사건에 연결한다.
- **완료 검사**  PC의 현재 시각을 바꾼 모의 환경에서도 같은 프레임의 숫자가 같다. 화면 전환 중 글자가 유리 밖으로 삐져나오지 않는다.
- **검사 이름**  `S062 스마트워치 문자판과 화면 전환`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S062 " test/plan/07-wearables.test.mjs`
- **남길 증거**  시스템 시계와 무관한 문자판. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S063

### 이어버드 좌우 형상 · C / 여러 회차

- **입력과 의존성**  [S013](02-renderer.md#s013) · [S059](06-everyday.md#s059) · [S060](06-everyday.md#s060)
- **예정 인터페이스**  `earbuds.create(context, options) → ProductInstance`
- **할 일**  곡면 하우징과 실리콘 팁, 그릴을 만든다. 좌우를 거울 배치할 때 법선과 글자 방향을 교정하고 양쪽 촬영 지점을 구분한다.
- **완료 검사**  정면과 안쪽에서 좌우가 대응한다. 두 유닛의 외부 면과 각인이 올바른 방향이고 한쪽 색 변경이 반대편에 누출되지 않는다.
- **검사 이름**  `S063 이어버드 좌우 형상`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S063 " test/plan/07-wearables.test.mjs`
- **남길 증거**  좌우 대칭·법선·각인 확인. 여러 회차로 나누면 입력·형상 또는 로직·실제 검증 중 어느 부분까지 확인했는지 남긴다.

## S064

### 충전 케이스와 덮개 궤적 · B / 나눠서

- **입력과 의존성**  [S063](07-wearables.md#s063)
- **예정 인터페이스**  `poseCase(instance, phase) → PartPose[]`
- **할 일**  유닛을 담을 홈과 덮개의 회전축을 잡는다. 착좌 위치·뚜껑 높이·최대 열림 각도를 함께 계산한다.
- **완료 검사**  닫힘부터 열림까지 21개 자세에서 유닛과 덮개의 주요 경계가 겹치지 않는다. 뚜껑을 열어도 본체와 힌지 사이가 벌어지지 않는다.
- **검사 이름**  `S064 충전 케이스와 덮개 궤적`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S064 " test/plan/07-wearables.test.mjs`
- **남길 증거**  덮개 21개 자세 확인. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S065

### 이어버드 순차 공개 연출 · B / 나눠서

- **입력과 의존성**  [S025](03-direction.md#s025) · [S032](04-editor.md#s032) · [S064](07-wearables.md#s064)
- **예정 인터페이스**  `sampleEarbuds(instance, sample) → ProductPose`
- **할 일**  덮개 개방 뒤에만 좌우 유닛이 올라오게 한다. 양쪽 경로·초점·효과음을 연결하고 복귀 순서도 정의한다.
- **완료 검사**  5초로 압축해도 덮개 개방, 인출, 전체 컷 순서가 유지된다. 임의 탐색 후 다시 닫으면 유닛이 제자리에 놓인다.
- **검사 이름**  `S065 이어버드 순차 공개 연출`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S065 " test/plan/07-wearables.test.mjs`
- **남길 증거**  개방→인출→복귀 동작 확인. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S066

### 아날로그 시계 케이스와 눈금 · C / 여러 회차

- **입력과 의존성**  [S013](02-renderer.md#s013) · [S017](02-renderer.md#s017) · [S059](06-everyday.md#s059) · [S060](06-everyday.md#s060)
- **예정 인터페이스**  `watch.create(context, options) → ProductInstance`
- **할 일**  원형 유리·베젤·러그·다이얼을 분리하고 60개 분 눈금과 12개 시각 강조점을 생성한다. 접사에서 반짝임을 조절한다.
- **완료 검사**  분 눈금과 시각 강조점 개수, 간격, 중심을 확인한다. 12시와 6시가 정렬되고 정면·사선에서 문자판이 유리에 가리지 않는다.
- **검사 이름**  `S066 아날로그 시계 케이스와 눈금`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S066 " test/plan/07-wearables.test.mjs`
- **남길 증거**  60개 눈금과 12개 강조점. 여러 회차로 나누면 입력·형상 또는 로직·실제 검증 중 어느 부분까지 확인했는지 남긴다.

## S067

### 아날로그 시침·분침·초침 · B / 나눠서

- **입력과 의존성**  [S007](01-baseline.md#s007) · [S066](07-wearables.md#s066)
- **예정 인터페이스**  `handAngles(startSeconds, elapsed) → HandAngles`
- **할 일**  시작 시각과 프레임 경과량으로 세 바늘의 각도를 계산한다. 연속 이동과 초 단위 이동을 선택하고 바늘 높이를 나눈다.
- **완료 검사**  3시 정각과 3시 30분에서 시침이 각각 90도·105도다. 12시 경계를 넘거나 뒤로 이동할 때 방향이 틀리지 않고 바늘이 겹쳐 깜박이지 않는다.
- **검사 이름**  `S067 아날로그 시침·분침·초침`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S067 " test/plan/07-wearables.test.mjs`
- **남길 증거**  시침 각도와 12시 경계 검사. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S068

### 금속 링크와 가죽 밴드 · B / 나눠서

- **입력과 의존성**  [S061](07-wearables.md#s061) · [S066](07-wearables.md#s066)
- **예정 인터페이스**  `buildStrap(path, material, size) → StrapParts`
- **할 일**  곡선 접선을 따라 링크를 정렬하고 같은 결합점에 가죽 밴드를 붙일 수 있게 한다. 스마트워치와 공유할 계산만 추출한다.
- **완료 검사**  두 밴드 모두 러그에 붙어 있다. 곡률을 바꿔도 링크 방향이 갑자기 뒤집히지 않고 스마트워치의 기존 밴드 위치가 유지된다.
- **검사 이름**  `S068 금속 링크와 가죽 밴드`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S068 " test/plan/07-wearables.test.mjs`
- **남길 증거**  밴드 두 종류와 기존 제품 대조. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## S069

### 세 제품 옵션과 추천 컷 등록 · A / 짧게

- **입력과 의존성**  [S059](06-everyday.md#s059) · [S062](07-wearables.md#s062) · [S065](07-wearables.md#s065) · [S067](07-wearables.md#s067) · [S068](07-wearables.md#s068)
- **예정 인터페이스**  `wearableDefaults(productId) → Preset`
- **할 일**  문자판 색·밴드·시작 시각·케이스 개방 등 사용 가능한 선택지만 노출한다. 각 제품의 특징이 먼저 보이는 접사와 효과음을 등록한다.
- **완료 검사**  저장 후 제품을 다시 불러온다. 이어버드에 바늘 옵션이 없고 아날로그 시계에 화면 점등이 없다. 맞지 않는 조작은 이유와 대안을 보여 준다.
- **검사 이름**  `S069 세 제품 옵션과 추천 컷 등록`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S069 " test/plan/07-wearables.test.mjs`
- **남길 증거**  세 제품의 옵션·컷 등록. 범위 밖 변경은 다음 회차 후보로 기록한다.

## S070

### 누적 여덟 제품 동작 검수 · B / 나눠서

- **입력과 의존성**  [S060](06-everyday.md#s060) · [S069](07-wearables.md#s069)
- **예정 인터페이스**  `checkArticulation(products, frames) → MotionReport`
- **할 일**  여덟 제품을 순환해 열고 새 세 제품은 가로·세로 영상으로 내보낸다. 각 관절의 시작·중간·끝과 역방향 탐색을 비교한다.
- **완료 검사**  여덟 제품이 모두 다시 열리고 새 영상 6편에 관통·좌우 반전·잘못된 시각·다른 제품의 효과음이 없다. 다른 제품으로 전환한 뒤의 자원 수도 기록한다.
- **검사 이름**  `S070 누적 여덟 제품 동작 검수`
- **개발 시 확인 명령**  `node --test --test-name-pattern="^S070 " test/plan/07-wearables.test.mjs`
- **남길 증거**  8종 전환과 새 영상 6편. 작업과 검증을 나눈 경우 미실행 항목을 따로 적는다.

## 구간 인계

**검수 질문**  케이스·스트랩·바늘의 위치가 시간을 앞뒤로 이동해도 일관적인가?

- 구간 명령은 `node --test test/plan/07-wearables.test.mjs`이다. 열 카드에 해당하는 실제 검사의 통과·실패·생략 수를 확인한다.
- 다음 담당자에게 여덟 제품의 관절·시각·좌우 검토 기록과 실패 프레임 항목을 전달한다. 사용자와 합의한 범위 외의 파일을 전송하지 않는다.
- 다음 구간은 [S071–S080 · 스니커즈·자동차와 10종 통합](08-complex.md)이다. 진행 허용 범위를 확인한 후 이어간다.
