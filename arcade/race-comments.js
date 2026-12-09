export function raceEvents(audio,comment,playerOf){
  return (event,{driver,victim})=>{
    const sender=playerOf(driver),receiver=playerOf(victim);
    if(sender==null&&receiver==null)return;
    switch(event){
      case 'box': audio.fx('pickup');comment.react('pickup',sender);break;
      case 'boost':audio.fx('boost');comment.react('boost',sender);break;
      case 'hit':audio.fx('itemhit');
        if(sender!=null)comment.react('hit',sender);
        if(receiver!=null)comment.react('tagged',receiver);break;
      case 'block':case 'shield':audio.fx('shield');break;
      case 'trap':audio.fx('trap');break;
      case 'throw':audio.fx('throw');break;
    }
  };
}

export function racePlaces(comment,playerOf,isFinished){
  const previous=new Map();let sampleAt=4;
  return (racers,time)=>{
    if(time<sampleAt)return;sampleAt=time+.46;
    for(const [rank,racer] of racers.entries()){
      const player=playerOf(racer);if(player==null||isFinished(racer))continue;
      const earlier=previous.get(player);previous.set(player,rank);
      if(earlier==null||earlier===rank)continue;
      comment.react(rank<earlier?'overtake':'passed',player);
    }
  };
}
