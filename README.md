# 3D Shorts · V01

맥북 콘셉트 필름의 장면을 살펴보고 광고 규격과 한글 타이틀을 시험하는 오프라인 도구입니다. **[검수 화면 HTML 다운로드](https://github.com/DS-8305/3D_shorts_V01/raw/refs/heads/main/preview/3D_shorts_V01.html)** 후 Chrome이나 Edge로 열면 됩니다. 별도 설치나 서버가 필요 없습니다.

![기준 장면 11개와 프로젝트 설정을 보여 주는 검수 화면](evidence/review.jpg)

## 처음 사용하기

1. **기준 장면**에서 아래의 썸네일이나 좌우 방향키로 11개 시점을 이동합니다. **V2 재생**을 누르면 새 탭에서 원본의 3D 애니메이션이 재생됩니다. WebGL 2를 지원하는 브라우저가 필요합니다. 스페이스바로 멈추고 M으로 소리를 켤 수 있습니다.
2. **일반 광고**에서 화면비와 해상도, 길이, FPS를 바꿔 보세요. 세로 9:16, FHD, 5초, 60fps를 선택하면 1080 × 1920과 300프레임이 표시됩니다.
3. **타이틀 시안**에서 브랜드, 제품명, 문자 로고, 색상, 광고 문구를 확인합니다. 한 항목이 세 줄을 넘으면 문구를 조정하라는 안내가 표시됩니다.
4. **JSON 저장**으로 현재 설정을 내려받고 **설정 열기**로 불러옵니다. 일반 광고와 V2 기준을 전환해도 현재 탭의 각 편집값은 유지됩니다. 탭을 닫기 전에 JSON을 저장하세요.

이 버전은 원본 재생과 설정 검수까지 지원합니다. 입력한 설정으로 새 3D 장면을 그리거나 MP4·PNG로 내보내는 기능은 이후 구간에서 개발합니다. 기준 장면은 설정을 바꿔도 원래 모습을 유지합니다.

| 설정 예시 | 화면 | FPS | 길이 | 프레임 |
| --- | --- | ---: | ---: | ---: |
| [일반 광고](fixtures/projects/mac-default.json) | 1920 × 1080 | 60 | 15초 | 900 |
| [V2 기준](fixtures/projects/mac-reference.json) | 1920 × 1080 | 120 | 약 20.767초 | 2,492 |

[예시 비교 결과](evidence/projects.json) · [기준 프레임과 재캡처 차이](evidence/reference/shots.json) · [진행 기록](PROGRESS.md)

## 소스에서 재현하기

Windows, Node.js 22.23.2, npm 10과 Chrome에서 확인했습니다. 첫 설치에는 인터넷 또는 npm 캐시가 필요합니다. 저장소 루트에서 아래 순서로 실행합니다.

```powershell
npm ci
npm run preflight
npm test
npm run check:project
npm run check:reference
npm run check:review
```

- `npm run preflight`는 패키지 버전, 브라우저, WebGL 2, FFmpeg, FFprobe, libx264, AAC를 점검합니다. Edge만 쓰려면 `$env:BROWSER = 'msedge'`를 지정합니다. FFmpeg와 FFprobe가 PATH에 없으면 각각 `FFMPEG_PATH`와 `FFPROBE_PATH`로 실행 파일 위치를 지정할 수 있습니다. 이 두 도구 없이도 HTML 검수는 가능합니다.
- `npm test`는 첫 구간 10개 검사와 저장된 증거의 일관성을 확인합니다. 표준 160종은 화면비 4종 × 크기 2종 × FPS 4종 × 길이 5종의 계산 검사입니다.
- `npm run check:project`는 두 JSON 예시를 비교합니다. 개별 파일은 `npm run check:project -- fixtures/projects/mac-default.json`으로 검사합니다.
- `npm run check:reference`는 [기준 소스](reference/manifest.json)의 해시를 확인한 뒤 임시 폴더에서 오프라인 설치와 빌드, V2 단위 검사 11개와 브라우저 검사 2종을 수행합니다. 성공하면 단독·비교용 HTML을 `dist/reference/`에 만들고 [검사 기록](evidence/reference/tests.json)을 갱신합니다.
- `npm run check:review`는 `dist/3D_shorts_V01.html`을 빌드하고 실제 브라우저에서 검증합니다. 검증된 단독 HTML이 있을 때 V2 재생 기능도 포함합니다. 배포용 [검수 화면](preview/3D_shorts_V01.html)은 이 기능을 포함합니다.
- 기준 이미지를 새로 만들 때만 `npm run check:reference` 다음에 `npm run reference:frames`를 실행합니다. 11개 시점을 두 번씩 캡처하고 `evidence/reference/frames/`와 `shots.json`을 갱신합니다. 검토 후 `npm run check:project`와 `npm run check:review`를 다시 실행합니다.

## 프로젝트 자료

[전체 계획](MASTER_PLAN.md) · [설계](ARCHITECTURE.md) · [첫 구간](docs/superpowers/plans/01-baseline.md) · [검사 기준](TESTS.md) · [인수인계](HANDOFF.md)

맥북 M6 Pro 영상은 비공식 콘셉트 필름입니다. [보관한 V2 소스와 원래 설명서](reference/v2/README.md)는 재현 기준으로 유지합니다. 기준 이미지는 검수에만 사용합니다. 플레이어는 Three.js로 장면을 그리며 HTML에 Three.js의 MIT 라이선스를 포함합니다.
