# 10개 상품으로 만든 MORU 쇼츠

[편집기 화면](ten/editor.jpg) · [설정과 측정 기록](ten/report.json) · [사용법](../../README.md) · [상품 목록](../../fixtures/catalog/index.json)

**[스니커즈 세로 광고](ten/sneaker.mp4) · [자동차 세로 광고](ten/car.mp4) · [자동차 15초 가로 광고](ten/car-wide.mp4)**

상품마다 같은 가상 브랜드 MORU를 적용했다. 아래 각 행의 설정 JSON을 편집기의 **설정 열기**로 불러오면 해당 광고를 편집할 수 있다. 가로 자동차 영상은 [별도 설정](ten/car-wide.json)으로 재현한다.

![자동차 15초 영상에서 추출한 9개 장면](ten/decoded-wide.jpg)

## 5초 세로 쇼츠 10편

모두 1080×1920, 60fps, 300프레임이다. 영상과 음향을 합쳐 파일을 검사할 때까지 걸린 시간을 측정했다. 여백은 마무리 컷의 제품 외곽과 안전선 사이 거리다. 왼쪽 값은 자동 구도, 오른쪽 값은 카메라를 직접 조정한 구도에서 네 화면비 중 가장 작은 값이다.

| 상품 | MP4와 JSON | 제작 시간 | 최소 여백 px | 확인한 동작과 제약 | 미지원 |
| --- | --- | ---: | ---: | --- | --- |
| 음료 캔 | [영상](ten/can.mp4) · [설정](ten/can.json) | 35.28초 | 9.86 / 31.26 | 회전 중 라벨 이음새에서 배경이 비치지 않았다. 세로 문구와 제품명 유지. | 고리 열기 |
| 크림 용기 | [영상](ten/cosmetic.mp4) · [설정](ten/cosmetic.json) | 35.23초 | 28.36 / 65.55 | 뚜껑이 올라갔다가 닫힌다. 접합부와 나사선의 위치, 마무리 로고를 확인했다. | 내용물 덜기 |
| 노트북 | [영상](ten/macbook.mp4) · [설정](ten/macbook.json) | 34.69초 | 22.32 / 15.55 | 힌지와 화면 전개가 이어지고 화면과 제목이 분리된다. 기존 상판과 부팅 로고는 유지된다. | 본체 로고 교체 |
| 스마트폰 | [영상](ten/phone.mp4) · [설정](ten/phone.json) | 34.69초 | 9.85 / 25.13 | 측면을 지나 화면이 켜진다. 카메라 링과 전면 문구가 뒤바뀌지 않는다. | 접는 화면 |
| 향수 | [영상](ten/perfume.mp4) · [설정](ten/perfume.json) | 34.99초 | 17.32 / 43.41 | 캡을 열 때 노즐이 드러나고 닫을 때 병목과 맞는다. 밝은 라벨의 글자를 확인했다. | 분사 |
| 스마트워치 | [영상](ten/smartwatch.mp4) · [설정](ten/smartwatch.json) | 34.32초 | 53.54 / 65.69 | 크라운 회전과 함께 화면이 밝아진다. 숫자는 유리 영역 안에 있다. | 터치 조작 |
| 이어버드 | [영상](ten/earbuds.mp4) · [설정](ten/earbuds.json) | 34.21초 | 25.90 / 46.41 | 덮개를 연 뒤 왼쪽과 오른쪽 순서로 나온다. 두 유닛 사이에 여백이 있다. | 착용 장면 |
| 아날로그 시계 | [영상](ten/watch.mp4) · [설정](ten/watch.json) | 37.52초 | 51.71 / 64.39 | 초침이 정방향으로 이동한다. 바늘 교차부와 링크가 붙은 상태를 확인했다. | 날짜 창 |
| 스니커즈 | [영상](ten/sneaker.mp4) · [설정](ten/sneaker.json) | 35.53초 | 69.29 / 87.46 | 좌우 앞코와 끈이 구분된다. 4가지 비율의 마무리 장면에서 두 제품 사이 최소 간격은 64.43px다. | 끈 풀기 |
| 자동차 | [영상](ten/car.mp4) · [설정](ten/car.json) | 35.84초 | 61.81 / 90.64 | 램프 점등, 전진, 정지 순서로 움직인다. 차량 전체 컷은 앞뒤 범퍼까지 보인다. | 도어 열기 |

