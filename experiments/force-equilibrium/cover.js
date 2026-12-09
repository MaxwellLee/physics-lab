// The left apparatus and its force triangle share the rod angle in every frame.
(() => {
  const svg=document.getElementById('force-cover');
  if(!svg)return;
  const part=name=>svg.querySelector('#cover-'+name);
  const rod=part('rod'), rope=part('rope'), grip=part('grip'), load=part('load');
  const rodForce=part('rod-force'), tension=part('tension'), rLabel=part('r'), tLabel=part('t');
  const pivot={x:175,y:202}, pulley={x:175,y:52}, rodLength=120, ropeLength=258, handY=125;
  const top={x:372,y:55}, bottom={x:372,y:183};
  const period=6000, min=18, max=57;
  const point=degrees=>{
    const angle=degrees*Math.PI/180;
    return {x:pivot.x+rodLength*Math.cos(angle),y:pivot.y-rodLength*Math.sin(angle)};
  };
  const start=point(min), end=point(max);
  part('arc').setAttribute('d',`M${start.x} ${start.y} A${rodLength} ${rodLength} 0 0 0 ${end.x} ${end.y}`);

  function draw(elapsed){
    const angle=(min+max)/2+(max-min)/2*Math.sin(2*Math.PI*elapsed/period);
    const ball=point(angle);
    const free=ropeLength-Math.hypot(ball.x-pulley.x,ball.y-pulley.y);
    const handX=pulley.x-Math.sqrt(free*free-(handY-pulley.y)**2);
    rod.setAttribute('transform',`translate(${pivot.x} ${pivot.y}) rotate(${-angle})`);
    rope.setAttribute('d',`M${handX} ${handY} L${pulley.x} ${pulley.y} ${ball.x} ${ball.y}`);
    grip.setAttribute('transform',`translate(${handX} ${handY})`);
    load.setAttribute('transform',`translate(${ball.x} ${ball.y})`);
    // AO corresponds to weight, OB to the rod force, BA to tension.
    const scale=(bottom.y-top.y)/(pivot.y-pulley.y);
    const x=bottom.x+(ball.x-pivot.x)*scale, y=bottom.y+(ball.y-pivot.y)*scale;
    rodForce.setAttribute('d',`M${bottom.x} ${bottom.y} L${x} ${y}`);
    tension.setAttribute('d',`M${x} ${y} L${top.x} ${top.y}`);
    rLabel.setAttribute('x',(bottom.x+x)/2+7);
    rLabel.setAttribute('y',(bottom.y+y)/2+13);
    tLabel.setAttribute('x',(top.x+x)/2+6);
    tLabel.setAttribute('y',(top.y+y)/2-7);
  }

  let frame=0, last=null, elapsed=0, inView=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function tick(now){
    if(last!==null)elapsed=(elapsed+now-last)%period;
    last=now;
    draw(elapsed);
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    last=null;
    if(inView&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
  }
  draw(0);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();}).observe(svg);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
})();
