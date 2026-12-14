# V2 분석과 제작기 설계안

[전체 계획](MASTER_PLAN.md) · [상세 카드](docs/superpowers/plans/2026-12-14-3d-ad-studio.md) · [검수 방법](TESTS.md)

## v2

### 현재 확인한 원본

계획 폴더와 같은 상위 폴더에 있는 `macbook-m6-motion-v2/`가 기준이다. 아래는 2026-12-14에 파일을 읽어 확인한 정보다. 이전 프로젝트의 결과 파일과 이번 개발의 시험 결과는 구분한다.

| 기준 항목 | 값 |
| --- | --- |
| 원본 ZIP | `macbook-m6-motion-v2/MacBook-M6-Pro-V2-Source.zip` |
| SHA-256 | `A4AEC34F4D898E2E99573FFA8DC464FB3B9C08ED5D89C79C5D18C5AD71A9B73B` |
| 대조 결과 | 압축본 안 38개 항목이 폴더의 동명 파일과 바이트 단위로 일치. ZIP에 MP4와 node_modules는 포함되지 않음 |
| 기준 HTML | `MacBook-M6-Pro-V2.html` · `MacBook-M6-Pro-Compare.html` |
| 기준 영상 | `MacBook-M6-Pro-V2-2160p120.mp4`, `MacBook-M6-Pro-V2-1080p120.mp4`, `MacBook-M6-Pro-V2-1080p60.mp4` |
| 기존 재생 규격 | 16:9, 120fps 기준 2,492프레임, 정확히 2,492÷120초, 약 20.767초 |
| 기존 도구 | V2 README의 Windows·Node.js 22, package.json의 three 0.180.0, esbuild 0.25.12, playwright-core 1.61.1 |
| 기존 검증 수단 | `test/film.test.mjs`의 11개 검사, `test/browser.mjs`, `test/compare.mjs`, `delivery.mjs`의 영상 검사 |

현재 기획 회차에 원본 소스와 ZIP을 읽고 비교했다. 프로그램 실행, npm 설치, 영상 생성, 위 테스트 재실행을 하지 않았다. 파일 해시가 달라졌다면 원본 변경인지 압축 방식의 차이인지 먼저 확인하고 기준으로 삼을 사본을 기록한다.

### 어떤 부분을 살리고 어디를 분리할까

| V2의 실제 파일 | 현재 동작 또는 제약 | 향후 대응 |
| --- | --- | --- |
| `src/studio.js` | `studio(canvas,live)`가 16:9 카메라와 `machine(set)`을 직접 생성하고 `draw`, `resize`를 제공 | S011·016·019에서 제품과 화면비를 입력으로 받고 자원 해제를 추가 |
| `src/machine.js`, `src/keyboard.js` | `chassis`, `hinge`, `touch`, `panel`과 키보드가 맥북에 맞춰짐 | S014·015에서 반사광과 키보드까지 맥북 모듈 소유로 제한 |
| `src/geometry.js`, `src/surface.js` | 절삭 모서리·원통·메시 병합과 변경 가능한 전역 셰이더 값 `U` | S011·013에서 형상 도구는 공유하고 변경 상태는 장면별로 분리 |
| `src/screen.js`, `src/desktop.js`, `src/drawing.js` | 부팅, 앱 화면, 제목, 로고를 코드로 그림 | S009·015·027에서 제품 화면과 공통 광고 문구의 책임 분리 |
| `src/timeline.js`, `src/optics.js` | 초 단위 10컷, 힌지와 카메라 속도, 컷을 넘지 않는 셔터 | S018·020에서 비교용 원래 시각 보존, S021–028에서 정수 프레임 연출 구성 |
| `src/sound.js` | `compose(rate,duration)`가 교차 배열 스테레오 PCM 합성 | S031–033에서 음악과 제품 이벤트를 분리하고 영상과 같은 시간표 사용 |
| `src/main.js`, `src/page.html` | 실시간 폭 상한 1920, 캡처 시 `window.drawFrame(t)`가 JPEG를 반환 | S033·036·043에서 실시간 품질 조정과 고정 규격 캡처를 분리 |
| `build.mjs`, `compare/` | esbuild로 독립 HTML 제작. 비교판에는 별도 V1 모듈이 포함됨 | S003·004에서 원래 비교 방식 보존, S020·042에서 V2 대조와 새 플레이어 분리 |
| `render.mjs` | 높이를 폭×9÷16으로 계산하고 폭을 32의 배수로 제한. `checks/sound.f32`와 출력 이름 고정 | S041·043·044에서 폭·높이를 직접 지정하고 작업 공간 분리. 1080 폭 세로 출력 허용 |
| `delivery.mjs` | 16:9 검증, 기존 MP4 파생본, 16.25초 대표 이미지 | S045·046에서 프로필 기반 검증과 프레임 선택으로 전환 |

