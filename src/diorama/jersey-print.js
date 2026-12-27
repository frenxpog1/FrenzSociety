import { BufferGeometry, Float32BufferAttribute } from "../vendor/three.module.min.js";
import * as form from "./anatomy.js";

// Clip the folded triangles of the shirt against a print. Interpolate both
// normals and shading along each cut so the ink bends with the same cloth.
export function clip(polygon, print) {
  const clockwise = print.reduce((sum,[x,y],i)=>{
    const [u,v]=print[(i+1)%print.length];
    return sum+x*v-y*u;
  },0)<0;
  for (let i=0; polygon.length && i<print.length; i++) {
    const [x,y]=print[i], [u,v]=print[(i+1)%print.length];
    const side = p => ((u-x)*(p[1]-y)-(v-y)*(p[0]-x))*(clockwise?-1:1);
    const next=[];
    for (let j=0;j<polygon.length;j++) {
      const a=polygon[j], b=polygon[(j+1)%polygon.length], da=side(a), db=side(b);
      if (da>=0) next.push(a);
      if (da*db<0) next.push(a.map((value,k)=>value+(b[k]-value)*da/(da-db)));
    }
    polygon=next;
  }
  return polygon;
}

// Both sports print onto the same folded cloth, including its baked shadows.
export function printTorso(name, paint) {
  const pos=[], normals=[], tint=[], indices=[];
  const {position,normal,color}=form.torso.attributes;
  const points=Array.from({length:position.count},(_,i)=>[
    position.getX(i),position.getY(i),position.getZ(i),
    normal.getX(i),normal.getY(i),normal.getZ(i),color.getX(i),
  ]);
  function add(piece, dye, lift=0) {
    if (piece.length<3) return;
    const start=pos.length/3;
    for (const [x,y,z,a,b,c,light] of piece) {
      pos.push(x+a*lift,y+b*lift,z+c*lift);
      normals.push(a,b,c);
      tint.push(light*dye.r,light*dye.g,light*dye.b);
    }
    for(let i=1;i<piece.length-1;i++) indices.push(start,start+i,start+i+1);
  }
  const faces=form.torso.index.array;
  for (let i=0;i<faces.length;i+=3) {
    const tri=[points[faces[i]],points[faces[i+1]],points[faces[i+2]]];
    const [x,y,z]=[0,1,2].map(j=>(tri[0][j]+tri[1][j]+tri[2][j])/3);
    paint(tri, add, x, y, z);
  }
  const result=new BufferGeometry();
  result.name=name;
  result.setAttribute("position",new Float32BufferAttribute(pos,3));
  result.setAttribute("normal",new Float32BufferAttribute(normals,3));
  result.setAttribute("color",new Float32BufferAttribute(tint,3));
  result.setIndex(indices);
  return result;
}
