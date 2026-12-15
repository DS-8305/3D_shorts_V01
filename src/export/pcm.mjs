import { writeFile } from 'node:fs/promises';
import { endianness } from 'node:os';
import { compileFilm } from '../direction/compile.js';
import { mixFilmAudio } from '../audio/mix.js';

export async function writePcm(job) {
  const {project,profile}=job;
  const rate=48000,channels=2;
  const samples=Math.round(profile.frameCount*rate/profile.fps);
  // The archived comparison timeline follows the editor's silent reference mode.
  const pcm=project.direction.duration==='v2' ? new Float32Array(samples*channels)
    : mixFilmAudio(compileFilm(project),project.audio,rate);
  if (pcm.length!==samples*channels) throw new Error('영상과 오디오 길이가 다릅니다.');
  const bytes=Buffer.from(pcm.buffer,pcm.byteOffset,pcm.byteLength);
  if (endianness()==='BE') bytes.swap32();
  const path=await job.scratch('f32');
  await writeFile(path,bytes,{flag:'wx'});
  return {path,rate,channels,samples};
}
