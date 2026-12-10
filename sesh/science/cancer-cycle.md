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
<section class="ocs__section ocs__container">
  <div class="cycle-lab">
    <div class="ocs__frame">
      <h2>Cell cycle</h2>
      <canvas id="cycle-canvas" class="cycle-canvas" width="680" height="420" aria-label="Animated cell cycle diagram"></canvas>
      <p class="cycle-key">Mutated genes damage the phases they regulate: red segments show damage in the cycle.</p>
      <div class="lab-status">
        <div><strong id="cycle-hits">0</strong>Mutated genes</div>
        <div><strong id="cycle-mutation">0%</strong>Mutation load</div>
      </div>
    </div>
    <div class="cycle-panel">
      <div class="ocs__frame">
        <h2 id="phase-title">G1 Phase</h2>
        <p id="phase-info">The cell grows and decides whether to commit to division.</p>
        <div class="phase-grid" id="phase-buttons"></div>
      </div>
      <div class="ocs__frame">
        <h2>Gene control</h2>
        <div id="gene-list"></div>
      </div>
      <div class="ocs__frame">
        <h2>Checkpoint quiz</h2>
        <p id="gate-question"></p>
        <div class="gate-options" id="gate-options"></div>
        <p id="gate-feedback" class="ocs__status" role="status" aria-live="polite"></p>
        <p>Score: <strong id="cycle-score">0</strong></p>
      </div>
    </div>
  </div>
  <div class="ocs__links">
    <a class="ocs__btn accent" href="{{ '/sesh/science/body-map' | relative_url }}">← Back: Body map</a>
    <a class="ocs__btn accent" href="{{ '/sesh/science/cell-game' | relative_url }}">Next: Cell game →</a>

  </div>
