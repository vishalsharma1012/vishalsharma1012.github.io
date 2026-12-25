const $=selector=>document.querySelector(selector);
const motion=$('#motion'), stage=$('#stage'), globe=$('#globe');
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches;
function motionState(){
 motion.setAttribute('aria-pressed',paused);
 motion.textContent=paused?'Play motion':'Pause motion';
}
motionState();
motion.onclick=()=>{paused=!paused;motionState();if(paused) aim(true)};

const menu=$('#menu'),toggle=$('#toggle');
function openMenu(open){
 menu.classList.toggle('open',open);
 toggle.setAttribute('aria-expanded',open);
 toggle.textContent=open?'Close':'Menu';
}
toggle.onclick=()=>openMenu(!menu.classList.contains('open'));
menu.onclick=()=>openMenu(false);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.classList.contains('open')){openMenu(false);toggle.focus()}
});

const locations=[
 ['Bengaluru','Asia/Kolkata',12.97,77.59],
 ['Beijing','Asia/Shanghai',39.9,116.4],
 ['Warsaw','Europe/Warsaw',52.23,21.01],
 ['Mexico City','America/Mexico_City',19.43,-99.13],
 ['Raleigh','America/New_York',35.78,-78.64]
];
const countries=[...document.querySelectorAll('.countries button')];
let current=0,lon=77.59,lat=12.97,renderGlobe=()=>{};
function clock(){
 const now=new Date();
 const fmt=timeZone=>now.toLocaleTimeString('en-US',{timeZone,hour:'numeric',minute:'2-digit'});
 $('#local').textContent=fmt('America/New_York');
 $('#there').textContent=locations[current][0]+' '+fmt(locations[current][1])+' · Atlanta '+fmt('America/New_York');
}
function aim(immediate){
 const [, ,targetLat,targetLon]=locations[current];
 const dx=((targetLon-lon+540)%360+360)%360-180;
 const dy=targetLat-lat;
 const amount=immediate||Math.abs(dx)+Math.abs(dy)<.06?1:.085;
 lon+=dx*amount;lat+=dy*amount;
 if(amount===1){lon=targetLon;lat=targetLat}
 renderGlobe();
}
function visit(index){
 current=(index+locations.length)%locations.length;
 countries.forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
 $('#place').textContent=countries[current].textContent;
 clock();aim(paused);
}
countries.forEach((b,i)=>b.onclick=()=>visit(i));
$('#prev').onclick=()=>visit(current-1);
$('#next').onclick=()=>visit(current+1);
visit(0);setInterval(clock,15000);
let drag;
globe.onpointerdown=e=>{drag=e.clientX;globe.setPointerCapture(e.pointerId)};
globe.onpointercancel=()=>drag=undefined;
globe.onpointermove=e=>{
 if(drag!==undefined&&!paused){lon=locations[current][3]+(drag-e.clientX)*.45;renderGlobe()}
};
globe.onpointerup=e=>{
 if(drag===undefined)return;
 const dx=drag-e.clientX;
 drag=undefined;
 visit(current+(Math.abs(dx)<30?0:Math.sign(dx)));
};

const network=$('#network'),steps=[...document.querySelectorAll('.steps button')];
for(let j=0;j<380;j++){
 const x=j%20,y=Math.floor(j/20);
 const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
 dot.setAttribute('cx',14+24*x);
 dot.setAttribute('cy',48+y*13+32*Math.sin(x*.3+y*.15));
 dot.setAttribute('r',3.8);
 network.append(dot);
}
function growth(index){
 steps.forEach((b,i)=>{
  b.setAttribute('aria-pressed',i===index);
  $('#story').children[i].hidden=i!==index;
 });
 [...network.children].forEach((dot,i)=>{
  dot.style.transitionDelay=paused?'0s':(i%20)*.018+'s';
  dot.classList.toggle('on',i<[1,250,380][index]);
  dot.classList.toggle('solo',index===0&&i===0);
 });
 $('#scale').textContent=['One engineer in Bangalore','250+ engineers in Bangalore','380+ engineers across five countries'][index];
}
steps.forEach((b,i)=>b.onclick=()=>growth(i));growth(0);

