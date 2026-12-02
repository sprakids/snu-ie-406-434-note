import {number, limit, lerp, line, dot, rect, label, path, slider, field, state} from './lecture-drawing.js';

// Orders go upstream. Materials and finished products go downstream.
const supplyFlow = {
  title:'주문 한 건이 공장에 닿기까지',
  prompt:'소매점의 주문 정보는 조립 공장을 거쳐 부품사로 올라갑니다. 부품과 완제품은 반대 방향으로 이동합니다.',
  origin:'IE01 24~25쪽의 SCM과 공급 불확실성을 부품사, 조립 공장, 소매점의 세 단계로 단순화했습니다.',
  steps:4, controls:[],
  frame(_, t) {
    const positions=[76,260,444];
    let drawing=label(260,27,'← 주문 정보')+label(260,220,'부품과 완제품 →');
    for (const x of positions) drawing+=line(x,63,x,166);
    drawing+=line(444,61,76,61,'guide-b')+path('M86 55 L76 61 L86 67','guide-b');
    drawing+=line(76,167,444,167,'guide-a')+path('M434 161 L444 167 L434 173','guide-a');
    for(const [i,name] of ['부품사','조립 공장','소매점'].entries()){
      const x=positions[i];drawing+=rect(x-54,93,108,40,'soft')+label(x,119,name);
    }
    if(t<=2){
      const x=lerp(444,76,t/2);
      drawing+=rect(x-12,51,24,19,'bars',3)+path(`M${x-10} 54 l10 7 l10 -7`,'parcel-fold');
    }
    if(t>=2){
      const x=lerp(76,444,(t-2)/2);
      drawing+=rect(x-10,155,20,22,'ink',3)+path(`M${x} 156 v8`,'parcel-fold');
      drawing+=label(x,197,t<3?'부품':'완제품','middle',14);
    }
    return state(drawing,[
      '고객의 주문이 소매점에 들어왔습니다. 먼저 움직이는 것은 주문 정보입니다.',
      '소매점이 조립 공장에 제품을 주문합니다. 제품은 아직 소매점으로 이동하지 않았습니다.',
      '공장은 필요한 부품을 주문합니다. 주문을 받은 부품사에서 실제 물건의 이동이 시작됩니다.',
      '공장에 도착한 부품을 조립해 완제품으로 보냅니다.',
      '완제품이 소매점에 도착했습니다. 부품 공급이 멈추면 주문이 전달되어도 아래쪽 흐름은 멈춥니다.'
    ][Math.floor(t)]);
  }
};

const airportQueue = {
  title:'검사대 앞에서는 언제 줄이 늘어날까요?',
  prompt:'승객별 대기시간은 검사 시작 시각에서 도착 시각을 뺀 값입니다. 한 검사가 길어지면 뒤에 도착한 승객의 시작도 밀립니다.',
  origin:'IE03 41~43쪽의 공항 이산사건 시뮬레이션을 검사대 한 곳에 적용했습니다. 승객은 시작 후 0분, 1분, 3분에 도착하고 도착한 순서대로 검사받는 예시입니다.',
  steps:5, controls:[slider('service','한 명의 검사 시간',2,6,2,'분',2)],
  frame({service},t){
    let available=0;
    const passengers=[0,1,3].map((arrive,i)=>{
      const start=Math.max(available,arrive),end=start+service;
      available=end;
      return {name:['가','나','다'][i],arrive,start,end};
    });
    const events=passengers.flatMap(p=>[p.arrive,p.end]).sort((a,b)=>a-b);
    const step=Math.floor(t), now=lerp(events[step],events[Math.min(5,step+1)],t-step);
    const end=events.at(-1),x=min=>68+min/end*396;
    const waiting=passengers.filter(p=>p.arrive<=now && now<p.start).length;
    let drawing=label(64,23,'승객','end',14)+label(463,23,'경과 시간 (분)','end',14);
    for(let i=0;i<=3;i++){
      const pos=x(i*end/3);drawing+=line(pos,36,pos,161)+label(pos,183,number(i*end/3));
    }
    for(const [i,p] of passengers.entries()){
      const y=51+i*40;
      drawing+=label(52,y+12,p.name,'end')+dot(x(p.arrive),y+6,3,'mark');
      if(now>=p.arrive){
        drawing+=rect(x(p.arrive),y,x(Math.min(now,p.start))-x(p.arrive),13,'queue-wait',1);
        if(now>=p.start)drawing+=rect(x(p.start),y,x(Math.min(now,p.end))-x(p.start),13,'ink',1);
        drawing+=dot(x(p.arrive),y+6,3,'mark');
      }
    }
    drawing+=line(x(now),32,x(now),158,'guide-b')+dot(x(now),32,4,'bars');
    drawing+=dot(76,210,4,'mark')+label(86,215,'도착','start',14)+rect(166,203,24,12,'queue-wait',1)+label(197,215,'대기','start',14)+rect(280,203,24,12,'ink',1)+label(312,215,'검사','start',14);
    const last=events[step],messages=[];
    for(const p of passengers){
      if(p.arrive===last)messages.push(p.name+' 도착');
      if(p.end===last)messages.push(p.name+' 검사 종료');
      if(p.start===last)messages.push(p.name+' 검사 시작');
    }
    const avg=passengers.reduce((sum,p)=>sum+p.start-p.arrive,0)/3;
    return state(drawing,`${number(last)}분에 ${messages.join(', ')}. 검사 중인 승객을 제외하고 기다리는 사람은 ${waiting}명입니다.`+(step===5?` 세 사람의 평균 대기시간은 ${number(avg,2)}분입니다.`:''));
  }
};

