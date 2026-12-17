# 구성 요소와 고지

| 항목 | 사용 위치 | 버전 및 고지 |
| --- | --- | --- |
| Three.js | WebGL 장면 구성, 편집기 및 재생 HTML | 0.180.0 · MIT · Copyright © 2010–2025 three.js authors |
| esbuild | 편집기와 단독 재생 HTML 번들 생성 | 0.25.12 · MIT · Copyright (c) 2020 Evan Wallace |
| playwright-core | 로컬 브라우저 점검과 캡처 | 1.61.1 · Apache-2.0 · Microsoft Corporation · NOTICE에 Puppeteer 유래 코드 고지 포함 |

설치 버전은 [잠금 파일](../package-lock.json)에 고정했습니다. 배포용 편집기와 독립 광고 HTML에는 Three.js의 MIT 고지가 들어 있습니다. 로컬 ZIP의 `notices`에 세 패키지의 LICENSE와 Playwright NOTICE를 복사합니다. 소스에서 설치한 경우 각 패키지의 `node_modules` 하위 폴더에서 원문을 확인할 수 있습니다.

Node.js와 npm, Chrome 또는 Edge, FFmpeg와 FFprobe는 사용 환경에서 별도로 준비합니다. 브라우저, 인코더와 설치된 패키지 폴더는 ZIP에 포함하지 않습니다. FFmpeg는 이 PC에서 사용자 도구로 실행했습니다. 별도의 실행 파일을 재배포할 때는 해당 빌드의 고지를 별도로 확인하세요.

제품은 코드로 제작한 시연용 모델입니다. MORU 등 예시 문구와 MacBook Pro / M6 Pro 콘셉트 표시는 광고 제작 기능을 보여 주기 위한 것입니다. 공식 제품 사양이나 제조사의 추천을 의미하지 않습니다. 기준 V2는 사용자가 공유를 허용한 자료입니다. 배경음악과 효과음은 프로그램이 합성합니다.

## 로컬 사진 분석

Windows 배포본에는 아래의 ONNX 가중치와 고지가 들어 있습니다. 소스에서 설치하면 `tools/vision-models.mjs`가 같은 파일을 받고 해시를 검사합니다.

- [TripoSR](https://github.com/VAST-AI-Research/TripoSR) · Tripo AI 및 Stability AI · [MIT](../models/triposr.txt) · [ONNX 인코더와 디코더](https://huggingface.co/fernandotonon/QtMeshEditor-triposr-onnx/tree/01b2f1add36601f964a89fd8a3159919ced4aa40)
- [BiRefNet Lite](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX) · ZhengPeng 및 ONNX Community · [MIT](../models/birefnet.txt)
- [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) · Depth Anything 및 ONNX Community · [Apache 2.0](../models/depth-anything.txt)
- [ONNX Runtime](https://github.com/microsoft/onnxruntime) · Microsoft · [MIT](../models/onnxruntime.txt) · 로컬 실행 시 선택 의존성으로 설치됩니다.
