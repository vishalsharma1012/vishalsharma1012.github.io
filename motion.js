const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const button = document.querySelector('button');
const stars = Array.from({length: 550}, () => ({
  x: Math.random(), y: Math.random(), size: Math.random() ** 4 * 1.15 + .3
}));
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let time = 0, frame;
function draw() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#a6ddff';
  for (const {x,y,size} of stars) {
    ctx.globalAlpha = .34 + .29 * Math.sin(time + x*130);
    ctx.beginPath();
    ctx.arc(x*canvas.width, (y*canvas.height-time*size+canvas.height)%canvas.height, size, 0, Math.PI*2);
    ctx.fill();
  }
}
function animate() {
  time += .012;
  draw();
  frame = requestAnimationFrame(animate);
}
function update() {
  document.body.classList.toggle('still', paused);
  button.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion');
  cancelAnimationFrame(frame);
  if (!paused) animate();
}
new ResizeObserver(() => {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  draw();
}).observe(canvas);
button.onclick = () => { paused = !paused; update(); };
update();
