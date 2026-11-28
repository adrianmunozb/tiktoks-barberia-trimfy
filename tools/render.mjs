import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [directory, mode='preview']=process.argv.slice(2);
if(!directory || !['preview','stills','final'].includes(mode)){
  throw Error('Uso: node tools/render.mjs <carpeta-de-la-pieza> preview|stills|final');
}
const here=fs.realpathSync(path.resolve(root,directory));
const outputRoot=fs.realpathSync(path.join(root,'outputs'));
if(!here.startsWith(outputRoot+path.sep))throw Error('La pieza debe estar en outputs/.');
const deps=process.env.VOICESTUDIO_RENDER_DEPS??path.join(root,'node_modules');
const require=createRequire(path.join(deps,'entry.cjs'));
const puppeteer=require('puppeteer-core');
const firstExisting=(list,fallback)=>list.find(p=>p&&fs.existsSync(p))??fallback;
const chrome=process.env.VOICESTUDIO_CHROME??firstExisting([
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'],
  'C:/Program Files/Google/Chrome/Application/chrome.exe');
// Sin VOICESTUDIO_FFMPEG se usa la copia local de trimfy-video-tools si existe; si no, el ffmpeg del PATH.
const ffmpeg=process.env.VOICESTUDIO_FFMPEG??firstExisting([
  path.join(os.homedir(),'.cache','trimfy-video-tools','ffmpeg-9.0.2-essentials_build','bin','ffmpeg.exe')],'ffmpeg');

const scale=mode==='preview'?.44:1;
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json'};
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost').pathname;
  const base=url.startsWith('/deps/')?deps:here;
  const target=path.resolve(base,'.'+url.replace(/^\/deps(?=\/)/,''));
  if(!target.startsWith(base+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){
    res.writeHead(404).end();return;
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(target)]??'application/octet-stream'});
  fs.createReadStream(target).pipe(res);
});
server.listen(0,'127.0.0.1');await once(server,'listening');
let browser;
try{
  browser=await puppeteer.launch({executablePath:chrome,headless:true,protocolTimeout:180000,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding',
      '--force-color-profile=srgb','--mute-audio']});
  const page=await browser.newPage();
  page.on('pageerror',error=>console.error(error));
  page.on('response',response=>{
    if(response.status()>=400)console.error(response.status(),response.url());
  });
  page.on('console',message=>{
    if(message.type()==='error')console.error(message.text());
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/stage.html?scale='+scale);
  await page.waitForFunction('Boolean(window.renderFrame && window.timeline)',{timeout:25000});
  const time=await page.evaluate(()=>window.timeline);
  const still=async(frame)=>Buffer.from(await page.evaluate(f=>window.renderFrame(f).toDataURL('image/jpeg',.95).split(',')[1],frame),'base64');
  const qa=path.join(here,mode==='preview'?'preview':'qa');
  fs.mkdirSync(qa,{recursive:true});
  if(mode==='preview'||mode==='stills'){
    const frames=[0,...time.shots.map((s,i)=>s.frame+Math.min(24,Math.floor(((time.shots[i+1]?.frame??time.frames)-s.frame)/2)))];
    for(const frame of frames)fs.writeFileSync(path.join(qa,String(frame).padStart(4,'0')+'.jpg'),await still(frame));
  }else{
    const target=path.join(here,'picture.h264');
    fs.writeFileSync(path.join(here,'miniatura.jpg'),await still(0));
    const fd=fs.openSync(target,'w');
    try{
      await page.evaluate(async()=>{
        const config={codec:'avc1.640033',width:1440,height:2560,bitrate:10500000,framerate:30,
          avc:{format:'annexb'},latencyMode:'quality',hardwareAcceleration:'prefer-software'};
        const supported=await VideoEncoder.isConfigSupported(config);
        if(!supported.supported)throw Error('No AVC encoder at 1440 × 2560');
        window.encoded=[];
        window.encodeError=null;
        window.encoder=new VideoEncoder({output:chunk=>{
          const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);window.encoded.push(data);
        },error:error=>{window.encodeError=String(error);}});
        window.encoder.configure(config);
      });
      const stride=60;
      const limit=time.frames;
      for(let i=0;i<limit;i+=stride){
        const bytes=await page.evaluate(async({start,end,last})=>{
          for(let f=start;f<end;f++){
            const cv=window.renderFrame(f);
            const frame=new VideoFrame(cv,{timestamp:Math.round(f*1000000/30),duration:Math.round(1000000/30)});
            window.encoder.encode(frame,{keyFrame:f%60===0||f===3});
            frame.close();
            if(window.encoder.encodeQueueSize>7)await new Promise(resolve=>window.encoder.addEventListener('dequeue',resolve,{once:true}));
            if(window.encodeError)throw Error(window.encodeError);
          }
          if(last)await window.encoder.flush();
          const total=window.encoded.reduce((n,d)=>n+d.length,0), bytes=new Uint8Array(total);
          let pos=0;
          for(const item of window.encoded){bytes.set(item,pos);pos+=item.length;}
          window.encoded=[];
          return new Promise(resolve=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.readAsDataURL(new Blob([bytes]));
          });
        },{start:i,end:Math.min(i+stride,limit),last:i+stride>=limit});
        fs.writeSync(fd,Buffer.from(bytes,'base64'));
        console.log(Math.min(i+stride,limit)+' / '+limit);
      }
    }finally{fs.closeSync(fd);}
    {
      const out=path.join(here,path.basename(here)+'.mp4');
      const mux=spawnSync(ffmpeg,['-hide_banner','-loglevel','warning','-y','-r','30','-i',target,
        '-i',path.join(here,'mix.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k',
        '-movflags','+faststart','-metadata:s:a:0','language=spa',out],{stdio:'inherit'});
      if(mux.status!==0)throw Error('FFmpeg could not mux the final video');
    }
  }
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
}

