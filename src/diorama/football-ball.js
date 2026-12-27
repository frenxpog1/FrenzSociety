import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Vector3, Color } from "../vendor/three.module.min.js";

// Truncate the edges of an icosahedron to make twelve pentagons and twenty
// hexagons. Bow each panel out to the same radius, leaving a recessed seam.
function leather() {
  const pos=[], norm=[], rgb=[], ink=new Color("#192a31"), ivory=new Color("#fff9ef");
  function vertex(pt,paint,amount=1){
    const v=pt.clone().normalize();
    norm.push(...v.toArray());
    pos.push(...v.multiplyScalar(amount).toArray());
    rgb.push(...paint.toArray());
  }
  function panel(points,color) {
    const middle=points.reduce((a,v)=>a.add(v),new Vector3()).normalize();
    const rim=points.flatMap((v,i)=>[v,v.clone().lerp(points[(i+1)%points.length],.5).normalize()]);
    const bevel=color.clone().multiplyScalar(.59);
    for(let i=0;i<rim.length;i++){
      const a=rim[i], b=rim[(i+1)%rim.length];
      const u=a.clone().lerp(middle,.055), v=b.clone().lerp(middle,.055);
      vertex(middle,color);vertex(u,color);vertex(v,color);
      vertex(u,color);vertex(a,bevel,.982);vertex(b,bevel,.982);
      vertex(u,color);vertex(b,bevel,.982);vertex(v,color);
    }
  }
  const shell=new IcosahedronGeometry(1,0), vertices=shell.attributes.position;
  const caps=new Map();
  for(let i=0;i<vertices.count;i+=3){
    const tri=[0,1,2].map(j=>new Vector3().fromBufferAttribute(vertices,i+j));
    const ring=[];
    for(let j=0;j<3;j++){
      const a=tri[j], b=tri[(j+1)%3], key=a.toArray().join();
      const cut=a.clone().lerp(b,1/3).normalize();
      ring.push(cut,b.clone().lerp(a,1/3).normalize());
      if(!caps.has(key))caps.set(key,{axis:a,points:[]});
      caps.get(key).points.push(cut);
    }
    panel(ring,ivory);
  }
  for(const {axis,points} of caps.values()){
    const tangent=axis.clone().cross(points[0]), along=tangent.clone().cross(axis);
    const angle=v=>Math.atan2(v.dot(tangent),v.dot(along));
    panel(points.sort((a,b)=>angle(a)-angle(b)),ink);
  }
  shell.dispose();
  const ball=new BufferGeometry();
  ball.name="Stitched match ball";
  for(const [name,values] of [["position",pos],["normal",norm],["color",rgb]])
    ball.setAttribute(name,new Float32BufferAttribute(values,3));
  return ball;
}
export const matchBall=leather();
