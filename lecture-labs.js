// The drawings interpolate between model states. Controls stay mounted while the SVG changes.
import {number,limit,lerp,ease,line,dot,rect,label,path,slider,field,state} from './lecture-drawing.js';
import {processVisuals} from './lecture-process-visuals.js';
import {modelLabs} from './lecture-model-labs.js';
import {wikiLabs} from './lecture-wiki-labs.js';

const feedback = {
  title:'온도 조절기의 되먹임', prompt:'센서가 잰 온도와 목표 온도의 차이가 클수록 다음 주기에 더 많이 가열합니다.',
  origin:'IE01 10쪽의 되먹임 구조를 온도 조절기로 옮긴 예입니다. 한 주기에 목표와의 차이를 절반씩 줄인다고 가정합니다.',
  steps:4, controls:[slider('temp','시작 온도',10,30,16,'℃'),slider('goal','목표 온도',16,28,22,'℃')],
  frame({temp,goal},t) {
    const gap=goal-temp, actual=temp+gap*.5*limit(t-2), action=gap>0?'가열':gap<0?'냉각':'유지';
    const nodes=[[90,70],[260,70],[430,70],[430,172],[90,172]];
    let drawing=line(90,70,430,70)+line(430,70,430,172)+line(430,172,90,172)+line(90,172,90,70);
    for (const [i,name] of ['센서','비교기','조절기'].entries()) drawing+=rect(nodes[i][0]-46,44,92,48,'soft')+label(nodes[i][0],74,name);
    drawing+=rect(158,143,204,54,'soft')+label(260,177,`방 안 ${number(actual)} ℃`)+label(260,116,`목표 ${goal} ℃ / 차이 ${number(gap)} ℃`);
    const pts=[...nodes,[90,70]], s=t/4*5, a=Math.min(4,Math.floor(s)), frac=ease(s-a);
    drawing+=dot(lerp(pts[a][0],pts[a+1][0],frac),lerp(pts[a][1],pts[a+1][1],frac),8,'mark');
    return state(drawing,[`센서가 시작 온도 ${temp}℃를 읽습니다.`,`목표에서 측정값을 빼면 ${number(gap)}℃입니다.`,`비교기가 조절기에 ‘${action}’ 신호를 보냅니다.`,`온도가 ${number(actual)}℃로 바뀝니다.`,`다시 측정하면 남은 차이는 ${number(goal-actual)}℃입니다. 이 값이 다음 조절의 입력입니다.`][Math.floor(t)]);
  }
};
const decision = {
  title:'세 대안의 기대순익',prompt:'판매허가 확률이 50%이면 기대순익은 즉시 수입 1, 포기 0, 관망 0.45입니다. 허가 확률이 바뀌면 세 선택의 순위도 달라집니다.',
  origin:'IE02 17쪽의 세 대안과 조건부 수입 가능 확률 30%를 사용합니다. 사각형은 결정, 원은 사건입니다. 끝에는 비용을 뺀 순익을 표시합니다.',
  steps:3,controls:[slider('approval','판매허가 확률',0,100,50,'%')],
  frame({approval},t) {
    const p=approval/100, now=3*p-(1-p), wait=p*0.3*3;
    const root=[42,102], immediate=[145,48], waiting=[145,176], allowed=[294,151];
    const branches=[
      [root,immediate],[root,[157,102]],[root,waiting],
      [immediate,[260,20]],[immediate,[260,71]],
      [waiting,allowed],[waiting,[290,216]],
      [allowed,[381,124]],[allowed,[381,173]]
    ];
    let drawing=branches.map(([a,b])=>line(...a,...b)).join('');
    drawing+=rect(19,84,46,36,'soft',2)+label(42,108,'선택');
    drawing+=dot(...immediate,6)+dot(...waiting,6)+dot(...allowed,6);
    drawing+=label(86,54,'즉시 수입')+label(182,107,'포기 → 0','start')+label(82,168,'관망');
    drawing+=label(267,25,'허가 '+approval+'% → 3','start')+label(267,76,'불허 '+(100-approval)+'% → −1','start');
    drawing+=label(214,148,'허가 '+approval+'%')+label(298,221,'불허 '+(100-approval)+'% → 0','start');
    drawing+=label(388,129,'수입 가능 30% → 3','start',13)+label(388,178,'수입 불가 70% → 0','start',13);
    const animated=t<=1?branches.slice(3,5):t<=2?branches.slice(5,7):branches.slice(7);
    const progress=t>2?t-2:t>1?t-1:t;
    for(const [a,b] of animated) drawing+=dot(lerp(a[0],b[0],progress),lerp(a[1],b[1],progress),4,'mark');
    const best=Math.abs(now-wait)<1e-9?'즉시 수입과 관망이 공동 최선입니다.':now>wait?'즉시 수입이 가장 큽니다.':wait>0?'관망이 가장 큽니다.':'관망과 포기의 값이 0으로 같습니다.';
    return state(drawing,[
      '결정은 왼쪽에서 한 번 내립니다. 포기하면 순익은 0입니다.',
      '즉시 수입의 기대순익은 3 × '+number(p,2)+' − 1 × '+number(1-p,2)+' = '+number(now,3)+'입니다.',
      '관망 후 불허되면 0, 허가되면 평균 0.3 × 3 + 0.7 × 0 = 0.9입니다.',
      '즉시 수입 '+number(now,3)+', 포기 0, 관망 '+number(p,2)+' × 0.9 = '+number(wait,3)+'. '+best
    ][Math.floor(t)]);
  }
};
const juice = {
  title:'두 주스와 남은 과일',prompt:'새콤주스 5잔과 달콤주스 5잔에는 키위 30개와 딸기 40개가 듭니다. 이 점에서 한 잔을 더 만들면 재고를 넘습니다.',
  origin:'IE03 13~16쪽의 한 잔당 과일, 재고, 이익을 그대로 사용합니다. 음영은 두 재고 조건을 동시에 만족하는 영역입니다.',
  steps:3,controls:[slider('x','새콤주스',0,10,5,'잔'),slider('y','달콤주스',0,10,5,'잔')],
  frame({x,y},t) {
    const X=46,Y=183,k=14, xx=x*limit(t),yy=y*limit(t-1);
    let d=path('M46 183 L151 183 L116 113 L46 89.67 Z','region')+line(X,Y,197,Y)+line(X,Y,X,31);
    d+=line(X+2.5*k,Y-10*k,X+7.5*k,Y,'guide-a')+line(X,Y-40/6*k,X+10*k,Y-20/6*k,'guide-b');
    d+=label(40,202,'0')+label(116,202,'5')+label(187,202,'10')+label(125,224,'새콤주스 (잔)')+label(42,20,'달콤주스 (잔)','start')+label(35,118,'5','end',12)+label(35,48,'10','end',12);
    d+=dot(X+xx*k,Y-yy*k,7,'mark')+label(X+xx*k+9,Y-yy*k-8,`(${number(xx)}, ${number(yy)})`,'start',12);
    for(const [i,name,used,cap] of [[0,'키위',4*xx+2*yy,30],[1,'딸기',2*xx+6*yy,40]]) {
      const base=53+76*i;
      d+=label(268,base,`${name}  ${number(used)} / ${cap}개`,'start')+rect(268,base+10,195,15,'track')+rect(268,base+10,195*limit(used/cap),15,used>cap?'warn':'ink')+label(268,base+44,used>cap?`${number(used-cap)}개 부족`:`${number(cap-used)}개 남음`,'start',13);
    }
    const ok=4*x+2*y<=30 && 2*x+6*y<=40;
    return state(d,[`원점에서 시작합니다. 냉장고에는 키위 30개, 딸기 40개가 있습니다.`,`새콤주스 ${x}잔에 키위 ${4*x}개, 딸기 ${2*x}개가 듭니다. 점이 오른쪽으로 움직였습니다.`,`달콤주스 ${y}잔을 더하면 키위 ${4*x+2*y}개와 딸기 ${2*x+6*y}개가 필요합니다.`,ok?`실행 가능합니다. 이익은 500 × ${x} + 400 × ${y} = ${number(500*x+400*y)}원입니다.`:'재고를 초과해 이 점의 생산 계획은 실행할 수 없습니다. 필요량에서 재고를 빼면 부족한 과일의 수량이 나옵니다.'][Math.floor(t)]);
  }
};
const discount = {
  title:'미래의 돈을 오늘로',prompt:'연 10%에서 2년 뒤 121만원을 한 해씩 거슬러 올라가면 110만원, 100만원이 됩니다.',
  origin:'IE04 9~13쪽의 복리와 현가 관계를 사용합니다. 기본값은 연 10%, 2년 뒤 121만원입니다.',
  steps:2,controls:[slider('amount','2년 뒤 금액',20,300,121,'만원'),slider('rate','연 이자율',0,30,10,'%')],
  frame({amount,rate},t) {
    const money=amount/(1+rate/100)**t, xs=[65,260,455],x=lerp(xs[2],xs[0],t/2);
    let d=line(65,139,455,139);
    xs.forEach((a,i)=>{d+=dot(a,139,5)+label(a,168,['오늘','1년 뒤','2년 뒤'][i])+label(a,193,`${number(amount/(1+rate/100)**(2-i),2)}만원`);});
    d+=rect(x-55,69,110,43,'soft')+label(x,97,`${number(money,2)}만원`)+line(x,112,x,135,'guide-a')+dot(x,139,8,'mark');
    const factor=number(1+rate/100,2);
    return state(d,[`2년 뒤에 받을 ${amount}만원을 시간축의 오른쪽에 놓습니다.`,`한 해 앞으로 가져오면 ${amount} ÷ ${factor} = ${number(amount/(1+rate/100),2)}만원입니다.`,`한 번 더 나누면 오늘의 ${number(money,2)}만원입니다. 여기에 복리 계수 ${factor}를 두 번 적용하면 원래 미래금액으로 돌아갑니다.`][Math.floor(t)]);
  }
};
const arm = {
  title:'팔꿈치에서 짐을 멀리 들면',prompt:'같은 짐을 팔꿈치에서 두 배 멀리 들면 팔꿈치를 돌리려는 외력의 토크도 두 배가 됩니다.',
  origin:'IE05 19~20쪽의 팔 분절 그림에서 팔꿈치에 대한 외부 하중만 떼어 낸 정적 예입니다. 팔 자체의 무게는 생략합니다.',
  steps:3,controls:[slider('force','아래로 당기는 힘',5,60,20,'N'),slider('distance','수평거리',5,40,30,'cm')],
  frame({force,distance},t) {
    const a=95,b=lerp(a,a+distance*7,limit(t)),h=force*1.1*limit(t-1);
    let d=line(a,38,a,105,'axis',10)+line(a,105,395,105,'axis',9)+dot(a,105,12,'ink')+label(a,26,'팔꿈치')+rect(b-13,89,26,25,'mark');
    d+=line(a,139,b,139,'guide-a')+label((a+b)/2,166,`${number((b-a)/7)} cm`);
    if(h>0)d+=line(b,114,b,114+h,'guide-b',4)+path(`M${b-6} ${106+h} l6 9 l6 -9`,'guide-b',3)+label(b+12,129+h,`${force} N`,'start');
    if(t>2)d+=path('M65 103 Q65 136 96 137','guide-a',5)+label(271,211,`회전 효과  ${number(force*distance/100,2)} N m`);
    return state(d,['팔꿈치를 회전의 기준점으로 정합니다.',`짐의 작용선과 관절 사이의 수직거리는 ${distance}cm입니다.`,`짐은 아래로 ${force}N의 힘을 가합니다. 수평 팔과 수직인 방향입니다.`,`힘 × 수직거리 = ${force} × ${number(distance/100,2)} = ${number(force*distance/100,2)} N m입니다. 같은 힘이면 거리를 절반으로 줄일 때 회전 효과도 절반이 됩니다.`][Math.floor(t)]);
  }
};
const diffusion = {
  title:'제품 채택이 퍼지는 두 힘',prompt:'입소문의 세기를 바꾸면 누적 채택자가 늘어나는 시점과 신규 채택의 정점이 어떻게 달라질까요?',
  origin:'IE06 13~14쪽의 Bass 모형을 1기간 간격으로 근사합니다. 이 계산의 초기 시장은 잠재고객 1,000명입니다.',
  steps:20,controls:[slider('p','혁신계수 p',0,10,3,'%'),slider('q','모방계수 q',0,80,38,'%')],
  frame({p,q},t) {
    let total=0; const rows=[{total:0,added:0}];
    for(let i=1;i<=20;i++){const added=(1000-total)*(p/100+q/100*total/1000);total+=added;rows.push({total,added});}
    const k=Math.floor(t),f=t-k,at=rows[k],next=rows[Math.min(20,k+1)], plotted=lerp(at.total,next.total,f);
    const xx=i=>51+21*i, yy=n=>170-n*.13, pts=rows.slice(0,k+1).map((r,i)=>[xx(i),yy(r.total)]);pts.push([xx(t),yy(plotted)]);
    let d=line(51,40,51,170)+line(51,170,471,170)+label(47,44,'1000','end',12)+label(44,174,'0','end',12)+label(51,24,'채택자 (명)','start');
    for(let n=0;n<=20;n+=5)d+=label(xx(n),193,n+'기');
    for(let n=1;n<=Math.ceil(t);n++){const v=rows[n].added*limit(t-n+1);d+=rect(xx(n)-5,yy(v),10,v*.13,'bars',1);}
    d+=path('M'+pts.map(a=>a.join(' ')).join(' L'),'guide-a',3)+dot(xx(t),yy(plotted),6,'mark')+label(260,220,'꺾은선  누적 채택자       막대  그 기간의 신규 채택자');
    return state(d,`${k}기까지 누적 ${number(at.total,0)}명, 이 기간 신규 ${number(at.added,0)}명입니다. ${p===0?'시작할 때 채택자가 0명이므로 모방할 대상이 없습니다.':k===0?'첫 채택은 혁신계수에서 시작합니다.':'신규 채택자만큼 누적선이 올라갑니다. 이미 산 사람이 늘면 앞으로 살 수 있는 사람은 줄어듭니다.'}`);
  }
};
const machines={A:[1,2,4,8,10],B:[5,7,11,12],C:[3,6,9],D:[1,2,4,8,10],E:[5,6,12],F:[1,4,8],G:[3,6,9,12],H:[7,11,12]};
const matrix={
  title:'부품을 따라 움직이는 생산 셀',prompt:'부품을 표시하는 행과 기계를 표시하는 열을 함께 옮기면 같은 기계를 거치는 부품들의 점이 한 블록에 모입니다.',
  origin:'IE07 26쪽의 부품 A~H와 기계 1~12의 대응표를 사용합니다. 점 하나가 그 부품이 거쳐야 할 기계 한 대를 뜻합니다.',
  steps:2,controls:[field('part','강조할 부품',Object.keys(machines))],
  frame({part},t){
    const rows=Object.keys(machines),cols=[1,2,4,8,10,3,6,9,5,7,11,12],sorted='ADFCGBEH';
    const X=n=>82+32*lerp(n-1,cols.indexOf(n),ease(limit(t-1))),Y=r=>48+20*lerp(rows.indexOf(r),sorted.indexOf(r),ease(limit(t)));
    let d=rect(58,Y(part)-9,398,18,'soft');
    for(let i=1;i<=12;i++)d+=label(X(i),28,i,'middle',13);
    for(const r of rows){d+=label(44,Y(r)+5,r);for(const n of machines[r])d+=dot(X(n),Y(r),r===part?7:4,r===part?'mark':'ink');}
    d+=label(253,218,`부품 ${part}가 거치는 기계  ${machines[part].join(', ')}`);
    return state(d,[`기본표에서 부품 ${part}의 행에는 점이 ${machines[part].length}개 있습니다. 윗줄 숫자가 기계 번호입니다.`,'비슷한 기계를 쓰는 부품끼리 행을 모읍니다. 각 점은 원래 부품과 함께 이동합니다.',`기계 열까지 모으면 점이 뭉쳐 셀이 보입니다. ${part}의 기계 번호와 점의 수는 처음과 같습니다.`][Math.floor(t)]);
  }
};
const commute={
  title:'수업 시작 전에 도착할까?',prompt:'오전 9시에 출발하면 버스 50분은 9시 50분 도착, 택시 25분은 9시 25분 도착입니다. 수업 시작은 9시 30분입니다.',
  origin:'IE03 및 Part1 3~7쪽의 수업 시작 9시 30분, 버스 50분, 택시 25분 단축, 가족 차 20분 단축을 사용합니다. 각 수단의 소요시간을 고정해 출발 시각의 효과를 계산합니다.',
  steps:3,controls:[field('mode','이동수단',['버스','택시','가족 차']),slider('departure','9시 기준 출발 시차',-30,10,0,'분')],
  frame({mode,departure},t){
    const minutes={'버스':50,'택시':25,'가족 차':30}[mode],arrival=departure+minutes,delta=arrival-30;
    const time=m=>{const total=540+Math.round(m);return Math.floor(total/60)+'시 '+String(total%60).padStart(2,'0')+'분';};
    const X=m=>52+(m+30)*4.5,start=X(departure),end=X(arrival),pos=lerp(start,end,limit((t-1)/1.3));
    let d=line(52,151,457,151)+line(X(30),45,X(30),161,'guide-b',3)+label(X(30),30,'수업 시작 9시 30분');
    for(const v of [-30,0,30,60]) d+=dot(X(v),151,4)+label(X(v),178,time(v),'middle',13);
    d+=line(start,115,end,115,'axis',5)+dot(start,115,5)+dot(pos,115,8,'mark')+label(pos,90,time(lerp(departure,arrival,limit((t-1)/1.3))));
    return state(d,[`수업 시작 시각을 기준으로 정합니다. 오늘의 출발은 ${time(departure)}입니다.`,`${mode}의 예상 소요시간은 ${minutes}분입니다. ${time(departure)}에 더하면 도착 예정은 ${time(arrival)}입니다.`,`이동 중입니다. 예상 도착 시각은 ${time(arrival)}, 수업 시작은 9시 30분입니다.`,`${time(arrival)} 도착, ${delta===0?'정각입니다':delta>0?delta+'분 늦습니다':-delta+'분 일찍 도착합니다'}. 슬라이드에서는 택시의 예상 비용 10,000원과 실제 비용 12,000원도 대조합니다.`][Math.floor(t)]);
  }
};
export const labs = {commute,feedback,decision,juice,discount,arm,diffusion,matrix,...wikiLabs,...processVisuals,...modelLabs};
export const labPages = {
  ie01:['feedback',10,[9,10,11]], ie02:['decision',17,[16,17]], ie03:['juice',13,[13,14,15,16,17,18,19,20,21,22,23]],
  ie04:['discount',13,[8,9,10,11,12,13,15]], ie05:['arm',20,[19,20,23]], ie06:['diffusion',14,[13,14]],ie07:['matrix',26,[24,25,26,27]],
  ie08:['queueWait',28,[27,28]]
};

