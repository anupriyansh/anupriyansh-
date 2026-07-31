// Photos - real images from folder
const photos = [
  "WhatsApp Image 2026-07-31 at 22.40.59.jpeg",
  "WhatsApp Image 2026-07-31 at 22.40.59 (1).jpeg",
  "WhatsApp Image 2026-07-31 at 22.40.59 (2).jpeg",
  "WhatsApp Image 2026-07-31 at 22.41.00.jpeg"
];

function cyclePhotos(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(photos[i % photos.length]);
  return a;
}

// ---- INTRO STARS ----
(function createStars() {
  const c = document.getElementById('intro-stars');
  for (let i = 0; i < 140; i++) {
    const s = document.createElement('div');
    s.className = 'star';
    const sz = Math.random() * 2.5 + 0.5;
    s.style.cssText = 'width:' + sz + 'px;height:' + sz + 'px;top:' + (Math.random() * 100) + '%;left:' + (Math.random() * 100) + '%;animation-delay:' + (Math.random() * 5) + 's;animation-duration:' + (2 + Math.random() * 3) + 's;';
    c.appendChild(s);
  }
})();

// ---- PARTICLE CANVAS ----
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let W = innerWidth, H = innerHeight;

function resizeCanvas() { canvas.width = W = innerWidth; canvas.height = H = innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function Particle(x, y, burst) {
  this.x = (x !== undefined) ? x : Math.random() * W;
  this.y = (y !== undefined) ? y : Math.random() * H;
  this.vx = (Math.random() - 0.5) * (burst ? 9 : 0.6);
  this.vy = burst ? (Math.random() - 0.5) * 9 : -Math.random() * 0.9 - 0.2;
  this.alpha = burst ? 1 : Math.random() * 0.55 + 0.2;
  this.decay = burst ? 0.016 : 0.003;
  this.size = Math.random() * (burst ? 5 : 2.5) + 1;
  const h = Math.random() > 0.5 ? 340 : 270;
  this.color = 'hsla(' + h + ',90%,' + (70 + Math.random() * 20) + '%,';
  this.gravity = burst ? 0.14 : 0;
}
Particle.prototype.update = function() {
  this.x += this.vx; this.y += this.vy; this.vy += this.gravity;
  this.alpha -= this.decay;
  if (this.alpha <= 0) return false;
  if (!this.gravity && this.y < -10) { this.y = H + 10; this.alpha = Math.random() * 0.5 + 0.2; }
  return true;
};
Particle.prototype.draw = function() {
  ctx.save(); ctx.globalAlpha = this.alpha;
  ctx.fillStyle = this.color + this.alpha + ')';
  ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
};

function spawnAmbient() { if (particles.length < 90) particles.push(new Particle()); }
function burstParticles(x, y, n) {
  n = n || 120;
  for (let i = 0; i < n; i++) particles.push(new Particle(x, y, true));
}
function animateCanvas() {
  ctx.clearRect(0, 0, W, H);
  particles = particles.filter(function(p) { const a = p.update(); if (a) p.draw(); return a; });
  spawnAmbient();
  requestAnimationFrame(animateCanvas);
}
animateCanvas();

// ---- MUSIC (handled by music-player.js) ----
// These stubs ensure backward compat with intro button calls
function startMusic() {
  if (window.MusicPlayer) window.MusicPlayer.play();
  const btn = document.getElementById('intro-music-btn');
  if (btn) btn.textContent = 'Playing... \u266a';
}
function toggleMusic() {
  if (window.MusicPlayer) window.MusicPlayer.toggle();
}

// ---- OPEN WEBSITE ----
function openWebsite() {
  const btn = document.getElementById('open-heart-btn');
  const r = btn.getBoundingClientRect();
  burstParticles(r.left + r.width / 2, r.top + r.height / 2, 230);
  for (let i = 0; i < 28; i++) setTimeout(spawnSparkle, i * 55);
  setTimeout(function() {
    document.getElementById('intro-screen').classList.add('hidden');
    const main = document.getElementById('main-site');
    main.classList.add('visible');
    document.getElementById('main-nav').classList.remove('hidden-nav');
    // Reveal music player (handled by music-player.js)
    var mp = document.getElementById('music-player');
    if (mp) mp.classList.remove('mp-hidden');
    // Attempt play (respects browser autoplay policy via music-player.js)
    if (window.MusicPlayer) window.MusicPlayer.attemptAutoplay();
  }, 350);
}

// ---- SPARKLES ----
const sparkleChars = ['\u2728', '\u2B50', '\uD83D\uDCAB', '\uD83C\uDF1F', '\uD83D\uDC96', '\uD83C\uDF38'];
function spawnSparkle(x, y) {
  const el = document.createElement('div');
  el.className = 'sparkle';
  el.textContent = sparkleChars[Math.floor(Math.random() * sparkleChars.length)];
  el.style.left = ((x !== undefined) ? x + 'px' : (Math.random() * 100) + 'vw');
  el.style.top = ((y !== undefined) ? y + 'px' : (Math.random() * 100) + 'vh');
  el.style.fontSize = (0.8 + Math.random() * 1.4) + 'rem';
  document.body.appendChild(el);
  setTimeout(function() { el.remove(); }, 1700);
}
document.addEventListener('click', function(e) {
  const skip = e.target.closest('#intro-screen') || e.target.closest('button') || e.target.closest('.masonry-item');
  if (skip) return;
  spawnSparkle(e.clientX, e.clientY);
  burstParticles(e.clientX, e.clientY, 12);
});

// ---- HERO HEARTS ----
const heroHearts = document.getElementById('hero-hearts');
const hEmojis = ['\u2764\uFE0F', '\uD83C\uDF38', '\uD83D\uDC95', '\uD83D\uDC97', '\u2728', '\uD83C\uDF39', '\uD83D\uDC9B', '\uD83D\uDC96', '\uD83E\uDD8B'];
function spawnHeroHeart() {
  const el = document.createElement('div');
  el.className = 'fh';
  el.textContent = hEmojis[Math.floor(Math.random() * hEmojis.length)];
  el.style.left = (5 + Math.random() * 90) + '%';
  el.style.bottom = (Math.random() * 15) + '%';
  el.style.animationDuration = (3.5 + Math.random() * 4.5) + 's';
  el.style.animationDelay = (Math.random() * 2) + 's';
  el.style.fontSize = (0.75 + Math.random() * 0.9) + 'rem';
  heroHearts.appendChild(el);
  setTimeout(function() { el.remove(); }, 9000);
}
setInterval(spawnHeroHeart, 550);

// ---- ROSES ----
const roseEmojis = ['\uD83C\uDF39', '\uD83C\uDF38', '\uD83C\uDF3A', '\uD83C\uDF37', '\uD83E\uDEB7'];
function spawnRose() {
  const el = document.createElement('div');
  el.className = 'rose';
  el.textContent = roseEmojis[Math.floor(Math.random() * roseEmojis.length)];
  el.style.left = Math.random() * 100 + 'vw';
  el.style.top = '-6vh';
  const dur = 9 + Math.random() * 10;
  el.style.animationDuration = dur + 's';
  el.style.animationDelay = Math.random() * 2 + 's';
  el.style.fontSize = (0.85 + Math.random() * 0.9) + 'rem';
  document.getElementById('roses-container').appendChild(el);
  setTimeout(function() { el.remove(); }, (dur + 3) * 1000);
}
setInterval(spawnRose, 1100);

// ---- BUTTERFLIES ----
function spawnButterfly() {
  const el = document.createElement('div');
  el.className = 'butterfly';
  el.textContent = Math.random() > 0.5 ? '\uD83E\uDD8B' : '\uD83C\uDF38';
  el.style.left = Math.random() * 90 + 'vw';
  el.style.top = (8 + Math.random() * 75) + 'vh';
  el.style.setProperty('--dx', (Math.random() - 0.5) * 500 + 'px');
  el.style.setProperty('--dy', (Math.random() - 0.5) * 250 + 'px');
  el.style.setProperty('--dr', (Math.random() - 0.5) * 80 + 'deg');
  el.style.fontSize = (0.9 + Math.random() * 0.6) + 'rem';
  const dur = 7 + Math.random() * 9;
  el.style.animationDuration = dur + 's';
  document.getElementById('butterflies-container').appendChild(el);
  setTimeout(function() { el.remove(); }, dur * 1000);
}
setInterval(spawnButterfly, 2200);

// ---- TIMELINE SCROLL ANIMATION ----
const tlObs = new IntersectionObserver(function(entries) {
  entries.forEach(function(e) { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.15 });
document.querySelectorAll('.tl-item[data-animate]').forEach(function(el) { tlObs.observe(el); });

// ---- GALLERY ----
const galleryPhotos = cyclePhotos(12);
const grid = document.getElementById('masonry-grid');
let lbIndex = 0;
const galleryLabels = ['A Perfect Day', 'Smiling Together', 'Just Us', 'Pure Love', 'Golden Moment', 'Forever', 'Our World', 'Happy Times', 'Beautiful You', 'Sweet Memory', 'Cherished', 'Always'];
galleryPhotos.forEach(function(src, i) {
  const item = document.createElement('div');
  item.className = 'masonry-item';
  item.innerHTML = '<img src="' + src + '" alt="' + galleryLabels[i] + '" loading="lazy"/><div class="gallery-overlay"><span>' + galleryLabels[i] + '</span></div>';
  item.addEventListener('click', function() { openLightbox(i); });
  grid.appendChild(item);
});

function openLightbox(idx) {
  lbIndex = idx;
  document.getElementById('lb-img').src = galleryPhotos[idx];
  document.getElementById('lightbox').classList.add('open');
  burstParticles(W / 2, H / 2, 25);
}
function closeLightbox() { document.getElementById('lightbox').classList.remove('open'); }
function lbNext() { lbIndex = (lbIndex + 1) % galleryPhotos.length; document.getElementById('lb-img').src = galleryPhotos[lbIndex]; }
function lbPrev() { lbIndex = (lbIndex - 1 + galleryPhotos.length) % galleryPhotos.length; document.getElementById('lb-img').src = galleryPhotos[lbIndex]; }
document.getElementById('lightbox').addEventListener('click', function(e) { if (e.target === document.getElementById('lightbox')) closeLightbox(); });
document.addEventListener('keydown', function(e) {
  if (!document.getElementById('lightbox').classList.contains('open')) return;
  if (e.key === 'ArrowRight') lbNext();
  if (e.key === 'ArrowLeft') lbPrev();
  if (e.key === 'Escape') closeLightbox();
});

// ---- LOVE LETTER ----
const letterContent = "Today I want to remind you just how deeply, truly, and completely you are loved.\n\nYou walked into my life and made it brighter simply by being yourself. Your kindness, your warmth, your smile — they are the reasons I wake up grateful every single morning.\n\nEvery laugh we share, every quiet moment, every adventure we take together — those memories are the most precious things I own.\n\nYou are not just my girlfriend. You are my best friend, my safe place, my greatest joy.\n\nOn this special day, I want the whole world to know: I am the luckiest person alive because I get to love you.\n\nThank you for every moment. Thank you for being you.\n\nI love you — more than words could ever say.";

let letterOpen = false;
function openLetter() {
  if (letterOpen) return;
  letterOpen = true;
  document.getElementById('envelope').classList.add('open');
  setTimeout(function() {
    document.getElementById('letter-modal').classList.add('open');
    typewriterEffect();
    burstParticles(W / 2, H / 2, 40);
  }, 900);
}
function closeLetter() {
  document.getElementById('letter-modal').classList.remove('open');
  document.getElementById('envelope').classList.remove('open');
  document.getElementById('letter-text').textContent = '';
  letterOpen = false;
}
function typewriterEffect() {
  const el = document.getElementById('letter-text');
  el.textContent = '';
  let idx = 0;
  function type() {
    if (idx < letterContent.length) { el.textContent += letterContent[idx++]; setTimeout(type, idx < 5 ? 80 : 16); }
  }
  type();
}
document.getElementById('letter-modal').addEventListener('click', function(e) { if (e.target === document.getElementById('letter-modal')) closeLetter(); });
document.getElementById('envelope').addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.key === ' ') openLetter(); });

