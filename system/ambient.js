/**
 * ARG Ambient Soundscape & Random Rabbit Engine
 * Provides relaxing atmospheric sound and occasional mysterious rabbit dashes across quest pages.
 */
(function () {
  'use strict';

  // Do not run inside admin console
  if (window.location.pathname.includes('/system/console')) return;

  /* ============================================================
     1. RANDOM MYSTERIOUS RABBIT RUNS
     ============================================================ */
  function injectRabbitSymbol() {
    if (!document.getElementById('ambient-rabbit-symbol')) {
      const svgContainer = document.createElement('div');
      svgContainer.id = 'ambient-rabbit-symbol';
      svgContainer.style.display = 'none';
      svgContainer.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg">
          <symbol id="amb-rabbit" viewBox="0 -14 200 164">
            <ellipse cx="138" cy="38" rx="8" ry="26" transform="rotate(-15 138 38)" fill="white"/>
            <ellipse cx="118" cy="32" rx="7" ry="22" transform="rotate(-25 118 32)" fill="white"/>
            <ellipse cx="148" cy="68" rx="24" ry="22" fill="white"/>
            <circle cx="156" cy="63" r="2.2" fill="#111"/>
            <ellipse cx="98" cy="98" rx="46" ry="34" fill="white"/>
            <ellipse cx="46" cy="85" rx="13" ry="11" fill="white"/>
            <ellipse cx="140" cy="118" rx="18" ry="9" transform="rotate(-10 140 118)" fill="white"/>
            <ellipse cx="72" cy="115" rx="22" ry="10" transform="rotate(15 72 115)" fill="white"/>
          </symbol>
        </svg>
      `;
      document.body.appendChild(svgContainer);
    }
  }

  function spawnRandomRabbit() {
    const rabbitEl = document.createElement('div');
    const isLeftToRight = Math.random() > 0.4;
    const randomBottom = Math.floor(Math.random() * 35) + 10; // 10% to 45% from bottom
    const randomScale = (Math.random() * 0.4 + 0.6).toFixed(2); // size 0.6 to 1.0
    const duration = (Math.random() * 2 + 2.8).toFixed(1); // 2.8s to 4.8s
    const randomOpacity = (Math.random() * 0.35 + 0.45).toFixed(2);

    rabbitEl.style.position = 'fixed';
    rabbitEl.style.bottom = randomBottom + '%';
    rabbitEl.style.left = isLeftToRight ? '-80px' : 'calc(100vw + 80px)';
    rabbitEl.style.width = '48px';
    rabbitEl.style.height = '38px';
    rabbitEl.style.zIndex = '999';
    rabbitEl.style.pointerEvents = 'none';
    rabbitEl.style.opacity = randomOpacity;
    rabbitEl.style.transition = `transform ${duration}s cubic-bezier(0.25, 0.9, 0.4, 1), opacity 0.5s ease`;
    rabbitEl.style.transform = `scale(${randomScale}) ${isLeftToRight ? '' : 'scaleX(-1)'}`;

    rabbitEl.innerHTML = `
      <svg style="width:100%; height:100%; fill:#ffffff; filter: drop-shadow(0 2px 8px rgba(0,0,0,0.6));">
        <use href="#amb-rabbit"/>
      </svg>
    `;

    document.body.appendChild(rabbitEl);

    // Trigger run animation
    requestAnimationFrame(() => {
      setTimeout(() => {
        const targetX = isLeftToRight ? 'calc(100vw + 120px)' : 'calc(-100vw - 120px)';
        rabbitEl.style.transform = `translateX(${targetX}) scale(${randomScale}) ${isLeftToRight ? '' : 'scaleX(-1)'}`;
      }, 50);
    });

    // Cleanup after run
    setTimeout(() => {
      if (rabbitEl.parentNode) rabbitEl.parentNode.removeChild(rabbitEl);
    }, parseFloat(duration) * 1000 + 500);

    // Schedule next random run (between 18 and 42 seconds)
    const nextInterval = Math.floor(Math.random() * 24000) + 18000;
    setTimeout(spawnRandomRabbit, nextInterval);
  }

  /* ============================================================
     2. RELAXING GENERATIVE AMBIENT SOUNDSCAPE (WEB AUDIO API)
     ============================================================ */
  let audioCtx = null;
  let isSoundActive = false;
  let masterGain = null;
  let soundToggleBtn = null;

  function initWebAudioAmbient() {
    if (audioCtx) return;

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);

      // Warm relaxing chord frequencies (E minor celestial pad: E3, G3, B3, D4, F#4)
      const baseFreqs = [164.81, 196.00, 246.94, 293.66, 369.99];

      baseFreqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        const filter = audioCtx.createBiquadFilter();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

        // Lowpass warm filter
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450 + idx * 40, audioCtx.currentTime);

        // Slow LFO for subtle breathing movement
        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        lfo.frequency.setValueAtTime(0.08 + idx * 0.03, audioCtx.currentTime);
        lfoGain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        lfo.connect(gain.gain);
        lfo.start();

        gain.gain.setValueAtTime(0.08 / baseFreqs.length, audioCtx.currentTime);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        osc.start();
      });

    } catch (e) {
      console.log('Audio ambient init deferred:', e);
    }
  }

  function startAmbientSound() {
    if (!audioCtx) initWebAudioAmbient();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (masterGain && audioCtx) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 2.5);
      isSoundActive = true;
      localStorage.setItem('arg_ambient_pref', 'on');
      updateButtonUI();
    }
  }

  function stopAmbientSound() {
    if (masterGain && audioCtx) {
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 1.2);
      isSoundActive = false;
      localStorage.setItem('arg_ambient_pref', 'off');
      updateButtonUI();
    }
  }

  function toggleAmbientSound() {
    if (isSoundActive) {
      stopAmbientSound();
    } else {
      startAmbientSound();
    }
  }

  function updateButtonUI() {
    if (!soundToggleBtn) return;
    soundToggleBtn.innerHTML = isSoundActive ? '<span>🔊</span>' : '<span>🔇</span>';
    soundToggleBtn.title = isSoundActive ? 'Вимкнути атмосферний звук' : 'Увімкнути атмосферний звук';
    soundToggleBtn.style.opacity = isSoundActive ? '0.75' : '0.35';
  }

  function createSoundToggleButton() {
    soundToggleBtn = document.createElement('button');
    soundToggleBtn.id = 'ambientSoundBtn';
    soundToggleBtn.setAttribute('aria-label', 'Атмосферний звук');
    soundToggleBtn.innerHTML = '<span>🔇</span>';
    soundToggleBtn.style.position = 'fixed';
    soundToggleBtn.style.bottom = '1.4rem';
    soundToggleBtn.style.right = '1.4rem';
    soundToggleBtn.style.zIndex = '9999';
    soundToggleBtn.style.background = 'rgba(255, 255, 255, 0.04)';
    soundToggleBtn.style.border = '1px solid rgba(255, 255, 255, 0.15)';
    soundToggleBtn.style.borderRadius = '50%';
    soundToggleBtn.style.width = '38px';
    soundToggleBtn.style.height = '38px';
    soundToggleBtn.style.display = 'flex';
    soundToggleBtn.style.alignItems = 'center';
    soundToggleBtn.style.justifyContent = 'center';
    soundToggleBtn.style.cursor = 'pointer';
    soundToggleBtn.style.color = '#ffffff';
    soundToggleBtn.style.fontSize = '1.1rem';
    soundToggleBtn.style.backdropFilter = 'blur(6px)';
    soundToggleBtn.style.transition = 'all 0.3s ease';
    soundToggleBtn.style.opacity = '0.35';

    soundToggleBtn.addEventListener('mouseenter', () => {
      soundToggleBtn.style.opacity = '1';
      soundToggleBtn.style.transform = 'scale(1.1)';
    });
    soundToggleBtn.addEventListener('mouseleave', () => {
      soundToggleBtn.style.opacity = isSoundActive ? '0.75' : '0.35';
      soundToggleBtn.style.transform = 'scale(1)';
    });

    soundToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleAmbientSound();
    });

    document.body.appendChild(soundToggleBtn);

    // If user previously turned sound on, resume on first user click/touch
    const pref = localStorage.getItem('arg_ambient_pref');
    if (pref === 'on') {
      const autoStart = () => {
        startAmbientSound();
        window.removeEventListener('click', autoStart);
        window.removeEventListener('touchstart', autoStart);
      };
      window.addEventListener('click', autoStart, { once: true });
      window.addEventListener('touchstart', autoStart, { once: true });
    }
  }

  // Initialize on page load
  window.addEventListener('DOMContentLoaded', () => {
    injectRabbitSymbol();
    createSoundToggleButton();
    setTimeout(spawnRandomRabbit, Math.floor(Math.random() * 8000) + 4000);
  });

})();