const projectNPV = {
  title:'한 번에 받는 120만원과 나누어 받는 140만원',
  prompt:'두 선은 최초 투자비 100만원 때문에 −100만원에서 출발합니다. 할인율을 올릴수록 7년간 나눠 받는 B안의 먼 미래 수입이 더 크게 할인됩니다.',
  origin:'IE04 16~18쪽의 투자안입니다. A는 1년 말에 120만원, B는 7년 동안 매년 말 20만원을 받습니다. 누적 순현가는 그때까지의 수입을 오늘 가치로 바꾸어 더한 뒤 최초 투자액을 뺀 값입니다.',
  steps:7,controls:[slider('rate','연 할인율',0,25,5,'%',0.5)],
  frame({rate},t){
    const discount=1+rate/100,year=Math.floor(t),a=[-100],b=[-100];
    for(let k=1;k<=7;k++){
      a.push(k===1?a[0]+120/discount:a[1]);b.push(b[k-1]+20/discount**k);
    }
    const x=k=>69+k*54,y=v=>165-(v+100)*0.86;
    let drawing=label(36,21,'누적 순현가 (만원)','start',14);
    for(const v of [-100,-50,0,40])drawing+=line(x(0),y(v),x(7),y(v),v===0?'guide-b':'axis',v===0?2:1)+label(54,y(v)+4,v,'end',13);
    for(let k=0;k<=7;k++)drawing+=label(x(k),186,k+'년','middle',13);
    for(const [values,style] of [[a,'npv-a'],[b,'npv-b']]){
      let trace=`M ${x(0)} ${y(values[0])}`;
      for(let k=1;k<=year;k++)trace+=` H ${x(k)} V ${y(values[k])}`;
      trace+=` H ${x(t)}`;drawing+=path(trace,style,3);
      drawing+=style==='npv-a'?dot(x(t),y(values[year]),4,'ink'):rect(x(t)-3,y(values[year])-3,6,6,'mark',0);
    }
    drawing+=line(65,211,93,211,'npv-a',3)+label(102,216,'A  한 번 지급','start',14)+line(265,211,293,211,'npv-b',3)+label(302,216,'B  매년 지급','start',14);
    const result=Math.max(a[7],b[7])<0?'두 안 모두 순현가가 음수여서 투자하지 않는 쪽이 유리합니다.':Math.abs(Math.max(a[7],b[7]))<1e-9?'가장 높은 순현가는 0만원으로 투자하지 않는 경우와 같습니다.':`${a[7]>b[7]?'A':'B'}의 순현가가 더 큽니다.`;
    return state(drawing,`${year}년까지 A는 ${number(a[year],2)}만원, B는 ${number(b[year],2)}만원입니다. `+(year===7?result:year===0?'아직 수입이 없어 최초 투자액만 반영했습니다.':'입금된 해의 말에만 선의 높이가 달라집니다.'));
  }
};

