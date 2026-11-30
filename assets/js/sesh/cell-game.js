/**
 * CellGame.js — Cell Cycle & Cancer Interactive RPG
 * Self-contained module. Call CellGame.main(containerElement) to initialize.
 * Adapted from https://oak404.github.io/oak_frontend/assets/js/CellGame.js
 * Sesh integration: theme palette, scoped input, mobile controls and local navigation.
 */

const CellGame = (() => {

  // ─── Site color palette ──────────────────────────────────────────────────
  const tokenMap = {
    bg:'bg', surface:'mist', panel:'surface', rose:'teal', terracotta:'red',
    sage:'green', sageDark:'green', orange:'ocean', tan:'muted', tanLight:'line',
    text:'ink', textMuted:'muted', purple:'ocean', purpleLight:'teal',
    tealGame:'teal', tealLight:'green', warn:'ocean', warnBg:'mist', darkCanvas:'ink'
  };
  const C = {};
  function readPalette() {
    // Resolve CSS variables (including color-mix) into hex for canvas alpha suffixes.
    const probe = document.createElement('span');
    probe.hidden = true;
    document.body.appendChild(probe);
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    Object.entries(tokenMap).forEach(([key, token]) => {
      probe.style.color = `var(--${token})`;
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = getComputedStyle(probe).color;
      ctx.fillRect(0, 0, 1, 1);
      C[key] = '#' + [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3)
        .map(value => value.toString(16).padStart(2, '0')).join('');
    });
    probe.remove();
  }
  readPalette();

  // ─── Phase definitions ───────────────────────────────────────────────────
  const PHASES = [
    { name:'G1', full:'Gap 1 — Growth',       color:C.tealGame, desc:'Growing. Collect nutrients. Avoid UV mutagens.' },
    { name:'S',  full:'S Phase — Synthesis',   color:C.purple,   desc:'Replicating DNA. Avoid chemical mutagens.'     },
    { name:'G2', full:'Gap 2 — Preparation',  color:C.orange,   desc:'Preparing to divide. p53 checkpoint ahead.'    },
    { name:'M',  full:'M Phase — Mitosis',     color:C.rose,     desc:'Dividing! Segregate chromosomes correctly.'   },
  ];

  // ─── Mutagen/nutrient educational data ──────────────────────────────────
  const MUTAGEN_INFO = [
    { label:'UV', color:C.orange, dmg:12 },
    { label:'C', color:C.terracotta, dmg:15 },
    { label:'Me', color:C.textMuted, dmg:10 },
    { label:'V', color:C.rose, dmg:20 },
    { label:'O', color:C.orange, dmg:8 },
  ];

  // ─── Main entry point ────────────────────────────────────────────────────
  function main(rootEl) {
    if (!rootEl) { console.error('CellGame.main: rootEl is required'); return; }
    rootEl.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'cg-wrapper';
    rootEl.appendChild(wrapper);

    injectStyles(rootEl);
    const { canvas, uiEl, overlayEl } = buildDOM(wrapper);

    const game = createGameState();
    game.canvas = canvas;
    game.ctx    = canvas.getContext('2d');

    attachTouchControls(game, wrapper);
    sizeCanvas(canvas, wrapper);
    window.addEventListener('resize', () => {
      const oldWidth = canvas.width, oldHeight = canvas.height;
      sizeCanvas(canvas, wrapper);
      const sx = canvas.width / oldWidth, sy = canvas.height / oldHeight;
      [game.player, ...game.entities, ...game.particles, ...game.floatTexts].forEach(item => {
        item.x *= sx; item.y *= sy;
      });
      generateWalls(game);
      draw(game);
    });

    attachKeys(game);
    const themeObserver = new MutationObserver(() => {
      readPalette();
      PHASES.forEach((phase, i) => { phase.color = [C.tealGame, C.purple, C.orange, C.rose][i]; });
      if (!game.running) draw(game);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-theme'] });
    updateUI(game, uiEl);
    showOverlay(overlayEl, {
      title: 'Cell Cycle Journey',
      body: 'Collect nutrients, avoid damage and reach each checkpoint.',
      btn:   'Begin',
      action: () => { hideOverlay(overlayEl); canvas.focus({ preventScroll: true }); resetPhase(game, 0); loop(game, uiEl, overlayEl); }
    });
  }

  // ─── Canvas sizing ───────────────────────────────────────────────────────
  function sizeCanvas(canvas, wrapper) {
    const W = canvas.parentElement.clientWidth || wrapper.clientWidth || 700;
    const H = Math.min(420, Math.max(300, Math.round(W * 0.6)));
    canvas.width  = W;
    canvas.height = H;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
  }

  // ─── Game state factory ──────────────────────────────────────────────────
  function createGameState() {
    return {
      phase:0, dna:100, damage:0, score:0,
      nutrients:0, nutrientsNeeded:5, checkpointOpen:false, checkpointPassed:false,
      gameOver:false, particles:[], floatTexts:[], p53Active:false, p53Timer:0,
      keys:{}, frameCount:0, running:false, animId:null,
      player:{ x:80, y:210, size:16 },
      entities:[], walls:[],
      canvas:null, ctx:null,
    };
  }

  // ─── DOM building ────────────────────────────────────────────────────────
  function buildDOM(wrapper) {
    // Game card
    const card = document.createElement('div');
    card.className = 'cg-card';

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'cg-canvas-wrap';

    const canvas = document.createElement('canvas');
    canvas.className = 'cg-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Cell cycle game. Use arrow keys or WASD to move.');
    canvas.textContent = 'Use a browser with canvas support to play the cell cycle game.';
    canvasWrap.appendChild(canvas);

    // Overlay (start/checkpoint/end screens)
    const overlayEl = document.createElement('div');
    overlayEl.className = 'cg-overlay cg-hidden';
    const overlayCard = document.createElement('div');
    overlayCard.className = 'cg-overlay-card';
    overlayEl.appendChild(overlayCard);
    canvasWrap.appendChild(overlayEl);

    card.appendChild(canvasWrap);

    // Status bar
    const uiEl = document.createElement('div');
    uiEl.className = 'cg-ui';
    uiEl.innerHTML = `
      <div class="cg-bars">
        <div class="cg-bar-group">
          <div class="cg-bar-label">DNA Integrity</div>
          <div class="cg-bar"><div class="cg-bar-fill cg-dna-fill" style="width:100%;background:var(--green)"></div></div>
        </div>
        <div class="cg-bar-group">
          <div class="cg-bar-label">Damage</div>
          <div class="cg-bar"><div class="cg-bar-fill cg-dmg-fill" style="width:0%;background:var(--red)"></div></div>
        </div>
      </div>
      <div class="cg-status-box">
        Phase: <strong class="cg-phase-lbl">G1</strong> — <span class="cg-phase-desc">Growing.</span>
      </div>
    `;
    card.appendChild(uiEl);

    wrapper.appendChild(card);

    return { canvas, uiEl, overlayEl };
  }

  // ─── Overlay helpers ─────────────────────────────────────────────────────
  function showOverlay(el, {title, body, btn, action}) {
    const card = el.querySelector('.cg-overlay-card');
    card.innerHTML = `
      <div class="cg-ov-title">${title}</div>
      ${title === 'Cell Cycle Journey' ? `<div class="cg-ov-body">${body}</div>` : ''}
      <button class="cg-ov-btn">${btn}</button>
    `;
    card.querySelector('.cg-ov-btn').onclick = () => {
      action();
      if (el.classList.contains('cg-hidden')) el.parentElement.querySelector('canvas').focus({ preventScroll: true });
    };
    el.classList.remove('cg-hidden');
  }
  function hideOverlay(el) { el.classList.add('cg-hidden'); }

  // ─── Key bindings ────────────────────────────────────────────────────────
  function attachKeys(game) {
    // Use the canvas parent as focus target so we don't break page scroll
    document.addEventListener('keydown', e => {
      if (!game.running || document.activeElement !== game.canvas) return;
      game.keys[e.code] = true;
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    });
    document.addEventListener('keyup', e => { game.keys[e.code] = false; });
    window.addEventListener('blur', () => { game.keys = {}; });
    game.canvas.addEventListener('blur', () => { game.keys = {}; });
  }

  function attachTouchControls(game, wrapper) {
    const controls = document.createElement('div');
    controls.className = 'cg-touch-controls';
    controls.setAttribute('aria-label', 'Game controls');
    [['ArrowLeft','←','Move left'], ['ArrowUp','↑','Move up'], ['ArrowDown','↓','Move down'],
      ['ArrowRight','→','Move right']].forEach(([code,label,name]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sesh__btn';
      button.textContent = label;
      button.setAttribute('aria-label', name);
      button.dataset.direction = code;
      {
        button.addEventListener('pointerdown', event => {
          if (!game.running) return;
          event.preventDefault();
          button.setPointerCapture(event.pointerId);
          game.keys[code] = true;
        });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type =>
          button.addEventListener(type, () => { game.keys[code] = false; }));
        button.addEventListener('keydown', event => {
          if (game.running && ['Space', 'Enter'].includes(event.code)) { event.preventDefault(); game.keys[code] = true; }
        });
        button.addEventListener('keyup', () => { game.keys[code] = false; });
        button.addEventListener('blur', () => { game.keys[code] = false; });
      }
      controls.appendChild(button);
    });
    wrapper.querySelector('.cg-card').after(controls);
  }

  // ─── Reset phase ─────────────────────────────────────────────────────────
  function resetPhase(game, phaseIdx) {
    const W = game.canvas.width, H = game.canvas.height;
    game.phase = phaseIdx;
    game.checkpointPassed = false;
    game.checkpointOpen   = false;
    game.nutrients        = 0;
    game.nutrientsNeeded  = 4 + phaseIdx * 2;
    game.player.x = 60;
    game.player.y = H / 2;
    game.entities = [];
    game.walls    = [];
    generateEntities(game);
    generateWalls(game);
    game.running = true;
  }

  function resetAll(game, uiEl, overlayEl) {
    Object.assign(game, {
      phase:0, dna:100, damage:0, score:0,
      nutrients:0, nutrientsNeeded:5, checkpointOpen:false, checkpointPassed:false,
      gameOver:false, particles:[], floatTexts:[], p53Active:false, p53Timer:0,
      frameCount:0, running:false,
    });
    hideOverlay(overlayEl);
    resetPhase(game, 0);
    updateUI(game, uiEl);
    loop(game, uiEl, overlayEl);
  }

  // ─── Entity generation ───────────────────────────────────────────────────
  function generateEntities(game) {
    const W = game.canvas.width, H = game.canvas.height;
    const p = game.phase;

    const mutagens = MUTAGEN_INFO.map(m => ({
      type:'mutagen', label:m.label, color:m.color, size:13, dmg:m.dmg,
      x:0,y:0,vx:0,vy:0,angle:0,hit:false
    }));
    const nutrients = [
      {type:'nutrient',color:C.sage,  label:'N',size:10,bob:0,collected:false},
      {type:'nutrient',color:C.tealGame,label:'A',size:10,bob:0,collected:false},
      {type:'nutrient',color:C.purpleLight,label:'R',size:10,bob:0,collected:false},
    ];

    const mcount = 5 + p * 2;
    for (let i = 0; i < mcount; i++) {
      const m = {...mutagens[(i+p) % mutagens.length]};
      m.x = 140 + Math.random()*(W-220); m.y = 40 + Math.random()*(H-90);
      m.vx = (Math.random()-0.5)*1.4; m.vy = (Math.random()-0.5)*1.4;
      m.angle = 0; m.hit = false;
      game.entities.push(m);
    }
    const ncount = game.nutrientsNeeded + 2;
    for (let i = 0; i < ncount; i++) {
      const n = {...nutrients[i % nutrients.length]};
      n.x = 140 + Math.random()*(W-240); n.y = 50 + Math.random()*(H-100);
      n.bob = Math.random()*Math.PI*2; n.collected = false;
      game.entities.push(n);
    }
    if (p === 3) {
      game.entities.push({type:'chromosome',x:W*0.55,y:H/2,  color:C.purple,size:18,collected:false});
      game.entities.push({type:'chromosome',x:W*0.55,y:H/2-30,color:C.purpleLight,size:18,collected:false});
    }
  }

  function generateWalls(game) {
    const W = game.canvas.width, H = game.canvas.height;
    const p = game.phase;
    game.walls = [];
    if (p===0) { game.walls.push({x:W*.32,y:H*.19,w:16,h:H*.33},{x:W*.58,y:H*.48,w:16,h:H*.33}); }
    else if (p===1) { game.walls.push({x:W*.26,y:H*.14,w:16,h:H*.38},{x:W*.51,y:H*.43,w:16,h:H*.38},{x:W*.77,y:H*.14,w:16,h:H*.33}); }
    else if (p===2) { game.walls.push({x:W*.29,y:H*.24,w:W*.28,h:16},{x:W*.57,y:H*.67,w:W*.28,h:16}); }
    else { game.walls.push({x:W*.22,y:H*.31,w:16,h:H*.38},{x:W*.51,y:H*.31,w:16,h:H*.38},{x:W*.79,y:H*.31,w:16,h:H*.38}); }
  }

  function activateP53(game) {
    game.p53Active = true; game.p53Timer = 180;
    addFloat(game, game.canvas.width/2, game.canvas.height/2-30, 'p53 ACTIVATED!', C.sageDark);
    for (let i = 0; i < 15; i++) addParticle(game, game.canvas.width/2, game.canvas.height/2, C.sage);
  }

  // ─── Particles & floats ──────────────────────────────────────────────────
  function addParticle(game, x, y, color) {
    game.particles.push({ x, y, color, vx:(Math.random()-0.5)*4, vy:(Math.random()-0.5)*4, life:35, maxLife:35, size:3+Math.random()*3 });
  }
  function addFloat(game, x, y, text, color) {
    game.floatTexts.push({ x, y, text, color, life:60 });
  }

  // ─── Collision utils ──────────────────────────────────────────────────────
  function rectOverlap(ax,ay,aw,ah,bx,by,bw,bh){
    return ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;
  }

  // ─── Main update ──────────────────────────────────────────────────────────
  function update(game, uiEl, overlayEl, dt = 1) {
    const W = game.canvas.width, H = game.canvas.height;
    const checkpointX = W * 0.89;
    game.frameCount += dt;
    // Scale cooldowns/timers by dt so they drain at the same real-world rate
    // regardless of monitor refresh rate
    if (game.p53Timer>0) game.p53Timer -= dt; else game.p53Active=false;

    // Move player — 3.5 px/frame at 60 fps, scaled by dt
    const speed = 3.5 * dt;
    let dx=0,dy=0;
    if (game.keys['ArrowLeft']||game.keys['KeyA']) dx-=speed;
    if (game.keys['ArrowRight']||game.keys['KeyD']) dx+=speed;
    if (game.keys['ArrowUp']||game.keys['KeyW'])   dy-=speed;
    if (game.keys['ArrowDown']||game.keys['KeyS']) dy+=speed;
    if (dx&&dy){dx*=0.707;dy*=0.707;}

    const ps=game.player.size;
    let nx=Math.max(ps,Math.min(W-ps,game.player.x+dx));
    let ny=Math.max(20,Math.min(H-20,game.player.y+dy));

    for (const w of game.walls) {
      if (rectOverlap(nx-ps,ny-ps,ps*2,ps*2,w.x,w.y,w.w,w.h)) {
        if (dx!==0&&!rectOverlap(game.player.x-ps,ny-ps,ps*2,ps*2,w.x,w.y,w.w,w.h)) nx=game.player.x;
        if (dy!==0&&!rectOverlap(nx-ps,game.player.y-ps,ps*2,ps*2,w.x,w.y,w.w,w.h)) ny=game.player.y;
      }
    }
    game.player.x=nx; game.player.y=ny;

    // Entity updates
    for (const e of game.entities) {
      if (e.type==='mutagen') {
        e.x+=e.vx*dt; e.y+=e.vy*dt; e.angle+=0.04*dt;
        if (e.x<30||e.x>W-30) e.vx*=-1;
        if (e.y<30||e.y>H-30) e.vy*=-1;
        if (!e.hit&&Math.hypot(game.player.x-e.x,game.player.y-e.y)<ps+e.size) {
          e.hit=true; setTimeout(()=>{e.hit=false;},1200);
          let d=e.dmg; if(game.p53Active) d=Math.floor(d*0.4);
          game.damage=Math.min(100,game.damage+d);
          game.dna=Math.max(0,game.dna-d);
          addFloat(game,game.player.x,game.player.y-20,`-${d}`,C.terracotta);
          for(let i=0;i<5;i++) addParticle(game,e.x,e.y,e.color);
          if(game.damage>=80&&!game.p53Active) activateP53(game);
          if(game.dna<=0){ endGame(game,false,uiEl,overlayEl); return; }
          updateUI(game,uiEl);
        }
      } else if (e.type==='nutrient'&&!e.collected) {
        e.bob+=0.06*dt;
        if(Math.hypot(game.player.x-e.x,game.player.y-e.y)<ps+e.size+4){
          e.collected=true; game.nutrients++; game.score+=10;
          if(e.label==='A'){game.damage=Math.max(0,game.damage-5);game.dna=Math.min(100,game.dna+5);}
          if(e.label==='R'){game.damage=Math.max(0,game.damage-12);game.dna=Math.min(100,game.dna+12);}
          addFloat(game,e.x,e.y-10,e.label==='N'?'Nutrient':e.label==='A'?'Antioxidant!':'Repair+',e.color);
          for(let i=0;i<4;i++) addParticle(game,e.x,e.y,e.color);
          updateUI(game,uiEl);
        }
      } else if (e.type==='chromosome'&&!e.collected) {
        if(Math.hypot(game.player.x-e.x,game.player.y-e.y)<ps+e.size){
          e.collected=true; game.nutrients++;
          addFloat(game,e.x,e.y-15,'Chromosome!',C.purple);
          updateUI(game,uiEl);
        }
      }
    }

    if(!game.checkpointPassed&&game.nutrients>=game.nutrientsNeeded) game.checkpointOpen=true;
    if(game.checkpointOpen&&!game.checkpointPassed&&Math.hypot(game.player.x-checkpointX,game.player.y-H/2)<30){
      passCheckpoint(game,uiEl,overlayEl);
    }

    // Particles & floats — all scaled by dt so they run at the same real-world rate
    game.particles=game.particles.filter(p=>{
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.life-=dt;
      p.vx*=Math.pow(0.9,dt); p.vy*=Math.pow(0.9,dt);
      return p.life>0;
    });
    game.floatTexts=game.floatTexts.filter(f=>{f.y-=0.7*dt; f.life-=dt; return f.life>0;});
  }

  // ─── Checkpoint & end ────────────────────────────────────────────────────
  function passCheckpoint(game, uiEl, overlayEl) {
    game.checkpointPassed=true; game.checkpointOpen=false;
    const msgs=[
      ['G1 Checkpoint Passed!',
       'The Restriction Point is cleared. Your cell has enough nutrients and minimal DNA damage. Entering DNA Synthesis — where replication errors introduce mutations that drive cancer.',
       'Enter S Phase', ()=>{hideOverlay(overlayEl);resetPhase(game,1);updateUI(game,uiEl);}],
      ['S Phase Complete!',
       'DNA synthesis done — all chromosomes duplicated. The G2/M checkpoint with p53 verifies integrity. A mutated BRCA gene would make replication far riskier.',
       'Enter G2', ()=>{hideOverlay(overlayEl);resetPhase(game,2);updateUI(game,uiEl);}],
      ['G2 Checkpoint — p53 Inspects!',
       'p53 scans all replicated DNA. If damage is found, p53 halts division and activates repair. If repair fails, p53 triggers apoptosis. HPV E6 protein silences p53 — enabling cancer.',
       'Enter Mitosis', ()=>{hideOverlay(overlayEl);resetPhase(game,3);updateUI(game,uiEl);}],
      ['Cell Division Complete!',
       'Mitosis complete — two healthy daughter cells. If mutations had accumulated in proto-oncogenes (RAS) or tumor suppressors (p53, Rb), these daughters would divide uncontrollably — the definition of cancer.',
       'Play Again', ()=>resetAll(game,uiEl,overlayEl)],
    ];
    const p=game.phase;
    if(p<3){showOverlay(overlayEl,{title:msgs[p][0],body:msgs[p][1],btn:msgs[p][2],action:msgs[p][3]});}
    else{game.score+=100;endGame(game,true,uiEl,overlayEl);}
  }

  function endGame(game, won, uiEl, overlayEl) {
    game.running=false;
    if(won){
      showOverlay(overlayEl,{
        title:`Healthy Division — ${game.score} pts`,
        body:'Your cell completed the full cycle without becoming cancerous. DNA integrity maintained, all checkpoints passed. Cancer requires multiple "hits" — accumulation of mutations in oncogenes AND tumor suppressors over decades.',
        btn:'Play Again', action:()=>resetAll(game,uiEl,overlayEl)
      });
    } else {
      showOverlay(overlayEl,{
        title:'Cell Cycle Disrupted',
        body:'Excessive DNA damage overwhelmed repair systems. This mirrors cancer: mutagens accumulate damage faster than the cell can fix. Without p53 arrest or apoptosis, the cell divides with broken DNA — producing a tumor.',
        btn:'Try Again', action:()=>resetAll(game,uiEl,overlayEl)
      });
    }
  }

  // ─── UI update ────────────────────────────────────────────────────────────
  function updateUI(game, uiEl) {
    uiEl.querySelector('.cg-dna-fill').style.width = game.dna+'%';
    uiEl.querySelector('.cg-dmg-fill').style.width = game.damage+'%';
    const ph=PHASES[game.phase];
    const lbl=uiEl.querySelector('.cg-phase-lbl');
    lbl.textContent=ph.name; lbl.style.color=ph.color;
    uiEl.querySelector('.cg-phase-desc').textContent=ph.desc;
  }

  // ─── Draw ────────────────────────────────────────────────────────────────
  function draw(game) {
    const ctx=game.ctx, W=game.canvas.width, H=game.canvas.height;
    const ph=PHASES[game.phase], t=game.frameCount;
    const checkpointX=W*0.89;

    // Background
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle=C.bg; ctx.fillRect(0,0,W,H);
    // Subtle dot pattern
    for(let i=0;i<10;i++){
      const x=(i*79+t*0.12)%(W+60)-30;
      const y=50+Math.sin(t*0.01+i)*70+(i*31)%200;
      ctx.beginPath(); ctx.arc(x,y,2+i%3,0,Math.PI*2);
      ctx.fillStyle=ph.color+'22'; ctx.fill();
    }

    // Walls
    for(const w of game.walls){
      ctx.fillStyle=ph.color+'22'; ctx.strokeStyle=ph.color+'55'; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.rect(w.x,w.y,w.w,w.h); ctx.fill(); ctx.stroke();
    }

    // p53 label
    if(game.p53Active){
      ctx.save(); ctx.globalAlpha=0.7+Math.sin(t*0.1)*0.3;
      ctx.fillStyle=C.sageDark; ctx.font='bold 11px IBM Plex Sans,sans-serif'; ctx.textAlign='left';
      ctx.fillText('p53 ACTIVE',10,16); ctx.restore();
    }

    // Checkpoint
    const r=22;
    ctx.save(); ctx.translate(checkpointX,H/2);
    ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2);
    ctx.fillStyle=game.checkpointOpen?ph.color+'44':'rgba(199,221,229,0.2)';
    ctx.fill(); ctx.strokeStyle=game.checkpointOpen?ph.color:C.textMuted; ctx.lineWidth=2; ctx.stroke();
    ctx.fillStyle=game.checkpointOpen?ph.color:C.textMuted;
    ctx.font='bold 8px IBM Plex Sans,sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText('CHECK',0,-4); ctx.fillText('POINT',0,5);
    if(game.checkpointOpen){
      const rr=r+4+Math.sin(t*0.1)*3;
      ctx.beginPath(); ctx.arc(0,0,rr,0,Math.PI*2); ctx.strokeStyle=ph.color+'44'; ctx.lineWidth=2; ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle=game.checkpointOpen?ph.color:C.textMuted;
    ctx.font='9px IBM Plex Sans,sans-serif'; ctx.textAlign='center';
    ctx.fillText(`${game.nutrients}/${game.nutrientsNeeded}`,checkpointX,H/2+r+12);

    // Entities
    for(const e of game.entities){
      if(e.collected||e.hit===true) continue;
      ctx.save(); ctx.translate(e.x,e.y);
      if(e.type==='mutagen'){
        ctx.rotate(e.angle);
        ctx.beginPath();
        for(let i=0;i<5;i++){
          const a=i*Math.PI*2/5-Math.PI/2;
          const ro=i%2===0?e.size:e.size*0.5;
          i===0?ctx.moveTo(Math.cos(a)*ro,Math.sin(a)*ro):ctx.lineTo(Math.cos(a)*ro,Math.sin(a)*ro);
        }
        ctx.closePath(); ctx.fillStyle=e.color+'cc'; ctx.fill();
        ctx.strokeStyle=e.color; ctx.lineWidth=1.5; ctx.stroke();
        ctx.fillStyle='rgba(199,221,229,0.9)'; ctx.font='bold 7px sans-serif';
        ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(e.label,0,0);
      } else if(e.type==='nutrient'){
        ctx.translate(0,Math.sin(e.bob)*3);
        ctx.beginPath(); ctx.arc(0,0,e.size,0,Math.PI*2);
        ctx.fillStyle=e.color+'99'; ctx.fill();
        ctx.strokeStyle=e.color; ctx.lineWidth=1.5; ctx.stroke();
        ctx.fillStyle='rgba(199,221,229,0.9)'; ctx.font='bold 7px sans-serif';
        ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(e.label,0,0);
      } else if(e.type==='chromosome'){
        ctx.beginPath(); ctx.ellipse(0,0,e.size*0.4,e.size,0,0,Math.PI*2);
        ctx.fillStyle=e.color+'88'; ctx.fill(); ctx.strokeStyle=e.color; ctx.lineWidth=2; ctx.stroke();
      }
      ctx.restore();
    }

    // Player cell
    ctx.save(); ctx.translate(game.player.x,game.player.y);
    const pulse=1+Math.sin(t*0.08)*0.06; ctx.scale(pulse,pulse);
    if(game.p53Active){ctx.shadowColor=C.sage;ctx.shadowBlur=12;}
    ctx.beginPath(); ctx.arc(0,0,game.player.size,0,Math.PI*2);
    ctx.fillStyle=ph.color; ctx.fill();
    ctx.strokeStyle='rgba(199,221,229,0.5)'; ctx.lineWidth=2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0,0,game.player.size*0.45,0,Math.PI*2);
    ctx.fillStyle='rgba(199,221,229,0.25)'; ctx.fill();
    ctx.restore();

    // Particles
    for(const p of game.particles){
      ctx.globalAlpha=p.life/p.maxLife; ctx.fillStyle=p.color;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.size*(p.life/p.maxLife),0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;

    // Float texts
    for(const f of game.floatTexts){
      ctx.globalAlpha=f.life/60; ctx.fillStyle=f.color;
      ctx.font='bold 10px IBM Plex Sans,sans-serif'; ctx.textAlign='center';
      ctx.fillText(f.text,f.x,f.y);
    }
    ctx.globalAlpha=1;

    // HUD
    const phLabel=PHASES[game.phase];
    ctx.fillStyle=phLabel.color; ctx.font='bold 11px IBM Plex Sans,sans-serif';
    ctx.textAlign='center'; ctx.fillText(phLabel.full,W/2,14);
    ctx.fillStyle=C.textMuted; ctx.font='9px IBM Plex Sans,sans-serif';
    ctx.textAlign='left'; ctx.fillText(`Score: ${game.score}`,8,H-6);
    ctx.textAlign='right';

    // Phase bar
    const bw=(W-32)/4;
    for(let i=0;i<4;i++){
      ctx.fillStyle=i<game.phase?PHASES[i].color+'77':i===game.phase?PHASES[i].color+'33':'rgba(199,221,229,0.15)';
      ctx.fillRect(16+i*bw,H-22,bw-3,8);
      if(i===game.phase){ctx.strokeStyle=PHASES[i].color;ctx.lineWidth=1.5;ctx.strokeRect(16+i*bw,H-22,bw-3,8);}
      ctx.fillStyle=i===game.phase?PHASES[i].color:C.textMuted;
      ctx.font=i===game.phase?'bold 7px sans-serif':'7px sans-serif';
      ctx.textAlign='center';
      ctx.fillText(PHASES[i].name,16+i*bw+bw/2-1.5,H-15);
    }

    // Legend (top-right)
    const legend=[
      {c:C.sage,  l:'N Nutrient'},
      {c:C.tealGame,l:'A Antioxidant'},
      {c:C.purpleLight,l:'R Repair'},
      {c:C.orange,l:'UV Mutagen'},
      {c:C.terracotta,l:'C Carcinogen'},
      {c:C.rose,  l:'V Virus/HPV'},
    ];
    ctx.font='8px sans-serif'; ctx.textAlign='left';
    let lx=W-130,ly=26;
    for(const it of legend){
      ctx.fillStyle=it.c; ctx.beginPath(); ctx.arc(lx,ly,4,0,Math.PI*2); ctx.fill();
      ctx.fillStyle=C.text+'bb'; ctx.fillText(it.l,lx+8,ly+3); ly+=13;
    }
  }

  // ─── Game loop ────────────────────────────────────────────────────────────
  function loop(game, uiEl, overlayEl) {
    if(game.animId) cancelAnimationFrame(game.animId);
    let lastTime = null;
    const tick = (timestamp) => {
      if(!game.running) return;
      // Delta time normalized to 60fps (16.67ms). Clamped so a tab
      // becoming visible after being hidden doesn't cause a huge jump.
      const dt = lastTime === null ? 1 : Math.min((timestamp - lastTime) / 16.667, 3);
      lastTime = timestamp;
      update(game, uiEl, overlayEl, dt);
      draw(game);
      game.animId = requestAnimationFrame(tick);
    };
    game.animId = requestAnimationFrame(tick);
  }

  // ─── CSS injection ────────────────────────────────────────────────────────
  function injectStyles(root) {
    if (document.getElementById('cg-styles')) return;
    const style = document.createElement('style');
    style.id = 'cg-styles';
    style.textContent = `
      .cg-wrapper {
        font-family: var(--pref-font-family);
        color: var(--ink);
        max-width: 100%;
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 12px;
        align-items: center;
        margin: 0 auto;
        padding: 0 0 2rem;
        box-sizing: border-box;
        padding-top: 0;
      }
      .cg-card {
        min-width: 0;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 4px;
        overflow: hidden;
        box-shadow: 0 2px 12px rgba(18,48,71,0.08);
        margin-bottom: 0.5rem;
      }
      .cg-canvas-wrap {
        position: relative;
        width: 100%;
        line-height: 0;
      }
      .cg-canvas {
        display: block;
        width: 100%;
        cursor: crosshair;
      }
      .cg-ui {
        padding: 10px 14px;
        border-top: 1px solid var(--line);
        display: flex;
        gap: 10px;
        align-items: center;
        flex-wrap: wrap;
        background: var(--mist);
      }
      .cg-bars { display: flex; gap: 10px; flex: 1; min-width: 180px; flex-direction: column; }
      .cg-bar-group { display: flex; flex-direction: column; gap: 3px; }
      .cg-bar-label { font-size: 10px; color: var(--muted); font-family: var(--pref-font-family); }
      .cg-bar { height: 7px; border-radius: 4px; background: var(--line); overflow: hidden; }
      .cg-bar-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
      .cg-status-box {
        flex: 2; min-width: 160px; font-size: 12px; color: var(--muted);
        line-height: 1.5; padding: 5px 10px;
        background: var(--bg); border-radius: 4px;
        border: 1px solid var(--line);
        font-family: var(--pref-font-family);
      }
      .cg-status-box strong { font-family: var(--display-font); }
      .cg-touch-controls {
        display: grid;
        grid-template-columns: repeat(3, 36px);
        grid-template-rows: repeat(2, 36px);
        gap: 3px;
        justify-self: end;
      }
      .cg-touch-controls button { touch-action: none; min-width: 36px; min-height: 36px; padding: 0; font-size: 18px; }
      .cg-touch-controls [data-direction="ArrowUp"] { grid-area: 1 / 2; }
      .cg-touch-controls [data-direction="ArrowLeft"] { grid-area: 2 / 1; }
      .cg-touch-controls [data-direction="ArrowDown"] { grid-area: 2 / 2; }
      .cg-touch-controls [data-direction="ArrowRight"] { grid-area: 2 / 3; }
      @media (max-width: 600px) {
        .cg-wrapper { grid-template-columns: minmax(0, 1fr); }
      }
      .cg-canvas:focus-visible { outline: 3px solid var(--teal); outline-offset: -3px; }
      .cg-ov-btn:focus-visible { outline: 2px solid var(--teal); outline-offset: 3px; }
      /* Overlay */
      .cg-overlay {
        position: absolute; top:0; left:0; width:100%; height:100%;
        display: flex; align-items: center; justify-content: center;
        background: rgba(18,48,71,0.65);
        backdrop-filter: blur(2px);
      }
      .cg-hidden { display: none !important; }
      .cg-overlay-card {
        background: var(--surface);
        border-radius: 4px;
        padding: 22px 26px;
        max-width: 380px;
        width: 90%;
        text-align: center;
        border: 1px solid var(--line);
        box-shadow: 0 8px 32px rgba(18,48,71,0.25);
      }
      .cg-ov-title { font-size: 17px; font-weight: bold; color: var(--ink); margin-bottom: 8px; }
      .cg-ov-body { font-size: 12px; color: var(--muted); line-height: 1.65; margin-bottom: 16px; font-family: var(--pref-font-family); }
      .cg-ov-btn {
        padding: 8px 20px; border-radius: 4px;
        border: 1px solid var(--line);
        background: var(--mist); color: var(--ink);
        font-size: 13px; cursor: pointer;
        font-family: var(--display-font);
        transition: background 0.15s;
      }
      .cg-ov-btn:hover { background: var(--line); }

    `;
    document.head.appendChild(style);
  }

  return { main };
})();

export default CellGame;