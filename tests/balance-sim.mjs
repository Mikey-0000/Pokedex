// Rough difficulty simulator for gym / rival / Elite Four fights: node tests/balance-sim.mjs 0.012 0.008
// (args: scale per stage index, scale per extra team member). Assumes typical base stats; use it to sanity-check tweaks.
const K1=+process.argv[2],K2=+process.argv[3];
const LV=50;
const rnd=()=>Math.random();
const EFF=[0.5,1,1,1,2,2]; // typical mix of resisted / neutral / super effective
function mon(B,scale=1){const st=v=>Math.floor(2*v*LV/100)+5;let hp=Math.floor(2*B*LV/100)+LV+10;let a=st(B),d=st(B),sp=st(B);
 if(scale!==1){hp=Math.round(hp*scale);a=Math.round(a*scale);d=Math.round(d*scale);sp=Math.round(sp*(1+(scale-1)/2));}
 return {hp,max:hp,a,d,sp,heals:3};}
function dmg(att,def,pw){const base=(((2*LV/5+2)*pw*att.a/def.d)/50+2);const stab=rnd()<0.7?1.5:1;const eff=EFF[Math.floor(rnd()*EFF.length)];return Math.max(1,Math.floor(base*stab*eff*(0.85+rnd()*0.15)));}
function fight(party,foes){
 let pi=0;
 for(const f of foes){
  while(f.hp>0){
   while(pi<party.length&&party[pi].hp<=0)pi++;
   if(pi>=party.length)return false;
   const me=party[pi];
   const playerFirst=me.sp>=f.sp;
   const pAct=()=>{ if(me.hp<me.max*0.35&&me.heals>0&&party.length>0){me.heals--;me.hp=Math.min(me.max,me.hp+Math.floor(me.max/2));} else if(rnd()*100<92) f.hp-=dmg(me,f,90); };
   const fAct=()=>{const pw=[90,65,45][Math.floor(rnd()*3)]; if(rnd()*100<92) me.hp-=dmg(f,me,pw);};
   if(playerFirst){pAct(); if(f.hp>0)fAct();} else {fAct(); if(me.hp>0)pAct();}
  }
 }
 return true;
}
const STAGES=[ // name, foe base, foe count, scale for first foe, floor step
 ['Brock',62,2,0],['Misty',75,2,1],['Surge',70,3,2],['Erika',80,3,3],['Koga',78,4,4],['Sabrina',82,4,5],['Blaine',82,4,6],['Giovanni',85,5,7],
 ['Rival 1',70,1,0],['Rival 2',72,3,2],['Rival 3',78,4,4],['Rival 4',82,5,6],['Rival 5',86,6,8],
 ['Lorelei',88,5,7],['Bruno',80,5,8],['Agatha',80,5,9],['Lance',95,5,10],['Champion',88,6,11]];

const EFFP=[1,1,2,2,0.5,1];  // the player picks sensible moves
function dmgP(att,def,pw){const base=(((2*LV/5+2)*pw*att.a/def.d)/50+2);const stab=rnd()<0.8?1.5:1;const eff=EFFP[Math.floor(rnd()*EFFP.length)];return Math.max(1,Math.floor(base*stab*eff*(0.85+rnd()*0.15)));}
function fight2(party,foes){let pi=0;for(const f of foes){while(f.hp>0){while(pi<party.length&&party[pi].hp<=0)pi++;if(pi>=party.length)return false;const me=party[pi];
 const pAct=()=>{if(me.hp<me.max*0.35&&me.heals>0){me.heals--;me.hp=Math.min(me.max,me.hp+Math.floor(me.max/2));}else if(rnd()*100<92)f.hp-=dmgP(me,f,90);};
 const fAct=()=>{const pw=[90,65,45][Math.floor(rnd()*3)];if(rnd()*100<92)me.hp-=dmg(f,me,pw);};
 if(me.sp>=f.sp){pAct();if(f.hp>0)fAct();}else{fAct();if(me.hp>0)pAct();}}}return true;}
console.log('stage'.padEnd(10),'foeB','| win% for player base stat 65/80/95 with 3 mons | with 6 mons');
for(const [name,fb,cnt,idx] of STAGES){
 const row=[];for(const n of [3,6]){for(const B of [65,80,95]){let w=0;const N=1500;for(let k=0;k<N;k++){const party=Array.from({length:n},()=>mon(B));const foes=Array.from({length:cnt},(_,f)=>mon(fb,1+K1*idx+K2*f));if(fight2(party,foes))w++;}row.push((100*w/N).toFixed(0).padStart(3)+'%');}row.push('|');}
 console.log(name.padEnd(10),String(fb).padEnd(4),row.join(' '));}
