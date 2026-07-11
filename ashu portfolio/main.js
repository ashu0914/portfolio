/* ============================================================
   NAV ACTIVE STATE + MOBILE TOGGLE
   ============================================================ */
(function(){
  const page = document.body.dataset.page;
  document.querySelectorAll('.nav-links a[data-page]').forEach(a=>{
    if(a.dataset.page === page) a.classList.add('active');
  });
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if(toggle){
    toggle.addEventListener('click', ()=>{
      toggle.classList.toggle('open');
      links.classList.toggle('open');
    });
  }
})();

/* ============================================================
   CUSTOM CURSOR
   ============================================================ */
const dot = document.querySelector('.cursor-dot');
const ring = document.querySelector('.cursor-ring');
let mx=innerWidth/2,my=innerHeight/2, rx=mx, ry=my;
window.addEventListener('mousemove', e=>{
  mx=e.clientX; my=e.clientY;
  if(dot){ dot.style.left=mx+'px'; dot.style.top=my+'px'; }
});
function animRing(){
  rx += (mx-rx)*0.16; ry += (my-ry)*0.16;
  if(ring){ ring.style.left=rx+'px'; ring.style.top=ry+'px'; }
  requestAnimationFrame(animRing);
}
animRing();
document.addEventListener('mouseover', e=>{
  if(!ring) return;
  if(e.target.closest('button, a, .proj-card, .contact-card, .skill-item')) ring.classList.add('active');
});
document.addEventListener('mouseout', e=>{
  if(!ring) return;
  if(e.target.closest('button, a, .proj-card, .contact-card, .skill-item')) ring.classList.remove('active');
});

/* ============================================================
   MAGNETIC BUTTONS
   ============================================================ */
function attachMagnetic(){
  document.querySelectorAll('.magnetic').forEach(el=>{
    el.addEventListener('mousemove', e=>{
      const r = el.getBoundingClientRect();
      const relX = e.clientX - r.left - r.width/2;
      const relY = e.clientY - r.top - r.height/2;
      el.style.transform = `translate(${relX*0.28}px, ${relY*0.5}px)`;
    });
    el.addEventListener('mouseleave', ()=>{ el.style.transform = 'translate(0,0)'; });
  });
}
attachMagnetic();

/* ============================================================
   PROJECT CARD 3D TILT (called from projects.js after cards build)
   ============================================================ */
function attachTilt(){
  document.querySelectorAll('.proj-visual').forEach(el=>{
    el.addEventListener('mousemove', e=>{
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left)/r.width - 0.5;
      const py = (e.clientY - r.top)/r.height - 0.5;
      el.style.transform = `rotateY(${px*14}deg) rotateX(${-py*14}deg) scale(1.02)`;
    });
    el.addEventListener('mouseleave', ()=> el.style.transform = 'rotateY(0) rotateX(0) scale(1)');
  });
}

/* ============================================================
   SCROLL REVEALS — IntersectionObserver
   ============================================================ */
function initReveals(root=document){
  const items = root.querySelectorAll('.reveal:not(.observed)');
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, {threshold:0.15, rootMargin:'0px 0px -8% 0px'});
  items.forEach((el,i)=>{
    el.classList.add('observed');
    el.style.transitionDelay = Math.min(i*0.035,.3)+'s';
    io.observe(el);
    // safety net: force-reveal after 2.5s no matter what, so content can never get stuck invisible
    setTimeout(()=> el.classList.add('in-view'), 2500);
  });
}

function animateSkillBars(root=document){
  const bars = root.querySelectorAll('.skill-item .bar span[data-target]');
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.style.width = entry.target.dataset.target;
        io.unobserve(entry.target);
      }
    });
  }, {threshold:0.4});
  bars.forEach(b=> io.observe(b));
}

/* ============================================================
   HERO HEADLINE REVEAL (word-by-word)
   ============================================================ */
function animateHeroHeadline(){
  const spans = document.querySelectorAll('.hero-headline .line span');
  spans.forEach((s,i)=>{
    s.style.transform = 'translateY(130%)';
    s.style.transition = 'transform 1s cubic-bezier(.16,1,.3,1)';
    setTimeout(()=>{ s.style.transform = 'translateY(0)'; }, 250 + i*120);
  });
}

/* ============================================================
   PAGE TRANSITION — fade overlay before real navigation
   ============================================================ */
(function(){
  const overlay = document.getElementById('transition-overlay');
  if(!overlay) return;
  document.querySelectorAll('a[data-internal]').forEach(link=>{
    link.addEventListener('click', function(e){
      const href = this.getAttribute('href');
      if(!href || this.target === '_blank') return;
      e.preventDefault();
      overlay.classList.add('leaving');
      setTimeout(()=>{ window.location.href = href; }, 560);
    });
  });
})();

/* ============================================================
   THREE.JS BACKGROUND — particle field + rotating "core"
   ============================================================ */
