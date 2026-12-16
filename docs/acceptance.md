# 최종 시연 및 인수 판정 · 0.13.0

2026-12-17 KST · [실제 상품 사진과 투명 립 틴트 시험](tint.md) 및 [사진 쇼츠와 기존 기능 회귀 시험](../evidence/photos/README.md). 기존 100단계의 사람 판정은 그대로 보류했다. 아래 최초 시험의 측정값은 해당 시점의 기록이다.

## 기존 100단계 판정

2026-12-15 KST · Windows x64, Intel UHD 630, Chrome 158.0.8127.108, Node.js 22.23.2, FFmpeg·FFprobe 8.0.1.

**인수 보류 · 검증 완료 94/100.** S100까지 구현과 자체 점검을 진행했다. 사람의 판정과 처음 쓰는 사용자의 확인을 자동 검사로 대신하지 않는다. 기능 범위를 줄이거나 검수 의무를 면제한 항목은 없다.

## 시연 순서

1. [검수 화면](../evidence/qa/review.html)을 로컬에서 열고 **V2 원본과 새 렌더러 대조**를 펼친다. 5.06초 키보드 반사와 16.25초 제목을 나란히 볼 수 있다. 노트북의 일반 광고와 보관한 V2 비교는 각각 다른 시간표를 쓴다.
2. [첫 광고](first-ad.md)에서 향수 쇼츠를 연다. [향수 MP4](../evidence/qa/first-ad.mp4)와 [설정 JSON](../examples/first-ad.json)을 사용한다. [음료 캔 20초 120fps](../evidence/qa/videos/M4-can.mp4), [시계 세로 FHD 20초 120fps](../evidence/products/watch-20s-120.mp4), [4K 노트북 5초 120fps](../evidence/qa/videos/M5-macbook.mp4)도 확인할 수 있다.
3. [시작 파일](../start-studio.bat)에서 **일괄 제작**으로 [3행 목록](../fixtures/batch/sample.json)을 연다. 첫 항목 뒤 멈춘 다음 새로고침하고 재개한다. [복구 실험](../evidence/batch/recovery.md)에 강제 종료와 누락 파일 복구 전후의 수량 및 해시가 있다.

## 요구별 판정

| 단계 | 근거 | 판정 |
| --- | --- | --- |
| S001–S020 | [기준 장면](../evidence/reference/shots.json), [V2 원본과 이식판](../evidence/qa/visual-review.md) | 기술 검사 통과. 요청으로 S004 사람 검토 연기, S010·S020의 연계 판정 대기 |
| S021–S050 | [연출](../evidence/direction/review.md), [편집기](../evidence/editor/walkthrough.md), [단독 광고와 검사](../TESTS.md) | 자동 검사와 단독 파일 확인 |
| S051–S080 | [캔·크림·노트북·스마트폰·향수](../evidence/products/five.md), [스마트워치·이어버드·아날로그 시계](../evidence/products/eight.md), [스니커즈·자동차와 10종](../evidence/products/ten.md) | 10종 모델 및 실제 영상 확인 |
| S081–S090 | [대기열·프리셋·복구](../evidence/batch/recovery.md) | 실제 3건과 모의 12건, 재시도와 재개 확인 |
| S091 | [검사 범위](../evidence/qa/coverage.json) | 규격 160개, 시간표 4,800개, 누락 0 |
| S092 | [MP4 8편과 재생 기록](../evidence/qa/media.md) | 5,910프레임과 효과음 57개 검사 통과. 실시간 표시는 기기별 제약 |
| S093 | [반복 출력과 탐색](../evidence/qa/repeatability.md) | 10종 수치·PCM·화면 반복 일치, 카메라 변경 검출 |
| S094 | [상품별 검수표](../evidence/qa/visual-review.md) | **사람 검토 대기**. 다섯 항목 × 열 제품 |
| S095 | [20회 전환·출력과 취소](../evidence/qa/performance.md) | 정리 후 작업 잔류 0 |
| S096 | [여섯 가지 장애](../evidence/qa/recovery.md) | 보존과 복구 검사 통과 |
| S097 | [Windows 시작 안내](windows.md), [실행 기록](../evidence/qa/bundle.json) | 실제 BAT 진입점과 Q 종료 확인. 자동 검사에서는 기본 브라우저 대신 테스트용 Chrome을 열었다 |
| S098 | [가이드](first-ad.md), [재현 기록](../evidence/qa/first-ad.json) | **신규 사용자 확인 대기**. 자체 시험 38.2초 |
| S099 | [전달본 검사](../evidence/qa/bundle.json), [구성 요소](licenses.md), [제약](limitations.md) | 0.13.0 파일 266개 검증. 새 한글 경로에서 오프라인 설치와 실행 및 첫 광고 재현 |
| S100 | [진행표](../PROGRESS.md), [다음 담당자](next-maintainer.md) | **인수 보류**. S004·S010·S020·S094·S098 판정 후 최종 갱신 |

## 브라우저 비교

[Chrome의 첫 광고](../evidence/qa/first-ad.json)를 [Edge 159.0.4402.55](../evidence/qa/edge.json)에서 같은 설정으로 다시 만들었다. 두 브라우저 모두 150장 영상 저장, 재편집과 검수표 저장·복원, Q 종료에 성공했다. Edge에서는 35.1초가 걸렸다. 두 MP4의 해시는 달랐다. 각 프레임을 180×320 RGB로 면적 축소해 대조한 평균 절대 오차는 전체 평균 0.16602/255, 가장 큰 프레임은 69번의 0.33747/255였다. 동일 PC에서의 브라우저 차이 측정이며 GPU 간 비교는 별도로 남아 있다.

## 전달 범위

검사한 로컬 ZIP은 `3D-Shorts-Windows-0.13.0.zip`이며 78,994,198바이트다. SHA-256은 `39eea6c0fca53221e637c284c524e2a041a10efb0a975c84becefada65d0d0d9`이다. 이 해시는 이번에 검사한 파일을 가리킨다. 저장소에서 `npm run check:package`를 실행하면 전달본을 다시 만들어 검증할 수 있다. ZIP에는 소스, 잠금 파일, 실행기, 안내서, 첫 예제, 사진 프로젝트 세 개, 자체 립 틴트 예제, 검수용 10개 클립과 검사 자료를 담았다. S092 고해상도 원본 8편은 저장소의 [영상 목록](../evidence/qa/media.md)으로 제공한다.

4K 120fps 파일은 목표 규격으로 인코딩했으나 이 장비에서 드롭 없는 120fps 표시를 확인하지 못했다. 서로 다른 장비·브라우저의 결과, 실제 정전, 장시간 무인 운전, 외부 플랫폼 업로드 후 재인코딩은 이번 검증 범위에 포함하지 않았다.