export function mountLab(host,key) {
  const lab=labs[key], values=Object.create(null), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  host.innerHTML=`<div class="lab-heading"><h2>${lab.title}</h2><p>${lab.prompt}</p></div><div class="lab-layout${lab.controls.length?'':' playback-only'}"><div class="lab-drawing"><svg viewBox="0 0 520 236" role="img" aria-label="${lab.title}"></svg><p class="lab-caption"></p></div>${lab.controls.length?'<div class="lab-controls"></div>':''}</div><div class="lab-transport"><button type="button" data-play>재생</button><button type="button" data-back>이전 단계</button><input type="range" min="0" max="${lab.steps}" value="0" step="1" aria-label="애니메이션 단계"><button type="button" data-next>다음 단계</button><output></output></div><details class="lab-source"><summary>실험 조건과 출처</summary><small>${lab.origin}</small></details>`;
  const controls=host.querySelector('.lab-controls'), svg=host.querySelector('svg'), msg=host.querySelector('.lab-caption'), transport=host.querySelector('.lab-transport'),seek=transport.querySelector('input'), play=transport.querySelector('[data-play]'),back=transport.querySelector('[data-back]'),next=transport.querySelector('[data-next]'),counter=transport.querySelector('output');
  let position=0,frameId=0,playing=false;
  const draw=()=>{
    const {drawing,caption}=lab.frame(values,position);
    svg.innerHTML=drawing;msg.textContent=caption;svg.setAttribute('aria-label',lab.title+'. '+caption);
    seek.value=Math.floor(position);counter.value=`${Math.floor(position)} / ${lab.steps}`;
    back.disabled=position<=0;next.disabled=position>=lab.steps;play.textContent=playing?'일시 정지':position>=lab.steps?'다시 재생':'재생';
  };
  function stop(){cancelAnimationFrame(frameId);playing=false;}
  function move(to,all=false){
    stop();const from=position;
    if(reduced.matches && !all){position=to;draw();return;}
    const started=performance.now(),period=lab.steps>10?500:1400;
    const duration=all?Math.abs(to-from)*period:420;
    playing=true;
    function tick(now){
      const f=limit((now-started)/Math.max(1,duration));
      const raw=lerp(from,to,all?f:ease(f));
      position=f>=1?to:reduced.matches?Math.floor(raw):raw;
      if(f>=1)playing=false;
      draw();if(playing)frameId=requestAnimationFrame(tick);
    }
    frameId=requestAnimationFrame(tick);
  }
  for(const spec of lab.controls) {
    const wrap=document.createElement('div'), name=document.createElement('label'), input=document.createElement(spec.options?'select':'input');
    wrap.className='lab-control';input.id='lab-'+key+'-'+spec.id;name.htmlFor=input.id;name.textContent=spec.name;wrap.append(name);
    let direct;
    const update=()=>{
      stop();values[spec.id]=spec.options?input.value:Number(input.value);
      if(direct)direct.value=input.value;
      if(position===0)position=lab.steps;
      draw();
    };
    if(spec.options){
      for(const v of spec.options)input.add(new Option(v,v));
      values[spec.id]=spec.options[0];
    } else {
      Object.assign(input,{type:'range',min:spec.min,max:spec.max,step:spec.step,value:spec.value});
      values[spec.id]=spec.value;
      const entry=document.createElement('span');direct=document.createElement('input');
      Object.assign(direct,{type:'number',min:spec.min,max:spec.max,step:spec.step,value:spec.value});
      direct.setAttribute('aria-label',spec.name+' 직접 입력 ('+spec.unit+')');entry.append(direct,' '+spec.unit);wrap.append(entry);
      direct.addEventListener('input',()=>{
        if(direct.value!==''&&direct.validity.valid){input.value=direct.value;stop();values[spec.id]=Number(direct.value);if(position===0)position=lab.steps;draw();}
      });
      direct.addEventListener('change',()=>{if(direct.value===''||!direct.validity.valid)direct.value=input.value;});
    }
    wrap.append(input);controls.append(wrap);input.addEventListener('input',update);
  }
  play.onclick=()=>{if(playing){stop();draw();return;}if(position>=lab.steps)position=0;move(lab.steps,true);};
  back.onclick=()=>move(Math.max(0,Math.ceil(position)-1));next.onclick=()=>move(Math.min(lab.steps,Math.floor(position)+1));
  seek.oninput=()=>{stop();position=Number(seek.value);draw();};
  const onVisibility=()=>{if(document.hidden && playing){stop();draw();}};
  document.addEventListener('visibilitychange',onVisibility);draw();
  return ()=>{stop();document.removeEventListener('visibilitychange',onVisibility);};
}