let scene, camera, renderer, particles, core, coreGlow;
const CORE_POSITIONS = {
  home:[2.9,0,-4], about:[-3.1,0.7,-5], projects:[3.2,-0.7,-6], skills:[0,0.5,-5.6], contact:[-2.6,0,-4.2]
};

function initThree(){
  const canvas = document.getElementById('bg-canvas');
  if(!canvas || typeof THREE === 'undefined') return;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, 0.1, 100);
  camera.position.z = 9;

  renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));

  const pCount = 900;
  const pGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(pCount*3);
  for(let i=0;i<pCount;i++){
    positions[i*3] = (Math.random()-0.5)*40;
    positions[i*3+1] = (Math.random()-0.5)*40;
    positions[i*3+2] = (Math.random()-0.5)*40;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions,3));
  const pMat = new THREE.PointsMaterial({color:0xa8adb7, size:0.035, transparent:true, opacity:0.55});
  particles = new THREE.Points(pGeo,pMat);
  scene.add(particles);

  /* ---------- THE CORE — layered, complex, draggable signature object ---------- */
  core = new THREE.Group();
  const startPos = CORE_POSITIONS[document.body.dataset.page] || [2.4,0,-2];
  core.position.set(...startPos);
  scene.add(core);

  // outer shell — large icosahedron wireframe, crimson
  const outerGeo = new THREE.IcosahedronGeometry(2.5, 1);
  const outerMat = new THREE.MeshBasicMaterial({color:0xe11d3c, wireframe:true, transparent:true, opacity:0.5});
  const coreOuter = new THREE.Mesh(outerGeo, outerMat);
  core.add(coreOuter);

  // mid shell — counter-rotating octahedron, steel blue
  const midGeo = new THREE.OctahedronGeometry(1.85, 2);
  const midMat = new THREE.MeshBasicMaterial({color:0x3b6bf5, wireframe:true, transparent:true, opacity:0.38});
  const coreMid = new THREE.Mesh(midGeo, midMat);
  core.add(coreMid);

  // inner shell — fast, fine detail icosahedron, silver
  const innerGeo = new THREE.IcosahedronGeometry(1.05, 3);
  const innerMat = new THREE.MeshBasicMaterial({color:0xf4f5f7, wireframe:true, transparent:true, opacity:0.45});
  const coreInner = new THREE.Mesh(innerGeo, innerMat);
  core.add(coreInner);

  // breathing glow core — additive blended sphere at center
  const glowGeo = new THREE.SphereGeometry(0.62, 24, 24);
  const glowMat = new THREE.MeshBasicMaterial({color:0xe11d3c, transparent:true, opacity:0.22, blending:THREE.AdditiveBlending, depthWrite:false});
  coreGlow = new THREE.Mesh(glowGeo, glowMat);
  core.add(coreGlow);

  // orbital rings — armillary-sphere style, each on a different axis
  const ringDefs = [
    {r:3.0, color:0xe11d3c, opacity:0.3, rot:[Math.PI/2.3, 0, 0]},
    {r:3.35, color:0x3b6bf5, opacity:0.24, rot:[0, Math.PI/2.6, Math.PI/6]},
    {r:3.7, color:0xf4f5f7, opacity:0.16, rot:[Math.PI/5, Math.PI/3, 0]},
  ];
  const coreRings = ringDefs.map(def=>{
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(def.r, 0.006, 8, 140),
      new THREE.MeshBasicMaterial({color:def.color, transparent:true, opacity:def.opacity})
    );
    ring.rotation.set(...def.rot);
    core.add(ring);
    return ring;
  });

  // orbiting particle shell — fine points scattered on a sphere around the core
  const shellCount = 140;
  const shellGeo = new THREE.BufferGeometry();
  const shellPos = new Float32Array(shellCount*3);
  const shellColor = new Float32Array(shellCount*3);
  const cCrimson = new THREE.Color(0xe11d3c), cSilver = new THREE.Color(0xf4f5f7);
  for(let i=0;i<shellCount;i++){
    const phi = Math.acos(2*Math.random()-1);
    const theta = Math.random()*Math.PI*2;
    const r = 4.2 + (Math.random()-0.5)*0.3;
    shellPos[i*3] = r*Math.sin(phi)*Math.cos(theta);
    shellPos[i*3+1] = r*Math.sin(phi)*Math.sin(theta);
    shellPos[i*3+2] = r*Math.cos(phi);
    const c = Math.random()>0.82 ? cCrimson : cSilver;
    shellColor[i*3]=c.r; shellColor[i*3+1]=c.g; shellColor[i*3+2]=c.b;
  }
  shellGeo.setAttribute('position', new THREE.BufferAttribute(shellPos,3));
  shellGeo.setAttribute('color', new THREE.BufferAttribute(shellColor,3));
  const shellMat = new THREE.PointsMaterial({size:0.05, vertexColors:true, transparent:true, opacity:0.75, blending:THREE.AdditiveBlending, depthWrite:false});
  const coreShell = new THREE.Points(shellGeo, shellMat);
  core.add(coreShell);

  // stash refs for the animation loop
  core.userData = {coreOuter, coreMid, coreInner, coreRings, coreShell, baseScale:1};

  animateThree();
}

