# 진행 기록 · 이 파일이 최신 상태의 기준

[계획](MASTER_PLAN.md) · [교대 방법](HANDOFF.md) · [규칙](RULES.md) · [검증 기준](TESTS.md)

## 지금 이어받을 내용

| 항목 | 현재 기록 |
| --- | --- |
| 기록 기준 | 2026-12-17 KST · 0.13.0 · 투명 립 틴트 구현과 실제 상세페이지 사진 시험, 인수 보류 |
| 작업 폴더 | [3D_shorts_V01](README.md) · `main` · 이번 회차 시작 `4593df1` |
| 완료 | **94/100** · S001–003, S005–009, S011–019, S021–093, S095–097, S099 |
| 검증 대기 | 요청으로 연기한 S004와 연계된 S010·S020, S094 사람 검토, S098 신규 사용자 확인, S100 최종 판정 |
| 다음 한 가지 | 사람 검토 시 [검수표](evidence/qa/review.html)를 로컬에서 열어 제품별 5개 항목과 두 기준 장면의 판정을 별도 JSON으로 보관한다. |
| 실제 검사 | 118/118 통과 · [실제 상세페이지 시험과 틴트](docs/tint.md) · [사진 3장 20초 120fps](evidence/photos/story.mp4) · [추가 회귀 시험과 사진 광고](evidence/photos/README.md) · [실파일 8편](evidence/qa/media.md) · [전달본](evidence/qa/bundle.json) · [일괄 제작 3건·모의 12건 복구](evidence/batch/recovery.md) · [10종 영상 11편과 마무리 컷 40장](evidence/products/ten.md) · [장면·효과음·안전 여백 측정](evidence/products/ten/report.json) · [20초 120fps 시계 광고](evidence/products/watch-20s-120.mp4) |
| 확인한 자료 | 계획 ZIP 17/17, V2 ZIP 38/38 일치. [보관본 35개와 제외 목록](reference/manifest.json) |
| 구현 범위 | [편집기](preview/3D_shorts_V01.html) · [사진으로 20초 쇼츠](docs/story.md), [립 틴트와 색 선택](docs/tint.md), [사진 선택과 색상 추출](docs/photos.md), 열 상품의 전용 옵션, 공통 문구와 스타일 전환, 편집과 저장, [로컬 실행](Start-3D-Shorts.cmd), 독립 HTML·MP4·PNG 출력과 검사, 일괄 제작 및 복구 |
| 인계 | [최종 판정](docs/acceptance.md) · [다음 담당자](docs/next-maintainer.md) · [첫 광고 안내서](docs/first-ad.md) |
| 아직 정하지 않은 사항 | 최종 성능 목표, 검수용 PC와 결과 경로 |

## 기록하는 법

- 세션을 넘기기 전 위 표를 **현재 상태**로 교체한다. 다음 한 가지에는 파일·구체적 행동·기대 결과를 한 문장에 적는다.
- 아래 체크 한 개는 검증까지 끝낸 카드 한 개다. 합계는 체크 수와 같아야 한다. 시작만 하거나 일부만 했을 때는 빈칸을 유지한다.
- 지난 기록은 아래 회차 일지에 남긴다. 코드의 기준 커밋 또는 파일 해시, 저장되지 않은 차이, 마지막 통과 검사와 미실행 검사를 구분한다. 오래된 기록과 실제 파일이 다르면 먼저 원인을 확인한다.
- 모델 교대 시점에는 현재 카드의 중간 지점도 넘길 수 있다. 담당 모델 변경은 새 단계 시작이나 완료를 의미하지 않는다. 완료 후 결함이 발견되면 해당 체크를 다시 열고 영향받는 단계를 일지에 표시한다.

## 작업별 완료표

### 01 · 기준 영상과 프로젝트 규격

