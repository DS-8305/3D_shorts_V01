# 3D Shorts · 쇼핑 쇼츠 스튜디오

상품과 광고 레시피를 고르면 카메라와 장면 순서가 자동으로 구성됩니다. 브랜드와 색상을 바꾸고, 카메라를 드래그해 구도를 잡고, 음악과 효과음을 조절할 수 있습니다. **[스튜디오 HTML 다운로드](https://github.com/DS-8305/3D_shorts_V01/raw/refs/heads/main/preview/3D_shorts_V01.html)** 후 WebGL 2를 지원하는 Chrome이나 Edge로 여세요. 이 파일 하나로 오프라인에서도 실행됩니다.

![유자 스파클링 세로 광고와 열 가지 상품 선택 화면](evidence/review.jpg)

## 0.15.0 · 사진 한 장으로 AI 360° 회전

[Windows 실행기](start-studio.bat)에서 **사진으로 20초 쇼츠**를 열고 한 장을 넣으세요. **사진 한 장 입체화 → AI 360° 회전 → 편집기에 적용**을 선택하면 이 PC에서 상품의 형태와 색을 추정합니다. 제품 분류를 고를 필요가 없습니다. 새 모델을 만들려면 소스 폴더에서 `npm ci`와 `npm run setup:vision`을 한 번 실행하세요. Windows ZIP에는 가중치가 포함되어 있습니다.

회전 슬라이더와 각도 버튼으로 결과를 확인하세요. 사진에 없는 옆면과 뒷면은 AI가 추정하므로 인쇄, 단자, 투명 재질과 겹친 부분은 실제와 다를 수 있습니다. 여러 제품이 겹쳐 있다면 **윤곽 직접 보정 → 한 제품 선택**으로 한 개만 남기세요. **AI 360° 회전**을 끄면 촬영 방향에 가까운 연출을 사용할 수 있습니다.

[사용법과 한계](docs/relief.md) · [편집용 360° 시계](examples/turntable.json) · [기존 입체화 예제](examples/relief.json)

![같은 사진에서 만든 시계와 캔의 회전 장면](evidence/photos/turntable.jpg)

## 0.13.0 · 투명 립 틴트와 실제 상세페이지 사진

**사진으로 20초 쇼츠**에서 **사진 한 장 입체화**를 끄고 **립 틴트 · 투명 사각**을 선택한 다음 편집기에서 안쪽 색, 케이스 굴곡과 금속 캡을 조절할 수 있습니다. 긴 상세 이미지는 위치 슬라이더로 이동해서 사용할 사진을 드래그하세요. **색 찍기**로 원하는 색을 사진에서 직접 선택할 수 있습니다. 사진이 없으면 **크림 용기 → 화장품 용기**에서 틴트로 바꾸세요.

[사용법과 실제 상품 사진 시험](docs/tint.md) · [편집용 예제](examples/tint.json)

![가상 상품으로 확인한 캡, 내용물, 개봉, 팁과 마무리 장면](evidence/photos/tint.jpg)

## 상품 사진으로 20초 쇼츠 만들기

**[Windows 실행기](start-studio.bat) → 사진으로 20초 쇼츠**에서 상품 사진 1~6장을 선택하세요. 배경과 제품 영역을 분석하고 문구와 윤곽에 따라 3D 모델을 추천합니다. **글자만 읽기**로 상세페이지의 설명을 따로 불러올 수 있습니다. 추천 내용을 확인한 후 **편집기에 적용**하거나 **MP4 만들기**를 누르세요.

기본 출력은 **세로 1080×1920 · 20초 · 120fps**입니다. 템플릿이나 **사진만 사용**을 선택하려면 **사진 한 장 입체화**를 끄세요. 단독 HTML에서는 설명을 붙여 넣고 프로젝트, HTML과 PNG를 저장할 수 있습니다. Windows의 글자 인식과 MP4 제작은 [로컬 실행 환경](docs/windows.md)을 사용합니다.

[사진 쇼츠 사용법](docs/story.md) · [편집용 프로젝트 JSON](examples/photo-story.json) · [20초 MP4](evidence/photos/story.mp4) · [검증 결과](evidence/photos/README.md)

![유자 스파클링 사진 3장과 3D 장면을 조합한 20초 광고](evidence/photos/story.jpg)

## 사진 한 장을 마무리나 제품 표면에 넣기

**상품 선택 → 상품 사진 넣기**에서 JPG·PNG·WebP를 열거나, 캡처한 사진을 **Ctrl + V**로 붙여 넣으세요. 필요한 부분을 드래그한 후 **적용**을 누르세요. 사진에서 추출한 색을 제품과 브랜드에 적용할 수 있습니다. [사진 사용법과 지원 범위](docs/photos.md)

| 예시 | 사진이 들어가는 곳 | 설정 열기 | 영상 |
| --- | --- | --- | --- |
| 유자 스파클링 | 마무리 장면 | [프로젝트 JSON](examples/photo-can.json) | [세로 MP4](evidence/photos/can.mp4) |
| 프리즘 폰 | 움직이는 스마트폰의 화면 | [프로젝트 JSON](examples/photo-phone.json) | [세로 MP4](evidence/photos/phone.mp4) |

![스마트폰 화면에 넣은 시계 이미지](evidence/photos/phone.jpg)

일반 광고 10종에서 사진을 마지막 장면에 넣을 수 있습니다. 캔·향수·크림·스마트폰은 표면에도 적용할 수 있습니다. 사진 한 장의 선택 영역이 프로젝트에 내장됩니다. 두 예제는 저장소의 기존 상품 렌더 이미지를 입력으로 사용했습니다.

## Windows에서 시작하기

1. **[첫 광고 안내서](docs/first-ad.md)**에서 한글 향수 광고를 만들어 보세요. [5초 완성 영상](evidence/qa/first-ad.mp4)과 [편집 설정](examples/first-ad.json)을 함께 제공합니다.
2. MP4와 일괄 제작을 쓰려면 [Windows 준비](docs/windows.md)에 따라 처음 한 번 `npm ci`를 실행하고 FFmpeg와 FFprobe를 준비합니다. 이후에는 [start-studio.bat](start-studio.bat)을 더블클릭합니다. 종료할 때는 실행 창에 Q를 입력하고 Enter를 누릅니다.
3. [20초·120fps 음료 캔](evidence/qa/videos/M4-can.mp4)과 [4K·120fps 노트북](evidence/qa/videos/M5-macbook.mp4)을 포함한 [실제 8편과 설정](evidence/qa/media.md)을 확인하세요. 같은 PC에서 인코딩한 파일이라도 실시간 재생 중에는 프레임이 건너뛰어질 수 있습니다.

[검수표](evidence/qa/review.html)는 저장소를 내려받아 로컬에서 여세요. 열 상품의 영상을 재생하면서 50개 항목과 V2 기준 장면 2개를 검토할 수 있습니다. [인수 판정](docs/acceptance.md)과 [제약 사항](docs/limitations.md)에는 확인된 부분과 남은 사람 검수를 구분했습니다.

## 여러 상품의 광고를 한 번에 만들기

1. [Start-3D-Shorts.cmd](Start-3D-Shorts.cmd)를 실행하고 표시된 주소를 Chrome이나 Edge에서 엽니다. 일반 광고의 길이·FPS·해상도와 브랜드를 정한 뒤 상단의 **일괄 제작**을 누릅니다. 따로 내려받은 편집기 HTML에서는 일괄 제작을 실행할 수 없습니다.
2. **행 추가**로 상품·색상·문구·화면비를 입력하거나 **CSV · JSON 열기**에서 [예시 JSON](fixtures/batch/sample.json)을 선택합니다. 빈칸은 편집기의 값을 사용합니다. 다른 상품을 지정하면 해당 상품의 치수와 제품 색상을 기본으로 사용하고 카메라 키는 초기화합니다.
3. **행별 지정**은 예시의 세 행을 각각 만듭니다. **모든 색상 × 화면비**는 상품명·문구·시드를 상품별로 유지하면서 두 상품에 세 색상과 두 화면비를 적용합니다. **수량 확인**을 누르면 중복을 제거한 광고 12건과 세 형식의 파일 36개, 파일명과 예상 시간·공간이 보입니다. 시간은 FHD 측정값으로 추정합니다.
4. 형식을 고르고 수량을 다시 확인한 뒤 **일괄 제작 시작**을 누릅니다. 한 번에 한 광고를 만듭니다. **현재 작업 후 멈춤**, **현재 취소**, **전체 취소**를 구분해 사용하세요. 실패하거나 취소한 작업은 체크한 다음 **선택 재시도**를 누릅니다.
5. 재시작했을 때는 **일괄 제작 → 진행 및 결과 → 저장 기록 → 기록 불러오기**에서 해당 목록을 선택하고 **남은 작업 재개**를 누릅니다. 확인된 파일은 보존하고 누락되거나 손상된 형식만 다시 출력합니다. 같은 목록을 다시 제출해도 검증한 결과는 유지됩니다.
6. **진행 및 결과**에서 MP4와 PNG를 열거나 HTML을 내려받습니다. **편집**은 해당 광고의 제작 설정을 불러옵니다. 기본 저장 위치인 `exports/batch-…/`의 `index.html`과 `results.json`은 결과 폴더 전체를 함께 옮기면 다른 PC에서도 쓸 수 있습니다.

**입력 표**는 UTF-8 CSV 또는 객체 배열 JSON입니다. CSV 첫 행에 `product,color,productName,tagline,aspect,seed,name` 또는 `제품,색상,제품명,문구,비율,시드,파일명`을 사용하세요. 필요한 열만 넣어도 됩니다. 제품은 [10가지 ID](fixtures/catalog/index.json), 색상은 `#RRGGBB`, 비율은 `9:16`, `16:9`, `1:1`, `4:5` 중에서 고릅니다. 시드는 0부터 4294967295까지의 정수입니다. 파일명에는 폴더와 확장자를 생략하세요. 모든 조합 모드에서는 파일명 뒤에 비율과 식별자가 붙습니다. [한글 CSV 예시](fixtures/batch/korean.csv)에는 오류 표시를 확인하도록 4행에 잘못된 상품 ID를 넣었습니다.

**내 설정 · 브랜드 재사용**에서 브랜드 색상과 문구만 저장하거나 연출까지 넣어 JSON으로 저장할 수 있습니다. 다른 상품에 적용할 때는 해당 상품의 형상과 색상을 유지합니다. 제품별 카메라 키는 같은 상품에만 적용됩니다.

[일괄 제작 화면과 복구 검증](evidence/batch/recovery.md) · [세로 캔 광고](evidence/batch/sunset.mp4) · [가로 시계 광고](evidence/batch/watch.mp4)

## 같은 브랜드로 만든 상품 10종

[상품별 영상과 편집용 설정](evidence/products/ten.md) · [화면비 4종 비교 ①](evidence/products/ten/ratios-1.jpg) · [화면비 4종 비교 ②](evidence/products/ten/ratios-2.jpg) · [자동 구도와 카메라 편집 결과](evidence/products/ten/edits.jpg)

| 새 상품 | 바꿀 수 있는 것 | 완성 영상 | 편집용 설정 |
| --- | --- | --- | --- |
| 스니커즈 | 길이·발볼·높이·밑창 두께, 색상, 한 짝 또는 한 켤레 | [5초 세로](evidence/products/ten/sneaker.mp4) | [플로우 러너](fixtures/projects/sneaker.json) |
| 콘셉트 자동차 | 전장·전폭·전고, 도장과 휠 색상, 전진 또는 정차 | [5초 세로](evidence/products/ten/car.mp4) · [15초 가로](evidence/products/ten/car-wide.mp4) | [세로](fixtures/projects/car.json) · [가로](evidence/products/ten/car-wide.json) |

[스니커즈 편집 화면](evidence/products/ten/editor.jpg)에서 **배치**를 한 짝으로 바꾸면 신발이 회전하며 측면을 보여 줍니다. 자동차는 **차량 동작**을 정차로 바꾸면 바퀴가 멈추고 카메라와 조명이 움직입니다. 상품 버튼에 마우스를 올리면 추천 장면과 지원하지 않는 동작을 볼 수 있습니다.

## 20초짜리 세로 쇼츠 편집하기

[아날로그 시계 MP4](evidence/products/watch-20s-120.mp4) · [영상에서 뽑은 9장면](evidence/products/decoded-watch-20s.jpg) · [편집기 화면](evidence/products/wearable-editor.jpg)

1. [시계 설정 JSON](fixtures/projects/watch-20s-120.json)을 다운로드해 **설정 열기**에서 불러오세요. 가죽 밴드와 연속 이동 초침, 7개 장면이 준비됩니다.
2. **시작 시각**을 정하고 타임라인을 이동해 보세요. 시계는 영상에서 지난 시간만큼 움직입니다. **밴드 재질**을 금속으로 바꾸면 링크가 보입니다.
3. **재생 시간** 20초, **FPS** 120, **화면비** 9:16, **해상도** FHD를 확인하세요. 로컬 편집기에서 MP4로 내보내면 1080×1920, 총 2,400프레임입니다. 미리보기와 플레이어의 재생 속도는 기기 성능에 따라 달라집니다.

## 다른 상품의 5초 쇼츠

**[시계와 이어버드 세로·가로 영상 6편](evidence/products/eight.md)** · [세로 18장면](evidence/products/decoded-vertical.jpg) · [가로 18장면](evidence/products/decoded-horizontal.jpg)

**[기존 상품 5종의 25장면](evidence/products/decoded.jpg)** · [네 가지 화면비로 비교하기](evidence/products/overview.jpg) · [기존 상품 설정과 검수 기록](evidence/products/five.md)

| 상품 | 설정에서 바꿀 수 있는 것 | 세로 영상 | 편집용 설정 |
| --- | --- | --- | --- |
| 스마트워치 | 화면 표시, 시작 시각, 밴드 길이와 색상 | [크라운과 화면 점등](evidence/products/smartwatch-9x16.mp4) | [열기](fixtures/projects/smartwatch.json) |
| 이어버드 | 좌우 색상, 열림 각도, 공개 후 복귀 여부 | [케이스와 좌우 유닛](evidence/products/earbuds-9x16.mp4) | [열기](fixtures/projects/earbuds.json) |
| 아날로그 시계 | 다이얼 색상, 밴드, 시작 시각과 바늘 동작 | [금속 밴드와 초침](evidence/products/watch-9x16.mp4) | [열기](fixtures/projects/watch.json) |
| 스마트폰 | 두께와 모서리 반경, 화면의 브랜드와 문자 로고 | [렌즈에서 화면으로](evidence/products/phone.mp4) | [열기](fixtures/projects/phone.json) |
| 향수 | 병의 폭과 깊이, 액체 색상과 채움 비율 | [캡과 노즐](evidence/products/perfume.mp4) | [열기](fixtures/projects/perfume.json) |
| 크림 용기 | 지름과 높이, 무광·유광·금속 테두리 | [회전 뚜껑과 크림](evidence/products/cosmetic.mp4) | [열기](fixtures/projects/cosmetic.json) |
| 음료 캔 | 지름과 높이, 인쇄 색상과 물방울 표시 | [손잡이와 곡면 인쇄](evidence/products/can.mp4) | [열기](fixtures/projects/can.json) |
| 노트북 | 가로·깊이·두께와 금속 색상 | [펼치기와 화면 켜짐](evidence/products/macbook.mp4) | [열기](fixtures/projects/mac-vertical.json) |

원하는 JSON을 내려받아 편집기의 **설정 열기**에서 불러오세요. 열 상품은 코드로 만든 3D 모델입니다. 상세페이지 사진을 자동으로 모델로 변환하는 기능은 없습니다.

## 광고 파일 만들기

**Windows에서 MP4까지 만들려면** [설치 및 진단](docs/windows.md)을 확인한 다음 [기존 시작 파일](Start-3D-Shorts.cmd) 또는 [새 시작 파일](start-studio.bat)을 실행합니다. 두 파일은 같은 편집기를 엽니다.

**HTML 하나로 작업하려면** 위 스튜디오를 다운로드해 브라우저에서 직접 여세요. 별도 설치 없이 광고용 HTML과 PNG를 만들 수 있습니다. MP4에는 로컬 편집기와 FFmpeg, FFprobe가 필요합니다.

1. 상품과 레시피를 고르고 **내보내기**를 누릅니다. HTML, MP4, PNG 중 필요한 형식을 선택합니다. 이 창에서 바꾼 화면비·해상도·FPS는 이번 출력에만 적용됩니다.
2. PNG는 자동 선택, 현재 장면, 직접 지정 중 하나를 고릅니다. 5초 60fps라면 프레임 번호는 0~299입니다. 제목은 장면에 맞추거나 강제로 켜고 끌 수 있습니다. **검토용 PNG에 안전선 표시**는 기본으로 꺼져 있습니다.
3. 로컬 편집기의 기본 위치는 프로젝트의 `exports` 폴더입니다. 하위 폴더 이름을 입력하거나 비워 두세요. 다른 위치를 기본으로 쓰려면 `npm start -- "D:\쇼핑 광고"`처럼 실행하세요. 매번 새 작업 폴더가 생깁니다.
4. MP4는 **시간 측정**으로 현재 PC의 처리 속도와 대략적인 시간·여유 공간을 확인할 수 있습니다. **내보내기 시작** 후 창을 닫아도 로컬 작업은 계속됩니다. 제출한 설정은 그대로 유지됩니다. 다시 열면 진행률, 취소 버튼 또는 완료 파일을 볼 수 있습니다.
5. 로컬 작업은 검증을 마치면 자동 저장됩니다. **다운로드**는 사본을 추가로 받는 버튼입니다. 파일로 직접 연 편집기에서는 결과마다 **다운로드**를 눌러 보관하세요.

### 이전 출력 예시 · 영상, HTML, PNG 한 세트

각 행의 세 파일은 독립적으로 열 수 있습니다. GitHub의 파일 화면에서는 원본 다운로드 버튼을 이용하세요.

| 상품 | 화면비와 크기 | 영상 | 독립 재생 | 포스터 |
| --- | --- | --- | --- | --- |
| 유자 스파클링 | 9:16 · 1080×1920 | [MP4](evidence/export/can.mp4) | [HTML](evidence/export/can.html) | [PNG](evidence/export/can.png) |
| 데일리 크림 | 4:5 · 1080×1350 | [MP4](evidence/export/cream.mp4) | [HTML](evidence/export/cream.html) | [PNG](evidence/export/cream.png) |
| 하루를 여는 노트북 | 9:16 · 1080×1920 | [MP4](evidence/export/notebook.mp4) | [HTML](evidence/export/notebook.html) | [PNG](evidence/export/notebook.png) |
| 같은 노트북의 가로판 | 16:9 · 1920×1080 | [MP4](evidence/export/notebook-wide.mp4) | [HTML](evidence/export/notebook-wide.html) | [PNG](evidence/export/notebook-wide.png) |

[편집기 내보내기 화면](evidence/export/panel.png) · [실제 파일 검사와 측정 한계](evidence/export/macbook.md)

### 저장한 JSON으로 내보내기

```powershell
npm run export -- fixtures/projects/watch-20s-120.json "exports/시계 20초" --formats mp4
npm run export -- fixtures/projects/can.json "exports/첫 광고"
npm run export -- fixtures/projects/editor-example.json "exports/포스터" --formats png --frame 231 --title off
npm run export -- fixtures/projects/mac-vertical.json "exports/세로" --formats html,mp4 --name "노트북 소개"
```

형식을 생략하면 JSON의 `output.formats`를 사용합니다. PNG에만 `--frame`, `--title auto|on|off`, `--guides`를 지정할 수 있습니다. 기준 비교용 V2는 편집기와 마찬가지로 무음이고, 일반 광고는 프로젝트의 음악·효과음 설정을 사용합니다.

## 첫 쇼츠 만들기

1. **상품 선택**에서 열 상품 중 하나를 고르세요. 처음에는 유자 스파클링의 5초 세로 광고가 제품 소개 장면에 멈춰 있습니다. 화면이나 재생 버튼을 누르면 처음부터 재생됩니다.
2. **제품 색상**과 치수(mm)를 정하고 브랜드, 제품명, 문자 로고와 광고 문구를 입력하세요. **문구 예시**를 누르면 상품에 맞는 한글 예시가 채워집니다. 잘못 입력했다면 **입력 복구**로 마지막 유효한 상태로 돌아가세요. 캔과 크림 용기, 향수는 라벨이 바뀌고 스마트폰에는 화면 문구가 반영됩니다. **타이틀 시안**에서 글자 크기와 줄바꿈을 살펴보세요.
3. **광고 레시피**에서 5초, 15초, 30초 중 하나를 고르세요. **적용 전으로**를 누르면 이 상품에 첫 레시피를 적용하기 전의 길이·화면비·스타일·배경으로 돌아갑니다. 색상과 브랜드, 카메라 편집은 유지됩니다.
4. **화면비**에서 9:16, 16:9, 1:1, 4:5 중 하나를 고르고 길이, 해상도와 FPS를 설정하세요. **3D 미리보기**에서 스페이스바로 재생과 정지, 좌우 방향키로 한 프레임씩 이동할 수 있습니다.
5. **장면표**에서 컷별 시작·중간·마지막 장면을 비교하세요. 축소판을 누르면 해당 프레임에서 편집할 수 있습니다. **카메라 편집**에서 **회전**, **이동**, **확대**를 고르고 화면을 드래그하세요. 놓는 순간 현재 프레임에 키가 저장됩니다. **초점 선택**은 제품 표면을 클릭하세요. 화각과 가감속 등 숫자와 메뉴를 수정한 뒤에는 **현재 키 잠금**을 누르세요.
6. **배경음악**에서 리듬 또는 잔잔한 곡을 고르고 음악과 효과음의 크기를 따로 조절하세요. **음악 끄기**를 고르면 효과음만 남습니다. **음소거**는 둘 다 끄고 기존 설정을 기억합니다. 재생 버튼을 누른 뒤부터 소리가 납니다.
7. **JSON 저장**으로 현재 상품의 설정을 보관하고 **설정 열기**로 이어서 편집하세요. 상품을 전환하면 직접 편집한 문구와 스타일·출력·음향 설정이 유지됩니다. 기본 예시 문구는 새 상품에 맞춰 바뀝니다. 상품 치수와 전용 옵션은 기본값으로 바뀌고 카메라 키는 초기화됩니다. **실행 취소**로 이전 상품과 키를 복구할 수 있습니다. 탭을 닫기 전에 저장하세요. 상단 화살표는 실행 취소와 다시 실행입니다. 입력칸 밖에서는 Ctrl+Z와 Ctrl+Shift+Z로도 조작할 수 있습니다.

원형 용기의 깊이는 지름과 같습니다. 캔 높이는 지름의 1.5~3.5배로 입력하세요. 이 범위를 벗어나거나 다른 상품의 옵션이 들어간 JSON은 열 때 해당 항목을 알려 줍니다. **새로 만들기**는 선택한 상품의 초기 예시로 돌아갑니다. [작은 화면](evidence/products/mobile.jpg)에서는 상단 **+** 버튼입니다.

### 편집 예시와 소리 듣기

[온결 데일리 크림 프로젝트](fixtures/projects/editor-example.json)를 다운로드한 뒤 **설정 열기**로 불러오세요. 5초 세로 영상의 뚜껑이 열리는 컷에 키 3개가 들어 있습니다. [카메라 편집 화면](evidence/editor/camera.jpg)과 [모바일 화면](evidence/editor/mobile.jpg)도 확인할 수 있습니다.

- [스파클링 캔 · 리듬과 회전 효과음](evidence/editor/pulse.wav)
- [크림 용기 · 잔잔한 곡과 뚜껑 효과음](evidence/editor/ambient.wav)

두 파일은 각각 5초, 48kHz 스테레오 WAV입니다. 편집기는 음악과 효과음을 직접 합성하므로 별도 다운로드가 필요 없습니다.

## 레시피 고르기

모든 상품에서 공통으로 쓸 수 있습니다. 아래 세 상품의 장면표는 레시피의 구성 예시입니다.

| 레시피 | 구성 | 연출 | 스파클링 캔 | 크림 용기 | 노트북 |
| --- | --- | --- | --- | --- | --- |
| 5초 세로 공개 | 9:16 · 3컷 | 미니멀 · 그라데이션 | [접사와 회전](evidence/direction/can-reveal.jpg) | [뚜껑 열기](evidence/direction/cosmetic-reveal.jpg) | [화면 펼치기](evidence/direction/macbook-reveal.jpg) |
| 15초 제품 소개 | 16:9 · 5컷 | 럭셔리 · 검정 | [라벨 한 바퀴](evidence/direction/can-intro.jpg) | [용기와 각인](evidence/direction/cosmetic-intro.jpg) | [포트와 부팅](evidence/direction/macbook-intro.jpg) |
| 30초 상세 시연 | 16:9 · 8컷 | 미래형 · 그라데이션 | [금속과 인쇄](evidence/direction/can-demo.jpg) | [크림 질감](evidence/direction/cosmetic-demo.jpg) | [상판 분리와 복귀](evidence/direction/macbook-demo.jpg) |

**연출 스타일**과 **배경**은 따로 선택할 수 있습니다. [검은 캔으로 비교한 9가지 조합](evidence/direction/styles.jpg)과 [긴 한글 제목을 배치한 네 화면비](evidence/direction/titles.jpg)를 참고하세요. 10초와 20초 구성도 재생 시간 메뉴에서 선택할 수 있습니다.

**카메라 편집**에서 ◆는 잠금이 적용된 컷입니다. 편집한 키는 컷 시작부터 센 프레임 번호로 저장합니다. 스타일만 바꾸면 컷 길이에 맞춰 키의 위치가 조정됩니다. 길이나 FPS가 바뀌어 범위를 벗어나면 경고가 뜨며, 원래 설정으로 돌아가면 키가 다시 적용됩니다. 키 옆의 ×는 개별 잠금을 풀고 **컷 초기화**는 선택한 컷의 카메라를 자동 설정으로 되돌립니다.

## 프로젝트 예시

| 예시 설정 | 주요 장면 | 해상도 | FPS | 길이 | 프레임 |
| --- | --- | --- | ---: | ---: | ---: |
| [스니커즈](fixtures/projects/sneaker.json) | [신발끈·직물·안감](evidence/products/ten/sneaker-detail.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [콘셉트 자동차](evidence/products/ten/car-wide.json) | [라이트 점등과 주행](evidence/products/ten/decoded-wide.jpg) | 1920 × 1080 | 30 | 15초 | 450 |
| [아날로그 시계](fixtures/projects/watch-20s-120.json) | [가죽 밴드와 태엽 감기](evidence/products/decoded-watch-20s.jpg) | 1080 × 1920 | 120 | 20초 | 2,400 |
| [스마트워치](fixtures/projects/smartwatch.json) | [점등과 문자판](evidence/products/wearable-dials.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [이어버드](fixtures/projects/earbuds.json) | [좌우 순차 공개](evidence/products/earbuds-motion.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [스마트폰](fixtures/projects/phone.json) | [후면 렌즈와 화면](evidence/products/phone-views.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [향수](fixtures/projects/perfume.json) | [액체와 유리](evidence/products/perfume-fill.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [스파클링 캔](fixtures/projects/can.json) | [캔 윗면 접사](evidence/products/macro.jpg)와 [회전](evidence/products/can-spin.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [크림 용기](fixtures/projects/cosmetic.json) | [뚜껑 열기](evidence/products/cosmetic-top.jpg)와 [제품 소개](evidence/products/cosmetic-9x16.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [노트북 일반 광고](fixtures/projects/mac-default.json) | 화면 펼치기와 부팅 | 1920 × 1080 | 60 | 15초 | 900 |
| [노트북 V2 기준](fixtures/projects/mac-reference.json) | 원래 10컷과 고정 타이틀 | 1920 × 1080 | 120 | 약 20.767초 | 2,492 |

**0.13.0**에서는 열 상품의 3D 미리보기와 소리, 장면표, 카메라 편집과 JSON 저장을 지원합니다. **미리보기**의 자동·고화질·경량은 화면에 그리는 해상도를 바꿉니다. 자동 모드는 기기가 느리면 경량으로 전환합니다. **안전선**을 켜면 마무리 장면의 제목과 제품 영역이 보입니다. 이 설정들은 화면 아래의 실제 재생 속도와 함께 편집기에만 표시됩니다. 프로젝트의 출력 해상도와 FPS는 오른쪽 설정에서 정합니다. 개별 광고를 HTML·MP4·PNG로 저장할 수 있습니다.

## 기준 영상과 비교하기

**V2 비교** 탭에서 썸네일을 선택하고 경계선을 움직이면 원본과 새 렌더러를 같은 시점에서 비교할 수 있습니다. **원본 재생**은 새 탭에서 V2 영상을 열며 M 키로 소리를 켭니다. 새 렌더러에서 같은 시간표를 무음으로 보려면 **노트북 → V2 기준**을 선택하세요. 일반 광고 편집값과 기준 설정은 따로 보관됩니다.

[11개 장면 좌우 비교](evidence/renderer/index.html) · [측정값](evidence/renderer/comparison.json) · [검사 결과](TESTS.md#s020) · [진행 기록](PROGRESS.md)

## 소스에서 재현하기

Windows, Node.js 22.23.2, npm 10과 Chrome에서 확인했습니다. 첫 설치에는 인터넷 또는 npm 캐시가 필요합니다. 저장소 루트에서 아래 순서로 실행합니다.

```powershell
npm ci
npm run preflight
npm test
npm run check:project
npm run check:reference
npm run check:renderer
npm run check:direction
npm run check:editor
npm run check:review
```

- `npm start`로 편집기를 빌드한 뒤 터미널에 표시되는 로컬 주소를 여세요. 서버는 이 PC의 127.0.0.1에서 단일 HTML만 제공합니다. Ctrl+C로 종료합니다.
- `npm run preflight`는 패키지 버전, 브라우저, WebGL 2, FFmpeg, FFprobe, libx264, AAC를 점검합니다. Edge만 쓰려면 `$env:BROWSER = 'msedge'`를 지정합니다. FFmpeg와 FFprobe가 PATH에 없으면 각각 `FFMPEG_PATH`와 `FFPROBE_PATH`로 실행 파일 위치를 지정할 수 있습니다. 이 두 도구 없이도 HTML 검수는 가능합니다.
- `npm test`는 S001–S100의 테스트 101개를 실행합니다. 설정, 형상, 프레임 계산과 저장된 비교 자료를 점검합니다. 표준 160종은 화면비 4종 × 크기 2종 × FPS 4종 × 길이 5종의 계산 검사입니다. 열 상품에 이 규격을 적용해 3가지 스타일을 포함한 총 4,800개 시간표의 컷별 시작·중간·끝을 점검합니다.
- `npm run check:project`는 노트북 일반 광고와 V2의 규격을 비교합니다. 다른 상품은 `npm run check:project -- fixtures/projects/can.json`처럼 개별 검사할 수 있습니다.
- `npm run check:reference`는 [기준 소스](reference/manifest.json)의 해시를 확인한 뒤 임시 폴더에서 오프라인 설치와 빌드, V2 단위 검사 11개와 브라우저 검사 2종을 수행합니다. 성공하면 단독·비교용 HTML을 `dist/reference/`에 만들고 [검사 기록](evidence/reference/tests.json)을 갱신합니다.
- `npm run check:renderer`는 WebGL 2에서 세 상품을 실제로 그리고 기준 11장, 전체 시간표, 컷 전환과 자원 해제를 검사합니다. `evidence/renderer/`의 이미지와 결과를 갱신합니다. 원본 기준 이미지를 다시 정할 때만 이 명령 전에 `npm run reference:frames`를 실행하세요.
- `npm run check:direction`은 세 상품의 시간표 480개를 계산하고 장면표 9개와 스타일·제목 표본을 그립니다. 배포 화면에서 5초와 30초를 실제 속도로 재생합니다. [검토 기록](evidence/direction/review.md)과 [장면표 모음](evidence/direction/index.html)에서 결과를 확인할 수 있습니다.
- `npm run check:editor`는 세 상품의 입력과 복구, 음향과 탐색, 드래그, 저장과 새 세션 재열기를 Chrome에서 검사합니다. [검사 기록](evidence/editor/walkthrough.md), 이미지와 WAV, 편집 예시 JSON의 경로는 [측정 결과](evidence/editor/results.json)에서 확인할 수 있습니다.
- FFmpeg와 FFprobe는 PATH 또는 환경 변수로 지정합니다. 이 PC에서만 쓸 FFmpeg 절대 경로를 프로젝트의 `.work/ffmpeg-path.txt`에 한 줄로 적을 수도 있습니다. FFprobe는 같은 폴더에서 찾습니다. 이 파일과 개인 출력 폴더는 Git에서 제외됩니다.
- `npm run check:export`는 캔과 크림의 실제 영상, 독립 HTML, 수동 포스터와 역탐색을 검사합니다. `npm run benchmark`는 노트북의 FHD 60과 4K 120 설정에서 장면별 12장씩 캡처하고 인코딩합니다.
- `npm run check:delivery`는 로컬 편집기에서 중단·재시도·세로와 가로 광고 저장·새 폴더 재생을 검사합니다. 세 명령의 새 결과는 `dist/내보내기 검사`의 고유 폴더에 남습니다.
- `npm run check:media -- --checked-in`으로 실제 영상 8편을 검사합니다. `npm run check:package`는 Windows에서 로컬 전달 ZIP을 만들고 임시 폴더에 다시 풀어 검증합니다. [검사 명령과 기록](TESTS.md)을 참고하세요.
- `npm run check:batch`는 [중단 복구와 브라우저 조작](evidence/batch/recovery.md)을 다시 검사합니다. 모의 12건과 실제 3건을 복구하고 별도 편집기에서 광고 3건을 제작합니다.
- `npm run check:catalog -- --checked-in`은 상품 10종의 MP4 11편을 검사하고 네 가지 화면비로 구도를 비교합니다. `npm run check:catalog -- --stills`는 대표 이미지와 접사를, `npm run check:catalog`는 새 영상까지 `dist/catalog/`에 만듭니다.
- `npm run check:wearables -- --checked-in`은 저장소에 있는 시계와 이어버드 MP4 7편의 프레임 시각과 장면, 효과음을 확인합니다. `npm run check:wearables`는 7편을 새로 출력하고 검사합니다. 결과는 `dist/wearables/`에 저장됩니다.
- `npm run check:products`는 MP4 다섯 편과 대표 이미지 20장, 접사와 재질 비교를 `dist/products/`에 만듭니다. 사진만 다시 그리려면 `npm run check:products -- --stills`를 사용하세요. `npm run check:videos`는 저장소에 보관한 영상 다섯 편에서 총 25장면을 해독해 새 렌더와 비교합니다.
- `npm run check:review`는 `dist/3D_shorts_V01.html`을 만들고 오프라인 편집, 재생과 저장을 브라우저에서 검사합니다. 검증된 V2 단독 HTML이 있을 때 원본 재생도 포함합니다. 빌드만 하려면 `npm run review`를 사용하세요.
- 새 빌드를 배포할 때는 검사 후 `Copy-Item -LiteralPath 'dist/3D_shorts_V01.html' -Destination 'preview/3D_shorts_V01.html'`로 교체하세요.

## 프로젝트 자료

[전체 계획](MASTER_PLAN.md) · [설계와 상품 추가 방법](ARCHITECTURE.md) · [프로젝트 규격](docs/superpowers/plans/01-baseline.md) · [공통 렌더러](docs/superpowers/plans/02-renderer.md) · [자동 연출](docs/superpowers/plans/03-direction.md) · [음향과 편집기](docs/superpowers/plans/04-editor.md) · [파일 내보내기](docs/superpowers/plans/05-export.md) · [다섯 상품](docs/superpowers/plans/06-everyday.md) · [시계와 이어버드](docs/superpowers/plans/07-wearables.md) · [스니커즈·자동차와 10종 통합](docs/superpowers/plans/08-complex.md) · [인수인계](HANDOFF.md)

맥북 M6 Pro 영상은 비공식 콘셉트 필름입니다. [보관한 V2 소스와 원래 설명서](reference/v2/README.md)는 비교용으로 유지합니다. 상품 선택 아이콘과 비교 화면에는 미리 캡처한 이미지를 사용합니다. 광고 장면은 Three.js로 그리며 HTML에 Three.js의 MIT 라이선스를 포함합니다.
