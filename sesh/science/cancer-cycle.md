---
layout: sesh
title: Cancer cycle
nav: science
heading: Cancer cycle
intro: Explore how a cell moves through the cycle and how damage affects checkpoints.
parent: Science
parent_url: /sesh/science
permalink: /sesh/science/cancer-cycle
---
<style>
.cycle-lab{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(320px,1.1fr);gap:18px}.cycle-canvas{width:100%;height:auto;display:block;background:var(--mist);border:1px solid var(--line)}.cycle-panel{display:grid;gap:12px}.gene-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid var(--line);background:var(--surface)}.gene-row strong{display:block}.gene-row small{color:var(--muted)}.gene-toggle{min-width:82px}.phase-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.phase-grid button{min-width:0}.gate-options{display:grid;gap:8px}.gate-options button{text-align:left}.lab-status{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.lab-status div{border:1px solid var(--line);padding:8px;text-align:center}.lab-status strong{display:block;font-size:1.2rem}@media(max-width:760px){.cycle-lab{grid-template-columns:1fr}.phase-grid{grid-template-columns:repeat(2,1fr)}}
</style>
<section class="section wrap">
  <div class="cycle-lab">
    <div class="card">
      <h2>Cell cycle</h2>
      <canvas id="cycle-canvas" class="cycle-canvas" width="680" height="420" aria-label="Animated cell cycle diagram"></canvas>
      <div class="lab-status">
        <div><strong id="cycle-hits">0</strong>Mutated genes</div>
        <div><strong id="cycle-mutation">0%</strong>Mutation load</div>
        <div><strong id="cycle-speed">1.0x</strong>Cycle speed</div>
      </div>
    </div>
    <div class="cycle-panel">
      <div class="card">
        <h2 id="phase-title">G1 Phase</h2>
        <p id="phase-info">The cell grows and decides whether to commit to division.</p>
        <div class="phase-grid" id="phase-buttons"></div>
      </div>
      <div class="card">
        <h2>Gene control</h2>
        <div id="gene-list"></div>
      </div>
      <div class="card">
        <h2>Checkpoint quiz</h2>
        <p id="gate-question"></p>
        <div class="gate-options" id="gate-options"></div>
        <p id="gate-feedback" class="status-msg" role="status" aria-live="polite"></p>
        <p>Score: <strong id="cycle-score">0</strong></p>
      </div>
    </div>
  </div>
  <div class="next-link">
    <a class="sesh__btn accent" href="{{ '/sesh/science/body-map' | relative_url }}">← Back: Body map</a>
    <a class="sesh__btn accent" href="{{ '/sesh/science/cancer-game' | relative_url }}">Next: Cancer game →</a>
  </div>
</section>
<script>
const phases=[
 {id:'g1',name:'G1 Phase',info:'The cell grows and decides whether to commit to division.',q:'What allows a cell to pass the G1/S checkpoint?',options:['CDK4/Cyclin D phosphorylates Rb','p53 always stops cell growth','DNA replication starts during G1'],answer:0},
 {id:'s',name:'S Phase',info:'The cell copies its DNA and creates two copies of each chromosome.',q:'What problem can tobacco carcinogens create during DNA replication?',options:['Base-pair mutations','Instant cell division','Perfect DNA repair'],answer:0},
 {id:'g2',name:'G2 Phase',info:'The cell verifies replicated DNA before mitosis.',q:'What should happen when p53 detects damaged DNA?',options:['The cycle may pause for repair','The spindle separates immediately','The cell ignores the damage'],answer:0},
 {id:'m',name:'M Phase',info:'The duplicated chromosomes separate and two cells form.',q:'What does the spindle checkpoint verify?',options:['Every chromosome is attached to the spindle','DNA has not been copied','The cell has no organelles'],answer:0}
];
let current=0,score=0,angle=0;
const genes=[
 {name:'p53',desc:'DNA damage monitor',mutated:false},
 {name:'Rb',desc:'G1/S checkpoint brake',mutated:false},
 {name:'RAS',desc:'Growth signal',mutated:false},
 {name:'BRCA1',desc:'DNA repair',mutated:false}
];
const canvas=document.getElementById('cycle-canvas'),ctx=canvas.getContext('2d');
function mutationCount(){return genes.filter(g=>g.mutated).length}
function cycleSpeed(){return 1+mutationCount()*.75}
function renderPhases(){
 const box=document.getElementById('phase-buttons');box.innerHTML='';
 phases.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='sesh__btn small '+(i===current?'accent':'');b.textContent=p.name.replace(' Phase','');b.onclick=()=>selectPhase(i);box.appendChild(b)});
}
function selectPhase(i){current=i;const p=phases[i];document.getElementById('phase-title').textContent=p.name;document.getElementById('phase-info').textContent=p.info;renderPhases();renderGate();}
function renderGate(){const p=phases[current],box=document.getElementById('gate-options'),feedback=document.getElementById('gate-feedback');box.innerHTML='';feedback.textContent='';document.getElementById('gate-question').textContent=p.q;p.options.forEach((option,i)=>{const b=document.createElement('button');b.type='button';b.className='sesh__btn';b.textContent=option;b.onclick=()=>{const correct=i===p.answer;if(correct){score+=100;feedback.textContent='Correct. The checkpoint is working.'}else{feedback.textContent='Not quite. Review what this checkpoint monitors.'}document.getElementById('cycle-score').textContent=score;[...box.querySelectorAll('button')].forEach(button=>button.disabled=true)};box.appendChild(b)})}
function renderGenes(){const box=document.getElementById('gene-list');box.innerHTML='';genes.forEach(g=>{const row=document.createElement('div');row.className='gene-row';row.innerHTML=`<div><strong>${g.name}</strong><small>${g.desc}</small></div>`;const b=document.createElement('button');b.type='button';b.className='sesh__btn small gene-toggle';b.textContent=g.mutated?'Mutated':'Normal';b.setAttribute('aria-pressed',String(g.mutated));b.onclick=()=>{g.mutated=!g.mutated;b.textContent=g.mutated?'Mutated':'Normal';b.setAttribute('aria-pressed',String(g.mutated));updateStats();draw()};row.appendChild(b);box.appendChild(row)})}
function updateStats(){const count=mutationCount();document.getElementById('cycle-hits').textContent=count;document.getElementById('cycle-mutation').textContent=Math.round(count/genes.length*100)+'%';document.getElementById('cycle-speed').textContent=cycleSpeed().toFixed(1)+'x'}
function draw(){angle+=.008*cycleSpeed();const w=canvas.width,h=canvas.height,cx=ctx;cx.clearRect(0,0,w,h);const mist=getComputedStyle(document.documentElement).getPropertyValue('--mist')||'#eef3f2';cx.fillStyle=mist;cx.fillRect(0,0,w,h);const ox=w/2,oy=h/2+8,outer=150,inner=62;const colors=['#A8C5BE','#6F9CAF','#A8C5BE','#647985'];const labels=['G1','S','G2','M'];for(let i=0;i<4;i++){const a0=-Math.PI/2+i*Math.PI/2+angle,a1=a0+Math.PI/2-.05;cx.beginPath();cx.moveTo(ox,oy);cx.arc(ox,oy,outer,a0,a1);cx.closePath();cx.fillStyle=i===current?colors[i]:colors[i]+'99';cx.fill();cx.beginPath();cx.moveTo(ox,oy);cx.arc(ox,oy,inner,a0,a1);cx.closePath();cx.fillStyle=mist;cx.fill();const labelAngle=a0+Math.PI/4,labelRadius=(outer+inner)/2;cx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink')||'#123047';cx.textAlign='center';cx.textBaseline='middle';cx.font='700 14px sans-serif';cx.fillText(labels[i],ox+Math.cos(labelAngle)*labelRadius,oy+Math.sin(labelAngle)*labelRadius)}cx.beginPath();cx.arc(ox,oy,inner,0,Math.PI*2);cx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--surface')||'#fff';cx.fill();cx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink')||'#123047';cx.textAlign='center';cx.textBaseline='middle';cx.font='600 22px sans-serif';cx.fillText(phases[current].name.replace(' Phase',''),ox,oy);cx.font='11px sans-serif';cx.fillText('Cell cycle',ox,oy+22);cx.beginPath();cx.moveTo(ox,oy-outer-12);cx.lineTo(ox-7,oy-outer+1);cx.lineTo(ox+7,oy-outer+1);cx.closePath();cx.fillStyle='#D8A15D';cx.fill();requestAnimationFrame(draw)}
renderPhases();renderGenes();renderGate();updateStats();draw();
</script>