// ---- 3D CAROUSEL ----
const c3dPhotos = cyclePhotos(8);
const c3d = document.getElementById('carousel-3d');
const cnt = c3dPhotos.length;
const radius = Math.min(270, innerWidth * 0.38);
c3dPhotos.forEach(function(src, i) {
  const el = document.createElement('div');
  el.className = 'c3d-item';
  el.style.transform = 'rotateY(' + (360 / cnt * i) + 'deg) translateZ(' + radius + 'px)';
  el.innerHTML = '<img src="' + src + '" alt="Memory ' + (i + 1) + '" loading="lazy"/>';
  c3d.appendChild(el);
});

// ---- STRIP CAROUSEL ----
const stripPhotos = cyclePhotos(8).concat(cyclePhotos(8));
const stripTrack = document.getElementById('strip-track');
stripPhotos.forEach(function(src, i) {
  const el = document.createElement('div');
  el.className = 'strip-item';
  el.innerHTML = '<img src="' + src + '" alt="Memory" loading="lazy"/>';
  stripTrack.appendChild(el);
});

// ---- NAV SCROLL ----
window.addEventListener('scroll', function() {
  const nav = document.getElementById('main-nav');
  nav.style.background = scrollY > 60 ? 'rgba(13,0,5,0.92)' : 'rgba(13,0,5,0.6)';
});