- [x] [S001](docs/superpowers/plans/01-baseline.md#s001) 원본을 보존할 작업 공간 분리
- [x] [S002](docs/superpowers/plans/01-baseline.md#s002) Windows 제작 환경 점검
- [x] [S003](docs/superpowers/plans/01-baseline.md#s003) 기존 V2 검증을 재현
- [ ] [S004](docs/superpowers/plans/01-baseline.md#s004) 10개 컷의 비교 기준 고정
- [x] [S005](docs/superpowers/plans/01-baseline.md#s005) 프로젝트 설정의 입력 규칙
- [x] [S006](docs/superpowers/plans/01-baseline.md#s006) 비율·해상도·재생 시간 표준화
- [x] [S007](docs/superpowers/plans/01-baseline.md#s007) 프레임 시간과 난수 고정
- [x] [S008](docs/superpowers/plans/01-baseline.md#s008) 설정 저장과 이전 형식 복구
- [x] [S009](docs/superpowers/plans/01-baseline.md#s009) 브랜드와 문구 표시 규칙
- [ ] [S010](docs/superpowers/plans/01-baseline.md#s010) 첫 구간 검수와 재현 예제

### 02 · 공통 렌더러와 맥북 이식

- [x] [S011](docs/superpowers/plans/02-renderer.md#s011) 렌더링 상태를 인스턴스별로 분리
- [x] [S012](docs/superpowers/plans/02-renderer.md#s012) 제품 등록 규격 확정
- [x] [S013](docs/superpowers/plans/02-renderer.md#s013) 공통 형상 도구 분리
- [x] [S014](docs/superpowers/plans/02-renderer.md#s014) 맥북 본체와 힌지 이식
- [x] [S015](docs/superpowers/plans/02-renderer.md#s015) 부팅과 화면 반사 복원
- [x] [S016](docs/superpowers/plans/02-renderer.md#s016) 화면 비율과 제품 구도 맞춤
- [x] [S017](docs/superpowers/plans/02-renderer.md#s017) 스튜디오 조명과 접지감
- [x] [S018](docs/superpowers/plans/02-renderer.md#s018) 피사계 심도와 모션 블러
- [x] [S019](docs/superpowers/plans/02-renderer.md#s019) 미리보기·출력의 공통 그리기 경로
- [ ] [S020](docs/superpowers/plans/02-renderer.md#s020) 맥북 V2와 동등성 검수

### 03 · 자동 연출과 카메라

- [x] [S021](docs/superpowers/plans/03-direction.md#s021) 제품별 촬영 지점과 대체 컷
- [x] [S022](docs/superpowers/plans/03-direction.md#s022) 길이별 컷 자동 배분
- [x] [S023](docs/superpowers/plans/03-direction.md#s023) 카메라 이동과 초점 보간
- [x] [S024](docs/superpowers/plans/03-direction.md#s024) 회전·접사·줌 연출
- [x] [S025](docs/superpowers/plans/03-direction.md#s025) 제품 동작과 분해 연출
- [x] [S026](docs/superpowers/plans/03-direction.md#s026) 스타일과 배경 프리셋
- [x] [S027](docs/superpowers/plans/03-direction.md#s027) 비율별 제목과 엔드카드
- [x] [S028](docs/superpowers/plans/03-direction.md#s028) 자동 연출과 수동 편집 결합
- [x] [S029](docs/superpowers/plans/03-direction.md#s029) 초보자용 광고 레시피 세 가지
- [x] [S030](docs/superpowers/plans/03-direction.md#s030) 연출 검수용 장면표

### 04 · 음향과 초보자용 편집기

- [x] [S031](docs/superpowers/plans/04-editor.md#s031) 코드로 만드는 배경음 선택
- [x] [S032](docs/superpowers/plans/04-editor.md#s032) 화면 동작과 효과음 연결
- [x] [S033](docs/superpowers/plans/04-editor.md#s033) 재생·정지·탐색의 소리 동기화
- [x] [S034](docs/superpowers/plans/04-editor.md#s034) 로컬 편집기 시작과 종료
- [x] [S035](docs/superpowers/plans/04-editor.md#s035) 제품·문구·스타일 편집 화면
- [x] [S036](docs/superpowers/plans/04-editor.md#s036) 미리보기 부하와 안전 여백 표시
- [x] [S037](docs/superpowers/plans/04-editor.md#s037) 장면 막대와 오디오 조작
- [x] [S038](docs/superpowers/plans/04-editor.md#s038) 카메라 키프레임 직접 편집
- [x] [S039](docs/superpowers/plans/04-editor.md#s039) 실행 취소·저장·재열기
- [x] [S040](docs/superpowers/plans/04-editor.md#s040) 편집 흐름 첫 사용자 검수

### 05 · 첫 광고 파일 내보내기

- [x] [S041](docs/superpowers/plans/05-export.md#s041) 작업별 저장 공간과 파일 이름
- [x] [S042](docs/superpowers/plans/05-export.md#s042) 오프라인 단일 HTML 묶기
- [x] [S043](docs/superpowers/plans/05-export.md#s043) 정확한 프레임 단위 캡처
- [x] [S044](docs/superpowers/plans/05-export.md#s044) MP4 인코딩과 스테레오 합치기
- [x] [S045](docs/superpowers/plans/05-export.md#s045) 포스터 프레임 저장
- [x] [S046](docs/superpowers/plans/05-export.md#s046) 미디어 실제 규격과 시각 검사
- [x] [S047](docs/superpowers/plans/05-export.md#s047) 진행률·취소·완료 처리
- [x] [S048](docs/superpowers/plans/05-export.md#s048) 편집기에 내보내기 연결
- [x] [S049](docs/superpowers/plans/05-export.md#s049) 고해상도 성능 사전 측정
- [x] [S050](docs/superpowers/plans/05-export.md#s050) 맥북 첫 광고 종단 검수

### 06 · 스마트폰·향수·화장품·음료 캔

- [x] [S051](docs/superpowers/plans/06-everyday.md#s051) 스마트폰 프레임과 렌즈
- [x] [S052](docs/superpowers/plans/06-everyday.md#s052) 스마트폰 화면 켜짐과 뒤집기
- [x] [S053](docs/superpowers/plans/06-everyday.md#s053) 향수병 유리와 내용물
- [x] [S054](docs/superpowers/plans/06-everyday.md#s054) 향수 라벨과 캡 공개 연출
- [x] [S055](docs/superpowers/plans/06-everyday.md#s055) 화장품 용기와 재질 선택
- [x] [S056](docs/superpowers/plans/06-everyday.md#s056) 화장품 뚜껑 회전과 표면 접사
- [x] [S057](docs/superpowers/plans/06-everyday.md#s057) 음료 캔 곡면과 손잡이
- [x] [S058](docs/superpowers/plans/06-everyday.md#s058) 캔 인쇄면과 미세 물방울
- [x] [S059](docs/superpowers/plans/06-everyday.md#s059) 제품 전환용 공통 옵션 화면
- [x] [S060](docs/superpowers/plans/06-everyday.md#s060) 누적 다섯 제품 검수

### 07 · 스마트워치·이어버드·아날로그 시계

- [x] [S061](docs/superpowers/plans/07-wearables.md#s061) 스마트워치 본체와 스트랩
- [x] [S062](docs/superpowers/plans/07-wearables.md#s062) 스마트워치 문자판과 화면 전환
- [x] [S063](docs/superpowers/plans/07-wearables.md#s063) 이어버드 좌우 형상
- [x] [S064](docs/superpowers/plans/07-wearables.md#s064) 충전 케이스와 덮개 궤적
- [x] [S065](docs/superpowers/plans/07-wearables.md#s065) 이어버드 순차 공개 연출
- [x] [S066](docs/superpowers/plans/07-wearables.md#s066) 아날로그 시계 케이스와 눈금
- [x] [S067](docs/superpowers/plans/07-wearables.md#s067) 아날로그 시침·분침·초침
- [x] [S068](docs/superpowers/plans/07-wearables.md#s068) 금속 링크와 가죽 밴드
- [x] [S069](docs/superpowers/plans/07-wearables.md#s069) 세 제품 옵션과 추천 컷 등록
- [x] [S070](docs/superpowers/plans/07-wearables.md#s070) 누적 여덟 제품 동작 검수

### 08 · 스니커즈·자동차와 10종 통합

- [x] [S071](docs/superpowers/plans/08-complex.md#s071) 스니커즈 밑창 윤곽
- [x] [S072](docs/superpowers/plans/08-complex.md#s072) 스니커즈 갑피와 안감
- [x] [S073](docs/superpowers/plans/08-complex.md#s073) 신발끈과 직물·고무 표현
- [x] [S074](docs/superpowers/plans/08-complex.md#s074) 신발 한 켤레 배치와 공개
- [x] [S075](docs/superpowers/plans/08-complex.md#s075) 자동차 비례와 차체 곡면
- [x] [S076](docs/superpowers/plans/08-complex.md#s076) 자동차 유리와 패널·조명
- [x] [S077](docs/superpowers/plans/08-complex.md#s077) 타이어와 차륜 움직임
- [x] [S078](docs/superpowers/plans/08-complex.md#s078) 차량 공개와 반사광 이동
- [x] [S079](docs/superpowers/plans/08-complex.md#s079) 열 제품의 카탈로그 통합
- [x] [S080](docs/superpowers/plans/08-complex.md#s080) 열 제품 통합 품질 검수

### 09 · 여러 버전 일괄 생성

- [x] [S081](docs/superpowers/plans/09-batch.md#s081) 일괄 제작 목록 입력
- [x] [S082](docs/superpowers/plans/09-batch.md#s082) 버전 조합과 중복 제거
- [x] [S083](docs/superpowers/plans/09-batch.md#s083) 시작 전 수량·용량·파일명 확인
- [x] [S084](docs/superpowers/plans/09-batch.md#s084) 한 번에 한 작업씩 처리
- [x] [S085](docs/superpowers/plans/09-batch.md#s085) 진행 기록 저장과 재시작 복구
- [x] [S086](docs/superpowers/plans/09-batch.md#s086) 일시 정지·취소·선택 재시도
- [x] [S087](docs/superpowers/plans/09-batch.md#s087) 편집기에 대기열 화면 연결
- [x] [S088](docs/superpowers/plans/09-batch.md#s088) 브랜드와 제작 설정 재사용
- [x] [S089](docs/superpowers/plans/09-batch.md#s089) 결과 목록과 재현 기록
- [x] [S090](docs/superpowers/plans/09-batch.md#s090) 일괄 제작 중단 복구 실전 검수

### 10 · 화질·호환성 검수와 사용 안내

- [x] [S091](docs/superpowers/plans/10-release.md#s091) 자동 검사 대상과 실제 출력 표본 확정
- [x] [S092](docs/superpowers/plans/10-release.md#s092) 프레임·색·음향 실제 파일 검사
- [x] [S093](docs/superpowers/plans/10-release.md#s093) 렌더링 반복성과 역방향 검증
- [ ] [S094](docs/superpowers/plans/10-release.md#s094) 제품별 광고 품질 최종 검토
- [x] [S095](docs/superpowers/plans/10-release.md#s095) 성능과 장시간 자원 안정성
- [x] [S096](docs/superpowers/plans/10-release.md#s096) 오프라인과 예외 상황 검증
- [x] [S097](docs/superpowers/plans/10-release.md#s097) Windows 실행과 환경 안내
- [ ] [S098](docs/superpowers/plans/10-release.md#s098) 초보자용 첫 광고 안내서
- [x] [S099](docs/superpowers/plans/10-release.md#s099) 로컬 전달본과 의존성 정리
- [ ] [S100](docs/superpowers/plans/10-release.md#s100) 최종 시연과 종료 판정

## 회차 일지

### 2026-12-17 KST · 회차 13 · 실제 상품 사진과 투명 립 틴트

- 첨부 이미지와 브랜드 공식몰의 겹친 상품, 단독 접사에서 틴트를 추천했다. 내부 색을 따로 계산하고 사진에서 원하는 색을 선택할 수 있다. 긴 원본 1,000×17,580에서 624×780 영역을 선택해 그대로 저장했다.
- 기존 화장품 분류에 폭과 높이, 투명 외벽 굴곡과 캡 마감이 있는 모형을 추가했다. 로컬 20초 120fps 영상 2,400프레임 전체를 디코딩하고 오프라인 HTML의 모든 컷, 편집용 JSON의 재저장 결과를 확인했다.
- [시험 기록](docs/tint.md)과 [상점 사진 없는 예제](examples/tint.json)를 제공한다. 기존 10종 추천, 118개 자동 테스트, 전달본 266개 파일을 검증했다. 이전 사람 검수 상태는 유지했다.

### 2026-12-16 KST · 회차 12 · 사진으로 20초 쇼츠

- JPG·PNG·WebP 1~6장을 순서대로 구성하고 제품 영역과 배경, 감도, 사진별 문구를 편집한다. 설명과 윤곽으로 10종 중 모델을 추천한다. 사진만 사용할 수도 있다.
- Windows에서 상품 사진이나 상세페이지의 글자를 로컬로 읽어 문구를 제안한다. 단독 HTML에서는 설명을 붙여 넣는다. [사용법](docs/story.md)과 [재현용 예제](examples/photo-story.json)를 함께 제공한다.
- [시험 기록](evidence/photos/README.md)에 115개 자동 테스트, 10종 예시 추천, 직접 MP4 저장, 6장 오프라인 재생을 정리했다. 1080×1920 H.264와 AAC, 20초·120fps·2,400프레임을 확인했다. 100단계의 사람 판정은 그대로 유지한다.

### 2026-12-16 KST · 회차 11 · 검토 후 네 결함 수정과 상품 사진 활용

- 기존 100단계에 대한 검토에서 재현한 문구 누락, 다른 동시 요청의 결과 혼동, 파일 확정 직후 중단 시 중복, 검토자 변경을 먼저 수정했다. S009·027·045·046·048·083·085·087·089·090·094와 관련된 시험을 [재실행](evidence/photos/README.md)했다. S094의 사람 판정은 대기 상태다.
- 사용자 요청으로 기존 이미지 입력 제한을 변경했다. 일반 광고의 선택 항목 `photo`에 사진 한 장의 가공된 선택 영역과 배치 방식을 저장한다. 템플릿 전환 시 새 상품에 사진을 자동 복사하지 않는다. 사진과 새 배치 방식이 없는 기존 프로젝트와 작업은 호환된다.
- 형상 자동 생성과 사진에서의 문자 인식은 제공하지 않는다. 저장소의 기존 캔과 시계 JPG를 시험 자료로 사용했다. 별도 실물 원본은 제공되지 않았다. [사진 제작 안내](docs/photos.md), [Windows 전달본](evidence/qa/bundle.json), [재편집용 설정](examples/photo-can.json)을 참조한다.
- 이번 추가 작업은 기존 100단계 완료 수에 합산하지 않는다. S004·010·020·094·098·100의 판정은 그대로 보류했다.

### 2026-12-15 KST · 회차 10 · S091–S100

- `fe50915`에서 시작했다. [편집기](preview/3D_shorts_V01.html) 0.10.0의 SHA-256은 `78e898dbd0925f2c6e4cef1f2e8f8b8330f232d57862925b36eb60372e014c9b`이다. 기존 결과를 다시 쓸 수 있도록 생성기 버전은 0.9.0으로 유지한다.
- 4,800개 시간표와 77,760개 시점을 확인했다. [표본 8편](evidence/qa/media.md)의 5,910장과 57개 효과음을 확인하고 전체 재생했다. 4K 120fps 파일은 600장 모두 인코딩됐지만 이 PC에서 두 번째 재생 시 드롭 11장이 기록됐다.
- [반복 탐색](evidence/qa/repeatability.md), [20회 전환과 종료](evidence/qa/performance.md), [여섯 장애](evidence/qa/recovery.md)를 확인했다. 저장 실패 안내를 보완하고 WebGL 복원 시 기존 설정과 프레임을 다시 그린다.
- [Windows 시작](docs/windows.md), [첫 광고](docs/first-ad.md), [로컬 전달본](evidence/qa/bundle.json)을 점검했다. ZIP의 238개 파일 해시가 일치했고 새 폴더에서 5초 향수 MP4를 만들고 JSON을 다시 편집했다. 설치된 캐시를 사용했다.
- Git에 올릴 파일만 별도 설치해 V2 2,492프레임, 11개 기준 장면, 여섯 장애와 일괄 제작 복구를 확인했다. 재빌드한 편집기가 배포본과 일치했다. [Edge 159에서도 첫 광고 저장·재편집](evidence/qa/edge.json)을 확인했다.
- 자동 테스트 101개가 통과했다. S094는 검수표의 준비 상태, S098은 자체 점검, S100은 미확인 조건이 있을 때 인수 보류가 유지되는지를 검사했다. S004·S010·S020·S094·S098·S100은 [판정표](docs/acceptance.md)의 사유로 체크하지 않았다.

### 2026-12-15 KST · 회차 09 · S081–S090

- `8ac6e9f`에서 이어서 작업했다. [배포용 편집기](preview/3D_shorts_V01.html) 0.9.0의 SHA-256은 `165eff154e45e868204a32e38073902afcdd1d52ef1529eed20dc8748ebec423`이다.
- [입력 예시](fixtures/batch/sample.json)로 행별 3건과 두 상품 × 세 색 × 두 화면비의 조합 12건을 구분했다. 세 형식의 예상 파일은 36개다. 한글 CSV의 원본 4행 오류, 파일명 충돌, 예상 용량과 도구 확인을 포함한다.
- [복구 실험](evidence/batch/recovery.md)에서 실제 3건과 모의 12건의 두 번째 작업을 강제 종료했다. 한 번 실패한 작업만 재시도하고 누락한 포스터만 복구했다. 나머지 다섯 파일의 SHA-256과 수정 시각은 동일했다. 재실행만으로 추가된 작업은 없었다.
- S081–S090의 10개와 전체 91개 검사가 통과했다. 편집기에서 다섯 화면 너비와 이중 시작, 일시 정지·새로고침·취소·선택 재시도, 3건 9파일, 다른 상품에 브랜드 적용 및 제작 설정 다시 열기를 확인했다. V2 기준 2,492프레임과 기존 10종 편집도 재검사했다.
- Git에 추가한 소스만 임시 폴더에 설치해 전체 테스트, 프로젝트·V2·렌더러 검사, 두 상품 HTML과 PNG 출력, 편집과 일괄 제작 검사를 통과했다. 단독 편집기 재빌드의 SHA-256도 일치했다. 별도 단일 광고 내보내기 검사에서는 가로·세로 모두 효과음 시점 오차가 0프레임이었다.
- 일괄 제작은 로컬 편집기의 일반 광고에서 사용한다. 시간·용량은 추정치다. 실제 정전과 모든 규격의 장시간 인코딩은 시험하지 않았다. S004·S010·S020의 사람 판정은 계속 보류한다. S091 이후는 미착수다.

### 2026-12-15 KST · 회차 08 · S071–S080

- `a9700d7`에서 시작했다. 버전 0.8.0 [배포용 편집기](preview/3D_shorts_V01.html)의 SHA-256은 `e9a616f42738dfd18998f8c0e0534fa44fff3ab0e2efa1e1cf26a606a576bf42`다.
- [스니커즈](fixtures/projects/sneaker.json)는 좌우 비대칭 밑창, 갑피·안감·혀, 끈과 직물, 한 짝·한 켤레를 지원한다. 길이에 비해 발등이 높은 경우에 끈이 닿던 현상을 보정했다. [콘셉트 자동차](fixtures/projects/car.json)는 차체 단면, 창·실내·패널, 휠, 램프와 반사광을 갖췄다. 주행 거리와 카메라 회전을 분리했다.
- [카탈로그](fixtures/catalog/index.json)에 총 10종의 상품과 예시 설정을 연결했다. S071–S080의 10개와 전체 81개 검사가 통과했다. 1,600개 조합을 계산하고 390px 화면에서 10종을 저장하고 역순으로 복구했다.
- [같은 브랜드의 10종 비교](evidence/products/ten.md)에서 4가지 비율의 마무리 컷 40장과 직접 조정한 구도를 대조했다. 실제 출력은 세로 FHD 5초 60fps 10편과 가로 FHD 15초 30fps 자동차 1편이다. 표시 시각 3,450개, 화면 69개와 상품 효과음 24곳을 확인했다. 5초 광고는 이 PC에서 각 34.21~37.52초 걸렸다.
- Git에 추가한 파일을 임시 설치해 편집기와 V2 2,492프레임, 새 모델 두 개의 HTML·PNG를 확인했다. S004의 사람 판정과 이에 의존하는 S010·S020은 사용자 요청에 따라 대기 중이다. 10종 전체의 4K 120fps 출력을 시험하지 않았다. S081은 시작하지 않았다.

### 2026-12-15 KST · 회차 07 · S061–S070

- `05737e8`에서 시작했다. 버전 0.7.0 [배포용 편집기](preview/3D_shorts_V01.html)의 SHA-256은 `51576a2ddb61d116d317c88a59dc4abe1ea7dfc1f941819a1bd208f03eb68102`다.
- 스마트워치의 점등과 시각, 이어버드의 좌우 각인·인출·복귀와 케이스, 아날로그 시계의 바늘과 두 밴드 재질을 추가했다. 장면표와 전용 설정, 상품별 효과음, [시계와 이어버드의 예시](evidence/products/eight.md)를 연결했다.
- [아날로그 시계 설정](fixtures/projects/watch-20s-120.json)으로 7컷의 세로 FHD 20초 120fps MP4를 만들었다. 2,400개 프레임을 해독해 같은 화면이 반복되지 않는지 확인했다. 새 3종의 세로·가로 FHD 5초 60fps 6편을 포함한 총 7편에서 표시 시각 4,200개, 화면 45개, 효과음 23개를 검사했다.
- 새 10개와 전체 71개 검사를 통과했고 생략은 없었다. 8종의 시간표 1,280개, 편집기 JSON 재열기, WebGL 16회 전환과 자원 해제를 확인했다. 조립 후 밴드가 살짝 바닥을 뚫는 문제를 실제 최저점 기준으로 바로잡았다. 0도 회전의 부호 차이는 JSON 검사용 기록에서 정규화했다.
- 임시 폴더에 오프라인 설치 후 스마트워치와 이어버드의 HTML·PNG 출력, V2 2,492프레임과 비교 시점 11개를 검사했다. 재빌드한 편집기가 배포본과 일치했고 기존 5편과 새 7편의 장면 70개를 모두 다시 대조했다. 4K 120fps 실출력, S004 사람 판정과 이에 의존하는 S010·S020은 보류했다. S071은 시작하지 않았다.

### 2026-12-15 KST · 회차 06 · S051–S060

- `137f6a2`에서 시작했다. 사용자가 허용한 S060까지 구현했다. 버전 0.6.0 [배포용 편집기](preview/3D_shorts_V01.html)의 SHA-256은 `f43a79d23148c56e325eb87a16bf9490edd31410a6f6c3e6d64278f7a7ce213a`다.
- [스마트폰](fixtures/projects/phone.json)과 [향수](fixtures/projects/perfume.json)를 추가했다. 크림 용기는 마감 세 가지와 회전 뚜껑, 캔은 단면·손잡이·인쇄와 시드 기반 물방울을 지원한다. [제품별 사진과 영상](evidence/products/five.md)에 장면, 입력과 제한을 정리했다.
- 상품을 바꾸면 편집한 문구와 스타일은 유지한다. 전용 옵션과 카메라 키는 초기화하며 실행 취소로 이전 상태를 복구한다. 캔과 크림은 원형 지름을 기준으로 깊이를 맞춘다. 사진 자동 변환 기능은 없다.
- 새 검사 10개를 포함해 61개가 통과했고 생략은 없다. 800개 조합의 촬영 시간표를 계산했다. 실제 출력은 세로 FHD 5편과 네 비율 대표 이미지 20장이다. FFprobe에서 1,500프레임의 표시 시각과 스테레오 길이를 검사하고 25장면을 새 렌더와 비교했다.
- Git에 추가한 파일로 임시 설치 후 편집기와 JSON, 스마트폰·향수의 HTML과 PNG, V2의 11개 시점과 2,492프레임을 확인했다. 재빌드한 HTML이 배포 파일과 일치했다. S004 사람 검수와 선행 판정이 필요한 S010·S020은 보류했다. S061은 시작하지 않았다.

### 2026-12-15 KST · 회차 05 · S041–S050

- `640872b`에서 시작했다. 사용자가 S045에서 S050까지로 범위를 넓혔다. [배포용 편집기](preview/3D_shorts_V01.html)의 SHA-256은 `26ed2de04b11e417905b0e04e9c7f84b62f21dad5aa08ac8d9328256c4761131`다. 버전은 0.5.0이다.
- 상품 공통으로 독립 HTML·MP4·PNG를 저장한다. Windows [실행 파일](Start-3D-Shorts.cmd) 또는 `npm start`로 로컬 편집기를 열 수 있다. 편집기 HTML을 직접 열면 HTML과 PNG를 다운로드한다. 파일 위치와 사용법은 [README](README.md)에 정리했다.
- 세로 캔과 4:5 크림, 노트북 세로·가로 4편을 실제 제작했다. 각 5초 60fps 300장, AAC 48kHz 스테레오다. 초기 캔 파일에서 두 색상 태그가 누락되어 FFmpeg 필터에 BT.709를 지정하고 다시 제작했다.
- `npm test` 51개와 편집기 오프라인 검사, 실제 제작 검사, 속도 표본 측정을 수행했다. 취소·재시도, 한글 경로, 300개 표시 시각, 제목·안전선, 독립 파일 재생, 세로·가로 효과음 확인은 [검사 기록](evidence/export/macbook.md)을 참조한다.
- 예시 광고 네 세트와 측정값을 저장했다. 사용자 경로와 임시 작업은 Git에서 제외했다. 전체 4K 영상과 실시간 120fps 재생, 독립적인 초보자 평가, 기존 V2 사람 판정은 미실시다. S051 이후는 시작하지 않았다.

### 2026-12-15 KST · 회차 04 · S031–S040

- `7d4d396`에서 이어서 세 상품 공통의 음향과 편집기를 구현했다. [배포용 HTML](preview/3D_shorts_V01.html)의 SHA-256은 `9024454a84f2b54d015cb16e3fb5adfa95af753613c4c9ea2a514d829e30881b`다. 같은 파일을 직접 열거나 `npm start`로 로컬에서 실행할 수 있다.
- `src/audio/`에서 시드와 프레임 기준으로 곡과 동작 소리를 합성한다. `src/player/`가 한 음원과 시계로 재생·탐색·반복을 제어한다. [캔의 리듬](evidence/editor/pulse.wav)과 [크림의 잔잔한 곡](evidence/editor/ambient.wav)은 각각 48kHz 스테레오 5초다.
- `src/editor/`에 치수·문구·오류 복구, 안전선과 경량 모드, 장면 축소판, 두 음량, 마우스 카메라와 초점, 상품별 이력과 JSON 저장을 통합했다. 잘못된 치수를 입력하고 탭을 바꿨을 때 화면이 비던 문제를 수정했다.
- Windows x64, Node 22.23.2, Chrome 158, Intel UHD 630에서 `npm test` 41개가 통과했다. 실패·생략은 0개다. `npm run check:editor`에서 음원은 최대 1개, 세 번의 탐색 오차는 각 한 프레임 미만이었다. 새 세션의 JSON과 0·150·299번 프레임이 일치했다. [검증 순서](evidence/editor/walkthrough.md)와 [결과](evidence/editor/results.json)를 남겼다.
- `npm run check:direction`으로 480개 시간표와 9개 장면표를 확인했다. 오디오 시각과 화면 표시 간격을 보정한 뒤 5초 캔에서는 300장, 30초 크림에서는 1,794장이 관측됐다. [실시간 재생 기록](evidence/direction/review.md)에 건너뛴 6장을 표시했다. 원본 V2의 단위 검사 11개, 브라우저 검사 두 가지, 렌더러와 편집기 회귀 검사도 수행했다.
- S040은 초보자 흐름을 브라우저에서 자동 재현한 결과다. 별도 사용자의 평가와 S004·S010·S020 판정은 보류했다. 이번 구간에서는 개별 광고의 파일 출력과 인코딩을 하지 않았다. 다음 개발 항목은 [S041](docs/superpowers/plans/05-export.md#s041)이다.

### 2026-12-15 KST · 회차 03 · S021–S030

- `57ddcea`에서 시작해 사용자가 지정한 S030까지 진행했다. [배포용 HTML](preview/3D_shorts_V01.html)의 SHA-256은 `0611e09d3a11608b249236f4938d5301d01d0e2cbb4c140ff330f21a78a71fca`다.
- 세 상품의 촬영 지점과 동작을 분리했다. `src/direction/`에서 길이별 컷, 회전·접사·줌, 분리와 복귀, 스타일·배경, 제목, 카메라 키와 소리 표식을 구성한다. V2는 원래 비교 시간표를 유지했다.
- [레시피](src/presets/recipes.js)는 5초 세로 공개, 15초 가로 소개와 30초 가로 시연 세 가지다. 카메라 키를 지정한 뒤 길이를 줄이면 적용할 수 없는 키를 표시하고 설정에 보존한다. [편집 화면](evidence/review.jpg)의 장면표에서 각 컷의 시작·중간·끝을 선택할 수 있다.
- Windows x64, Node 22.23.2, Chrome 158, Intel UHD 630에서 `npm test` 31개가 통과했고 실패·생략은 0건이다. `npm run check:renderer`로 V2 2,492장과 10컷, 원본 대조 11장을 다시 검사했다. `npm run check:review`에서 카메라 잠금·복구, 장면표 이동, 오프라인 재생과 모바일 화면을 확인했다.
- `npm run check:direction`으로 480개 시간표의 프레임을 계산하고 9개 장면표를 렌더링했다. 가로 제목 줄바꿈과 크림 용기 뚜껑 연결을 고쳤다. 실제 5초와 30초 미리보기에서 각각 300장과 1,799장을 관측했다. [검토 기록](evidence/direction/review.md)과 [측정 결과](evidence/direction/results.json)에 한 프레임이 건너뛰어진 점을 기록했다.
- S030은 이번 일반 광고의 시간표, 장면표, 재생 검사를 기준으로 확인했다. S004 사람 검수와 S010·S020 판정은 사용자 요청에 따라 보류했다. 오디오 생성과 파일 인코딩은 실행하지 않았다. 다음 검토 자료는 이 문서 상단, [자동 연출 카드](docs/superpowers/plans/03-direction.md), [장면표 모음](evidence/direction/index.html)이다.

### 2026-12-14 KST · 회차 02 · S011–S020

- `8e2f452`에서 시작해 사용자가 지정한 S020까지 진행했다. 배포용 [HTML](preview/3D_shorts_V01.html)의 SHA-256은 `71343b2da7b3a28ebb3c49b390da2c6857a1ac76082f9c6a69ab253c8ea36ce4`이다.
- 목표는 여러 상품의 3D 쇼핑 쇼츠 제작이다. S012의 제품 교체를 검증할 두 예시로 음료 캔과 크림 용기를 만들었다. 첫 화면을 세로 9:16, 5초, 60fps의 스파클링 캔으로 설정했다. 이 예시로 후속 제품별 개발 및 출력 검수를 완료 처리하지 않았다.
- `src/engine/`은 캔버스별 상태, 형상, 구도, 바닥, 광원, 렌즈와 제목을 공유한다. `src/products/`는 상품별 동작과 재질을 맡는다. [스튜디오 화면](evidence/review.jpg)에서 상품, 색상, 문구와 규격을 편집한다.
- Windows x64, Node 22.23.2, Chrome 158, Intel UHD 630의 WebGL 2에서 검사했다. `npm test`는 첫 구간 10개와 이번 구간 11개 모두 통과했다. 실패와 생략은 각각 0건이다.
- `npm run check:renderer`가 480×270으로 2,492프레임 전체를 순서대로 그렸다. 10컷 순서와 9개 경계 앞뒤 18프레임의 역순 탐색을 확인했다. 1920×1080으로 별도 비교한 11장과 AI 시각 검토 결과는 [검증 기록](TESTS.md#s020)에 있다.
- `npm run check:review`로 3D 재생과 반복, 상품 교체, 한글 문구와 색상, JSON 저장·복구, 잘못된 입력, 비교 화면과 원본 재생을 확인했다. 해상도 선택값은 파일 인코딩이나 실시간 FPS 보증을 의미하지 않는다.
- S004 사람 검수와 그에 의존하는 S010·S020의 최종 판정은 보류했다. 다음 검토 자료는 이 문서 상단, [두 번째 구간](docs/superpowers/plans/02-renderer.md#s020), [11개 장면 비교](evidence/renderer/index.html)다.

### 2026-12-14 KST · 회차 01 · S001–S010

- 지정된 계획 폴더와 ZIP의 문서 17개를 대조한 뒤 새 작업 폴더에 옮겼다. 계획과 V2의 원래 위치에는 쓰지 않았다. 원본 ZIP의 식별값은 [대조표](reference/manifest.json)에 남겼다.
- 별도 기준 사본과 검사 도구를 `b042173`에 보관했다. `npm run check:reference`에서 잠금 버전으로 설치하고 단독·비교 HTML을 빌드했다. 두 파일의 SHA-256은 ZIP과 일치했다. [명령별 결과와 환경](evidence/reference/tests.json)에서 브라우저 검사와 단위 검사를 확인할 수 있다.
- Windows x64, Node 22.23.2, Chrome 158, Intel UHD 630에서 WebGL 2를 사용했다. FFmpeg와 FFprobe 8.0.1은 실행 시 경로를 지정했다. libx264와 AAC를 감지했고 FFprobe 누락 시 MP4 검사 제한도 확인했다. 기존 MP4 세 편의 재검사와 새 MP4 인코딩은 수행하지 않았다.
- `npm run reference:frames`로 1920×1080에서 두 번씩 11장을 캡처했다. 10장은 동일했다. 16.25초의 411픽셀에서 RGB 채널당 최대 3/255 차이가 있었다. [시각별 비교 기록](evidence/reference/shots.json)에 원본 초 단위 입력과 가장 가까운 프레임 번호를 함께 남겼다. AI가 두 핵심 장면을 확인했고 사용자 선택에 따라 사람 검수는 보류했다.
- `src/project/`, `src/brand/`, `fixtures/projects/`와 `tools/check-project.mjs`를 추가했다. `npm test`의 10개 검사를 통과했다. 표준 160가지 규격은 계산으로 확인했다. `npm run check:project`에서 일반 예시 900장과 V2 비교 예시 2,492장을 대조했다.
- `src/review/`의 HTML 검수 도구는 두 예시의 편집값을 분리한다. 한글 단어가 끊기던 동작과 긴 문구의 경고 대상을 수정했다. `npm run check:review`로 오프라인 원본 재생, 문구 출력, JSON 저장·재열기, 잘못된 버전 거부, 1440×900과 390×844 화면 폭을 확인했다. [검수 화면](evidence/review.jpg)
- 다음 검토 자료는 이 문서, [첫 구간](docs/superpowers/plans/01-baseline.md#s004), 상단의 두 이미지와 [검증 기준](TESTS.md#reference)이다.

### 새 회차 기록 양식

```text
날짜·시간대 / 회차 / 담당 모델 / 작업 ID
사용자가 허용한 이번 범위
시작 버전 → 종료 버전 (커밋 또는 자료 식별값)
상태 (진행 중·검증 대기·차단·완료 중 하나)
오늘 한 일과 선택 이유
변경한 상대 경로 / 아직 반영하지 않은 차이
실제 실행한 검사·환경·결과·증거 경로
실패·미실행·막힌 이유 / 다시 시도할 조건
다음 한 가지 (대상 파일 + 행동 + 기대 결과)
다음 담당자에게 보낼 최소 파일 목록
```

## 설계 변경 기록

| 날짜 | 영향받는 번호 | 기존안과 변경안 | 사유·결정 주체 | 다시 검사할 범위 |
| --- | --- | --- | --- | --- |
| 2026-12-14 | S001–S100 | 최초 계획안 작성 | 사용자 요청에 따른 계획 수립, 구현 전 | 해당 없음 |
| 2026-12-14 | S001–S010 | 개발 폴더를 `3D_shorts_V01`로 지정하고 V2 기준 소스와 비교 이미지를 포함 | 사용자 지정 폴더와 공개 범위에 맞춤 | 원본 해시, 타 PC용 검수 화면, 소스 재현 |
| 2026-12-14 | S004·S010 | 자동 검사와 사람 확인을 별도로 기록 | 사용자 요청으로 사람 검수 연기 | 두 장면을 검토한 뒤 S010의 선행 조건 확인 |
| 2026-12-14 | S012·S019 | 상품 등록 예시를 캔과 크림 용기로 확장하고 세로 광고를 기본 화면으로 선택 | 여러 상품의 쇼핑 쇼츠를 만들려는 사용자 요구를 반영해 개발자가 두 예시 선정 | 문구·재질·회전·개폐·구도·저장과 복구 |
| 2026-12-14 | S011–S020 | 선행 사람 검수 보류 중 공통 렌더러와 기술 검사를 진행 | 사용자 요청으로 S020까지 작업 | S004 검수 결과에 따라 S010과 S020의 판정 재검토 |
| 2026-12-15 | S021–S030 | 일반 광고는 상품과 길이별 정수 프레임 시간표로 구성하고 V2는 기존 경로 유지 | 사용자가 요청한 여러 상품의 쇼핑 쇼츠에 공통 적용 | 세 상품의 시간표, 레시피, 제목, 카메라 편집과 원본 회귀 |
| 2026-12-15 | S028·S030 | 기존 v1의 빈 편집 목록에 컷별 상대 프레임 키를 지원하고 스튜디오에서 장면표 확인 | 길이 변경 중 데이터 유실을 막고 편집한 광고를 직접 검토 | JSON 저장·복구, 범위 경고, 축소판 탐색 |
| 2026-12-15 | S051–S060 | 상품 전환을 일반 편집 이력에 포함하고 전용 옵션과 카메라 키를 분리 | 상품별 모델과 문구 재사용 요구를 함께 반영 | 5종 전환·실행 취소·JSON·영상·V2 회귀 |
| 2026-12-15 | S061–S070 | 공통 밴드 곡선과 프레임 기반 시각을 도입하고 20초 120fps FHD 예제 추가 | 상품 8종 지원 및 사용자가 문의한 출력 규격 확인 | 8종 순환·관절·시계·영상 7편·V2 회귀 |
| 2026-12-15 | S071–S080 | 복수의 바닥 접점과 선택 시 설정을 여는 상품 목록을 도입하고 차량은 1:12로 렌더링 | 신발 두 짝의 그림자와 공통 카메라 범위에 맞춘 차량 촬영 | 10종·4비율·수동 카메라·MP4 11편·V2 회귀 |
| 2026-12-15 | S081–S090 | 상품별 문구와 시드를 유지하고 색과 화면비를 조합하며 형식별로 복구 | 여러 상품의 광고 제작과 완료 파일 보존을 함께 지원 | 표·중복·중단·재시도·설정 재사용·실파일 검증 |
| 2026-12-15 | S091–S100 | 실행 파일에서 자동 설치를 제외하고 기술 검사와 실제 사용자 판정을 구분 | Windows용 로컬 배포와 사용자가 미룬 사람 검수를 함께 반영 | 8개 표본·반복 탐색·장애·전달본·미확인 6건 |
