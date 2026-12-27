// Brick-edged pedestrian streets with flagstone joints and dropped corners.
// Their surface sits below the main sidewalks and above the entrance paths.
export function paveLanes(k,walks) {
  const stone=["#b5ac99","#cabda6","#c5b499","#c5b094","#b8ac96"];
  for(const route of walks) {
    for(let i=1;i<route.length;i++){
      const [x,z]=route[i-1], [u,v]=route[i];
      const length=Math.hypot(x-u,z-v), yaw=Math.atan2(u-x,v-z);
      k.at(x,0,z,yaw);
      k.box(0,.26,length/2,20,.54,length,"#906148");
      k.box(0,.52,length/2,17,.06,length,"#87765e");
      for(const side of [-1,1]){
        k.box(8.95*side,.56,length/2,.68,.13,length,"#dac6a1");
        const count=Math.max(1,Math.round(length/8.4));
        const pitch=length/count;
        for(let j=0;j<count;j++){
          const shift=side>0 ? 0 : .32;
          const a=j===0 ? 0 : (j+shift)*pitch;
          const b=j===count-1 ? length : (j+1+shift)*pitch;
          const tone=stone[Math.abs(x+z+j*3+i+side)%stone.length];
          k.box(side*4.1,.57,(a+b)/2,8,.09,b-a-.21,tone);
        }
      }
      k.resetOrigin();
    }
    for(const [x,z] of route) {
      k.cylinder(x,.28,z,10,10,.56,"#9e7353",12);
      k.cylinder(x,.605,z,8.55,8.55,.12,"#dac6a3",12);
      k.box(x,.69,z,6,.06,6,"#8c7560",Math.PI/4);
      k.box(x,.73,z,4,.04,4,"#e1d0af",Math.PI/4);
    }
  }
}