// Reuse the same independent draws at each setting so that changing n compares nested samples.
function normalSamples(){
  let seed=405434;
  const uniform=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296;};
  return Array.from({length:8},()=>Array.from({length:40},()=>{
    const z=Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform());
    return 100+15*z;
  }));
}
const samples=normalSamples();
const critical={10:1.833113,20:1.729133,40:1.684875};
const intervals={};
for(const n of [10,20,40]){
  intervals[n]=samples.map(row=>{
    const values=row.slice(0,n),mean=values.reduce((s,v)=>s+v,0)/n;
    const deviation=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/(n-1));
    const margin=critical[n]*deviation/Math.sqrt(n);
    return {mean,low:mean-margin,high:mean+margin};
  });
}
const span=Math.max(10,...Object.values(intervals).flat().map(v=>Math.ceil(Math.max(100-v.low,v.high-100)/5)*5));
const confidence = {
  title:'신뢰구간을 여덟 번 그리면',
  prompt:'가운데 세로선은 모평균 100, 가로선 하나는 한 표본의 90% 신뢰구간입니다. 가로선이 세로선에 닿으면 그 구간은 모평균을 포함합니다.',
  origin:'IE03 48~49쪽의 양측 t 구간을 사용합니다. 모평균 100, 표준편차 15인 정규모집단에서 뽑은 예시 자료입니다. 각 줄에서 앞의 10개, 20개 또는 40개를 사용하고 표준편차는 표본으로 추정합니다.',
  steps:7,controls:[field('size','한 표본의 관측 수',['20개','10개','40개'])],
  frame({size},t){
    const n=parseInt(size,10),rows=intervals[n],x=v=>260+(v-100)*177/span;
    const count=Math.floor(t)+1;
    let drawing=label(52,21,'표본','end',14)+label(260,21,'모평균 100')+line(260,31,260,187,'guide-b',2);
    for(let i=0;i<8;i++){
      const y=40+i*19;
      drawing+=label(53,y+4,i+1,'end',13);
      const fraction=limit(t-i+1);
      if(i>=count && fraction===0)continue;
      const {low,mean,high}=rows[i], inside=low<=100&&100<=high;
      const left=x(lerp(mean,low,fraction)),right=x(lerp(mean,high,fraction));
      const style=inside?'guide-a':'ci-miss';
      drawing+=line(left,y,right,y,style,3)+line(left,y-4,left,y+4,style)+line(right,y-4,right,y+4,style)+dot(x(mean),y,3,inside?'ink':'mark');
      if(!inside)drawing+=label(right+7,y+4,'×','start',14);
    }
    drawing+=line(x(100-span),188,x(100+span),188);
    for(const v of [100-span,100,100+span])drawing+=label(x(v),208,v);
    const covered=rows.slice(0,count).filter(v=>v.low<=100&&100<=v.high).length;
    return state(drawing,`완성한 ${count}개 구간 중 ${covered}개가 모평균 100을 포함합니다. `+(count===8?'같은 절차를 오래 반복할 때의 포함 비율이 90%입니다. 여덟 번의 결과는 표본에 따라 달라집니다.':'점은 표본평균입니다. 세로선에 닿지 않는 구간 끝에는 ×가 붙습니다.'));
  }
};

// Each row lists the other tasks that supply information to it (IE06, slide 36).
const dependencies={A:'C',B:'',C:'B',D:'EFL',E:'FHK',F:'BIL',G:'BK',H:'ADIK',I:'CFJ',J:'BCKL',K:'BC',L:'AIJK'};
const incoming='행으로 읽기 (받음)',outgoing='열로 읽기 (보냄)';
const dsm={
  title:'행을 읽을 때와 열을 읽을 때',
  prompt:'D행에는 E, F, L이 표시됩니다. 이 세 작업의 결과가 D로 들어갑니다. B열에는 C, F, G, J, K가 표시되어 B의 결과가 나가는 방향을 보여 줍니다.',
  origin:'IE06 36쪽의 A~L 작업 행렬을 사용합니다. 행은 받는 작업, 열은 보내는 작업입니다. 왼쪽에는 선택한 행 또는 열에서 연결이 있는 칸만 표시합니다.',
  steps:2,controls:[field('task','기준 작업',['D',...Object.keys(dependencies).filter(key=>key!=='D')]),field('reading','표 읽는 방향',[incoming,outgoing])],
  frame({task,reading},t){
    const receives=reading===incoming;
    const others=receives?[...dependencies[task]]:Object.keys(dependencies).filter(id=>dependencies[id].includes(task));
    let drawing='<defs><marker id="dsm-tip" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path class="ink" d="M0 0 L6 3 L0 6 Z"/></marker></defs>'+label(121,24,receives?task+'행의 표시':task+'열의 표시')+label(373,28,'정보가 흐르는 방향');
    if(!others.length)return state(drawing+label(121,120,'표시된 칸 없음')+label(374,120,'연결 없음'),`원본에서 ${task}${receives?'행':'열'}에는 다른 작업과 연결된 표시가 없습니다.`);
    const gap=Math.min(30,160/others.length);
    const Y=i=>120+(i-(others.length-1)/2)*gap;
    others.forEach((other,i)=>{
      if(receives){
        const spacing=Math.min(36,170/others.length),x=129+(i-(others.length-1)/2)*spacing;
        drawing+=label(x,89,other)+rect(x-13,99,26,26,'soft',3)+label(x,118,'×');
      }else{
        drawing+=label(98,Y(i)+5,other,'end')+rect(111,Y(i)-11,27,22,'soft',3)+label(125,Y(i)+5,'×');
      }
      const start=receives?[306,Y(i)]:[309,120],end=receives?[433,120]:[436,Y(i)];
      drawing+=line(...start,...end,'guide-a',1.5).replace('/>',' marker-end="url(#dsm-tip)"/>');
      if(t>0)drawing+=dot(lerp(start[0],end[0],limit(t/2)),lerp(start[1],end[1],limit(t/2)),4,'mark');
      drawing+=label(receives?290:449,Y(i)+5,other,receives?'end':'start');
    });
    drawing+=receives?label(30,119,task):label(125,Y(0)-19,task);
    drawing+=label(receives?449:289,125,task,receives?'start':'end');
    drawing+=label(369,223,'발신 → 수신','middle',14);
    const action=receives?`${others.join(', ')}에서 정보를 받습니다.`:`${others.join(', ')}에 정보를 보냅니다.`;
    return state(drawing,[`${task}${receives?'행에서 표시된 열':'열에서 표시된 행'}은 ${others.join(', ')}입니다.`,'점은 정보를 보내는 쪽에서 받는 쪽으로 이동합니다.',`작업 ${task}는 ${action}`][Math.floor(t)]);
  }
};