[실제 영상 1~5의 30장면](ten/decoded-1.jpg) · [영상 6~10의 30장면](ten/decoded-2.jpg) · [자동 구도와 직접 조정한 구도](ten/edits.jpg)

- 각 상품에서 접사와 동작 전후, 마무리 장면을 비교했다. 10종 모두 확인한 시점에서 의도하지 않은 부품 관통과 구도 흔들림, 화면 밖으로 잘린 광고 문구를 발견하지 못했다. 임의의 시점으로 이동한 뒤 같은 프레임을 다시 그리면 이미지가 일치했다. 검사는 위 설정과 표본에 한정한다.
- 직접 조정한 마무리 컷에서는 시작과 끝에 동일한 카메라 키를 넣었다. 자동 구도에서 회전각을 14도 더하고 확대 배율을 0.97로 바꿨다. 스니커즈는 두 신발을 모두 보이게 하려고 회전각을 6도만 더했다. 비교 그림은 각 쌍의 왼쪽이 자동, 오른쪽이 직접 조정한 결과다.

## 화면비별 마무리 컷 40장

[첫 5종 한눈에 보기](ten/ratios-1.jpg) · [다음 5종 한눈에 보기](ten/ratios-2.jpg)

| 상품 | 가로 | 세로 | 정사각형 | 세로 피드 | 수동 조정 전후 |
| --- | --- | --- | --- | --- | --- |
| 음료 캔 | [16:9](ten/can-16x9.jpg) | [9:16](ten/can-9x16.jpg) | [1:1](ten/can-1x1.jpg) | [4:5](ten/can-4x5.jpg) | [비교](ten/edit-can.jpg) |
| 크림 용기 | [16:9](ten/cosmetic-16x9.jpg) | [9:16](ten/cosmetic-9x16.jpg) | [1:1](ten/cosmetic-1x1.jpg) | [4:5](ten/cosmetic-4x5.jpg) | [비교](ten/edit-cosmetic.jpg) |
| 노트북 | [16:9](ten/macbook-16x9.jpg) | [9:16](ten/macbook-9x16.jpg) | [1:1](ten/macbook-1x1.jpg) | [4:5](ten/macbook-4x5.jpg) | [비교](ten/edit-macbook.jpg) |
| 스마트폰 | [16:9](ten/phone-16x9.jpg) | [9:16](ten/phone-9x16.jpg) | [1:1](ten/phone-1x1.jpg) | [4:5](ten/phone-4x5.jpg) | [비교](ten/edit-phone.jpg) |
| 향수 | [16:9](ten/perfume-16x9.jpg) | [9:16](ten/perfume-9x16.jpg) | [1:1](ten/perfume-1x1.jpg) | [4:5](ten/perfume-4x5.jpg) | [비교](ten/edit-perfume.jpg) |
| 스마트워치 | [16:9](ten/smartwatch-16x9.jpg) | [9:16](ten/smartwatch-9x16.jpg) | [1:1](ten/smartwatch-1x1.jpg) | [4:5](ten/smartwatch-4x5.jpg) | [비교](ten/edit-smartwatch.jpg) |
| 이어버드 | [16:9](ten/earbuds-16x9.jpg) | [9:16](ten/earbuds-9x16.jpg) | [1:1](ten/earbuds-1x1.jpg) | [4:5](ten/earbuds-4x5.jpg) | [비교](ten/edit-earbuds.jpg) |
| 아날로그 시계 | [16:9](ten/watch-16x9.jpg) | [9:16](ten/watch-9x16.jpg) | [1:1](ten/watch-1x1.jpg) | [4:5](ten/watch-4x5.jpg) | [비교](ten/edit-watch.jpg) |
| 스니커즈 | [16:9](ten/sneaker-16x9.jpg) | [9:16](ten/sneaker-9x16.jpg) | [1:1](ten/sneaker-1x1.jpg) | [4:5](ten/sneaker-4x5.jpg) | [비교](ten/edit-sneaker.jpg) |
| 자동차 | [16:9](ten/car-16x9.jpg) | [9:16](ten/car-9x16.jpg) | [1:1](ten/car-1x1.jpg) | [4:5](ten/car-4x5.jpg) | [비교](ten/edit-car.jpg) |