function createScenes(){
const map=new THREE.TextureLoader().load(earthMap,()=>resize());
map.wrapS=THREE.RepeatWrapping;
const uniforms={base:{value:0},latitude:{value:0},aspect:{value:1},time:{value:0},pointer:{value:0},scroll:{value:0},tex:{value:map},phone:{value:0}};
function backdrop(fragment){
 return new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
 uniforms, vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}',
 fragmentShader:`varying vec2 v; uniform float latitude,base,aspect,time,pointer,scroll,phone; uniform sampler2D tex;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.35,289.1)))*4567.345);}
 void main(){`+fragment+'}'}));
}
const earth=backdrop(`
 float r=1.75+aspect*.5;
 vec2 uv=vec2((v.x-.5)*aspect,v.y+r-.435+.12*phone-scroll*.25);
 float altitude=length(uv)-r;
 float light=exp(-pow(abs(uv.x-.27)*2.6,2.));
 vec3 c=vec3(.017,.033,.065)+vec3(.02,.05,.085)*(1.-v.y);
 float d=abs(altitude);
 if(altitude<0.){
 vec3 p=vec3(uv/r,sqrt(max(0.,1.-dot(uv,uv)/(r*r))));
 float t=.51+.06*pointer;
 p.yz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.yz;
 vec2 st=vec2(atan(p.x,p.z)/6.283+.524+sin(time*.035)*.032+pointer*.03+scroll*.05,.5+asin(p.y)/3.14159);
 vec3 land=texture2D(tex,st).rgb;
 c=vec3(.01,.023,.045)+land.b*vec3(.29,.43,.63)+pow(land.r,1.65)*vec3(1.6,.87,.31);
 c*=smoothstep(-.04,.21,v.y);
 }else{
 float star=hash(floor(v*vec2(aspect,1.)*750.));
 c+=step(.998,star)*pow(star,420.)*.55;
 }
 c+=(vec3(.17,.42,.76)+light*vec3(.9,.45,.13))*exp(-d*40.)*.61;
 c+=vec3(.38,.68,.99)*exp(-d*415.);
 c+=vec3(.95,.63,.34)*light*exp(-d*12.)*.64;
 c+=vec3(1.,.88,.69)*exp(-length(vec2(uv.x-.27,d*3.))*18.);
 gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.016,1.);
`);
const planet=backdrop(`
 vec2 q=(v-.5)*2.32;
 float radius=length(q);
 float sun=.55+.45*dot(normalize(q+vec2(.0001)),normalize(vec2(.85,1.)));
 vec3 c=vec3(.024,.047,.086);
 if(radius<1.){
  vec3 p=vec3(q,sqrt(1.-radius*radius));
  p.yz=mat2(cos(latitude),-sin(latitude),sin(latitude),cos(latitude))*p.yz;
  vec2 uv=vec2(.5+atan(p.x,p.z)/6.283185+base,.5+asin(clamp(p.y,-1.,1.))/3.141593);
  vec3 ground=texture2D(tex,uv).rgb;
  c+=ground.b*vec3(.49,.72,.95)+pow(ground.r,1.5)*vec3(2.,1.32,.52);
  c+=vec3(.04,.13,.26)*sun*radius*radius;
  c*=1.-.6*pow(radius,8.);
 }else{
  float star=hash(floor(v*650.));
  c+=step(.998,star)*star*.26;
 }
 c+=vec3(.23,.46,.82)*exp(-abs(radius-1.)*31.)*sun;
 c+=vec3(.64,.77,.91)*exp(-abs(radius-1.)*210.)*sun;
 gl_FragColor=vec4(c,1.);
`);
const camera=new THREE.Camera();
function surface(container,mesh){
 const renderer=new THREE.WebGLRenderer({alpha:true});
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio));
 container.append(renderer.domElement);
 const scene=new THREE.Scene();
 scene.add(mesh);
 return {
  fit(){renderer.setSize(container.clientWidth,container.clientHeight,false)},
  draw(){renderer.render(scene,camera)}
 };
}
const hero=surface(stage,earth),world=surface(globe,planet);
renderGlobe=()=>{
 uniforms.base.value=lon/360;
 uniforms.latitude.value=lat*Math.PI/180;
 world.draw();
};
function resize(){
 hero.fit();world.fit();
 uniforms.aspect.value=stage.clientWidth/stage.clientHeight;
 uniforms.phone.value=stage.clientWidth<=860?1:0;
 hero.draw();renderGlobe();
}
resize();
new ResizeObserver(resize).observe(stage);
let pointer=0,last=0;
$('#top').addEventListener('pointermove',e=>pointer=e.clientX/stage.clientWidth*2-1);
function tick(t){
 requestAnimationFrame(tick);
 if(paused||document.hidden||t-last<32)return;
 const dt=Math.min(.06,(t-last)/1000);last=t;
 if(scrollY<stage.clientHeight){
  uniforms.time.value+=dt;
  uniforms.pointer.value+=(pointer-uniforms.pointer.value)*.07;
  uniforms.scroll.value+=(scrollY/stage.clientHeight-uniforms.scroll.value)*.14;
  hero.draw();
 }
 if(drag===undefined&&(lat!==locations[current][2]||lon!==locations[current][3]))aim(false);
}
requestAnimationFrame(tick);
}
try{createScenes()}catch(error){
 console.warn('Using still images',error);
 motion.hidden=true;
 stage.className='still';
 globe.style.backgroundImage='url('+earthMap+')';
 globe.classList.add('still');
 renderGlobe=()=>{globe.style.backgroundPosition=(50+lon/2.4)+'% '+(50-lat/1.8*3)+'%'};
 renderGlobe();
}
