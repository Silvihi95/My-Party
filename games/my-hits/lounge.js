(function(){
  const ball=document.getElementById('discoBall');
  const ctx=ball.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const heading=ball.parentElement;
  const menu=document.getElementById('apiSetup');
  const radius=76, step=Math.PI/18;
  // Project mirrored tiles onto the front hemisphere. The lights stay fixed as the tiles turn.
  function draw(angle){
    ctx.clearRect(0,0,160,160);
    ctx.save();
    ctx.translate(80,80);
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.clip();
    ctx.fillStyle='#101728';ctx.fillRect(-radius,-radius,152,152);
    for(let row=-9;row<9;row++){
      const top=row*step,bottom=top+step,lat=(top+bottom)/2;
      const count=Math.max(6,Math.round(36*Math.cos(lat)));
      const span=2*Math.PI/count;
      for(let col=0;col<count;col++){
        const lon=col*span+angle,mid=lon+span/2;
        const z=Math.cos(mid)*Math.cos(lat);
        if(z<=0)continue;
        const x=Math.sin(mid)*Math.cos(lat),y=Math.sin(lat);
        const light=Math.max(0,1-Math.hypot(x+.38,y+.41)*1.6);
        const shade=.32+.52*z+.44*light;
        const gold=Math.max(0,1-Math.hypot(x-.57,y+.24)*2.8);
        const wine=Math.max(0,1-Math.hypot(x+.46,y-.43)*2.3);
        const flash=(Math.sin(col*7.1+row*13.8)+1)*.075;
        const tone=Math.min(1,shade+flash);
        const rgb=[174*tone+68*gold+23*wine,193*tone+35*gold-90*wine,215*tone-13*gold-62*wine];
        ctx.fillStyle='rgb('+rgb.map(Math.round).join(',')+')';
        ctx.beginPath();
        for(const [a,b] of [[top,lon],[top,lon+span],[bottom,lon+span],[bottom,lon]]){
          ctx.lineTo(radius*Math.cos(a)*Math.sin(b),radius*Math.sin(a));
        }
        ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(16,23,40,.47)';ctx.lineWidth=1;ctx.stroke();
      }
    }
    ctx.restore();
  }
  let visible=false,frame=0,last=0;
  function tick(time){
    if(time-last>65){draw(time*.00016);last=time;}
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    const show=!menu.classList.contains('hidden-section');
    heading.classList.toggle('lounge-menu',show);
    if(show&&visible&&!reduced.matches&&!document.hidden)frame=requestAnimationFrame(tick);
    else if(show)draw(.23);
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(heading);
  new MutationObserver(update).observe(menu,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',update);
  update();
})();