원래 컷 순서는 `satin → inlay → ports → unfold → keys → desktop → spill → orbit → hero → close`이다. [비교 시점 11개](TESTS.md#reference)는 원본 README의 추천 시각 10개와 orbit의 추가 시점 1개다. S020에서 원래 맥북을 재현한 뒤 새 연출은 별도 프로젝트로 비교한다.

## 개발 작업 폴더

최초 계획의 `3d-ad-studio/`에 해당하는 폴더가 이 저장소 `3D_shorts_V01/`이다. `reference/manifest.json`에는 원본 38개 항목의 해시와 보관 여부가 들어 있다. 재빌드할 HTML 2개와 기존 프로젝트의 `.gitignore`를 제외한 35개 파일을 `reference/v2/`에 보관한다.

`src/project/`는 설정 검증, 인코딩, 프레임 규격과 시드를 담당한다. `direction.duration`이 숫자일 때 일반 규격을 적용한다. 비교 전용 값 `"v2"`는 16:9, 120fps만 허용하고 정확히 2,492프레임을 사용한다. v0 시험 초안은 `video`를 v1의 `output`으로 옮긴다. 아직 수동 연출 데이터는 빈 배열만 받는다.

`src/brand/`는 실제 글자 폭과 줄 높이로 문구를 배치한다. 한 항목이 세 줄을 넘거나 최소 글자 크기에서 상자를 벗어나면 경고한다. `src/review/`는 상품별 편집 상태, 시간 이동, 3D 미리보기, 타이틀과 V2 비교를 담당한다. 비교 화면의 왼쪽은 보관한 원본이고 오른쪽은 같은 시각에 그린 장면이다.

### 공통 렌더러와 상품 추가 방법

- `src/engine/studio.js`의 `createStudio(canvas, project, quality)`는 제품 ID로 인스턴스를 만든다. 각 캔버스가 장면, 셰이더 값, 렌즈와 반사 버퍼를 소유한다. `drawFrame(index)`와 `drawAt(seconds)`는 같은 장면 평가 경로를 사용한다. `resize`는 미리보기 크기를 조절하고 `output`에서는 설정 해상도를 유지한다. 교체 시 `dispose()`를 호출한다.
- 치수 입력은 mm이며 세계 좌표 1단위는 1cm다. +X는 오른쪽, +Y는 위, +Z는 정면 카메라 쪽이다. 캔은 Y축을 중심으로 회전하고 노트북 힌지는 X축 음의 방향으로 열린다. 함께 움직이는 형상끼리만 병합한다.
- `src/products/catalog.js`에 상품 ID, 이름, 기본 치수와 색을 넣는다. `src/products/index.js`에서 `{ id, defaults, validate, create }`를 등록한다. 등록 중복과 잘못된 옵션은 생성 전에 검사한다. [캔과 크림 용기](src/products/packaging/index.js)를 예시로 쓸 수 있다.
- `create(context, options)`가 반환할 필수 항목은 `root`, `bounds`, `anchors.full`, `actions`, `apply`, `dispose`다. 재생 가능한 상품에는 `sequence`에 길이, 컷 경계, 시각별 상태 함수, 대표 시점과 표식(`duration, cuts, sample, hero, markers`)을 정의한다. 매 시각에 관절과 경계를 다시 계산해야 역순 이동도 일치한다.
- 전체 컷의 `fitCamera`는 경계 상자의 여덟 모서리와 제목 여백을 기준으로 거리를 조정한다. 접사는 `detail`로 구분한다. `support`는 바닥 접점, `look`은 조명과 배경, `motion`은 셔터 구간 양쪽 자세를 제공한다. 부팅과 화면 반사 처리는 노트북 모듈에서만 생성한다.
- 상품별 기본 JSON을 `fixtures/projects/`와 `src/review/app.js`의 편집 목록에 추가하고 선택 이미지 생성과 포함 경로를 `test/renderer-browser.js`, `tools/compare-reference.mjs`, `tools/build-review.mjs`에서 확인한다. 실제 렌더링과 프로젝트 저장·복구를 모두 검사한다.

## 최초 기획의 폴더 구성

아래는 최초 제안이다. 현재 개발 위치와 구현 상태는 위 설명 및 [진행 기록](PROGRESS.md)을 따른다.

| 위치 | 용도 |
| --- | --- |
| `macbook-m6-motion-v2/` | 기존 작품, 비교판과 소스 보관. 읽기 전용 기준으로 취급 |
| `3d-ad-studio-plan/` | 현재 계획과 진행 기록. 새 모델은 HANDOFF.md부터 읽음 |
| `3d-ad-studio/` | 개발이 허용된 뒤 별도로 만들 작업 폴더 후보. 기존 동명 폴더가 있으면 내용 확인 후 결정 |
| 새 폴더의 `reference/v2/` | ZIP의 소스·설명서·잠금 파일·검사만 보관. 재빌드는 별도 임시 사본에서 수행 |
| `src/project/`, `src/brand/` | 입력 검증, 버전·저장, 프레임 시계, 문구 배치 |
| `src/products/`, `src/engine/` | 제품별 형상·동작과 장면·조명·카메라·렌즈 |
| `src/direction/`, `src/presets/`, `src/audio/` | 컷 구성, 레시피와 키 편집, 음악·효과음 |
| `src/editor/`, `src/player/` | 마우스 편집기와 단독 재생기. 공통 재생 시계 사용 |
| `src/export/`, `src/batch/`, `tools/` | 로컬 파일 출력과 검증, 작업 목록·재시도, Windows 실행 |
| `test/`, `fixtures/`, `evidence/` | 코드 검사, 입력 예시와 실제 검수 기록. 원본이나 배포용 자산과 분리 |

### 한 광고가 만들어지는 흐름

1. **프로젝트 읽기**  형식과 범위를 먼저 확인하고 제품 등록부에서 지원하는 옵션을 검사한다. 오류가 있으면 해당 입력 칸으로 돌려보낸다.
2. **촬영 계획 작성**  제품이 제공한 전체·세부 촬영 지점과 동작을 바탕으로 장면 길이, 카메라, 조명, 제목과 소리 사건을 정한다. 사용자가 직접 조정한 키는 보존한다.
3. **정확한 프레임 평가**  동일한 입력과 프레임 번호는 동일한 장면 상태를 만든다. 중간 프레임을 건너뛰거나 뒤로 가도 이전 호출에 의존하지 않는다.
4. **보기와 출력**  편집기는 가벼운 실시간 품질을 선택할 수 있다. HTML은 로컬 브라우저에서 같은 연출을 재생한다. MP4는 모든 프레임을 순서대로 가져와 오디오와 함께 인코딩한다. 포스터는 선택한 프레임을 별도로 그린다.
5. **검증과 확정**  출력마다 고유 임시 경로를 쓰고 실제 파일을 검사한다. 결과 목록에 검증을 통과한 파일만 완료로 기록한다. 배치는 동일한 단건 처리기를 순차 호출한다.

### 인수인계 시 보존할 공통 계약

| 이름 | 최소 정보와 약속 |
| --- | --- |
| `Project` | `schemaVersion`, `product.id`, `product.options`, `brand`, `direction`, `audio`, `output`, `seed`. 사용자 PC 절대 경로와 인증값을 넣지 않음 |
| `brand` | `name`, `productName`, `tagline`, `wordmark`, `color`. 지원하는 문자와 코드 도형으로 표시. HTML 문자열로 해석하지 않음 |
| `direction` | `duration`, `style`, `background`, `overrides`. 키는 안정적인 컷 식별자와 프레임 번호로 찾음 |
| `audio`, `output` | `track`, `musicGain`, `fxGain`, `muted`와 `aspect`, `size`, `fps`, `formats`. 실제 저장 위치는 실행 시 제공 |
| `Profile` | `width`, `height`, `fps`, `frameCount`, `duration`. 표준은 정수 초×FPS, V2 비교 전용은 2,492장 고정 |
| `ProductDefinition` | `id`, 옵션 명세와 기본값, `create(context, options)`. 옵션과 재질의 소유자는 해당 제품 |
| `ProductInstance` | `root`, `bounds`, `anchors`, `actions`, `apply(sample)`, `dispose()`. 전체 구도 지점은 필수. 화면·덮개·분해 지원은 선택 |
| `Film` / `Cut` | 프로필, 정렬된 컷, 제목과 소리 사건. 컷의 `startFrame` 포함, `endFrame` 제외. 빈 프레임·중복 금지 |
| `SceneSample` / `Studio` | `sampleFilm(film, frame)`이 카메라·동작·조명·문구 상태 결정. `drawFrame(frame)`, `resize(width,height)`, `dispose()`가 같은 정의 사용 |
| `StereoPCM` | 48,000Hz, 좌우 교차 Float32 표본. 영상과 같은 시간 원점. 무음도 기본 길이 유지 |
| `ExportJob` / `ExportResult` | 고유 ID, 입력 사본·규격·요청 형식·별도 임시 위치. 형식별 성공·실패, 상대 경로, 해시, 검사 결과 |
| `BatchPlan` | 정규화된 요청·버전·시드에서 구한 작업 키와 원본 행 목록. 재개 시 기존 파일의 식별 정보와 실제 상태 대조 |
| `Issue` | 문제 경로, 원인, 사용자에게 보여 줄 수정 방법. 오류가 있는 입력으로 기존 파일 교체 금지 |

치수 입력은 mm, 시간은 프레임과 초, 사용자 회전값은 도 단위를 제안한다. 내부 렌더링은 한 좌표계와 라디안을 사용한다. V2의 기존 장면 단위 변환은 맥북 모듈 안에서 처리하고 카메라·조명·거리도 함께 맞춘다. 구체적인 배율은 S013–020에서 측정해 원래 화면 구도를 보존한다.

## profiles

### 영상 규격 제안

| 화면비 | 기본 크기 | 고해상도 | 쓰임새 예시 |
| --- | --- | --- | --- |
| 16:9 | 1920×1080 | 3840×2160 | 가로 광고 |
| 9:16 | 1080×1920 | 2160×3840 | 짧은 세로 광고 |
| 1:1 | 1080×1080 | 2160×2160 | 정사각형 피드 |
| 4:5 | 1080×1350 | 2160×2700 | 세로 피드 |

정사각형과 4:5는 가로 1080 또는 2160 기준의 제안 규격이다. 화면비를 강제로 늘여 맞추지 않는다. 표준 4비율 × 2크기 × 4프레임률 × 5길이 = **160조합**이다. 원래 V2의 약 20.767초는 이 조합과 분리한다.

- 5초·60fps는 0–299번 총 300장이다. 마지막 프레임을 재생 길이와 같은 시각에서 한 번 더 그리지 않는다.
- 영상은 H.264, yuv420p, BT.709, AAC 스테레오 48kHz를 초기 목표로 둔다. 포스터는 PNG다.
- 처음 도구 준비에는 패키지 다운로드 또는 로컬 캐시가 필요할 수 있다. 이후 편집과 인코딩은 PC 내부에서 수행한다. 단독 HTML 재생은 제작용 로컬 서비스와 FFmpeg를 필요로 하지 않는 것이 목표다.
- 미리보기 속도, 최종 렌더 속도, 파일 FPS와 플레이어의 실제 재생 성능을 각각 기록한다. 고해상도 지원은 S049·092·095의 실측 결과를 기준으로 표시한다.

## 제품 10종 초안

| ID | 제품 | 가장 중요한 표현 | 카드 |
| --- | --- | --- | --- |
| `macbook` | 맥북 | 금속 결, 힌지, 키보드 반사, 부팅과 화면 발광 | S014–020 |
| `phone` | 스마트폰 | 렌즈와 앞뒤 전환 | S051–052 |
| `perfume` | 향수 | 유리 두께, 액체, 캡 | S053–054 |
| `cosmetic` | 화장품 크림 용기 | 뚜껑 회전, 무광과 유광 | S055–056 |
| `can` | 음료 캔 | 곡면 인쇄와 물방울 | S057–058 |
| `smartwatch` | 스마트워치 | 점등과 밴드 곡률 | S061–062 |
| `earbuds` | 무선 이어버드와 케이스 | 좌우 형상과 순차 인출 | S063–065 |
| `watch` | 아날로그 시계 | 눈금, 바늘, 링크와 가죽 밴드 | S066–068 |
| `sneaker` | 스니커즈 | 곡면과 직물, 끈, 좌우 한 켤레 | S071–074 |
| `car` | 콘셉트 자동차 | 차체 곡면, 유리, 조명, 바퀴 | S075–078 |

모든 제품을 같은 시간과 품질로 완성할 수 있다고 가정하지 않는다. S050에서 실제 제작 비용과 우선순위를 재평가한다. 제품을 바꿀 때는 해당 카드와 비교 기준, 카탈로그 예제, 테스트 행렬을 함께 조정한다.
