# 3D Shorts · 쇼핑 쇼츠 스튜디오

상품을 고르고 색상과 한글 문구를 바꾸면 브라우저에서 3D 광고를 바로 재생할 수 있습니다. **[스튜디오 HTML 다운로드](https://github.com/DS-8305/3D_shorts_V01/raw/refs/heads/main/preview/3D_shorts_V01.html)** 후 WebGL 2를 지원하는 Chrome이나 Edge로 여세요. 이 파일 하나로 오프라인에서도 실행됩니다.

![유자 스파클링 세로 광고와 세 가지 상품 선택 화면](evidence/review.jpg)

## 첫 쇼츠 만들기

1. **상품 선택**에서 스파클링 캔, 크림 용기, 노트북을 고르세요. 처음에는 유자 스파클링의 5초 세로 광고가 제품 소개 장면에 멈춰 있습니다. 화면이나 재생 버튼을 누르면 처음부터 재생됩니다.
2. **제품 색상**을 고르고 브랜드, 제품명, 문자 로고와 광고 문구를 입력하세요. 캔과 크림 용기에는 라벨도 바뀝니다. **타이틀 시안**에서 글자 크기와 줄바꿈을 살펴보세요.
3. **화면비**에서 9:16, 16:9, 1:1, 4:5 중 하나를 고르고 길이, 해상도와 FPS를 설정하세요. **3D 미리보기**에서 스페이스바로 재생과 정지, 좌우 방향키로 한 프레임씩 이동할 수 있습니다.
4. **JSON 저장**으로 현재 상품의 설정을 보관하고 **설정 열기**로 이어서 편집하세요. 같은 탭에서 상품을 바꿔도 편집값이 유지됩니다. 탭을 닫기 전에 저장하세요.

| 예시 설정 | 주요 장면 | 해상도 | FPS | 길이 | 프레임 |
| --- | --- | --- | ---: | ---: | ---: |
| [스파클링 캔](fixtures/projects/can.json) | [캔 윗면 접사](evidence/renderer/can-tab.jpg)와 [회전](evidence/renderer/can-spin.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [크림 용기](fixtures/projects/cosmetic.json) | [뚜껑 열기](evidence/renderer/open.jpg)와 [제품 소개](evidence/renderer/cream.jpg) | 1080 × 1920 | 60 | 5초 | 300 |
| [노트북 일반 광고](fixtures/projects/mac-default.json) | 힌지 개폐와 부팅 | 1920 × 1080 | 60 | 15초 | 900 |
| [노트북 V2 기준](fixtures/projects/mac-reference.json) | 원래 10컷과 고정 타이틀 | 1920 × 1080 | 120 | 약 20.767초 | 2,492 |

**0.2.0의 범위**는 준비된 세 상품의 무음 3D 미리보기와 프로젝트 저장입니다. 표시된 해상도와 FPS는 프로젝트 설정값입니다. 실시간 재생 시에는 화면 크기와 기기 성능에 따라 해상도와 표시 프레임 수가 줄어듭니다. 새 광고의 오디오 합성과 MP4·PNG 내보내기는 이후 단계에서 추가합니다.

## 기준 영상과 비교하기

**V2 비교** 탭에서 썸네일을 선택하고 경계선을 움직이면 원본과 새 렌더러를 같은 시점에서 비교할 수 있습니다. **원본 재생**은 새 탭에서 V2 영상을 열며 M 키로 소리를 켭니다. 새 렌더러로 같은 시간표를 보려면 **노트북 → V2 기준**을 선택하세요. 일반 광고 편집값과 기준 설정은 따로 보관됩니다.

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
npm run check:review
```

- `npm run preflight`는 패키지 버전, 브라우저, WebGL 2, FFmpeg, FFprobe, libx264, AAC를 점검합니다. Edge만 쓰려면 `$env:BROWSER = 'msedge'`를 지정합니다. FFmpeg와 FFprobe가 PATH에 없으면 각각 `FFMPEG_PATH`와 `FFPROBE_PATH`로 실행 파일 위치를 지정할 수 있습니다. 이 두 도구 없이도 HTML 검수는 가능합니다.
- `npm test`는 S001–S020의 테스트 21개를 실행합니다. 설정, 형상, 프레임 계산과 저장된 비교 자료를 점검합니다. 표준 160종은 화면비 4종 × 크기 2종 × FPS 4종 × 길이 5종의 계산 검사입니다.
- `npm run check:project`는 노트북 일반 광고와 V2의 규격을 비교합니다. 다른 상품은 `npm run check:project -- fixtures/projects/can.json`처럼 개별 검사할 수 있습니다.
- `npm run check:reference`는 [기준 소스](reference/manifest.json)의 해시를 확인한 뒤 임시 폴더에서 오프라인 설치와 빌드, V2 단위 검사 11개와 브라우저 검사 2종을 수행합니다. 성공하면 단독·비교용 HTML을 `dist/reference/`에 만들고 [검사 기록](evidence/reference/tests.json)을 갱신합니다.
- `npm run check:renderer`는 WebGL 2에서 세 상품을 실제로 그리고 기준 11장, 전체 시간표, 컷 전환과 자원 해제를 검사합니다. `evidence/renderer/`의 이미지와 결과를 갱신합니다. 원본 기준 이미지를 다시 정할 때만 이 명령 전에 `npm run reference:frames`를 실행하세요.
- `npm run check:review`는 `dist/3D_shorts_V01.html`을 만들고 오프라인 편집, 재생과 저장을 브라우저에서 검사합니다. 검증된 V2 단독 HTML이 있을 때 원본 재생도 포함합니다. 빌드만 하려면 `npm run review`를 사용하세요.
- 새 빌드를 배포할 때는 검사 후 `Copy-Item -LiteralPath 'dist/3D_shorts_V01.html' -Destination 'preview/3D_shorts_V01.html'`로 교체하세요.

## 프로젝트 자료

[전체 계획](MASTER_PLAN.md) · [설계와 상품 추가 방법](ARCHITECTURE.md) · [프로젝트 규격](docs/superpowers/plans/01-baseline.md) · [공통 렌더러](docs/superpowers/plans/02-renderer.md) · [인수인계](HANDOFF.md)

맥북 M6 Pro 영상은 비공식 콘셉트 필름입니다. [보관한 V2 소스와 원래 설명서](reference/v2/README.md)는 비교용으로 유지합니다. 상품 선택 아이콘과 비교 화면에는 미리 캡처한 이미지를 사용합니다. 광고 장면은 Three.js로 그리며 HTML에 Three.js의 MIT 라이선스를 포함합니다.