const transportRoutes = {
  title:'가로 통로 하나가 줄이는 운반 거리',
  prompt:'왼쪽 중간 지점에서 맞은편 작업장까지 두 운반차가 같은 속도로 출발합니다. 어느 쪽이 먼저 도착할까요?',
  origin:'IE07 34~35쪽의 루프형과 사다리형 배치를 단순화했습니다. 바깥 통로는 시계 방향, 가운데 가로 통로는 오른쪽 방향입니다. 짧은 구간 한 칸을 같은 시간에 지나며 정차와 혼잡은 생략했습니다.',
  steps:4, controls:[],
  frame(_,t){
    let drawing='';
    for(const [cx,shortcut] of [[128,false],[390,true]]){
      const left=cx-54,right=cx+54,mid=118,top=64,bottom=172;
      drawing+=label(cx,27,shortcut?'사다리형':'루프형');
      drawing+=path(`M${left} ${mid} V${top} H${right} V${bottom} H${left} Z`,'axis',4);
      drawing+=path(`M${cx-5} ${top-5} l7 5 l-7 5`,'guide-a');
      if(shortcut)drawing+=line(left,mid,right,mid,'axis',4)+path(`M${cx-5} ${mid-5} l7 5 l-7 5`,'guide-a');
      const route=shortcut?[[left,mid],[cx,mid],[right,mid]]:[[left,mid],[left,top],[cx,top],[right,top],[right,mid]];
      const progress=Math.min(t,route.length-1),i=Math.floor(progress),next=route[Math.min(i+1,route.length-1)];
      const x=lerp(route[i][0],next[0],progress-i),y=lerp(route[i][1],next[1],progress-i);
      const trail=route.slice(0,i+1).map(p=>p.join(' ')).join(' L');
      drawing+=path('M'+trail+' L'+x+' '+y,'guide-a',4)+rect(right-5,mid-5,10,10,'bars',0)+dot(x,y,7,'mark');
      drawing+=label(cx,207,`이동 ${number(progress)}칸`);
    }
    return state(drawing,['두 차 모두 왼쪽에서 출발해 오른쪽의 네모를 향합니다.','루프형 차는 위쪽으로 돌아가고, 사다리형 차는 가운데 통로를 가로지릅니다.','사다리형 차는 2칸 만에 도착했습니다. 같은 시간 동안 루프형 차는 위쪽 통로의 중간까지 왔습니다.','루프형 차가 오른쪽 모서리를 지납니다. 사다리형 차는 이미 도착했습니다.','루프형은 4칸, 사다리형은 2칸을 이동했습니다. 이 두 지점 사이에서는 가운데 통로가 이동 거리를 절반으로 줄입니다.'][Math.floor(t)]);
  }
};

export const processVisuals={transportRoutes,supplyFlow,airportQueue,projectNPV,confidence,dsm};
