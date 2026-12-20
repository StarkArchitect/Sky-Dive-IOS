export function createWebControls({ input, canvas }) {
  const state = input.web;
  const touch = Boolean(navigator.maxTouchPoints || matchMedia('(pointer: coarse)').matches);
  const root = document.createElement('section');
  root.id = 'sky-web-controls';
  root.innerHTML = `
    <aside class="sky-camera">
      <button class="camera-toggle">ENABLE HAND CAMERA</button>
      <video playsinline muted></video>
      <small>Camera is off. Hand tracking runs locally in this browser.</small>
    </aside>
    <div class="sky-touch">
      <div class="stick"><div class="stick-ring"><div class="stick-knob"></div></div><small>MOVE</small></div>
      <div class="actions">
        <div><button data-a="prev">− SPELL</button><button data-a="next">+ SPELL</button><button data-a="reset">RESTORE</button></div>
        <div class="big"><button data-a="jump">JUMP</button><button data-a="dash">DASH</button><button data-a="cast" class="cast">CAST</button></div>
        <div><button data-a="view">VIEW</button><small>Drag the right side to look</small></div>
      </div>
    </div>`;
  const css = document.createElement('style');
  css.textContent = `
  #sky-web-controls{position:fixed;inset:0;z-index:30;pointer-events:none;color:#f6e5c5;font-family:Georgia,serif;opacity:0;visibility:hidden;transition:opacity .4s}
  #sky-web-controls.live{opacity:1;visibility:visible}
  #sky-web-controls button{pointer-events:auto;touch-action:none;min-height:39px;padding:0 10px;border:1px solid #d9b87999;border-radius:13px;color:#f7e8ca;background:linear-gradient(#3c2a4feF,#160f27f5);font:600 10px system-ui;letter-spacing:.1em;box-shadow:0 4px 16px #0008}
  #sky-web-controls button.active,#sky-web-controls button:active{background:linear-gradient(#90603d,#362044);border-color:#ffe4a8}
  .sky-camera{position:fixed;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:auto}
  .sky-camera-toggle{min-height:34px!important;font-size:9px!important}
  .sky-camera video{display:none;width:120px;height:90px;object-fit:cover;transform:scaleX(-1);border:1px solid #d9b87999;border-radius:10px;background:#100b1c}
  .sky-camera video.on{display:block}.sky-camera small{max-width:180px;padding:5px 7px;border-radius:7px;background:#120c20dd;color:#e8d7b7;text-align:right;font:9px/1.3 system-ui}
  .sky-touch{display:none;position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:0;right:0;padding:0 10px;align-items:flex-end;justify-content:space-between;gap:6px;pointer-events:none}
  .stick{width:clamp(105px,25vw,145px);display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:auto;touch-action:none;user-select:none}
  .stick-ring{width:clamp(102px,24vw,140px);height:clamp(102px,24vw,140px);border-radius:50%;border:1px solid #e4c18499;background:radial-gradient(circle,#b58d4422,#1a102cbb 70%,#090713dd);display:grid;place-items:center;box-shadow:inset 0 0 25px #0009}
  .stick-knob{width:39%;height:39%;border-radius:50%;border:1px solid #ffe1a0aa;background:radial-gradient(circle at 35% 25%,#9b8055,#32203f 70%);box-shadow:0 4px 15px #0009}
  .stick small,.actions small{font:9px system-ui;letter-spacing:.16em;color:#efdbb8;text-shadow:0 2px 5px #000}
  .actions{display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:auto}.actions>div{display:flex;align-items:center;gap:5px}.actions button{min-width:48px;padding:0 6px;font-size:8px}.actions .big button{min-width:51px;min-height:52px;border-radius:16px}.actions .big .cast{min-width:66px;min-height:61px;color:#fff0c8;border-color:#ffcc7a;background:linear-gradient(#894921,#36172d)}
  @media(max-width:560px){.sky-camera video{width:96px;height:72px}.sky-camera small{max-width:140px}.sky-touch{gap:3px;padding:0 6px}.actions>div{gap:3px}.actions button{min-width:43px;padding:0 4px}.actions .big button{min-width:46px}.actions .big .cast{min-width:60px}}
  `;
  document.head.append(css); document.body.append(root);
  root.classList.toggle('touch-mode', touch);
  if (!touch) root.querySelector('.sky-touch').style.display = 'none';
  const reveal = () => {
    const t = document.getElementById('title');
    const live = !t || !t.isConnected || t.hidden || t.classList.contains('gone');
    root.classList.toggle('live', Boolean(live));
  };
  const observer = new MutationObserver(reveal);
  observer.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class','hidden'] });
  reveal();

  const stick = root.querySelector('.stick'), ring = root.querySelector('.stick-ring'), knob = root.querySelector('.stick-knob');
  let stickId = null;
  const moveStick = e => {
    if (stickId !== e.pointerId) return;
    const r = ring.getBoundingClientRect(), max = r.width * .31, dx = e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2), d=Math.hypot(dx,dy), k=d>max?max/d:1;
    const x=dx*k,y=dy*k; knob.style.transform=`translate(${x}px,${y}px)`;
    state.enabled=true; state.moveActive=true; state.moveX=x/max; state.moveY=-y/max;
  };
  const endStick = e => { if(stickId!==e.pointerId)return; stickId=null; state.moveActive=false; state.moveX=state.moveY=0; knob.style.transform=''; };
  stick.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});
  stick.addEventListener('pointermove',moveStick); stick.addEventListener('pointerup',endStick); stick.addEventListener('pointercancel',endStick);

  root.querySelectorAll('[data-a]').forEach(b=>{
    const a=b.dataset.a;
    const down=e=>{e.preventDefault();b.classList.add('active');state.enabled=true;
      if(a==='cast')state.cast=true;if(a==='jump')state.jumpPressed=true;if(a==='dash')state.dashPressed=true;
      if(a==='prev')state.spell--;if(a==='next')state.spell++;if(a==='reset')state.reset=true;if(a==='view')state.viewPressed=true;
    };
    const up=()=>{b.classList.remove('active');if(a==='cast')state.cast=false;};
    b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
  });
  let lookId=null,lastX=0,lastY=0;
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||e.clientX<innerWidth*.43)return;lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;try{canvas.setPointerCapture(e.pointerId)}catch{}});
  canvas.addEventListener('pointermove',e=>{if(lookId!==e.pointerId)return;state.enabled=true;state.lookX+=(e.clientX-lastX)*.0022;state.lookY+=(e.clientY-lastY)*.0022;lastX=e.clientX;lastY=e.clientY});
  const endLook=e=>{if(lookId===e.pointerId)lookId=null};canvas.addEventListener('pointerup',endLook);canvas.addEventListener('pointercancel',endLook);

  const cameraButton=root.querySelector('.camera-toggle'),video=root.querySelector('video'),status=root.querySelector('.sky-camera small');
  let stream=null,tracker=null,stopped=true,raf=0,lastDetect=0,prevPalm=null,pinch=false,lastOpen=false,lastFist=false,lastPeace=false,lastThumb=false;
  const fingersUp=lm=>[[8,6],[12,10],[16,14],[20,18]].map(([tip,pip])=>lm[tip].y<lm[pip].y);
  const stopCamera=()=>{stopped=true;cancelAnimationFrame(raf);raf=0;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.classList.remove('on');tracker?.close?.();tracker=null;prevPalm=null;pinch=false;state.cast=false;cameraButton.textContent='ENABLE HAND CAMERA';status.textContent='Camera is off. Hand tracking runs locally in this browser.'};
  const frame=now=>{
    if(stopped||!tracker){return} if(now-lastDetect>70&&video.readyState>=2){lastDetect=now;const lm=tracker.detectForVideo(video,now).landmarks?.[0];
      if(lm){state.enabled=true;const palm=lm[9];if(prevPalm){state.lookX+=(prevPalm.x-palm.x)*2.3;state.lookY+=(palm.y-prevPalm.y)*1.8}prevPalm={x:palm.x,y:palm.y};
        const pd=Math.hypot(lm[4].x-lm[8].x,lm[4].y-lm[8].y);pinch=pinch?pd<.085:pd<.055;state.cast=pinch;
        const up=fingersUp(lm),n=up.filter(Boolean).length,open=n===4,fist=n===0,peace=up[0]&&up[1]&&!up[2]&&!up[3],thumb=lm[4].y<lm[3].y&&n===0;
        if(open&&!lastOpen)state.spell++;if(fist&&!lastFist)state.spell--;if(peace&&!lastPeace)state.viewPressed=true;if(thumb&&!lastThumb)state.jumpPressed=true;
        lastOpen=open;lastFist=fist;lastPeace=peace;lastThumb=thumb;
        status.textContent=pinch?'Pinch · casting':open?'Open palm · next spell':fist?'Fist · previous spell':peace?'Two fingers · change view':thumb?'Thumbs up · jump':'Hand found · move palm to aim';
      }else{prevPalm=null;pinch=false;state.cast=false;lastOpen=lastFist=lastPeace=lastThumb=false;status.textContent='Show one hand in the camera view'}
    }raf=requestAnimationFrame(frame);
  };
  const startCamera=async()=>{
    if(!navigator.mediaDevices?.getUserMedia||!isSecureContext){status.textContent='Camera requires HTTPS or localhost and browser permission.';return}
    cameraButton.disabled=true;cameraButton.textContent='STARTING…';stopped=false;
    try{
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});video.srcObject=stream;await video.play();video.classList.add('on');status.textContent='Loading hand tracking…';
      const vision=await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const files=await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const opts={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:1};
      try{tracker=await vision.HandLandmarker.createFromOptions(files,opts)}catch{opts.baseOptions.delegate='CPU';tracker=await vision.HandLandmarker.createFromOptions(files,opts)}
      cameraButton.textContent='STOP HAND CAMERA';status.textContent='Pinch to cast · open palm / fist to change spell';cameraButton.disabled=false;raf=requestAnimationFrame(frame);
    }catch(err){stopCamera();status.textContent=err?.name==='NotAllowedError'?'Camera permission denied. Enable it in browser settings.':`Camera error: ${err?.message||'could not start'}`;cameraButton.disabled=false}
  };
  cameraButton.addEventListener('click',()=>stream?stopCamera():startCamera());
  if(touch){state.enabled=true;document.getElementById('hint')?.classList.add('off')}
  addEventListener('pagehide',stopCamera,{once:true});
  return {stopCamera,destroy(){stopCamera();observer.disconnect();css.remove();root.remove()}};
}