## 새 상품의 구조와 동작

### 스니커즈

[짧은 모델과 긴 모델의 여섯 방향](ten/sneaker-views.jpg) · [직물과 끈 접사](ten/sneaker-detail.jpg) · [한 켤레 공개](ten/sneaker-motion.jpg)

- 길이 230~310mm, 발볼 92~118mm, 높이 95~135mm, 밑창 두께 24~38mm를 편집할 수 있다. 한 짝은 측면을 드러내며 회전한다. 한 켤레는 서로 반대 방향으로 벌어지며 바닥 그림자가 따로 움직인다.
- 밑창과 갑피의 연결점, 앞코 들림, 뒤꿈치와 앞꿈치 접점을 확인했다. 끈은 여섯 쌍의 구멍에서 교차하며 위아래 경로가 구분된다. 어두운 안감에 로고와 L·R 각인을 넣었다.

### 콘셉트 자동차

[세 가지 크기의 앞·옆·뒤](ten/car-views.jpg) · [전면·바퀴·후면](ten/car-detail.jpg) · [검정·흰색 배경의 이동광](ten/car-light.jpg)

- 전장 4,100~4,900mm, 전폭 1,750~2,110mm, 전고 1,300~1,550mm 범위에서 조정한다. 전진할 때만 차축 중심을 기준으로 바퀴를 회전한다. 주행 거리와 타이어 반지름의 비로 회전량을 계산한다.
- 가로 추가 영상은 1920×1080, 15초, 30fps, 450프레임으로 제작에 52.13초가 걸렸다. 전체 컷마다 다섯 시점을 비교했다. 범퍼를 포함한 차체와 화면 가장자리의 최소 여백은 세로 88.54px, 가로 143.30px였다. 구도를 거꾸로 탐색해도 조명과 바퀴의 자세가 일치했다.

## 재현과 검사 범위

Windows x64, Node.js 22.23.2, Chrome 158, Intel UHD 630, FFmpeg·FFprobe 8.0.1에서 측정했다. 시간에는 오프라인 설치와 비교표 작성이 포함되지 않는다. 기기와 출력 조건이 다르면 시간도 달라진다.

```powershell
node --test test/plan/08-complex.test.mjs
npm run check:review
npm run check:catalog -- --checked-in
```

- `npm run check:catalog`는 11편을 다시 만든다. `--stills`는 그림만 생성한다. `--verify`는 `dist/catalog/`에 이미 출력한 MP4와 측정 정보를 이용한다. `--checked-in`은 저장소의 영상을 다시 검사하고 결과를 `dist/catalog/`에 쓴다.
- 11편 모두 H.264, BT.709, yuv420p, AAC 48kHz 스테레오다. 3,450개 표시 시각과 음향 길이를 확인했다. 실제 영상 69개 시점의 긴 변을 384px로 축소해 새 렌더와 비교한 RGB 평균 절대 오차는 최대 4.1486이었다. 음악을 빼고 상품별 효과음 24개를 대조한 결과 최저 상관계수는 0.94016이었다.
- 이번 비교의 영상은 FHD다. [20초 120fps 아날로그 시계](watch-20s-120.mp4)는 S070에 별도로 출력했다. 10종 전체의 4K 120fps 실출력, 사람의 미감 판정과 초보자 실사용 평가는 이 표에 포함되지 않는다.
