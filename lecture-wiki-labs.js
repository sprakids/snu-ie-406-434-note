import {number,limit,lerp,line,dot,rect,label,path,slider,field,state} from './lecture-drawing.js';

const bottleneck = {
  title:'검사 기계를 늘리면 몇 명이 먼저 나갈까요?',
  prompt:'한 시간에 검사를 마친 환자가 9명이고 다음 시간에 진료할 수 있는 환자가 6명이면, 3명이 검사와 진료 사이에 남습니다.',
  origin:'IE01 7~11쪽, 교재 27쪽의 시스템 관점을 병원 사례에 적용했습니다. 환자 12명이 대기하고 검사 후에만 진료를 받습니다. 한 시간의 검사와 그다음 한 시간의 진료를 차례로 셉니다.',
  steps:2,controls:[slider('capacity','검사 가능 인원',2,12,9,'명')],
  frame({capacity},t){
    const screened=capacity, served=Math.min(screened,6);
    let d=label(84,37,'검사 전')+label(259,37,'검사 후 대기')+label(434,37,'진료 완료');
    for(let c=0;c<3;c++)d+=rect(17+c*175,54,133,125,'soft');
    for(let i=0;i<12;i++){
      const start=i%4*23+48, y=83+Math.floor(i/4)*32;
      const first=i<screened?175*limit(t):0;
      const second=i<served?175*limit(t-1):0;
      d+=dot(start+first+second,y,8,i<served?'ink':'mark');
    }
    const step=Math.floor(t);
    return state(d,[`검사를 기다리는 환자가 12명입니다. 먼저 ${capacity}명을 검사할 예정입니다.`,`검사 ${screened}명이 끝났습니다. 그중 한 시간 안에 진료도 받을 수 있는 사람은 최대 6명입니다.`,`진료 완료 ${served}명, 검사 후 대기 ${screened-served}명, 검사 전 대기 ${12-screened}명입니다. 세 수의 합은 12명입니다.`][step]);
  }
};
const cases=['넓은 촬영 공간','밖에서 잘 안 보이는 입구','인근 가족 고객 증가','인근 경쟁점 개업'];
const swot={
  title:'사진관 사례를 두 축에 놓기',prompt:'사진관의 넓은 촬영실은 내부 강점, 경쟁점 개업은 외부 위협입니다. 두 기준이 만나는 칸에 각 사례가 놓입니다.',
  origin:'IE02 10~11쪽의 SWOT 축과 사진관 사례를 사용합니다. 가족 고객 증가와 경쟁점 개업은 기회와 위협의 차이를 보여 주는 보충 사례입니다.',
  steps:2,controls:[field('example','사례',cases)],
  frame({example},t){const i=cases.indexOf(example), col=i>=2?1:0,row=i%2;const x=col?358:177,y=row?161:86;
    let d=label(177,37,'내부')+label(358,37,'외부')+label(49,90,'유리')+label(49,166,'불리');
    for(const [a,b,txt] of [[0,0,'강점 S'],[1,0,'기회 O'],[0,1,'약점 W'],[1,1,'위협 T']]){
      const xx=93+a*180,yy=51+b*74;d+=rect(xx,yy,168,66,'soft')+label(xx+84,yy+38,txt);
    }
    d+=dot(lerp(260,x,limit(t)),lerp(42,y+18,limit(t-1)),7,'mark');
    return state(d,[`‘${example}’의 원인은 어디에 있을까요?`,`${col?'상권에서 생긴 외부 조건':'사진관 안에서 정해지는 내부 조건'}이므로 ${col?'오른쪽':'왼쪽'} 열을 봅니다.`,`고객을 모으는 목표에 ${row?'불리':'유리'}해서 ${['강점','약점','기회','위협'][i]}입니다. 두 기준을 함께 써야 한 칸이 결정됩니다.`][Math.floor(t)]);
  }
};
const inventory={
  title:'내일 아침으로 넘어가는 재고',prompt:'아침 재고 10포에 새로 들인 쌀을 더하고 실제 판매한 양을 빼면 다음 날로 넘어갈 재고가 됩니다.',
  origin:'IE03 32~33쪽의 재고 상태식을 구입, 판매, 마감 순서로 그렸습니다. 재고를 넘은 수요는 그날 판매하지 못한 것으로 가정합니다.',
  steps:3,controls:[slider('buy','당일 입고',0,10,4,'포'),slider('demand','당일 수요',0,20,6,'포')],
  frame({buy,demand},t){
    const sold=Math.min(10+buy,demand),level=10+buy*limit(t)-sold*limit(t-1);
    let d=label(250,39,'창고 재고 (1칸 = 1포)');for(let i=0;i<20;i++){const x=49+(i%10)*43,y=65+Math.floor(i/10)*45;d+=rect(x,y,31,32,'track',3)+rect(x,y,31*limit(level-i),32,i<10?'ink':'bars',3);}
    d+=label(260,190,`현재 ${number(level,0)}포`);
    return state(d,['아침 재고 10포에서 시작합니다.',`${buy}포 입고 후 판매 가능한 재고는 ${10+buy}포입니다.`,`수요 ${demand}포 중 실제로 ${sold}포를 팝니다. 충족하지 못한 수요는 ${demand-sold}포입니다.`,`오늘 마감 ${10+buy-sold}포가 내일의 시작 재고가 됩니다. 10 + ${buy} − ${sold} = ${10+buy-sold}입니다.`][Math.floor(t)]);
  }
};
const coin={
  title:'동전 두 번을 확률분포로 접기',prompt:'앞면 확률을 바꾸면 네 경로 중 어느 경로가 가장 무거워질까요?',
  origin:'IE03 35쪽의 독립적인 두 번 던지기입니다. 기본 50%는 공정한 동전이며 슬라이더로 편향된 동전도 비교합니다.',
  steps:2,controls:[slider('heads','앞면 확률',0,100,50,'%')],
  frame({heads},t){const p=heads/100, probabilities=[(1-p)**2,p*(1-p),p*(1-p),p*p], counts=[0,1,1,2], grouped=[probabilities[0],probabilities[1]+probabilities[2],probabilities[3]];
    let d='';for(let i=0;i<4;i++){const y=50+i*42,Y=58+counts[i]*62;d+=label(18,y+5,['뒤뒤','뒤앞','앞뒤','앞앞'][i],'start')+label(86,y+5,number(probabilities[i]*100,1)+'%')+line(120,y,275,Y);d+=dot(lerp(120,275,limit(t)),lerp(y,Y,limit(t)),5,'mark');}
    for(let k=0;k<3;k++){const y=58+k*62;d+=label(287,y+5,`${k}개`,'start')+rect(326,y-9,108,16,'track')+rect(326,y-9,108*grouped[k]*limit(t-1),16,'ink')+label(442,y+5,number(grouped[k]*100,1)+'%','start',13);}
    return state(d,['네 경로의 확률은 두 던지기에서 해당 면이 나올 확률을 곱합니다.','앞뒤와 뒤앞은 모두 앞면 1개에 연결됩니다. 앞면 1개의 확률은 그 두 경로의 확률을 더한 값입니다.',`앞면 0개, 1개, 2개의 확률은 차례로 ${grouped.map(v=>number(100*v,1)+'%').join(', ')}입니다. 반올림 전 합은 100%입니다.`][Math.floor(t)]);
  }
};
const compound={
  title:'단리와 복리가 갈라지는 시점',prompt:'100만원에 연 10%를 적용하면 2년 뒤 단리는 120만원, 복리는 121만원입니다. 두 번째 해부터 첫해 이자에도 이자가 붙습니다.',
  origin:'IE04 9~10쪽의 단리와 복리 예시를 5년까지 연장합니다. 매년 말 이자가 붙고 중도 입출금은 없습니다.',
  steps:5,controls:[slider('rate','연 이자율',0,20,10,'%')],
  frame({rate},t){const r=rate/100, a=n=>100*(1+n*r),b=n=>100*(1+r)**n, max=Math.max(110,Math.ceil(b(5)/10)*10);
    const X=n=>54+n*70,Y=v=>173-(v-100)*125/(max-100);
    let d=line(54,34,54,174)+line(54,174,418,174)+label(58,27,'금액 (만원)','start')+label(54,195,'0년');
    for(const value of [100,(100+max)/2,max])d+=line(54,Y(value),408,Y(value),'axis',1)+label(46,Y(value)+4,number(value),'end',13);
    for(let i=1;i<=5;i++)d+=label(X(i),195,i+'년');
    const k=Math.floor(t),u=t-k;
    for(const [fn,cl] of [[a,'guide-b'],[b,'guide-a']]){
      const v=lerp(fn(k),fn(Math.min(k+1,5)),u);const pts=Array.from({length:k+1},(_,i)=>[X(i),Y(fn(i))]);pts.push([X(t),Y(v)]);
      const stroke=path('M'+pts.map(q=>q.join(' ')).join(' L'),cl,3);
      d+=(cl==='guide-b'?stroke.replace('<path ','<path stroke-dasharray="5 3" '):stroke)+dot(X(t),Y(v),4,cl==='guide-a'?'ink':'bars');
    }
    d+=label(260,221,'점선  단리       실선  복리');
    return state(d,`${k}년 말 단리 ${number(a(k),2)}만원, 복리 ${number(b(k),2)}만원입니다. ${k<2?'첫해까지는 같은 원금에 이자가 붙습니다.':'복리에서는 지난 이자도 다음 이자를 벌어 두 잔액의 차이가 '+number(b(k)-a(k),2)+'만원입니다.'}`);
  }
};
const dice={
  title:'주사위 두 개로 위험 분산 보기',prompt:'1,000원 이하를 받을 확률은 한 번 던지면 1/6이고 두 눈의 평균을 쓰면 두 번 모두 1이어야 하므로 1/36입니다.',
  origin:'IE04 25쪽의 공정하고 서로 독립인 주사위 사례입니다. 지급액은 눈 또는 두 눈의 평균에 1,000원을 곱한 금액입니다.',
  steps:2,controls:[slider('ceiling','이하 지급액',1000,6000,1000,'원',500)],
  frame({ceiling},t){let count=0,d=label(100,29,'주사위 하나')+label(348,29,'두 주사위의 조합 36개');
    for(let a=1;a<=6;a++){const one=a*1000<=ceiling;d+=rect(48+(a-1)%3*36,68+Math.floor((a-1)/3)*39,29,28,one&&t>=1?'bars':'track')+label(62+(a-1)%3*36,87+Math.floor((a-1)/3)*39,a);
      for(let b=1;b<=6;b++){const yes=(a+b)*500<=ceiling;if(yes)count++;d+=dot(284+(b-1)*27,53+(a-1)*25,7,yes&&t>1+(a-1)/7?'bars':'track');}}
    const single=Math.floor(ceiling/1000);d+=label(100,192,`${single} / 6`)+label(350,211,`${count} / 36`);
    return state(d,['왼쪽은 6개 눈, 오른쪽의 각 점은 첫째 눈과 둘째 눈의 한 쌍입니다.',`한 번 던질 때 지급액이 ${number(ceiling)}원 이하인 경우는 ${single}/6입니다.`,`두 눈의 평균을 쓰면 같은 조건은 ${count}/36입니다. 평균 지급액은 두 방법 모두 3,500원입니다.`][Math.floor(t)]);
  }
};
const reach={
  title:'같은 선반에 누가 닿을까요?',prompt:'최대 도달 높이가 150, 170, 190 cm인 세 사람 중 가장 짧은 사람의 한계인 150 cm가 모두 닿을 수 있는 최고 위치입니다.',
  origin:'IE05 11~15쪽의 도달 범위 설계를 설명하기 위한 가상 이용자 3명입니다. 각자의 최고 도달 높이는 150, 170, 190cm로 정했습니다.',
  steps:3,controls:[slider('height','손잡이 높이',120,205,175,'cm')],
  frame({height},t){const Y=v=>188-(v-100)*1.44;
    let d=line(43,Y(height),468,Y(height),'guide-b',2)+label(468,Math.max(25,Y(height)-7),`손잡이 ${height}cm`,'end');
    const limits=[150,170,190];limits.forEach((v,i)=>{const x=107+134*i, frac=limit(t-i);d+=line(x,188,x,Y(v),'axis',4)+dot(x,Y(v),5)+dot(x,lerp(188,Y(Math.min(height,v)),frac),7,height<=v?'ink':'mark')+label(x,213,`최대 ${v}cm`);});
    const n=limits.filter(v=>v>=height).length;return state(d,Math.floor(t)===3?`손잡이 ${height}cm에는 세 사람 중 ${n}명이 닿습니다. 모두 닿는 최고 위치는 가장 짧은 도달 높이인 150cm입니다.`:`손잡이 선이 최대 도달 높이보다 위에 있는 사람은 손이 닿지 않습니다. 각 세로선 끝은 그 사람의 최대 도달 높이입니다.`);
  }
};
const spec={
  title:'75초 기준을 바꾸면 합격도 바뀔까요?',prompt:'70초와 80초의 평균은 75초입니다. 평균 기준은 통과하지만 두 사람 모두 75초 이내여야 한다면 80초 기록이 기준을 넘습니다.',
  origin:'IE06 22쪽의 평균 조립시간 75초 기준을 적용합니다. 첫 번째 70초와 두 번째 기본값 80초는 비교용 기록입니다.',
  steps:2,controls:[slider('seconds','두 번째 기록',50,100,80,'초')],
  frame({seconds},t){const avg=(70+seconds)/2, X=n=>75+(n-50)*7.5;
    let d=line(75,162,450,162)+line(X(75),36,X(75),164,'guide-b',3)+label(X(75),27,'기준 75초');
    [50,60,70,80,90,100].forEach(v=>d+=label(X(v),185,v));
    const one=70, two=lerp(70,seconds,limit(t));d+=dot(X(one),76,7,'ink')+label(X(one),63,'첫째 70초')+dot(X(two),105,7,'mark')+label(X(two),132,`둘째 ${number(two,0)}초`);
    if(t>1)d+=dot(lerp(X(two),X(avg),limit(t-1)),162,8,'bars')+label(X(avg),213,`평균 ${avg}초`);
    return state(d,['측정 대상은 조립에 걸린 시간이고 단위는 초입니다. 가로 기준선은 75초입니다.',`두 기록은 70초와 ${seconds}초입니다. 첫 기록은 기준보다 5초 짧고 두 번째 기록은 ${seconds<=75?"기준 이내":"기준 초과"}입니다.`,`평균 기준은 ${avg}초로 ${avg<=75?'합격':'미달'}, 모든 사람 기준은 최댓값 ${Math.max(70,seconds)}초로 ${Math.max(70,seconds)<=75?'합격':'미달'}입니다.`][Math.floor(t)]);
  }
};
const schedule={
  title:'직렬과 병렬의 완료 시점',prompt:'4일 작업과 3일 작업을 한 팀씩 동시에 시작하면 4일, 앞 작업이 끝난 뒤 다음 작업을 시작하면 7일이 걸립니다.',
  origin:'IE06 42쪽의 직렬과 병렬 구조를 작업 A 4일, B 기본 3일인 예로 설명합니다. 각 작업에는 별도 인력을 배치합니다.',
  steps:4,controls:[field('dependency','선행 조건',['A가 끝나야 B 시작','두 작업 동시 시작']),slider('days','B 작업 기간',1,6,3,'일')],
  frame({dependency,days},t){const start=dependency==='두 작업 동시 시작'?0:4,finish=Math.max(4,start+days),time=finish*t/4,X=n=>74+n*38;
    let d=label(58,78,'A','end')+label(58,135,'B','end');
    for(const [i,s,w] of [[0,0,4],[1,start,days]]){const y=57+i*57;d+=rect(X(s),y,w*38,28,'track')+rect(X(s),y,38*limit(time-s,0,w),28,i?'bars':'ink');}
    for(let i=0;i<=10;i+=2)d+=label(X(i),181,i+'일');d+=line(X(time),36,X(time),153,'guide-a');
    return state(d,`시작 후 ${number(time)}일입니다. A는 0~4일, B는 ${start}~${start+days}일입니다. 전체 일정은 ${start?'두 작업의 기간을 더한':'더 오래 걸리는 작업의 기간인'} ${finish}일입니다.`);
  }
};
const order={
  title:'주문이 닿는 위치 옮기기',prompt:'재고생산에서는 주문 뒤 배송만 남습니다. 주문 후 조립에서는 미리 만든 부품을 조립하는 시간도 고객이 기다립니다.',
  origin:'IE07 5~7쪽의 주문 분기점을 네 단계로 단순화했습니다. 자재 확보 2일, 부품 제작 3일, 조립 2일, 배송 1일은 실습용 시간입니다.',
  steps:4,controls:[field('method','생산방식',['완제품 재고 (MTS)','주문 후 조립 (ATO)','주문 후 생산 (MTO)'])],
  frame({method},t){const cut=method.includes('MTS')?3:method.includes('ATO')?2:1, tasks=['자재 확보','부품 제작','조립','배송'],days=[2,3,2,1],remaining=days.slice(cut).reduce((a,b)=>a+b,0);
    let d='';for(let i=0;i<4;i++){const x=25+i*121;d+=rect(x,73,109,60,i<cut?'soft':'track')+label(x+54,110,tasks[i])+label(x+54,157,i<cut?'미리 수행':days[i]+'일 대기','middle',13);}
    const x=19+cut*121;d+=line(x,53,x,138,'guide-b',3)+label(x,41,'주문')+dot(25+t*118,182,6,'mark');
    return state(d,`${method}에서는 ${tasks[cut]}부터 주문 뒤에 진행합니다. 주문 후 시간은 ${days.slice(cut).join(' + ')} = ${remaining}일입니다.`);
  }
};
const balance={
  title:'조립 라인의 빈 시간',prompt:'사이클 12분에 각 작업장 부하가 얼마나 가까운지로 배치 효과를 비교합니다. 한 작업장이 10분 일을 하면 그 주기의 빈 시간은 2분입니다.',
  origin:'IE07 39쪽에 나온 A 4분, B 5분, C 2분, D 10분, E 3분과 사이클 12분을 그대로 사용합니다.',
  steps:3,controls:[field('layout','배치',['직선 배치','U자 배치'])],
  frame({layout},t){const groups=layout==='직선 배치'?[[['A',4],['B',5]],[['C',2],['D',10]],[['E',3]]]:[[['A',4],['B',5],['E',3]],[['C',2],['D',10]]];let d=label(280,30,'각 작업장의 한 사이클 = 12분');
    groups.forEach((row,i)=>{const y=55+i*49;d+=label(73,y+20,'작업장 '+(i+1),'end')+rect(88,y,336,28,'track');let elapsed=0;for(const [name,n] of row){const w=28*limit(12*limit(t/3)-elapsed,0,n);d+=rect(88+elapsed*28,y,w,28,i%2?'bars':'ink',2);if(w>19)d+='<text x="'+(88+elapsed*28+w/2)+'" y="'+(y+19)+'" text-anchor="middle" class="bar-letter" font-size="13">'+name+'</text>';elapsed+=n;}d+=label(434,y+20,elapsed+'분','start',14);});
    return state(d,`${groups.length}개 작업장이 쓸 수 있는 시간은 ${12*groups.length}분입니다. 작업 24분, 빈 시간 ${12*groups.length-24}분, 효율은 24 ÷ ${12*groups.length} = ${number(200/groups.length)}%입니다.`);
  }
};
export const wikiLabs={bottleneck,swot,inventory,coin,compound,dice,reach,spec,schedule,order,balance};
