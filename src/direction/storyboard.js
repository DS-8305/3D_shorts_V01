const moves={orbit:'회전',zoom:'줌',macro:'접사'};
const actions={stride:'운동화 공개',cruise:'램프 점등',illuminate:'화면 점등',reveal:'좌우 순차 인출',wind:'크라운 회전',inspect:'내용물',flip:'뒤집기와 화면 켜짐',turn:'캔 회전',lift:'뚜껑 열기',open:'펼치기',explode:'분리·복귀',still:'정지',orbit:'전체'};

export function makeStoryboard(film,profile) {
  if (film.profile.frameCount!==profile.frameCount) throw Error('장면표의 길이와 프로젝트가 다릅니다.');
  return film.cuts.map(c=>({
    id:c.id,label:c.label,target:c.target.label,reason:c.reason,
    moveLabel:moves[c.move],actionLabel:c.lower ? '뚜껑 닫기' : actions[c.action],
    startFrame:c.startFrame,endFrame:c.endFrame,
    frames:[c.startFrame,Math.floor((c.startFrame+c.endFrame-1)/2),c.endFrame-1],
  }));
}
