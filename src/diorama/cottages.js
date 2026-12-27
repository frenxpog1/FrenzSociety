import { bough, spray } from "./foliage.js";

// Garden-facing façades on the two small parcels either side of the
// square's entrance. The plot allocator retires them when the town expands.
const iron = "#293535", oak = "#63463a", stone = "#a99b81";
const slate = ["#384956","#485560","#364452","#435665","#41505e","#3c5260"];
const ivy = ["#365135","#648047","#596f39","#34583c","#244b39"];

function sash(k, x, y, z, lit) {
  k.box(x,y,z+.38,11.5,14.6,1.3,iron);
  if (lit) {
    k.glass(x,y,z+1.1,9.6,12.7,.4,"#ffc278");
    k.halo(x,y,z+6,23,"#f6a84c");
  } else k.box(x,y,z+1.1,9.6,12.7,.4,"#456069");
  for (const side of [-1,1]) {
    k.box(x+5.34*side,y,z+1.41,.73,13.9,.73,oak);
    k.box(x,y+side*2.06,z+1.39,10,.36,.45,iron);
    k.box(x,y+side*7.6,z+1,13.2,1.15,side===1?2.6:3.4,stone);
  }
  k.box(x,y,z+1.5,.5,13.5,.53,iron);
  k.box(x,y+6.55,z+1.52,10,.71,.47,oak);
  k.box(x,y-6.55,z+1.52,10,.71,.47,oak);
}

function lodge(k,x,z,east) {
  const w = 60, d = 50, front = z+d/2, eave = east ? 31 : 40;
  const wall = east ? "#9a6047" : "#928872";
  k.shade(x,z,51,43,.39,.21);
  k.box(x,eave/2,z,w,eave,d,wall);
  k.box(x,2.4,z,w+1.2,4.8,d+1.2,"#665f55");
  // Shallow courses with broken faces and stone corners.
  for (let row=0;row<Math.floor(eave/2.5);row++) {
    const y = row*2.5+1.32;
    for (let i=0;i<7;i++) {
      const u = x-26+i*8+(row%2)*3;
      const tint = (row*7+i*3)%11;
      if (tint < 4) k.box(u,y,front+.05,7.85,2.34,.19,
        (east?["#aa7050","#8f543f","#9c644e","#895948"]:["#8e816a","#9b8c72","#a29b87","#867e70"])[tint]);
    }
    for(const side of [-1,1]) {
      const width = row%2 ? 5.8 : 3.6;
      k.box(x+side*(30.35-width/2),y,front-1.42,width,2.38,3.9,stone);
    }
  }
  for (const side of [-1,1]) {
    const u = x+side*16;
    sash(k,u,14,front,true);
    if(!east) sash(k,u,31,front,side>0);
    k.cylinder(x+side*26.6,eave/2,front+1.1,.59,.59,eave,iron,8);
    k.box(x+side*16,5.55,front+2,13.2,2.1,3.8,oak);
    for (let i=0;i<7;i++) {
      k.model(spray,u-5+i*1.6,7,front+3,1.85,2.25,1.73,ivy[i%5],i);
      k.ball(u-4.83+i*1.6,7.84+.5*Math.sin(i),front+3,.69,.64,.64,i%2?"#b0574b":"#dec198");
    }
  }
  k.box(x,11,front+.45,12.7,22,1.1,iron);
  for(let i=-3;i<=3;i++) k.box(x+i*1.5,10,front+1.05,1.42,18,.31,east?oak:"#396058");
  k.glass(x,19.6,front+1.14,10,2.45,.33,"#eebf78");
  for (const dx of [-2,2]) k.box(x+dx,19.6,front+1.42,.35,2.55,.42,iron);
  k.ball(x+3.6,9.4,front+1.5,.51,.51,.51,"#cb9f51");
  k.box(x,.6,front+2.2,15,1.2,4.4,stone);
  k.box(x,22.3,front+2,15,1.1,5,slate[1],0,.24);
  if (!east) sash(k,x,31,front,false);

  const rise = 18;
  k.gable(x,eave,z,w,rise,d,wall);
  const angle = Math.atan2(rise,d/2), length = Math.hypot(rise,d/2);
  for(const side of [-1,1]) {
    k.box(x,eave-.75,z+side*26.2,64,1.92,3.4,iron);
    k.box(x,eave+rise/2,z+side*d/4,65,1.26,length+5,slate[0],0,angle*side);
    for(let j=0;j<10;j++) {
      const a = (j+.5)/9;
      for(let i=0;i<9;i++) {
        const tile = (i*7+j*5+Math.floor(j*i/5))%slate.length;
        k.box(x+(i-4)*7.25,eave+rise*(1-a)+.88,z+side*d*a/2,7.21,.5,3.7,slate[tile],0,side*(angle+.07));
      }
    }
  }
  k.cylinder(x,eave+rise+.8,z,1.2,1.2,66,slate[1],10,0,0,Math.PI/2);
  const chimney=x+(east?-21:21);
  k.box(chimney,eave+16,z+7,7,28,6,"#834b39");
  k.box(chimney,eave+29,z+7,8.5,1.3,7.5,"#664838");
  for(const dx of [-1.7,1.7]) k.cylinder(chimney+dx,eave+31,z+7,1.18,1.47,3.6,"#9a5442",10);
  // Climbers curl around the rainwater pipe and follow the eaves.
  for(let i=0;i<22;i++) {
    const u = x+(east?1:-1)*(27-Math.max(0,i-13)*2.3+Math.sin(i)*1.3);
    const y = Math.min(eave-2,i*eave/14)+Math.sin(2*i)*.85;
    k.model(bough,u,y,front+1.85,3.1,3.8,1.9,ivy[i%5],i*.7);
    for(let j=0;j<4;j++) k.model(spray,u+2*Math.sin(j+i),y+j-1,front+3,2,2,1.7,ivy[(i+j)%5],j+i*.6);
  }
}

export function parkCottages(k,parcel) {
  parcel(1037,782,66,72,(x,z)=>lodge(k,x,z,false));
  parcel(1142,785,74,70,(x,z)=>lodge(k,x,z,true));
}
