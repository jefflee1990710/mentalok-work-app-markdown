/** @module workmarkdown/icon — original M and downward arrow, supersampled for small launchers. */
import {PNG} from 'pngjs';
import {writeFileSync} from 'node:fs';
const image=new PNG({width:256,height:256});
for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
  const offset=(y*256+x)*4;
  let alpha=0, white=0;
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
    const a=x+i/4,b=y+j/4;
    if(Math.hypot(Math.max(0,Math.abs(a-128)-70),Math.max(0,Math.abs(b-128)-70))>52) continue;
    alpha++;
    const m=Math.abs(a-89), arrow=Math.abs(a-188);
    if((b>=74&&b<=182&&m<=51&&(m>=28||Math.abs(b+1.45*m-137)<20)) ||
        (b>=74&&b<=146&&arrow<=13)||(b>=136&&b+1.25*arrow<=183)) white++;
  }
  const k=white/(alpha||1);
  [46+y/7,71+x/8,189+y/6].forEach((c,n)=>image.data[offset+n]=c*(1-k)+255*k);
  image.data[offset+3]=Math.round(alpha*255/16);
}
writeFileSync(new URL('../icon.png',import.meta.url),PNG.sync.write(image));
