import { useEffect, useRef } from "react";
import Piece from "./Piece";

export function Logo() {
  return <h1 className="wordmark" aria-label="Tempo Chess">
    <span>TEMPO</span><small>CHESS</small>
  </h1>;
}

export function Marquee() {
  return <section className="marquee" aria-label="Tempo Chess">
    <Logo />
    <div className="duel" aria-hidden="true">
      <div className="sun" />
      <div className="rival piece-white"><Piece kind="n" /></div>
      <div className="rival piece-black"><Piece kind="n" /></div>
      <div className="platform" />
      <b className="sparkle" /><b className="sparkle" /><b className="sparkle" />
    </div>
  </section>;
}

// Render the landscape once per viewport size. The sky stays still during play.
export function Skyline() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = () => {
      const w = canvas.width = Math.ceil(innerWidth / 3);
      const h = canvas.height = Math.ceil(innerHeight / 3);
      let seed = 72;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const horizon = Math.floor(h * .79);
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      ["#06071e", "#100e35", "#25165a", "#643096", "#eb528c"].forEach((c, i) => sky.addColorStop([0,.34,.62,.85,1][i], c));
      ctx.fillStyle = sky;
      ctx.fillRect(0,0,w,h);
      for (let i=0; i<w*h/270; i++) {
        const x=Math.floor(random()*w), y=Math.floor(random()*horizon);
        ctx.fillStyle = ["#6768a8", "#423983", "#bcaef7", "#9554cc"][i%4];
        ctx.fillRect(x,y,1,1);
        if (i%23===0) {
          ctx.fillStyle="#b2dbff";
          ctx.fillRect(x-1,y,3,1);
          ctx.fillRect(x,y-1,1,3);
        }
      }
      for(let i=0;i<36;i++){
        const x=Math.floor(random()*w), y=Math.floor(h*(.47+.29*random()));
        ctx.fillStyle="#fc84f327";
        ctx.fillRect(x,y,Math.floor(random()*39)+3,1);
        ctx.fillRect(x+6,y-1,Math.floor(random()*15),1);
      }
      // Distant peaks with stepped, illuminated ridgelines.
      for(let layer=0;layer<3;layer++){
        let rough=0;
        for(let x=0;x<w;x++){
          rough = rough*.93 + random()*2-1;
          const ridge = Math.abs(Math.sin(x*.028+layer*2))*.09 + Math.abs(Math.sin(x*.069+layer))*.03;
          const y=horizon-Math.round((ridge+.04)*(1-layer*.28)*h+rough);
          ctx.fillStyle=["#ac4db3","#572f94","#312160"][layer];
          ctx.fillRect(x,y,1,horizon-y);
          ctx.fillStyle=["#7138a5","#392576","#201642"][layer];
          ctx.fillRect(x,y+2,1,horizon-y);
        }
      }
      // Rooftops, aerials and lit windows.
      for(let x=0;x<w;){
        const width=4+Math.floor(random()*10);
        const y=horizon-Math.floor(h*(.025+random()*.11));
        ctx.fillStyle="#100e32";
        ctx.fillRect(x,y,width,horizon-y);
        ctx.fillRect(x+1,y-2,width-3,3);
        if (random()>.56) {
          ctx.fillRect(x+2,y-8,1,7);
          ctx.fillStyle="#ff6ea9";
          ctx.fillRect(x+2,y-8,1,1);
        }
        for(let j=y+2;j<horizon;j+=3) for(let k=x+1;k<x+width-1;k+=3){
          if (random()>.5) {
            ctx.fillStyle=random()>.8?"#ff779e":"#6241ab";
            ctx.fillRect(k,j,1,1);
          }
        }
        x+=width+Math.floor(random()*2);
      }
      const floor=ctx.createLinearGradient(0,horizon,0,h);
      floor.addColorStop(0,"#331550");
      floor.addColorStop(1,"#08091e");
      ctx.fillStyle=floor;
      ctx.fillRect(0,horizon,w,h-horizon);
      ctx.fillStyle="#8b45e452";
      for(let y=0;y<h-horizon;y++){
        const space=(.025+.085*y/(h-horizon))*w;
        for(let x=w/2%space;x<w;x+=space)ctx.fillRect(Math.round(x),horizon+y,1,1);
      }
      for(let y=0;y<h-horizon;y=y*1.52+2)ctx.fillRect(0,horizon+Math.floor(y),w,1);
    };
    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, []);
  return <canvas className="skyline" ref={ref} aria-hidden="true" />;
}
