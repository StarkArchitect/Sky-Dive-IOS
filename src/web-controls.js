export function createWebControls({ input, canvas, renderer, quality, onPause = () => {}, onSkyfall = () => {}, enableSkyfall = true, onWorldToggle = () => true, onWorldSurge = () => {}, enableWorldEvents = true }) {
  const state = input.web;
  let releaseTouchMovement = () => {};
  const touch = Boolean(navigator.maxTouchPoints || matchMedia('(pointer: coarse)').matches);
  const appVersion = document.documentElement.dataset.appVersion || 'dev';
  const root = document.createElement('section');
  root.id = 'sky-web-controls';
  root.innerHTML =
    '<div class="sky-toolbar">' +
      '<div class="sky-toolbar-brand"><span class="sky-version">SKY DIVE <b>v' + appVersion + '</b></span><span class="sky-fps-badge" aria-live="off"><b data-fps-overlay>--</b><small>FPS</small></span></div>' +
      '<div class="sky-toolbar-actions">' +
        '<button data-ui="pause" type="button">PAUSE</button>' +
        '<button data-ui="quality" type="button">QUALITY: AUTO</button>' +
        '<button data-ui="world" type="button">WORLD: ON</button>' +
        '<button data-ui="fullscreen" type="button">FULL SCREEN</button>' +
        '<button data-ui="install" type="button" hidden>INSTALL</button>' +
        '<button data-ui="hide" type="button">HIDE CONTROLS</button>' +
      '</div>' +
    '</div>' +
    '<aside class="sky-quality-panel" hidden aria-label="Graphics and performance settings">' +
      '<div class="sky-quality-heading"><b>GRAPHICS & PERFORMANCE</b><button type="button" data-quality-close aria-label="Close quality settings">×</button></div>' +
      '<div class="sky-quality-stats">' +
        '<div><small>FPS</small><b data-quality-stat="fps">--</b></div>' +
        '<div><small>FRAME TIME</small><b data-quality-stat="frame">-- ms</b></div>' +
        '<div><small>RENDER SIZE</small><b data-quality-stat="resolution">--</b></div>' +
        '<div><small>PARTICLES</small><b data-quality-stat="particles">--</b></div>' +
      '</div>' +
      '<div class="sky-quality-presets">' +
        '<button type="button" data-quality-mode="auto">AUTO</button>' +
        '<button type="button" data-quality-mode="high">HIGH</button>' +
        '<button type="button" data-quality-mode="balanced">BALANCED</button>' +
        '<button type="button" data-quality-mode="performance">PERFORMANCE</button>' +
        '<button type="button" data-quality-mode="battery">BATTERY</button>' +
      '</div>' +
      '<label class="sky-quality-scale">RENDER SCALE <output data-quality-stat="scale">--%</output>' +
        '<input data-quality-scale type="range" min="60" max="150" step="1" value="120" />' +
      '</label>' +
      '<div class="sky-quality-footer"><span data-quality-stat="status">Preparing device profile…</span><button type="button" data-quality-reset>RESET AUTO</button></div>' +
      '<small class="sky-quality-device" data-quality-stat="device">DEVICE PROFILE: --</small>' +
    '</aside>' +
    '<aside class="sky-camera">' +
      '<button class="camera-toggle" type="button">ENABLE HAND CAMERA</button>' +
      '<video playsinline muted></video>' +
      '<small>Camera off · hand tracking runs locally in this browser</small>' +
    '</aside>' +
    '<div class="sky-touch" aria-label="Touch game controls">' +
      '<div class="sky-movement">' +
        '<div class="sky-stick" aria-label="Movement joystick"><div class="stick-ring"><div class="stick-knob"></div></div><small>MOVE</small></div>' +
        '<div class="sky-move-buttons">' +
          '<button class="sky-forward" data-move="forward" type="button" aria-label="Hold to move forward"><span class="arrow" aria-hidden="true">▲</span><small>FORWARD</small></button>' +
          '<button class="sky-sprint" data-move="sprint" type="button" aria-label="Hold to sprint"><span class="bolt" aria-hidden="true">⚡</span><small>SPRINT</small></button>' +
        '</div>' +
      '</div>' +
      '<div class="actions">' +
        '<div><button data-a="prev" type="button">− SPELL</button><button data-a="next" type="button">+ SPELL</button><button data-a="reset" type="button">RESTORE</button></div>' +
        '<div class="big"><button data-a="jump" type="button">JUMP</button><button data-a="dash" type="button">DASH</button><button data-a="cast" class="cast" type="button">CAST</button></div>' +
        '<div><button data-a="view" type="button">VIEW</button><button data-a="skyfall" class="sky-rift" type="button">✦ RIFT</button><button data-a="chaos" class="sky-chaos" type="button">CHAOS</button><small>Drag the right side to look</small></div>' +
      '</div>' +
    '</div>' +
    '<div class="sky-toast" role="status" aria-live="polite"></div>';
  document.body.append(root);

  const toast = root.querySelector('.sky-toast');
  let toastTimer = 0;
  const say = message => {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  };

  const toolbarButton = key => root.querySelector('[data-ui="' + key + '"]');
  const pauseButton = toolbarButton('pause');
  const qualityButton = toolbarButton('quality');
  const fullscreenButton = toolbarButton('fullscreen');
  const installButton = toolbarButton('install');
  const hideButton = toolbarButton('hide');
  const worldButton = toolbarButton('world');
  const fpsOverlay = root.querySelector('[data-fps-overlay]');
  const chaosButton = root.querySelector('[data-a="chaos"]');
  const qualityPanel = root.querySelector('.sky-quality-panel');
  const qualityClose = root.querySelector('[data-quality-close]');
  const qualityScale = root.querySelector('[data-quality-scale]');
  const qualityScaleOutput = root.querySelector('[data-quality-stat="scale"]');
  const qualityModeButtons = [...root.querySelectorAll('[data-quality-mode]')];
  const qualityStats = Object.fromEntries([...root.querySelectorAll('[data-quality-stat]')].map(el => [el.dataset.qualityStat, el]));

  const renderQuality = stats => {
    qualityButton.textContent = 'QUALITY: ' + stats.label;
    if (qualityStats.fps) qualityStats.fps.textContent = stats.fps > 0 ? String(stats.fps) : '--';
    if (fpsOverlay) fpsOverlay.textContent = stats.fps > 0 ? String(stats.fps) : '--';
    if (qualityStats.frame) qualityStats.frame.textContent = stats.frameMs.toFixed(1) + ' ms';
    if (qualityStats.resolution) qualityStats.resolution.textContent = stats.width + ' × ' + stats.height;
    if (qualityStats.particles) qualityStats.particles.textContent = stats.particles.toLocaleString();
    if (qualityStats.status) qualityStats.status.textContent = stats.status;
    if (qualityStats.device) qualityStats.device.textContent = 'DEVICE PROFILE: ' + stats.tier.toUpperCase() + (stats.adaptive ? ' · ADAPTIVE' : '');
    if (qualityScale && document.activeElement !== qualityScale) qualityScale.value = String(stats.scalePercent);
    if (qualityScale) qualityScale.max = String(stats.maxPercent);
    if (qualityScaleOutput) qualityScaleOutput.textContent = stats.scalePercent + '%';
    for (const button of qualityModeButtons) {
      button.classList.toggle('active', button.dataset.qualityMode === stats.mode);
      button.setAttribute('aria-pressed', String(button.dataset.qualityMode === stats.mode));
    }
  };
  const closeQualityPanel = () => {
    qualityPanel.hidden = true;
    qualityButton.setAttribute('aria-expanded', 'false');
  };
  qualityButton.setAttribute('aria-expanded', 'false');
  qualityButton.addEventListener('click', () => {
    qualityPanel.hidden = !qualityPanel.hidden;
    qualityButton.setAttribute('aria-expanded', String(!qualityPanel.hidden));
  });
  qualityClose.addEventListener('click', closeQualityPanel);
  for (const button of qualityModeButtons) {
    button.addEventListener('click', () => {
      quality.setMode(button.dataset.qualityMode);
      say('Graphics preset: ' + button.dataset.qualityMode);
    });
  }
  qualityScale.addEventListener('input', () => quality.setScale(Number(qualityScale.value)));
  root.querySelector('[data-quality-reset]').addEventListener('click', () => {
    quality.setMode('auto');
    say('Adaptive quality restored.');
  });
  quality.onStats(renderQuality);
  quality.onChange(renderQuality);

  worldButton.hidden = !enableWorldEvents;
  chaosButton.hidden = !enableWorldEvents;
  worldButton.setAttribute('aria-pressed', String(enableWorldEvents));
  worldButton.addEventListener('click', () => {
    const enabled = Boolean(onWorldToggle());
    worldButton.textContent = 'WORLD: ' + (enabled ? 'ON' : 'OFF');
    worldButton.setAttribute('aria-pressed', String(enabled));
    say(enabled ? 'Living World events enabled.' : 'Living World events paused.');
  });

  // Pause is handed back to the game so its existing pause menu and clock remain authoritative.
  let isPaused = false;
  pauseButton.addEventListener('click', () => { releaseTouchMovement(); onPause(); });
  const setPaused = value => {
    isPaused = Boolean(value);
    if (isPaused) { releaseTouchMovement(); closeQualityPanel(); }
    pauseButton.textContent = isPaused ? 'RESUME' : 'PAUSE';
    pauseButton.setAttribute('aria-label', isPaused ? 'Resume game' : 'Pause game');
  };

  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        say('Fullscreen is not available in this browser. On iPhone, use Safari Share → Add to Home Screen.');
      }
    } catch {
      say('Fullscreen was blocked by the browser. Try the browser menu or Add to Home Screen.');
    }
  });
  const syncFullscreen = () => {
    fullscreenButton.textContent = document.fullscreenElement ? 'EXIT FULL' : 'FULL SCREEN';
  };
  document.addEventListener('fullscreenchange', syncFullscreen);

  let controlsHidden = false;
  hideButton.addEventListener('click', () => {
    controlsHidden = !controlsHidden;
    root.classList.toggle('controls-hidden', controlsHidden);
    if (controlsHidden) { releaseTouchMovement(); closeQualityPanel(); }
    hideButton.textContent = controlsHidden ? 'SHOW CONTROLS' : 'HIDE CONTROLS';
  });

  // Installable PWA prompt (Android/desktop); iOS Safari uses its Share sheet instead.
  let installPrompt = null;
  const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  addEventListener('appinstalled', () => {
    installPrompt = null;
    installButton.hidden = true;
    say('Sky Dive has been installed.');
  });
  if (isAppleMobile) installButton.hidden = false;
  installButton.addEventListener('click', async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const result = await installPrompt.userChoice;
      installPrompt = null;
      if (result?.outcome === 'accepted') say('Installing Sky Dive…');
      else say('Installation cancelled.');
    } else if (isAppleMobile) {
      say('To install: open Safari Share, then choose Add to Home Screen.');
    } else {
      say('Open your browser menu and choose Install app or Add to Home Screen.');
    }
  });

  const touchRoot = root.querySelector('.sky-touch');
  const skyfallButton = root.querySelector('[data-a="skyfall"]');
  skyfallButton.hidden = !enableSkyfall;
  root.classList.toggle('touch-mode', touch);
  if (!touch) touchRoot.style.display = 'none';

  const reveal = () => {
    const title = document.getElementById('title');
    const live = !title || !title.isConnected || title.hidden || title.classList.contains('gone');
    root.classList.toggle('live', Boolean(live));
  };
  const observer = new MutationObserver(reveal);
  observer.observe(document.body, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ['class', 'hidden'],
  });
  reveal();

  const stick = root.querySelector('.sky-stick');
  const ring = root.querySelector('.stick-ring');
  const knob = root.querySelector('.stick-knob');
  const forwardButton = root.querySelector('[data-move="forward"]');
  const sprintButton = root.querySelector('[data-move="sprint"]');
  let stickId = null, stickActive = false, stickX = 0, stickY = 0;
  let forwardPointer = null, forwardHeld = false, sprintPointer = null;
  sprintButton.setAttribute('aria-pressed', 'false');
  forwardButton.setAttribute('aria-pressed', 'false');
  // Combine the analog stick and the dedicated forward hold button. This also lets players steer
  // with the stick while keeping forward pressed with another finger.
  const updateMovement = () => {
    let x = stickActive ? stickX : 0;
    let y = forwardHeld ? 1 : (stickActive ? stickY : 0);
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    state.moveActive = stickActive || forwardHeld;
    state.moveX = x;
    state.moveY = y;
    if (state.moveActive) state.enabled = true;
  };
  const moveStick = event => {
    if (stickId !== event.pointerId) return;
    const rect = ring.getBoundingClientRect();
    const max = rect.width * 0.31;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const scale = distance > max ? max / distance : 1;
    const x = dx * scale, y = dy * scale;
    knob.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    stickX = x / max;
    stickY = -y / max;
    updateMovement();
  };
  const endStick = event => {
    if (stickId !== event.pointerId) return;
    stickId = null;
    stickActive = false;
    stickX = stickY = 0;
    knob.style.transform = '';
    updateMovement();
  };
  stick.addEventListener('pointerdown', event => {
    event.preventDefault();
    stickId = event.pointerId;
    stickActive = true;
    try { stick.setPointerCapture(event.pointerId); } catch { /* Optional capture. */ }
    moveStick(event);
  });
  stick.addEventListener('pointermove', moveStick);
  stick.addEventListener('pointerup', endStick);
  stick.addEventListener('pointercancel', endStick);
  stick.addEventListener('lostpointercapture', endStick);

  const pressForward = event => {
    event.preventDefault();
    forwardPointer = event.pointerId;
    forwardHeld = true;
    forwardButton.classList.add('active');
    forwardButton.setAttribute('aria-pressed', 'true');
    try { forwardButton.setPointerCapture(event.pointerId); } catch { /* Optional capture. */ }
    updateMovement();
  };
  const releaseForward = event => {
    if (forwardPointer !== null && event?.pointerId !== undefined && event.pointerId !== forwardPointer) return;
    forwardPointer = null;
    forwardHeld = false;
    forwardButton.classList.remove('active');
    forwardButton.setAttribute('aria-pressed', 'false');
    updateMovement();
  };
  forwardButton.addEventListener('pointerdown', pressForward);
  forwardButton.addEventListener('pointerup', releaseForward);
  forwardButton.addEventListener('pointercancel', releaseForward);
  forwardButton.addEventListener('lostpointercapture', releaseForward);

  // Sprint is a true hold, not a toggle: letting go always returns to the normal movement speed.
  const pressSprint = event => {
    event.preventDefault();
    if (sprintPointer !== null) return;
    sprintPointer = event.pointerId;
    state.sprintHeld = true;
    state.enabled = true;
    sprintButton.classList.add('active');
    sprintButton.setAttribute('aria-pressed', 'true');
    try { sprintButton.setPointerCapture(event.pointerId); } catch { /* Optional capture. */ }
  };
  const releaseSprint = event => {
    if (sprintPointer !== null && event?.pointerId !== undefined && event.pointerId !== sprintPointer) return;
    sprintPointer = null;
    state.sprintHeld = false;
    sprintButton.classList.remove('active');
    sprintButton.setAttribute('aria-pressed', 'false');
  };
  sprintButton.addEventListener('pointerdown', pressSprint);
  sprintButton.addEventListener('pointerup', releaseSprint);
  sprintButton.addEventListener('pointercancel', releaseSprint);
  sprintButton.addEventListener('lostpointercapture', releaseSprint);

  // Never leave movement or sprint held after an interruption, app switch, or pause.
  releaseTouchMovement = () => {
    stickId = null;
    stickActive = false;
    stickX = stickY = 0;
    knob.style.transform = '';
    forwardPointer = null;
    forwardHeld = false;
    forwardButton.classList.remove('active');
    forwardButton.setAttribute('aria-pressed', 'false');
    sprintPointer = null;
    state.sprintHeld = false;
    sprintButton.classList.remove('active');
    sprintButton.setAttribute('aria-pressed', 'false');
    updateMovement();
  };
  const releaseOnHidden = () => { if (document.hidden) releaseTouchMovement(); };
  addEventListener('blur', releaseTouchMovement);
  document.addEventListener('visibilitychange', releaseOnHidden);
  addEventListener('pagehide', releaseTouchMovement);

  root.querySelectorAll('[data-a]').forEach(button => {
    const action = button.dataset.a;
    const down = event => {
      event.preventDefault();
      button.classList.add('active');
      try { button.setPointerCapture(event.pointerId); } catch { /* Optional capture. */ }
      state.enabled = true;
      if (action === 'cast') { buttonCasting = true; state.cast = true; }
      if (action === 'jump') state.jumpPressed = true;
      if (action === 'dash') state.dashPressed = true;
      if (action === 'prev') state.spell--;
      if (action === 'next') state.spell++;
      if (action === 'reset') state.reset = true;
      if (action === 'view') state.viewPressed = true;
      if (action === 'skyfall' && enableSkyfall) onSkyfall();
      if (action === 'chaos' && enableWorldEvents) onWorldSurge();
    };
    const up = () => {
      button.classList.remove('active');
      if (action === 'cast') { buttonCasting = false; state.cast = pinch; }
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
  });

  // Right half of the canvas is a dedicated look pad; left joystick touches never reach it.
  let lookId = null, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || event.clientX < window.innerWidth * 0.43) return;
    lookId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    try { canvas.setPointerCapture(event.pointerId); } catch { /* Optional capture. */ }
  });
  canvas.addEventListener('pointermove', event => {
    if (lookId !== event.pointerId) return;
    state.enabled = true;
    state.lookX += (event.clientX - lastX) * 0.0022;
    state.lookY += (event.clientY - lastY) * 0.0022;
    lastX = event.clientX;
    lastY = event.clientY;
  });
  const endLook = event => { if (lookId === event.pointerId) lookId = null; };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);

  // Camera is never requested until the player taps this button.
  const cameraButton = root.querySelector('.camera-toggle');
  const video = root.querySelector('.sky-camera video');
  const cameraStatus = root.querySelector('.sky-camera small');
  let stream = null, tracker = null, stopped = true, raf = 0, lastDetect = 0;
  let buttonCasting = false;
  let previousPalm = null, pinch = false;
  let lastOpen = false, lastFist = false, lastPeace = false, lastThumb = false;
  const fingersUp = landmarks =>
    [[8, 6], [12, 10], [16, 14], [20, 18]].map(([tip, pip]) => landmarks[tip].y < landmarks[pip].y);

  const stopCamera = () => {
    stopped = true;
    cancelAnimationFrame(raf);
    raf = 0;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    video.classList.remove('on');
    tracker?.close?.();
    tracker = null;
    previousPalm = null;
    pinch = false;
    state.cast = buttonCasting;
    cameraButton.textContent = 'ENABLE HAND CAMERA';
    cameraStatus.textContent = 'Camera off · hand tracking runs locally in this browser';
  };

  const handFrame = now => {
    if (stopped || !tracker) return;
    if (now - lastDetect > 70 && video.readyState >= 2) {
      lastDetect = now;
      const landmarks = tracker.detectForVideo(video, now).landmarks?.[0];
      if (landmarks) {
        state.enabled = true;
        const palm = landmarks[9];
        if (previousPalm) {
          state.lookX += (previousPalm.x - palm.x) * 2.3;
          state.lookY += (palm.y - previousPalm.y) * 1.8;
        }
        previousPalm = { x: palm.x, y: palm.y };
        const pinchDistance = Math.hypot(
          landmarks[4].x - landmarks[8].x,
          landmarks[4].y - landmarks[8].y
        );
        pinch = pinch ? pinchDistance < 0.085 : pinchDistance < 0.055;
        state.cast = pinch || buttonCasting;
        const up = fingersUp(landmarks);
        const count = up.filter(Boolean).length;
        const open = count === 4;
        const fist = count === 0;
        const peace = up[0] && up[1] && !up[2] && !up[3];
        const thumb = landmarks[4].y < landmarks[3].y && count === 0;
        if (open && !lastOpen) state.spell++;
        if (fist && !lastFist) state.spell--;
        if (peace && !lastPeace) state.viewPressed = true;
        if (thumb && !lastThumb) state.jumpPressed = true;
        lastOpen = open;
        lastFist = fist;
        lastPeace = peace;
        lastThumb = thumb;
        cameraStatus.textContent = pinch ? 'Pinch · casting' :
          open ? 'Open palm · next spell' :
          fist ? 'Fist · previous spell' :
          peace ? 'Two fingers · change view' :
          thumb ? 'Thumbs up · jump' : 'Hand found · move palm to aim';
      } else {
        previousPalm = null;
        pinch = false;
        state.cast = buttonCasting;
        lastOpen = lastFist = lastPeace = lastThumb = false;
        cameraStatus.textContent = 'Show one hand in the camera view';
      }
    }
    raf = requestAnimationFrame(handFrame);
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      cameraStatus.textContent = 'Camera requires HTTPS or localhost and browser permission.';
      return;
    }
    cameraButton.disabled = true;
    cameraButton.textContent = 'STARTING…';
    stopped = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      video.classList.add('on');
      cameraStatus.textContent = 'Loading hand tracking…';
      const vision = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      const options = {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      };
      try {
        tracker = await vision.HandLandmarker.createFromOptions(files, options);
      } catch {
        options.baseOptions.delegate = 'CPU';
        tracker = await vision.HandLandmarker.createFromOptions(files, options);
      }
      cameraButton.textContent = 'STOP HAND CAMERA';
      cameraStatus.textContent = 'Pinch to cast · open palm / fist to change spell';
      cameraButton.disabled = false;
      raf = requestAnimationFrame(handFrame);
    } catch (error) {
      stopCamera();
      cameraStatus.textContent = error?.name === 'NotAllowedError'
        ? 'Camera permission denied. Enable it in browser settings.'
        : 'Camera error: ' + (error?.message || 'could not start');
      cameraButton.disabled = false;
    }
  };
  cameraButton.addEventListener('click', () => stream ? stopCamera() : startCamera());

  if (touch) {
    state.enabled = true;
    document.getElementById('hint')?.classList.add('off');
  }
  const stopCameraWhenHidden = () => { if (document.hidden && stream) stopCamera(); };
  document.addEventListener('visibilitychange', stopCameraWhenHidden);
  addEventListener('pagehide', stopCamera, { once: true });

  return {
    stopCamera,
    setPaused,
    notify: say,
    destroy() {
      stopCamera();
      clearTimeout(toastTimer);
      observer.disconnect();
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('visibilitychange', stopCameraWhenHidden);
      document.removeEventListener('visibilitychange', releaseOnHidden);
      removeEventListener('blur', releaseTouchMovement);
      removeEventListener('pagehide', releaseTouchMovement);
      root.remove();
    },
  };
}
