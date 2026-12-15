// Keep actionable storage failures independent of OS-specific error text.
export function failureHint(error) {
  if (error?.code==='ENOSPC' || /no space left on device/i.test(error?.message)) {
    return '저장 공간이 부족합니다. 공간을 확보하거나 다른 드라이브에서 다시 시도하세요.';
  }
  if (['EACCES','EPERM','EROFS'].includes(error?.code)) {
    return '저장 권한이 없습니다. 쓰기 가능한 폴더를 선택한 뒤 다시 시도하세요.';
  }
  if (error?.code==='EBUSY') return '다른 프로그램에서 사용 중인 파일을 닫고 다시 시도하세요.';
  return error?.message||'저장하지 못했습니다. 폴더와 프로그램 설정을 확인하세요.';
}
