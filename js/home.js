/* San Diego Lions homepage: hero media, skill clips, reels and the season block. No dependencies. */
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Sound buttons ----------
  function setSoundBtn(btn, on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Mute' : 'Turn sound on');
  }
  var soundTargets = []; // { btn, mute(), unmute() }
  function registerSound(btn, api) {
    btn.hidden = false;
    var entry = { btn: btn, api: api };
    soundTargets.push(entry);
    btn.addEventListener('click', function () {
      var turnOn = !btn.classList.contains('on');
      // only one thing plays sound at a time
      soundTargets.forEach(function (t) { t.api.mute(); setSoundBtn(t.btn, false); });
      if (turnOn) { api.unmute(); setSoundBtn(btn, true); }
    });
  }

  // play media only while it's on screen
  var watch = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var fn = e.isIntersecting ? e.target._lionsPlay : e.target._lionsPause;
      if (fn) fn();
    });
  }, { threshold: 0.35 }) : null;
  function onScreen(el, play, pause) {
    el._lionsPlay = play; el._lionsPause = pause;
    if (watch) watch.observe(el); else play();
  }

  function makeVideo(src, poster) {
    var v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.preload = 'metadata';
    if (poster) v.poster = poster;
    v.src = src;
    return v;
  }

  // ---------- Hero ----------
  var hero = document.getElementById('hero');
  if (hero) {
    var pauseBtn = hero.querySelector('.pause-btn');
    var heroSrc = hero.getAttribute('data-video');
    var heroVideo = null;
    if (heroSrc) {
      heroVideo = makeVideo(heroSrc, hero.getAttribute('data-poster'));
      heroVideo.setAttribute('aria-hidden', 'true');
      hero.insertBefore(heroVideo, hero.firstChild);
      hero.classList.add('has-video');
      if (!reduceMotion) { heroVideo.autoplay = true; heroVideo.play().catch(function () {}); }
      registerSound(hero.querySelector('.sound-btn'), {
        mute: function () { heroVideo.muted = true; },
        unmute: function () { heroVideo.muted = false; if (heroVideo.paused) heroVideo.play(); }
      });
    }
    var setPaused = function (p) {
      pauseBtn.classList.toggle('on', p);
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.setAttribute('aria-label', p ? 'Play background' : 'Pause background');
      hero.classList.toggle('is-paused', p);
      if (heroVideo) { if (p) heroVideo.pause(); else heroVideo.play().catch(function () {}); }
    };
    if (reduceMotion) setPaused(true);
    pauseBtn.addEventListener('click', function () { setPaused(!pauseBtn.classList.contains('on')); });
  }

  // ---------- Reels (How we play): portrait MP4s ----------
  document.querySelectorAll('.vcard[data-video]').forEach(function (card) {
    var src = card.getAttribute('data-video');
    if (!src) return;
    var img = card.querySelector('img');
    var v = makeVideo(src, img ? img.getAttribute('src') : null);
    card.insertBefore(v, card.querySelector('.v-shade'));
    card.classList.add('has-video');
    onScreen(card, function () { if (!reduceMotion) v.play().catch(function () {}); }, function () { v.pause(); });
    registerSound(card.querySelector('.sound-btn'), {
      mute: function () { v.muted = true; },
      unmute: function () { v.muted = false; v.play().catch(function () {}); }
    });
  });

  // ---------- Skill clips: segments of the AFL explainer on YouTube ----------
  function toSeconds(t) {
    if (!t) return NaN;
    var parts = String(t).trim().split(':').map(Number);
    return parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0];
  }
  var ytGrid = document.querySelector('[data-yt]');
  var clipCards = ytGrid ? Array.prototype.filter.call(ytGrid.querySelectorAll('.vcard[data-start]'), function (c) {
    return !isNaN(toSeconds(c.getAttribute('data-start')));
  }) : [];
  if (clipCards.length) {
    var videoId = ytGrid.getAttribute('data-yt');
    var setup = function (card) {
      var start = toSeconds(card.getAttribute('data-start'));
      var end = toSeconds(card.getAttribute('data-end'));
      if (isNaN(end) || end <= start) end = start + 8;
      var holder = document.createElement('div');
      holder.className = 'yt';
      holder.setAttribute('aria-hidden', 'true');
      var slot = document.createElement('div');
      holder.appendChild(slot);
      card.insertBefore(holder, card.querySelector('.v-shade'));
      var player = new YT.Player(slot, {
        videoId: videoId,
        host: 'https://www.youtube-nocookie.com',
        playerVars: { autoplay: 0, mute: 1, controls: 0, playsinline: 1, start: Math.floor(start), end: Math.ceil(end), rel: 0, modestbranding: 1, disablekb: 1, iv_load_policy: 3 },
        events: {
          onReady: function () {
            player.mute();
            card.classList.add('has-video');
            onScreen(card, function () { if (!reduceMotion) player.playVideo(); }, function () { player.pauseVideo(); });
            registerSound(card.querySelector('.sound-btn'), {
              mute: function () { player.mute(); },
              unmute: function () { player.unMute(); player.playVideo(); }
            });
          },
          onStateChange: function (e) {
            if (e.data === YT.PlayerState.ENDED) { player.seekTo(start, true); player.playVideo(); }
          }
        }
      });
    };
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); clipCards.forEach(setup); };
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  // ---------- Where we're at ----------
  // Edit the copy for each phase here. Months are 0 = January ... 11 = December.
  var PHASES = [
    { key: 'off', headline: 'We’re in the off-season.', body: 'No training until pre-season, but the socials keep going. Reach out now and we’ll let you know when the boots go back on.', when: 'Nov – Feb', where: 'Stay home. We’ll be back.', bring: 'When we’re back, bring' },
    { key: 'pre', headline: 'Pre-season is on.', body: 'Casual kicks and drills to shake off the break. The easiest way into the game.', when: 'Saturdays in March', where: 'Bonita Cove, Mission Bay', bring: 'Your first session: bring' },
    { key: 'season', headline: 'The season’s on.', body: 'Tuesdays and Thursdays, with Scratchys straight after. Metro League and tournaments through the year.', when: 'Tue & Thu · 5:30 – 7:30 PM', where: 'Nobel Athletic Area', bring: 'Your first session: bring' },
    { key: 'nationals', headline: 'It’s Nationals month.', body: 'The squad heads to USAFL Nationals. Training keeps running, so you can still come down and start.', when: 'Tue & Thu · 5:30 – 7:30 PM', where: 'Nobel Athletic Area', bring: 'Your first session: bring' }
  ];
  function phaseForMonth(m) { return m === 2 ? 1 : (m >= 3 && m <= 8) ? 2 : m === 9 ? 3 : 0; }
  var season = document.getElementById('season');
  if (season) {
    var cur = phaseForMonth(new Date().getMonth());
    var q = (location.search.match(/[?&]season=([a-z]+)/) || [])[1];
    if (q) PHASES.forEach(function (p, i) { if (p.key === q) cur = i; });
    var p = PHASES[cur];
    season.querySelectorAll('[data-season]').forEach(function (el) {
      var k = el.getAttribute('data-season');
      if (p[k] != null) el.textContent = p[k];
    });
    season.querySelectorAll('.ph').forEach(function (li) {
      var i = Number(li.getAttribute('data-phase'));
      li.classList.toggle('past', i < cur);
      li.classList.toggle('now', i === cur);
      if (i === cur) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
})();