let mouseX=0, mouseY=0;
window.addEventListener('mousemove', e=>{
  mouseX = (e.clientX/innerWidth - 0.5);
  mouseY = (e.clientY/innerHeight - 0.5);
});

/* ---------- DRAG-TO-ROTATE THE CORE (mouse + touch, with momentum) ---------- */
let dragging=false, lastPX=0, lastPY=0, dragVX=0, dragVY=0, userYaw=0, userPitch=0;
function dragStart(x,y){ dragging=true; lastPX=x; lastPY=y; dragVX=0; dragVY=0; }
function dragMove(x,y){
  if(!dragging) return;
  const dx = x-lastPX, dy = y-lastPY;
  lastPX=x; lastPY=y;
  dragVX = dx*0.005; dragVY = dy*0.005;
  userYaw += dragVX;
  userPitch = Math.max(-0.9, Math.min(0.9, userPitch + dragVY));
}
function dragEnd(){ dragging=false; }
window.addEventListener('mousedown', e=> dragStart(e.clientX, e.clientY));
window.addEventListener('mousemove', e=> dragMove(e.clientX, e.clientY));
window.addEventListener('mouseup', dragEnd);
window.addEventListener('touchstart', e=>{ const t=e.touches[0]; dragStart(t.clientX,t.clientY); }, {passive:true});
window.addEventListener('touchmove', e=>{ const t=e.touches[0]; dragMove(t.clientX,t.clientY); }, {passive:true});
window.addEventListener('touchend', dragEnd);

let clock = 0;
function animateThree(){
  requestAnimationFrame(animateThree);
  if(!renderer) return;
  clock += 0.016;

  particles.rotation.y += 0.0006;
  particles.rotation.x += 0.0002;

  if(core){
    // momentum decay when not actively dragging
    if(!dragging){
      userYaw += dragVX;
      userPitch = Math.max(-0.9, Math.min(0.9, userPitch + dragVY));
      dragVX *= 0.94; dragVY *= 0.94;
    }
    const ud = core.userData;
    core.rotation.y = clock*0.09 + userYaw;
    core.rotation.x = Math.sin(clock*0.15)*0.08 + userPitch;
    if(ud){
      ud.coreOuter.rotation.y += 0.0032;
      ud.coreOuter.rotation.x += 0.0014;
      ud.coreMid.rotation.y -= 0.0046;
      ud.coreMid.rotation.z += 0.0018;
      ud.coreInner.rotation.y += 0.007;
      ud.coreInner.rotation.x -= 0.004;
      ud.coreRings[0].rotation.z += 0.0022;
      ud.coreRings[1].rotation.z -= 0.0016;
      ud.coreRings[2].rotation.y += 0.0012;
      ud.coreShell.rotation.y -= 0.0009;
      const breathe = 1 + Math.sin(clock*1.1)*0.08;
      coreGlow.scale.setScalar(breathe);
      coreGlow.material.opacity = 0.18 + Math.sin(clock*1.1)*0.08;
    }
  }

  camera.position.x += (mouseX*1.2 - camera.position.x)*0.03;
  camera.position.y += (-mouseY*1.2 - camera.position.y)*0.03;
  camera.lookAt(0,0,0);
  renderer.render(scene,camera);
}

window.addEventListener('resize', ()=>{
  if(!renderer) return;
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ============================================================
   PRELOADER
   ============================================================ */
function runPreloader(onDone){
  const pre = document.getElementById('preloader');
  if(!pre){ onDone(); return; }
  const countEl = pre.querySelector('.pre-count');
  const barEl = pre.querySelector('.pre-bar span');
  let n = 0;
  const start = performance.now();
  const duration = 1300;
  function tick(t){
    const p = Math.min((t-start)/duration, 1);
    n = Math.round(p*100);
    countEl.textContent = String(n).padStart(2,'0');
    barEl.style.width = n+'%';
    if(p<1){ requestAnimationFrame(tick); }
    else{
      setTimeout(()=>{
        pre.style.transition = 'opacity .7s ease';
        pre.style.opacity = '0';
        setTimeout(()=>{ pre.style.display='none'; onDone(); }, 700);
      }, 150);
    }
  }
  requestAnimationFrame(tick);
}

/* ============================================================
   INIT
   ============================================================ */
window.addEventListener('DOMContentLoaded', ()=>{
  initReveals();
  animateSkillBars();
  runPreloader(()=>{
    initThree();
    animateHeroHeadline();
  });
  // fade the transition overlay out on the page that just loaded
  const overlay = document.getElementById('transition-overlay');
  if(overlay){
    overlay.style.transform = 'translateY(0%)';
    requestAnimationFrame(()=>{
      overlay.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)';
      overlay.style.transform = 'translateY(-100%)';
    });
  }
});

// safety fallback
setTimeout(()=>{
  const pre = document.getElementById('preloader');
  if(pre && pre.style.display!=='none'){ pre.style.display='none'; if(!renderer) initThree(); }
}, 4500);