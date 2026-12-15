import { ffmpegPath } from './media-tools.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { dirname,join,resolve } from 'node:path';
import { crc32,inflateSync } from 'node:zlib';

const execute=promisify(execFile);
function fraction(value) {
  const [a,b]=String(value).split('/').map(Number);
  return a/b;
}

export function validateStreams({streams=[],frames=[]},profile) {
  const issues=[];
  const check=(ok,code,reason)=>{if (!ok) issues.push({code,reason});};
  const video=streams.find(s=>s.codec_type==='video') || {};
  const audio=streams.find(s=>s.codec_type==='audio') || {};
  const {width,height,fps,frameCount}=profile;
  const duration=frameCount/fps;
  const tick=fraction(video.time_base);
  const timeline=frames.filter(f=>f.media_type==='video');
  check(streams.length===2 && video.codec_name==='h264' && video.pix_fmt==='yuv420p','codec','H.264 yuv420p 영상과 소리 두 스트림이 필요합니다.');
  check(video.width===width && video.height===height,'dimensions','출력 해상도가 다릅니다.');
  check([video.color_space,video.color_primaries,video.color_transfer].every(c=>c==='bt709'),'color','BT.709 색 정보가 누락되거나 다릅니다.');
  check(fraction(video.avg_frame_rate)===fps,'fps','영상 FPS가 다릅니다.');
  check(timeline.length===frameCount && (video.nb_frames===undefined || Number(video.nb_frames)===frameCount),
    'frameCount','예상 '+frameCount+'장 중 '+timeline.length+'장을 해독했습니다.');
  // Compare every presentation timestamp in stream ticks, not rounded seconds.
  const bad=timeline.findIndex(({pts},i)=>!Number.isSafeInteger(pts) || !(tick>0)
    || (i && pts<=timeline[i-1].pts) || Math.abs(pts-i/fps/tick)>.50001);
  check(bad===-1 && timeline.length>0,'timestamps','표시 시각이 중복되거나 어긋난 프레임 '+bad);
  check(Math.abs(Number(video.duration)-duration)<=Math.max(tick,.00001),'duration','영상 길이가 다릅니다.');
  check(audio.codec_name==='aac' && audio.channels===2,'audio','AAC 스테레오가 필요합니다.');
  check(Number(audio.sample_rate)===48000,'sampleRate','오디오 주파수가 48kHz가 아닙니다.');
  check(Math.abs(Number(audio.duration)-duration)<=Math.min(.002,1/fps),'audioDuration','오디오 길이가 다릅니다.');
  return {ok:!issues.length,issues,width:video.width,height:video.height,frames:timeline.length,
    fps:fraction(video.avg_frame_rate),timestamps:timeline.length,video:video.codec_name,pixelFormat:video.pix_fmt,
    color:video.color_space,primaries:video.color_primaries,transfer:video.color_transfer,
    audio:audio.codec_name,channels:audio.channels,sampleRate:Number(audio.sample_rate),
    videoSeconds:Number(video.duration),audioSeconds:Number(audio.duration)};
}

// The player writes non-interlaced 8-bit RGB(A) PNGs. Check lengths, CRCs and
// every decompressed row without requiring FFmpeg for a poster-only job.
function verifyPng(bytes,profile) {
  const invalid=reason=>({ok:false,issues:[{code:'png',reason}]});
  if (bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a') return invalid('PNG 파일 서명이 다릅니다.');
  let channels,complete=false;
  const pieces=[];
  for (let pos=8;pos<bytes.length;) {
    const len=bytes.readUInt32BE(pos);
    const end=pos+8+len;
    if (end+4>bytes.length || crc32(bytes.subarray(pos+4,end))!==bytes.readUInt32BE(end)) return invalid('PNG 데이터가 손상되었습니다.');
    const name=bytes.toString('ascii',pos+4,pos+8);
    const data=bytes.subarray(pos+8,end);
    if (pos===8 && name!=='IHDR') return invalid('PNG 헤더가 없습니다.');
    if (name==='IHDR') {
      if (pos!==8 || len!==13 || data.readUInt32BE(0)!==profile.width || data.readUInt32BE(4)!==profile.height) return invalid('포스터 크기가 다릅니다.');
      if (data[8]!==8 || ![2,6].includes(data[9]) || data[10] || data[11] || data[12]) return invalid('포스터 색상 또는 압축 형식 오류입니다.');
      channels=data[9]===6 ? 4 : 3;
    }
    if (name==='IDAT') pieces.push(data);
    if (name==='IEND') { complete=len===0 && end+4===bytes.length; break; }
    pos=end+4;
  }
  if (!complete || !pieces.length) return invalid('PNG 데이터가 불완전합니다.');
  const stride=1+channels*profile.width,expected=stride*profile.height;
  const rows=inflateSync(Buffer.concat(pieces),{maxOutputLength:expected});
  if (rows.length!==expected) return invalid('포스터 데이터 길이가 다릅니다.');
  for (let i=0;i<expected;i+=stride) if (rows[i]>4) return invalid('PNG 행 필터 오류입니다.');
  return {ok:true,issues:[],width:profile.width,height:profile.height};
}

export async function verifyArtifact(file,profile,kind,options={}) {
  const {signal}=options;
  signal?.throwIfAborted();
  try {
    if (kind==='png') return verifyPng(await readFile(file),profile);
    if (kind==='html') {
      const html=await readFile(file,'utf8');
      const data=html.match(/<script type="application\/json" id="data">([^<]+)<\/script>/);
      if (!data || !JSON.parse(data[1]).project || !html.includes('MIT License')
        || /<script[^>]*\ssrc\s*=|<link[^>]*\shref\s*=/i.test(html)) throw new Error('독립 HTML 구성 오류입니다.');
      return {ok:true,issues:[]};
    }
    if (kind!=='mp4') throw new Error('지원하지 않는 파일 형식입니다.');
    const ffmpeg=options.ffmpeg || ffmpegPath();
    const probe=options.ffprobe || process.env.FFPROBE_PATH || join(dirname(ffmpeg),process.platform==='win32'?'ffprobe.exe':'ffprobe');
    const {stdout,stderr}=await execute(probe,['-v','error','-of','json','-show_entries',
      'stream=codec_type,codec_name,width,height,pix_fmt,color_space,color_primaries,color_transfer,avg_frame_rate,time_base,nb_frames,duration,sample_rate,channels:frame=media_type,pts',
      resolve(file)],{windowsHide:true,signal,maxBuffer:8*1024*1024});
    if (stderr.trim()) throw new Error(stderr.trim());
    return validateStreams(JSON.parse(stdout),profile);
  } catch (e) {
    signal?.throwIfAborted();
    return {ok:false,issues:[{code:kind+'Decode',reason:e.message}]};
  }
}
