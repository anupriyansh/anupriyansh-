/**
 * music-player.js
 * Full-featured floating music player for the Girlfriend Day website.
 *
 * Features:
 *  - No autoplay on load (browser policy compliant)
 *  - Play on first user click anywhere OR on explicit play button click
 *  - Smooth 2s fade-in on play, fade-out on pause
 *  - Play / Pause / Mute / Unmute
 *  - Volume slider with visual fill update
 *  - Seekable progress bar + current/total time
 *  - Persists: volume, mute state, playback position via localStorage
 *  - Auto-loops (audio element has loop attr; also handled in JS)
 *  - Expandable panel + collapsed pill UI
 *  - Responsive
 *  - Zero console errors
 *
 * Exposes global window.MusicPlayer for app.js interop.
 */

(function () {
  'use strict';

  /* ==========================================
     CONSTANTS
  ========================================== */
  var STORAGE_KEYS = {
    volume:   'gfd_mp_volume',
    muted:    'gfd_mp_muted',
    position: 'gfd_mp_position'
  };
  var FADE_DURATION_MS = 2000; // fade in/out time
  var FADE_STEPS       = 40;

  /* ==========================================
     ELEMENT REFS
  ========================================== */
  var audio          = document.getElementById('bg-music');
  var playerEl       = document.getElementById('music-player');
  var pill           = document.getElementById('mp-pill');
  var pillToggle     = document.getElementById('mp-pill-toggle');
  var panel          = document.getElementById('mp-panel');
  var closeBtn       = document.getElementById('mp-close-btn');
  var playBtn        = document.getElementById('mp-play-btn');
  var playIcon       = document.getElementById('mp-play-icon');
  var pauseIcon      = document.getElementById('mp-pause-icon');
  var muteBtn        = document.getElementById('mp-mute-btn');
  var volSlider      = document.getElementById('mp-volume-slider');
  var progressTrack  = document.getElementById('mp-progress-track');
  var progressFill   = document.getElementById('mp-progress-fill');
  var progressThumb  = document.getElementById('mp-progress-thumb');
  var currentTimeEl  = document.getElementById('mp-current-time');
  var totalTimeEl    = document.getElementById('mp-total-time');

  /* ==========================================
     STATE
  ========================================== */
  var state = {
    playing:          false,
    muted:            false,
    volume:           0.8,
    panelOpen:        false,
    userInteracted:   false,
    fadeTimer:        null,
    seekDragging:     false
  };

  /* ==========================================
     GUARD — if any element missing, bail out
  ========================================== */
  if (!audio || !playerEl) {
    console.warn('[MusicPlayer] Required DOM elements not found.');
    return;
  }

  /* ==========================================
     RESTORE PREFERENCES FROM localStorage
  ========================================== */
  function restorePreferences() {
    try {
      var savedVol  = localStorage.getItem(STORAGE_KEYS.volume);
      var savedMute = localStorage.getItem(STORAGE_KEYS.muted);
      var savedPos  = localStorage.getItem(STORAGE_KEYS.position);

      if (savedVol  !== null) state.volume = parseFloat(savedVol);
      if (savedMute !== null) state.muted  = savedMute === 'true';
      if (savedPos  !== null && !isNaN(parseFloat(savedPos))) {
        // Restore position once metadata is ready
        audio.addEventListener('loadedmetadata', function onMeta() {
          var pos = parseFloat(localStorage.getItem(STORAGE_KEYS.position)) || 0;
          if (pos > 0 && pos < audio.duration - 1) audio.currentTime = pos;
          audio.removeEventListener('loadedmetadata', onMeta);
        });
      }
    } catch (e) { /* Private/Safari — ignore */ }
  }

  function savePreferences() {
    try {
      localStorage.setItem(STORAGE_KEYS.volume,   state.volume);
      localStorage.setItem(STORAGE_KEYS.muted,    state.muted);
      localStorage.setItem(STORAGE_KEYS.position, audio.currentTime || 0);
    } catch (e) {}
  }

  /* ==========================================
     HELPERS
  ========================================== */
  function formatTime(secs) {
    if (isNaN(secs) || !isFinite(secs)) return '0:00';
    var m = Math.floor(secs / 60);
    var s = Math.floor(secs % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /* ==========================================
     FADE IN / OUT
  ========================================== */
  function clearFade() {
    if (state.fadeTimer !== null) {
      clearInterval(state.fadeTimer);
      state.fadeTimer = null;
    }
  }

  function fadeIn() {
    clearFade();
    audio.volume = 0;
    var targetVol = state.muted ? 0 : state.volume;
    var step = targetVol / FADE_STEPS;
    var interval = FADE_DURATION_MS / FADE_STEPS;
    state.fadeTimer = setInterval(function () {
      var next = audio.volume + step;
      if (next >= targetVol) {
        audio.volume = targetVol;
        clearFade();
      } else {
        audio.volume = next;
      }
    }, interval);
  }

  function fadeOut(cb) {
    clearFade();
    var startVol = audio.volume;
    var step = startVol / FADE_STEPS;
    var interval = FADE_DURATION_MS / FADE_STEPS;
    state.fadeTimer = setInterval(function () {
      var next = audio.volume - step;
      if (next <= 0) {
        audio.volume = 0;
        clearFade();
        if (cb) cb();
      } else {
        audio.volume = next;
      }
    }, interval);
  }

  /* ==========================================
     PLAY / PAUSE
  ========================================== */
  function play() {
    if (state.playing) return;
    audio.play().then(function () {
      state.playing = true;
      state.userInteracted = true;
      fadeIn();
      updatePlayUI();
      playerEl.classList.remove('mp-paused');
    }).catch(function (err) {
      console.warn('[MusicPlayer] Playback blocked:', err.message);
    });
  }

  function pause() {
    if (!state.playing) return;
    fadeOut(function () {
      audio.pause();
      state.playing = false;
      updatePlayUI();
      playerEl.classList.add('mp-paused');
      savePreferences();
    });
  }

  function toggle() {
    if (state.playing) pause();
    else play();
  }

  /* ==========================================
     MUTE / UNMUTE
  ========================================== */
  function setMute(muted) {
    state.muted = muted;
    audio.muted = muted;
    if (muted) {
      playerEl.classList.add('mp-muted');
    } else {
      playerEl.classList.remove('mp-muted');
      // Also restore real volume
      audio.volume = state.volume;
    }
    updateVolSlider();
    savePreferences();
  }

  function toggleMute() { setMute(!state.muted); }

  /* ==========================================
     VOLUME
  ========================================== */
  function setVolume(vol) {
    state.volume = clamp(vol, 0, 1);
    if (!state.muted) audio.volume = state.volume;
    // Auto-unmute if user drags volume up from 0
    if (state.volume > 0 && state.muted) setMute(false);
    updateVolSlider();
    savePreferences();
  }

  function updateVolSlider() {
    var pct = (state.muted ? 0 : state.volume) * 100;
    volSlider.value = state.muted ? 0 : state.volume;
    volSlider.style.setProperty('--vol-pct', pct + '%');
  }

  /* ==========================================
     UI UPDATE HELPERS
  ========================================== */
  function updatePlayUI() {
    if (state.playing) {
      playIcon.style.display  = 'none';
      pauseIcon.style.display = '';
      playBtn.setAttribute('aria-label', 'Pause');
    } else {
      playIcon.style.display  = '';
      pauseIcon.style.display = 'none';
      playBtn.setAttribute('aria-label', 'Play');
    }
  }

  function updateProgress() {
    if (!audio.duration || isNaN(audio.duration)) return;
    var pct = (audio.currentTime / audio.duration) * 100;
    progressFill.style.width = pct + '%';
    progressThumb.style.left = pct + '%';
    currentTimeEl.textContent = formatTime(audio.currentTime);
  }

  function updateTotalTime() {
    if (audio.duration && !isNaN(audio.duration)) {
      totalTimeEl.textContent = formatTime(audio.duration);
    }
  }

  /* ==========================================
     PROGRESS BAR SEEKING
  ========================================== */
  function seekToEvent(e) {
    var rect = progressTrack.getBoundingClientRect();
    var clientX = e.touches ? e.touches[0].clientX : e.clientX;
    var pct = clamp((clientX - rect.left) / rect.width, 0, 1);
    if (audio.duration && !isNaN(audio.duration)) {
      audio.currentTime = pct * audio.duration;
      updateProgress();
    }
  }

  progressTrack.addEventListener('mousedown', function (e) {
    state.seekDragging = true;
    seekToEvent(e);
  });
  progressTrack.addEventListener('touchstart', function (e) {
    state.seekDragging = true;
    seekToEvent(e);
  }, { passive: true });
  document.addEventListener('mousemove', function (e) {
    if (state.seekDragging) seekToEvent(e);
  });
  document.addEventListener('touchmove', function (e) {
    if (state.seekDragging) seekToEvent(e);
  }, { passive: true });
  document.addEventListener('mouseup',  function () { state.seekDragging = false; savePreferences(); });
  document.addEventListener('touchend', function () { state.seekDragging = false; savePreferences(); });

  // Keyboard accessibility on progress track
  progressTrack.addEventListener('keydown', function (e) {
    if (!audio.duration) return;
    var step = audio.duration * 0.02; // 2% per key press
    if (e.key === 'ArrowRight') audio.currentTime = clamp(audio.currentTime + step, 0, audio.duration);
    if (e.key === 'ArrowLeft')  audio.currentTime = clamp(audio.currentTime - step, 0, audio.duration);
  });

  /* ==========================================
     PANEL EXPAND / COLLAPSE
  ========================================== */
  function openPanel() {
    state.panelOpen = true;
    panel.classList.remove('mp-panel-hidden');
    pillToggle.innerHTML = '&#9660;';
    pillToggle.setAttribute('aria-label', 'Collapse player');
  }
  function closePanel() {
    state.panelOpen = false;
    panel.classList.add('mp-panel-hidden');
    pillToggle.innerHTML = '&#9650;';
    pillToggle.setAttribute('aria-label', 'Expand player');
  }
  function togglePanel() {
    if (state.panelOpen) closePanel();
    else openPanel();
  }

  /* ==========================================
     AUDIO EVENT LISTENERS
  ========================================== */
  audio.addEventListener('timeupdate', function () {
    if (!state.seekDragging) updateProgress();
    // Save position every ~5 seconds
    if (Math.round(audio.currentTime) % 5 === 0) savePreferences();
  });

  audio.addEventListener('loadedmetadata', updateTotalTime);
  audio.addEventListener('durationchange',  updateTotalTime);

  audio.addEventListener('ended', function () {
    // Loop: restart from beginning (belt-and-suspenders alongside loop attr)
    audio.currentTime = 0;
    audio.play().catch(function () {});
    savePreferences();
  });

  audio.addEventListener('pause', function () {
    if (state.playing) {
      // Paused externally (e.g. tab switch)
      state.playing = false;
      updatePlayUI();
      playerEl.classList.add('mp-paused');
    }
  });

  audio.addEventListener('play', function () {
    state.playing = true;
    updatePlayUI();
    playerEl.classList.remove('mp-paused');
  });

  /* ==========================================
     BUTTON CLICK LISTENERS
  ========================================== */
  playBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    toggle();
  });

  muteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    toggleMute();
  });

  volSlider.addEventListener('input', function (e) {
    e.stopPropagation();
    setVolume(parseFloat(this.value));
  });

  // Pill click = toggle panel; clicking on pill-toggle specifically also works
  pill.addEventListener('click', function (e) {
    if (e.target === pillToggle || e.target.closest('#mp-pill-toggle')) {
      togglePanel();
    } else {
      togglePanel();
    }
  });

  closeBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    closePanel();
  });

  /* ==========================================
     FIRST CLICK ANYWHERE — TRIGGER PLAY
  ========================================== */
  function onFirstInteraction() {
    if (state.userInteracted) return;
    state.userInteracted = true;
    play();
    document.removeEventListener('click',     onFirstInteraction);
    document.removeEventListener('touchend',  onFirstInteraction);
    document.removeEventListener('keydown',   onFirstInteraction);
  }
  document.addEventListener('click',    onFirstInteraction);
  document.addEventListener('touchend', onFirstInteraction);
  document.addEventListener('keydown',  onFirstInteraction);

  /* ==========================================
     SAVE POSITION ON PAGE HIDE / UNLOAD
  ========================================== */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) savePreferences();
  });
  window.addEventListener('beforeunload', savePreferences);

  /* ==========================================
     INIT
  ========================================== */
  function init() {
    restorePreferences();

    // Apply restored state
    audio.loop   = true;
    audio.muted  = state.muted;
    audio.volume = state.muted ? 0 : state.volume;
    volSlider.value = state.muted ? 0 : state.volume;
    updateVolSlider();
    updatePlayUI();
    updateTotalTime();

    if (state.muted) playerEl.classList.add('mp-muted');
  }

  init();

  /* ==========================================
     PUBLIC API (window.MusicPlayer)
  ========================================== */
  window.MusicPlayer = {
    play:   play,
    pause:  pause,
    toggle: toggle,
    setVolume: setVolume,
    setMute:   setMute,
    /**
     * Called by app.js openWebsite() after the intro closes.
     * Tries to autoplay; silently fails if browser blocks it
     * (user will see the player and can click play themselves).
     */
    attemptAutoplay: function () {
      if (!state.userInteracted) {
        // Mark interaction flag so subsequent first-click listener
        // won't double-trigger, but we still try to play
        play();
      }
    }
  };

})();
