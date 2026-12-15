import { existsSync,readFileSync } from 'node:fs';
import { basename,isAbsolute } from 'node:path';

// A machine-local path is optional and stays out of version control.
export function ffmpegPath() {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const config=new URL('../../.work/ffmpeg-path.txt',import.meta.url);
  if (existsSync(config)) {
    const path=readFileSync(config,'utf8').trim();
    if (isAbsolute(path) && /^ffmpeg(?:\.exe)?$/i.test(basename(path)) && existsSync(path)) return path;
  }
  return 'ffmpeg';
}
