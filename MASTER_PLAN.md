# 3D 쇼핑 쇼츠 스튜디오 · 100단계 개발 계획

**2026-12-14  |  기획안 1.0  |  노트북 비교 기준은 맥북 M6 Pro 콘셉트 필름 V2**

> 여러 상품의 3D 쇼핑 쇼츠를 제작하는 프로그램의 전체 계획이다. 현재 상태는 [진행 기록](PROGRESS.md)에서 관리한다. [스튜디오 실행 안내](README.md)에서 음료, 화장품, 전자제품 예시를 확인할 수 있다.

## 완성하면 어떤 일을 할 수 있나

1. 제품을 고르고 이름, 색, 크기, 브랜드와 광고 문구를 입력한다.
2. 원하는 분위기와 길이, 가로·세로 비율을 고르면 카메라와 조명, 장면 순서, 배경음과 효과음이 자동으로 구성된다.
3. 기본값으로 미리 보거나 원하는 순간에 멈춰 마우스로 카메라와 초점을 바꾼다.
4. 혼자 재생되는 HTML, 공유할 MP4, 대표 이미지 PNG를 PC에 저장한다. 색상이나 화면비가 여러 개면 한 번에 예약하고 실패한 항목만 다시 만든다.

**첫 번째 실용 목표는 S050**이다. 맥북 한 제품으로 5초 세로 광고를 실제 파일까지 완성해 본 뒤 제품을 늘린다. S080에서 열 제품, S090에서 일괄 생성, S100에서 최종 품질과 다른 사용자의 재현 여부를 확인한다.

## 매일 조금씩 진행하는 방법

