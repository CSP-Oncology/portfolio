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
.cycle-lab{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(320px,1.1fr);gap:18px}.cycle-canvas{width:100%;height:auto;display:block;background:var(--mist);border:1px solid var(--line)}.cycle-key{margin:8px 0 0;color:var(--muted);font-size:.9rem}.cycle-panel{display:grid;gap:12px}.gene-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid var(--line);background:var(--surface)}.gene-row strong{display:block}.gene-row small{color:var(--muted)}.gene-toggle{min-width:72px}.phase-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.phase-grid button{min-width:0}.lab-status{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.lab-status div{border:1px solid var(--line);padding:8px;text-align:center}.lab-status strong{display:block;font-size:1.2rem}@media(max-width:760px){.cycle-lab{grid-template-columns:1fr}.phase-grid{grid-template-columns:repeat(2,1fr)}}
</style>
<section class="section wrap">
  <div class="cycle-lab">
    <div class="card">
      <h2>Cell cycle</h2>
      <canvas id="cycle-canvas" class="cycle-canvas" width="680" height="420" aria-label="Animated cell cycle diagram"></canvas>
      <p class="cycle-key">Mutated genes damage the phases they regulate: red segments show breaks in the cycle.</p>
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
const phaseDamage={g1:['Rb','RAS'],s:['BRCA1'],g2:['p53','BRCA1'],m:['p53']};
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
function draw(){angle+=.008*cycleSpeed();const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const mist=getComputedStyle(document.documentElement).getPropertyValue('--mist')||'#eef3f2';ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);const ox=w/2,oy=h/2+8,outer=150,inner=62,colors=['#A8C5BE','#6F9CAF','#A8C5BE','#647985'];const ink=getComputedStyle(document.documentElement).getPropertyValue('--ink')||'#123047';const labels=['G1','S','G2','M'];phases.forEach((phase,i)=>{const start=-Math.PI/2+i*Math.PI/2+angle;const vulnerable=phaseDamage[phase.id];const damaged=vulnerable.filter(name=>genes.some(g=>g.name===name&&g.mutated));const severity=damaged.length/vulnerable.length;const gap=.055+severity*.14;const end=start+Math.PI/2-gap;const radius=outer-severity*9;ctx.beginPath();ctx.moveTo(ox+Math.cos(start)*radius,oy+Math.sin(start)*radius);ctx.arc(ox,oy,radius,start,end);ctx.lineTo(ox+Math.cos(end)*inner,oy+Math.sin(end)*inner);ctx.arc(ox,oy,inner,end,start,true);ctx.closePath();ctx.fillStyle=severity?'#C9685D':(i===current?colors[i]:colors[i]+'99');ctx.fill();if(severity){ctx.strokeStyle='#7F302D';ctx.lineWidth=2+severity;for(let crack=0;crack<damaged.length;crack++){const crackAngle=start+(end-start)*(.38+crack*.24);const mid=(radius+inner)/2;ctx.beginPath();ctx.moveTo(ox+Math.cos(crackAngle)*radius,oy+Math.sin(crackAngle)*radius);ctx.lineTo(ox+Math.cos(crackAngle+.045)*mid,oy+Math.sin(crackAngle+.045)*mid);ctx.lineTo(ox+Math.cos(crackAngle-.035)*(inner+8),oy+Math.sin(crackAngle-.035)*(inner+8));ctx.stroke();ctx.beginPath();ctx.moveTo(ox+Math.cos(crackAngle+.045)*mid,oy+Math.sin(crackAngle+.045)*mid);ctx.lineTo(ox+Math.cos(crackAngle+.1)*(mid-10),oy+Math.sin(crackAngle+.1)*(mid-10));ctx.stroke()}}const labelAngle=start+Math.PI/4-gap/2,labelRadius=(radius+inner)/2;ctx.fillStyle=severity?'#fff':ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 14px sans-serif';ctx.fillText(labels[i],ox+Math.cos(labelAngle)*labelRadius,oy+Math.sin(labelAngle)*labelRadius)});ctx.beginPath();ctx.arc(ox,oy,inner-1,0,Math.PI*2);ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--surface')||'#fff';ctx.fill();ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 22px sans-serif';ctx.fillText(phases[current].name.replace(' Phase',''),ox,oy);ctx.font='11px sans-serif';ctx.fillText('Cell cycle',ox,oy+22);ctx.beginPath();ctx.moveTo(ox,oy-outer-12);ctx.lineTo(ox-7,oy-outer+1);ctx.lineTo(ox+7,oy-outer+1);ctx.closePath();ctx.fillStyle='#D8A15D';ctx.fill();requestAnimationFrame(draw)}
renderPhases();renderGenes();renderGate();updateStats();draw();
</script>
