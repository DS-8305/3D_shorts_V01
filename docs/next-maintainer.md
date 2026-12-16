# 다음 유지보수 담당자에게

먼저 [인수 판정](acceptance.md)과 [진행 기록](../PROGRESS.md)을 확인한다. 현재 버전은 0.13.0이며 기존 0.9.0 대기열과 호환된다. 렌더와 인코딩의 의미가 바뀌는 수정에서는 [생성기 버전](../src/batch/identity.mjs)을 명시적으로 변경하고 이전 결과의 재사용 여부를 재검토한다.

## 남은 확인

1. [로컬 검수표](../evidence/qa/review.html)에서 두 기준 장면과 상품별 판정을 확인한다. 사람 검수 결과가 제공되면 별칭, 확인 환경, 프레임, 수정 요청을 기록한다. 과거의 S004 연기 결정을 존중한다. 쌓인 판정이 없으면 대기 상태를 유지한다.
2. 처음 쓰는 사람이 [첫 광고 안내](first-ad.md)만 보고 5초짜리 영상을 저장하고 JSON을 다시 여는지 확인한다. 시간과 막힌 단계를 기록하고 안내를 수정했다면 다시 시험한다.
3. 실패와 미확인이 해소되면 S004·S010·S020·S094·S098을 근거별로 검토하고 S100 판정과 완료 수를 갱신한다. 기술 검사의 성공만으로 체크하지 않는다.

## 다시 검사할 때

- [틴트](tint.md)는 `cosmetic`의 `container: "tint"` 옵션으로 구분한다. 해당 옵션이 없으면 기존 크림 용기를 사용한다. `npm run check:tint`는 외부 상품 사진을 쓰지 않는다. 긴 페이지의 영역 선택과 색상 표본은 압축 전 작업 이미지에서 읽는다.

- [사진 쇼츠](story.md)는 선택 영역과 사진 순서를 프로젝트에 내장한다. 기존 단일 사진 필드와 새 사진 목록은 동시에 사용할 수 없다. `npm run check:story`로 브라우저와 MP4를 검사한다. Windows 한국어 OCR이 설치된 환경에서는 `npm run check:story:catalog`로 제목이 있는 기존 10종 예시를 다시 확인한다. 입력 사진과 다른 환경에 대한 일반화 지표로 사용하지 않는다.

- [사진과 안정화 시험](../evidence/photos/README.md)을 먼저 확인한다. 사진이 있는 프로젝트는 선택 영역과 표시 위치가 작업 키에 포함된다. 기존 사진 없는 작업은 0.9.0 생성기 키와 호환된다. 기존 결과를 덮어쓰거나 사람 판정을 일괄 변경하지 않는다.

- `npm ci` 후 `npm run doctor`, `npm test`, `npm run check:reference`, `npm run check:renderer`, `npm run check:review`를 실행한다. V2 단독 플레이어를 포함하려면 기준 자료를 재구성한 뒤 편집기를 빌드한다.
- `npm run check:media -- --checked-in`은 저장소 영상 8편을 해시와 FFprobe, PCM 사건으로 대조한다. `npm run check:media`는 `dist/qa`의 동일 파일을 재사용하고 재생 기록을 새로 만든다. 새 렌더가 필요하면 기존 작업을 보관하고 빈 출력 위치에서 시작한다. 측정 자료를 갱신할 때는 표본 영상과 해시도 한 세트로 갱신한다.
- `npm run check:repeatability`, `npm run check:soak`, `npm run check:faults`, `npm run check:batch`가 화면 반복성, 자원, 장애, 복구의 진입점이다. 실제 파일별 작업은 시간이 걸린다. 부하를 구분하려면 재생 중에는 다른 영상을 출력하지 않는다.
- `npm run review:sheet`는 판정 전 표를 새로 만든다. 저장한 사람 검수 JSON은 별도로 보관한다. `npm run check:first`는 보관본과 분리한 자체 점검이다. [검증 조건](../TESTS.md)과 [제약](limitations.md)을 함께 읽는다.
- 소스 파일을 추가했다면 [전달본 파일 목록](../tools/local-sources.json)을 확인한다. `npm run check:package`는 Windows의 tar.exe와 npm 캐시를 사용해 압축 해제 후 재검사한다. 배포용 HTML, 문서, 파일 해시는 같은 버전을 가리켜야 한다. 생성물에는 개인 출력 폴더, 도구 절대 경로와 검수자 개인정보를 넣지 않는다.