- **사람이 먼저 볼 문서**는 이 계획과 [인수인계 방법](HANDOFF.md)이다. 다른 AI에 보낼 문장과 필요한 파일 목록은 인수인계 문서에 있다.
- **다음 담당자**는 [현재 작업과 기록](PROGRESS.md)을 보고, 해당 번호의 카드와 필요한 소스만 읽는다. [예시 첫 카드](docs/superpowers/plans/01-baseline.md#s001)를 열면 입력·산출물·검사 조건을 볼 수 있다.
- **하루 20~40분**을 한 회차의 예로 잡는다. 5분 복원, 10~30분 한 가지 작업, 5분 검증·기록 순이다. 검증이 길면 진행 중으로 남긴다. 100단계는 작업 수이고 완료 기한은 실측 뒤 정한다.
- **A**는 한 회차에 시도할 작은 작업, **B**는 작성과 검증을 나눌 수 있는 작업, **C**는 여러 회차의 제작과 시각 검수가 필요한 작업이다. 막힌 날에는 마지막 정상 위치와 다음 행동 한 개만 정확히 남겨도 된다.
- **교대 예시**는 10단계 단위로 Codex와 Grok을 번갈아 맡기는 방식이다. 하루마다 모델을 바꿔도 같은 기록을 쓴다. 한 번에 한 명만 파일을 편집한다. 모델 이름은 교체 가능하고 서비스 간 자동 전송은 없다.

## 열 구간 한눈에 보기

| 구간 | 교대 예시 | 상세 카드 | 구간이 끝날 때 확인할 결과 |
| --- | --- | --- | --- |
| S001–S010 | Codex | [기준 영상과 프로젝트 규격](docs/superpowers/plans/01-baseline.md) | 맥북 V2 원본을 보존하고, 설정 파일 한 장으로 같은 장면을 다시 지정할 수 있다. |
| S011–S020 | Grok | [공통 렌더러와 맥북 이식](docs/superpowers/plans/02-renderer.md) | 맥북이 첫 번째 제품 모듈로 동작하고, 기준 영상과 나란히 비교할 수 있다. |
| S021–S030 | Codex | [자동 연출과 카메라](docs/superpowers/plans/03-direction.md) | 제품별 촬영 지점을 이용해 길이·비율·스타일에 맞춘 광고가 구성된다. |
| S031–S040 | Grok | [음향과 초보자용 편집기](docs/superpowers/plans/04-editor.md) | 마우스로 설정을 바꾸고, 소리와 카메라를 확인한 뒤 프로젝트를 다시 열 수 있다. |
| S041–S050 | Codex | [첫 광고 파일 내보내기](docs/superpowers/plans/05-export.md) | 맥북 한 제품으로 HTML·MP4·포스터를 각각 저장하고 실제 파일을 검사한다. |
| S051–S060 | Grok | [스마트폰·향수·화장품·음료 캔](docs/superpowers/plans/06-everyday.md) | 서로 다른 재질의 네 제품을 추가해 누적 다섯 제품을 만든다. |
| S061–S070 | Codex | [스마트워치·이어버드·아날로그 시계](docs/superpowers/plans/07-wearables.md) | 다관절과 좌우 대칭을 지원해 누적 여덟 제품을 만든다. |
| S071–S080 | Grok | [스니커즈·자동차와 10종 통합](docs/superpowers/plans/08-complex.md) | 복잡한 곡면 두 제품을 추가하고 열 가지 제품을 같은 흐름으로 편집한다. |
| S081–S090 | Codex | [여러 버전 일괄 생성](docs/superpowers/plans/09-batch.md) | 여러 제품·색상·비율을 한 번에 지정하고 중단된 항목만 복구한다. |
| S091–S100 | Grok | [화질·호환성 검수와 사용 안내](docs/superpowers/plans/10-release.md) | 실제 생성 파일, 성능, 사용 설명, 알려진 제약으로 로컬 완성 여부를 판단한다. |

## 이번 설계에서 가정한 범위

| 항목 | 제안 기본값 |
| --- | --- |
| 기반 | 기존 맥북 V2와 별도 작업 폴더. 원본과 비교판 보존 |
| 대상 환경 | Windows에서 마우스로 쓰는 로컬 편집기. 제작 도구를 준비한 뒤 인터넷 없이 사용 |
| 입력 | 코드로 생성하는 제품 10종, 지원되는 치수·색·재질, 한글/영문 문구와 문자 로고 |
| 연출 | 미니멀·럭셔리·미래형, 검정·흰색·그라데이션, 회전·접사·줌·가능한 제품의 분해, 카메라 직접 조정 |
| 시간 | 5·10·15·20·30초, 24·30·60·120fps. 기존 V2는 2,492장 비교 전용 |
| 크기 | 16:9, 9:16, 1:1, 4:5 각각 두 크기. [정확한 픽셀 규격](ARCHITECTURE.md#profiles) |
| 소리 | 코드로 합성한 음악 두 가지, 제품 효과음, 음량 조절과 무음 |
| 산출물 | 프로젝트 JSON, 단독 HTML, MP4, PNG, 일괄 제작 결과표 |
| 운영 | 일상적인 광고 생성에 AI 호출·토큰·외부 렌더 서버 불필요가 목표. 개발 중 사용하는 AI의 한도는 별도 |
| 범위 밖 | 임의의 제품 사진을 자동 3D 복원하는 기능, 임의 메시 수입, 상용 음원 수집, 클라우드 서비스, 자동 게시, 설치형 배포 패키지 |

제품 10종과 순서, 스타일명, 시간 배분, 모델 담당은 초안이다. 새 제품은 **제품별 형상과 동작을 코드로 먼저 정의**해야 한다. 특히 신발과 자동차는 콘셉트 형상으로 보고 난도를 따로 점검한다. 속도와 4K 120fps 지원은 실제 PC에서 출력과 재생을 각각 확인한 뒤 판정한다.

## 100개 작업 목록

각 번호를 누르면 해당 작업의 상세 카드가 열린다. 아래의 각 결과는 앞으로 만족해야 할 기준이다. 체크는 [진행 기록](PROGRESS.md) 한 곳에서 한다.

### 01 · 기준 영상과 프로젝트 규격

**구간 검수**  동일한 기준 파일, 11개 시점, 검증된 예시 설정을 다음 담당자가 재현할 수 있는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S001](docs/superpowers/plans/01-baseline.md#s001) | 원본을 보존할 작업 공간 분리 | A | 원본 해시와 복사 목록 일치 |
| [S002](docs/superpowers/plans/01-baseline.md#s002) | Windows 제작 환경 점검 | A | 누락 도구를 이름별로 안내 |
| [S003](docs/superpowers/plans/01-baseline.md#s003) | 기존 V2 검증을 재현 | B | 기존 11건과 브라우저 검사 2종 |
| [S004](docs/superpowers/plans/01-baseline.md#s004) | 10개 컷의 비교 기준 고정 | B | 비교 프레임 11장과 환경표 |
| [S005](docs/superpowers/plans/01-baseline.md#s005) | 프로젝트 설정의 입력 규칙 | B | 잘못된 항목의 위치 표시 |
| [S006](docs/superpowers/plans/01-baseline.md#s006) | 비율·해상도·재생 시간 표준화 | A | 표준 160조합의 크기·장수 |
| [S007](docs/superpowers/plans/01-baseline.md#s007) | 프레임 시간과 난수 고정 | A | 역방향 탐색에도 동일한 값 |
| [S008](docs/superpowers/plans/01-baseline.md#s008) | 설정 저장과 이전 형식 복구 | B | 한글 왕복 저장과 손상 방지 |
| [S009](docs/superpowers/plans/01-baseline.md#s009) | 브랜드와 문구 표시 규칙 | B | 문구 잘림이나 무단 생략 없음 |
| [S010](docs/superpowers/plans/01-baseline.md#s010) | 첫 구간 검수와 재현 예제 | A | 일반·V2 기준 예제 분리 |

### 02 · 공통 렌더러와 맥북 이식

**구간 검수**  화면 반사·키보드·힌지·블러가 기존 맥북의 표현을 유지하는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S011](docs/superpowers/plans/02-renderer.md#s011) | 렌더링 상태를 인스턴스별로 분리 | B | 두 캔버스 상태 독립 |
| [S012](docs/superpowers/plans/02-renderer.md#s012) | 제품 등록 규격 확정 | B | 간단한 모형으로 제품 교체 |
| [S013](docs/superpowers/plans/02-renderer.md#s013) | 공통 형상 도구 분리 | B | 모서리·법선·관절 보존 |
| [S014](docs/superpowers/plans/02-renderer.md#s014) | 맥북 본체와 힌지 이식 | C | 개폐 세 자세와 촬영 지점 |
| [S015](docs/superpowers/plans/02-renderer.md#s015) | 부팅과 화면 반사 복원 | C | 네 시점의 화면·반사광 |
| [S016](docs/superpowers/plans/02-renderer.md#s016) | 화면 비율과 제품 구도 맞춤 | B | 네 비율에서 형태·여백 유지 |
| [S017](docs/superpowers/plans/02-renderer.md#s017) | 스튜디오 조명과 접지감 | B | 제품 크기별 접촉 그림자 |
| [S018](docs/superpowers/plans/02-renderer.md#s018) | 피사계 심도와 모션 블러 | C | 컷 경계 잔상 및 정지 초점 검사 |
| [S019](docs/superpowers/plans/02-renderer.md#s019) | 미리보기·출력의 공통 그리기 경로 | B | 품질 전환 시 연출 불변 |
| [S020](docs/superpowers/plans/02-renderer.md#s020) | 맥북 V2와 동등성 검수 | B | 기준 11장 대조와 전체 재생 |

### 03 · 자동 연출과 카메라

**구간 검수**  짧은 세로 영상과 긴 가로 영상 모두 제품과 문구를 읽을 수 있는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S021](docs/superpowers/plans/03-direction.md#s021) | 제품별 촬영 지점과 대체 컷 | A | 미지원 연출에 대체 컷 안내 |
| [S022](docs/superpowers/plans/03-direction.md#s022) | 길이별 컷 자동 배분 | B | 20종 시간표에 중복·누락 없음 |
| [S023](docs/superpowers/plans/03-direction.md#s023) | 카메라 이동과 초점 보간 | B | 키 경계·회전·역탐색 확인 |
| [S024](docs/superpowers/plans/03-direction.md#s024) | 회전·접사·줌 연출 | B | 세 연출의 구도 차이 증명 |
| [S025](docs/superpowers/plans/03-direction.md#s025) | 제품 동작과 분해 연출 | B | 부품 복귀 및 대체 연출 |
| [S026](docs/superpowers/plans/03-direction.md#s026) | 스타일과 배경 프리셋 | B | 스타일과 배경 9조합 대조 |
| [S027](docs/superpowers/plans/03-direction.md#s027) | 비율별 제목과 엔드카드 | B | 한글 엔드카드 네 비율 확인 |
| [S028](docs/superpowers/plans/03-direction.md#s028) | 자동 연출과 수동 편집 결합 | B | 자동 재구성 시 수동 편집 보존 |
| [S029](docs/superpowers/plans/03-direction.md#s029) | 초보자용 광고 레시피 세 가지 | A | 한 제품으로 세 길이의 예시 |
| [S030](docs/superpowers/plans/03-direction.md#s030) | 연출 검수용 장면표 | B | 160개 시간표와 장면표 3종 |

### 04 · 음향과 초보자용 편집기

**구간 검수**  재생·탐색·저장·다시 열기 후 같은 장면과 소리가 복원되는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S031](docs/superpowers/plans/04-editor.md#s031) | 코드로 만드는 배경음 선택 | B | 반복 가능한 두 곡과 무음 |
| [S032](docs/superpowers/plans/04-editor.md#s032) | 화면 동작과 효과음 연결 | B | 동작 동기화와 분리 음량 |
| [S033](docs/superpowers/plans/04-editor.md#s033) | 재생·정지·탐색의 소리 동기화 | B | 탐색 뒤 겹쳐 들리는 소리 없음 |
| [S034](docs/superpowers/plans/04-editor.md#s034) | 로컬 편집기 시작과 종료 | B | 로컬 시작·종료와 오류 안내 |
| [S035](docs/superpowers/plans/04-editor.md#s035) | 제품·문구·스타일 편집 화면 | B | 마우스로 첫 광고 설정 |
| [S036](docs/superpowers/plans/04-editor.md#s036) | 미리보기 부하와 안전 여백 표시 | B | 화면 안내와 최종 영상 분리 |
| [S037](docs/superpowers/plans/04-editor.md#s037) | 장면 막대와 오디오 조작 | B | 프레임 탐색과 소리 조작 확인 |
| [S038](docs/superpowers/plans/04-editor.md#s038) | 카메라 키프레임 직접 편집 | C | 세 키 저장·수정·초기화 |
| [S039](docs/superpowers/plans/04-editor.md#s039) | 실행 취소·저장·재열기 | B | 되돌리기와 편집 파일 복원 |
| [S040](docs/superpowers/plans/04-editor.md#s040) | 편집 흐름 첫 사용자 검수 | B | 초보자 편집 시나리오 완주 |

### 05 · 첫 광고 파일 내보내기

**구간 검수**  한글 경로에서 내보낸 세 파일이 인터넷 없이 열리고 중단해도 기존 파일이 보존되는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S041](docs/superpowers/plans/05-export.md#s041) | 작업별 저장 공간과 파일 이름 | B | 동일 이름 두 건의 결과 분리 |
| [S042](docs/superpowers/plans/05-export.md#s042) | 오프라인 단일 HTML 묶기 | B | HTML 하나로 단독 재생 |
| [S043](docs/superpowers/plans/05-export.md#s043) | 정확한 프레임 단위 캡처 | B | 5초 60fps의 300장 순서 |
| [S044](docs/superpowers/plans/05-export.md#s044) | MP4 인코딩과 스테레오 합치기 | C | 세로 MP4와 48kHz 음향 |
| [S045](docs/superpowers/plans/05-export.md#s045) | 포스터 프레임 저장 | A | 자동·직접 지정 PNG 저장 |
| [S046](docs/superpowers/plans/05-export.md#s046) | 미디어 실제 규격과 시각 검사 | B | 누락 장수·이상 시각 탐지 |
| [S047](docs/superpowers/plans/05-export.md#s047) | 진행률·취소·완료 처리 | B | 실패·취소 뒤 기존 결과 보존 |
| [S048](docs/superpowers/plans/05-export.md#s048) | 편집기에 내보내기 연결 | B | 버튼 한 번에 확정된 작업 한 건 |
| [S049](docs/superpowers/plans/05-export.md#s049) | 고해상도 성능 사전 측정 | B | 기기별 측정 결과와 한계 |
| [S050](docs/superpowers/plans/05-export.md#s050) | 맥북 첫 광고 종단 검수 | B | 첫 완성 광고 3개 형식 검수 |

### 06 · 스마트폰·향수·화장품·음료 캔

**구간 검수**  금속·유리·액체·인쇄면이 서로 구별되며 맥북 연출이 다른 제품에 섞이지 않는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S051](docs/superpowers/plans/06-everyday.md#s051) | 스마트폰 프레임과 렌즈 | B | 세 방향 실루엣과 렌즈 위치 |
| [S052](docs/superpowers/plans/06-everyday.md#s052) | 스마트폰 화면 켜짐과 뒤집기 | B | 스마트폰 5초 세로 미리보기 |
| [S053](docs/superpowers/plans/06-everyday.md#s053) | 향수병 유리와 내용물 | C | 채움 3종과 배경 2종 비교 |
| [S054](docs/superpowers/plans/06-everyday.md#s054) | 향수 라벨과 캡 공개 연출 | B | 라벨 가독성과 캡 복귀 |
| [S055](docs/superpowers/plans/06-everyday.md#s055) | 화장품 용기와 재질 선택 | B | 용기 크기와 세 재질 대조 |
| [S056](docs/superpowers/plans/06-everyday.md#s056) | 화장품 뚜껑 회전과 표면 접사 | B | 나사 회전과 상단 글자 방향 |
| [S057](docs/superpowers/plans/06-everyday.md#s057) | 음료 캔 곡면과 손잡이 | B | 캔 2종의 360도 형상 |
| [S058](docs/superpowers/plans/06-everyday.md#s058) | 캔 인쇄면과 미세 물방울 | B | 반복 가능한 물방울과 이음새 |
| [S059](docs/superpowers/plans/06-everyday.md#s059) | 제품 전환용 공통 옵션 화면 | B | 다섯 제품 간 옵션 격리 |
| [S060](docs/superpowers/plans/06-everyday.md#s060) | 누적 다섯 제품 검수 | B | 실제 영상 5편과 대표 이미지 20장 |

### 07 · 스마트워치·이어버드·아날로그 시계

**구간 검수**  케이스·스트랩·바늘의 위치가 시간을 앞뒤로 이동해도 일관적인가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S061](docs/superpowers/plans/07-wearables.md#s061) | 스마트워치 본체와 스트랩 | B | 밴드 길이에 따른 결합점 확인 |
| [S062](docs/superpowers/plans/07-wearables.md#s062) | 스마트워치 문자판과 화면 전환 | B | 시스템 시계와 무관한 문자판 |
| [S063](docs/superpowers/plans/07-wearables.md#s063) | 이어버드 좌우 형상 | C | 좌우 대칭·법선·각인 확인 |
| [S064](docs/superpowers/plans/07-wearables.md#s064) | 충전 케이스와 덮개 궤적 | B | 덮개 21개 자세 확인 |
| [S065](docs/superpowers/plans/07-wearables.md#s065) | 이어버드 순차 공개 연출 | B | 개방→인출→복귀 동작 확인 |
| [S066](docs/superpowers/plans/07-wearables.md#s066) | 아날로그 시계 케이스와 눈금 | C | 60개 눈금과 12개 강조점 |
| [S067](docs/superpowers/plans/07-wearables.md#s067) | 아날로그 시침·분침·초침 | B | 시침 각도와 12시 경계 검사 |
| [S068](docs/superpowers/plans/07-wearables.md#s068) | 금속 링크와 가죽 밴드 | B | 밴드 두 종류와 기존 제품 대조 |
| [S069](docs/superpowers/plans/07-wearables.md#s069) | 세 제품 옵션과 추천 컷 등록 | A | 세 제품의 옵션·컷 등록 |
| [S070](docs/superpowers/plans/07-wearables.md#s070) | 누적 여덟 제품 동작 검수 | B | 8종 전환과 새 영상 6편 |

### 08 · 스니커즈·자동차와 10종 통합

**구간 검수**  형태와 크기가 크게 다른 열 제품이 같은 편집기·출력 경로를 쓰는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S071](docs/superpowers/plans/08-complex.md#s071) | 스니커즈 밑창 윤곽 | C | 세 방향 밑창 실루엣 |
| [S072](docs/superpowers/plans/08-complex.md#s072) | 스니커즈 갑피와 안감 | C | 여섯 방향에서 접합부 검수 |
| [S073](docs/superpowers/plans/08-complex.md#s073) | 신발끈과 직물·고무 표현 | C | 접사 질감과 전체 회전 확인 |
| [S074](docs/superpowers/plans/08-complex.md#s074) | 신발 한 켤레 배치와 공개 | B | 한 짝과 한 켤레 전환 |
| [S075](docs/superpowers/plans/08-complex.md#s075) | 자동차 비례와 차체 곡면 | C | 차체 비율과 곡면 연속성 |
| [S076](docs/superpowers/plans/08-complex.md#s076) | 자동차 유리와 패널·조명 | C | 유리·도장과 패널 경계 검수 |
| [S077](docs/superpowers/plans/08-complex.md#s077) | 타이어와 차륜 움직임 | B | 주행 거리와 회전량 일치 |
| [S078](docs/superpowers/plans/08-complex.md#s078) | 차량 공개와 반사광 이동 | B | 가로·세로 공개 컷 비교 |
| [S079](docs/superpowers/plans/08-complex.md#s079) | 열 제품의 카탈로그 통합 | B | 10종 예시와 편집기 연결 |
| [S080](docs/superpowers/plans/08-complex.md#s080) | 열 제품 통합 품질 검수 | C | 전체 컷 40장과 영상 10편 |

### 09 · 여러 버전 일괄 생성

**구간 검수**  중복·취소·실패·재시작 뒤에도 성공 파일과 남은 작업 수가 정확한가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S081](docs/superpowers/plans/09-batch.md#s081) | 일괄 제작 목록 입력 | B | 한글 표의 오류를 행별로 표시 |
| [S082](docs/superpowers/plans/09-batch.md#s082) | 버전 조합과 중복 제거 | B | 12개 조합과 중복 합치기 |
| [S083](docs/superpowers/plans/09-batch.md#s083) | 시작 전 수량·용량·파일명 확인 | B | 광고 수와 파일 수 구분 |
| [S084](docs/superpowers/plans/09-batch.md#s084) | 한 번에 한 작업씩 처리 | B | 중간 실패 후 다음 항목 진행 |
| [S085](docs/superpowers/plans/09-batch.md#s085) | 진행 기록 저장과 재시작 복구 | C | 중단 이전 성공본 재사용 |
| [S086](docs/superpowers/plans/09-batch.md#s086) | 일시 정지·취소·선택 재시도 | B | 작업별 재시도와 전체 보류 |
| [S087](docs/superpowers/plans/09-batch.md#s087) | 편집기에 대기열 화면 연결 | B | 새로고침 뒤 대기열 복원 |
| [S088](docs/superpowers/plans/09-batch.md#s088) | 브랜드와 제작 설정 재사용 | A | 서로 다른 제품에 브랜드 적용 |
| [S089](docs/superpowers/plans/09-batch.md#s089) | 결과 목록과 재현 기록 | B | 이동 가능한 결과 목록 |
| [S090](docs/superpowers/plans/09-batch.md#s090) | 일괄 제작 중단 복구 실전 검수 | B | 실제 3건·모의 12건 복구 |

### 10 · 화질·호환성 검수와 사용 안내

**구간 검수**  기준을 통과한 범위와 미검증 환경이 구분되고 새 사용자가 예제를 재현하는가?

| 번호 | 할 일 | 규모 | 완료 증거 |
| --- | --- | :---: | --- |
| [S091](docs/superpowers/plans/10-release.md#s091) | 자동 검사 대상과 실제 출력 표본 확정 | A | 논리 검사 4800개와 출력 표본 분리 |
| [S092](docs/superpowers/plans/10-release.md#s092) | 프레임·색·음향 실제 파일 검사 | C | 8개 실제 파일별 규격 판정 |
| [S093](docs/superpowers/plans/10-release.md#s093) | 렌더링 반복성과 역방향 검증 | B | 임의 탐색과 이미지 차이 감지 |
| [S094](docs/superpowers/plans/10-release.md#s094) | 제품별 광고 품질 최종 검토 | C | 10종×5항목의 시각·청각 검수 |
| [S095](docs/superpowers/plans/10-release.md#s095) | 성능과 장시간 자원 안정성 | C | 20회 전환 전후 성능 기록 |
| [S096](docs/superpowers/plans/10-release.md#s096) | 오프라인과 예외 상황 검증 | B | 여섯 장애에서 복구·보존 확인 |
| [S097](docs/superpowers/plans/10-release.md#s097) | Windows 실행과 환경 안내 | B | Windows 시작·종료 동선 확인 |
| [S098](docs/superpowers/plans/10-release.md#s098) | 초보자용 첫 광고 안내서 | B | 새 사용자의 첫 광고 재현 |
| [S099](docs/superpowers/plans/10-release.md#s099) | 로컬 전달본과 의존성 정리 | B | 깨끗한 폴더에서 전달본 재현 |
| [S100](docs/superpowers/plans/10-release.md#s100) | 최종 시연과 종료 판정 | B | 증거를 확인한 뒤에만 종료 |

## 더 자세한 문서

| 문서 | 언제 읽나 |
| --- | --- |
| [HANDOFF.md](HANDOFF.md) | AI를 교대할 때, 오늘 할 일 한 가지를 지정할 때 |
| [PROGRESS.md](PROGRESS.md) | 현재 위치 확인, 부분 완료·다음 행동·증거 갱신 |
| [RULES.md](RULES.md) | 원본 보호, 역할, 변경과 검수 기준 확인 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | V2의 실제 파일과 새 구조, 데이터와 기능 연결 확인 |
| [TESTS.md](TESTS.md) | 실제 출력의 검사 방법과 통과 기준 확인 |
| [기술 계획과 상세 카드 색인](docs/superpowers/plans/2026-12-14-3d-ad-studio.md) | 구간별 선행 조건, 파일, 인터페이스, 검사 순서 확인 |
