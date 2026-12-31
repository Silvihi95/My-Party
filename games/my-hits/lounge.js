(function(){
  const ball=document.getElementById('discoBall');
  const ctx=ball.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const heading=ball.parentElement;
  const menu=document.getElementById('apiSetup');
  const game=document.getElementById('game');
  const player=document.getElementById('drawBtn');
  const hint=document.getElementById('playHint');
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
        const champagne=Math.max(0,1-Math.hypot(x+.32,y+.46)*2.4);
        const wine=Math.max(0,1-Math.hypot(x+.46,y-.43)*2.3);
        const flash=(Math.sin(col*7.1+row*13.8)+1)*.075;
        const tone=Math.min(1,shade+flash);
        const rgb=[174*tone+68*gold+23*wine+58*champagne,193*tone+35*gold-90*wine+7*champagne,215*tone-13*gold-62*wine-54*champagne];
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
  let visible=false,frame=0,last=0,angle=.23;
  draw(angle);
  function tick(time){
    if(time-last>=50){
      angle+=Math.min(time-last,100)*.00016;
      draw(angle);
      last=time;
    }
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    const inMenu=!menu.classList.contains('hidden-section');
    const inGame=!game.classList.contains('hidden-section');
    const table=document.getElementById('tableBoard');
    heading.classList.toggle('lounge-menu',inMenu);
    if(inGame&&table){
      const hub=table.querySelector('.hubCard');
      if(ball.parentElement!==hub.parentElement)hub.before(ball);
    }else if(inGame){
      if(ball.parentElement!==hint.parentElement)hint.before(ball);
    }else if(ball.parentElement!==heading)heading.prepend(ball);
    const moving=inMenu||inGame&&player.classList.contains('hit-playing');
    if(moving&&visible&&!reduced.matches&&!document.hidden){
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(ball);
  const changes=new MutationObserver(update);
  for(const node of [menu,game,player,document.body])changes.observe(node,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',update);
  update();
})();