</section>
<script>
const phases=[
 {id:'g1',name:'G1 Phase',info:'The cell grows and decides whether to commit to division.',questions:[
  {q:'What allows a cell to pass the G1/S checkpoint?',options:['p53 always stops cell growth','Cyclin D/CDK4/6 phosphorylates Rb, freeing E2F','DNA replication starts during G1'],answer:1},
  {q:'What is one important role of the Rb protein?',options:['It separates chromosomes during mitosis','It copies DNA during replication','It helps prevent an early move into S phase'],answer:2},
  {q:'What does the G1/S checkpoint help confirm?',options:['The spindle is attached to every chromosome','The cell is ready to copy DNA','Cytokinesis is complete'],answer:1}
 ]},
 {id:'s',name:'S Phase',info:'The cell copies its DNA and creates two copies of each chromosome.',questions:[
  {q:'What problem can a carcinogen create during DNA replication?',options:['Instant cell division','Perfect DNA repair','A mutation in the DNA sequence'],answer:2},
  {q:'What is the main outcome of S phase?',options:['The cytoplasm divides','Each chromosome is copied','The spindle checkpoint is completed'],answer:1},
  {q:'What does DNA polymerase do while DNA is copied?',options:['Pulls sister chromatids apart','Breaks down the cell membrane','Adds complementary nucleotides to a new DNA strand'],answer:2}
 ]},
 {id:'g2',name:'G2 Phase',info:'The cell verifies replicated DNA before mitosis.',questions:[
  {q:'When DNA damage activates p53, what may happen?',options:['The spindle separates immediately','The cycle may pause so the damage can be repaired','The cell ignores the damage'],answer:1},
  {q:'What does the cell check during G2?',options:['That nutrients have entered the nucleus','That the cytoplasm has divided','That DNA replication is complete and damage is addressed'],answer:2},
  {q:'If DNA damage cannot be repaired, what can p53 help trigger?',options:['Faster DNA replication','Cell-cycle arrest or programmed cell death','Chromosome attachment to the spindle'],answer:1}
 ]},
 {id:'m',name:'M Phase',info:'The duplicated chromosomes separate and two cells form.',questions:[
  {q:'What does the spindle checkpoint verify?',options:['DNA has not been copied','The cell has no organelles','Each chromosome is properly attached to the spindle'],answer:2},
  {q:'When do sister chromatids separate?',options:['During G1','During anaphase','Before DNA is copied in S phase'],answer:1},
  {q:'What happens during cytokinesis?',options:['The cell copies its DNA','The cell checks for DNA damage','The cell divides its cytoplasm to form two daughter cells'],answer:2}
 ]}
];
const quizQuestions=phases.flatMap(phase=>phase.questions.map(question=>({...question,phase:phase.name})));
const QUIZ_PROGRESS_KEY='sesh-cancer-cycle-quiz-v1';
let current=0,angle=0,quizIndex=0,score=0,progressStorageAvailable=true;
function loadQuizProgress(){
 try{
  const saved=JSON.parse(localStorage.getItem(QUIZ_PROGRESS_KEY)||'null');
  if(!saved||typeof saved!=='object')return;
  quizIndex=Number.isInteger(saved.questionIndex)&&saved.questionIndex>=0&&saved.questionIndex<=quizQuestions.length?saved.questionIndex:0;
  score=Number.isInteger(saved.score)&&saved.score>=0&&saved.score<=quizIndex*100?saved.score:0;
 }catch(error){progressStorageAvailable=false}
}
function saveQuizProgress(){
 try{
  localStorage.setItem(QUIZ_PROGRESS_KEY,JSON.stringify({questionIndex:quizIndex,score}));
  return true;
 }catch(error){progressStorageAvailable=false;return false}
}
loadQuizProgress();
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
 phases.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='ocs__btn small'+(i===current?'accent':'');b.textContent=p.name.replace(' Phase','');b.onclick=()=>selectPhase(i);box.appendChild(b)});
}
function selectPhase(i){current=i;const p=phases[i];document.getElementById('phase-title').textContent=p.name;document.getElementById('phase-info').textContent=p.info;renderPhases();}
function renderGate(){
 const box=document.getElementById('gate-options'),feedback=document.getElementById('gate-feedback'),question=document.getElementById('gate-question');
 box.innerHTML='';
 feedback.textContent=progressStorageAvailable?'':'Progress could not be loaded or saved in this browser.';
 document.getElementById('cycle-score').textContent=score;
 if(quizIndex>=quizQuestions.length){
  question.textContent='You have answered all checkpoint questions.';
  feedback.textContent=`Quiz complete. Final score: ${score} out of ${quizQuestions.length*100}.`+(progressStorageAvailable?'':' Progress could not be saved in this browser.');
  const restart=document.createElement('button');restart.type='button';restart.className='ocs__btn accent';restart.textContent='Start quiz over';
  restart.onclick=()=>{quizIndex=0;score=0;saveQuizProgress();renderGate()};
  box.appendChild(restart);return;
 }
 const item=quizQuestions[quizIndex];
 question.textContent=`Question ${quizIndex+1} of ${quizQuestions.length} · ${item.phase}: ${item.q}`;
 item.options.forEach((option,i)=>{
  const button=document.createElement('button');button.type='button';button.className='ocs__btn';button.textContent=option;
  button.onclick=()=>{
   const correct=i===item.answer;
   if(correct)score+=100;
   quizIndex++;
   const saved=saveQuizProgress();
   feedback.textContent=(correct?'Correct. The checkpoint is working.':'Not quite. Review what this checkpoint monitors.')+(saved?'':' Progress could not be saved in this browser.');
   document.getElementById('cycle-score').textContent=score;
   [...box.querySelectorAll('button')].forEach(answer=>answer.disabled=true);
   window.setTimeout(renderGate,900);
  };
  box.appendChild(button);
 });
}
function renderGenes(){const box=document.getElementById('gene-list');box.innerHTML='';genes.forEach(g=>{const row=document.createElement('div');row.className='gene-row';row.innerHTML=`<div><strong>${g.name}</strong><small>${g.desc}</small></div>`;const b=document.createElement('button');b.type='button';b.className='ocs__btn small gene-toggle';b.textContent=g.mutated?'Mutated':'Normal';b.setAttribute('aria-pressed',String(g.mutated));b.onclick=()=>{g.mutated=!g.mutated;b.textContent=g.mutated?'Mutated':'Normal';b.setAttribute('aria-pressed',String(g.mutated));updateStats();draw()};row.appendChild(b);box.appendChild(row)})}
function updateStats(){const count=mutationCount();document.getElementById('cycle-hits').textContent=count;document.getElementById('cycle-mutation').textContent=Math.round(count/genes.length*100)+'%'}
function draw(){angle+=.008*cycleSpeed();const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const mist=getComputedStyle(document.documentElement).getPropertyValue('--mist')||'#eef3f2';ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);const ox=w/2,oy=h/2+8,outer=150,inner=62,colors=['#A8C5BE','#6F9CAF','#A8C5BE','#647985'];const ink=getComputedStyle(document.documentElement).getPropertyValue('--ink')||'#123047';const labels=['G1','S','G2','M'];phases.forEach((phase,i)=>{const start=-Math.PI/2+i*Math.PI/2+angle;const vulnerable=phaseDamage[phase.id];const damaged=vulnerable.filter(name=>genes.some(g=>g.name===name&&g.mutated));const severity=damaged.length/vulnerable.length;const gap=.055+severity*.14;const end=start+Math.PI/2-gap;const radius=outer-severity*9;ctx.beginPath();ctx.moveTo(ox+Math.cos(start)*radius,oy+Math.sin(start)*radius);ctx.arc(ox,oy,radius,start,end);ctx.lineTo(ox+Math.cos(end)*inner,oy+Math.sin(end)*inner);ctx.arc(ox,oy,inner,end,start,true);ctx.closePath();ctx.fillStyle=severity?'#C9685D':(i===current?colors[i]:colors[i]+'99');ctx.fill();const labelAngle=start+Math.PI/4-gap/2,labelRadius=(radius+inner)/2;ctx.fillStyle=severity?'#fff':ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 14px sans-serif';ctx.fillText(labels[i],ox+Math.cos(labelAngle)*labelRadius,oy+Math.sin(labelAngle)*labelRadius)});ctx.beginPath();ctx.arc(ox,oy,inner-1,0,Math.PI*2);ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--surface')||'#fff';ctx.fill();ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 22px sans-serif';ctx.fillText(phases[current].name.replace(' Phase',''),ox,oy);ctx.font='11px sans-serif';ctx.fillText('Cell cycle',ox,oy+22);ctx.beginPath();ctx.moveTo(ox,oy-outer-12);ctx.lineTo(ox-7,oy-outer+1);ctx.lineTo(ox+7,oy-outer+1);ctx.closePath();ctx.fillStyle='#D8A15D';ctx.fill();requestAnimationFrame(draw)}
renderPhases();renderGenes();renderGate();updateStats();draw();
</script>
