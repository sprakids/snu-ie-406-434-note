import {line, dot, label, rect, path, slider, field, state, number, limit} from './lecture-drawing.js';

const shadowPrice = {
  title: '키위 한 개의 그림자가격', prompt: '딸기 40개에서 키위를 30개에서 31개로 늘리면 최대 이익은 4,500원에서 4,610원으로 증가합니다. 추가 키위 1개의 그림자가격은 110원입니다.',
  origin: 'IE03 13~23쪽. 두 자원을 모두 쓰는 연속형 최적해를 유지하는 구간 안에서 비교합니다.',
  controls: [slider('kiwi','키위 재고',20,40,30,'개')], steps: 3,
  frame({kiwi}, t) {
    const k = 30 + (kiwi-30)*t/3, x = (3*k-40)/10, y = (80-k)/10, profit = 500*x+400*y;
    const px = n => 56+n*30, py = n => 193-n*15;
    const constraint = (k1,k2,max,cls) => line(px(0),py(max/k2),px(max/k1),py(0),cls,2);
    // Clip long intercepts at the plot edges, keeping the resource slopes intact.
    const drawing = '<defs><clipPath id="juice-plot"><rect x="56" y="24" width="420" height="170"/></clipPath></defs>'+
      line(56,193,478,193)+line(56,193,56,22)+label(454,219,'새콤 (잔)')+label(69,16,'달콤 (잔)')+
      '<g clip-path="url(#juice-plot)">'+constraint(4,2,k,'guide-a')+constraint(2,6,40,'guide-b')+'</g>'+
      dot(px(x),py(y),6,'mark')+label(px(x)+12,py(y)-11,'최적점','start')+
      label(366,32,'키위 4x+2y = '+number(k))+label(366,55,'딸기 2x+6y = 40');
    return state(drawing,'새콤 '+number(x)+'잔, 달콤 '+number(y)+'잔. 최대이윤 '+number(profit,0)+'원, 기준 4,500원 대비 '+number(profit-4500,0)+'원입니다.');
  }
};

const sampleMeans = {
  title: '동전 한 번의 결과와 여러 번의 평균', prompt: '공정한 동전 한 번의 앞면 비율은 0 또는 1입니다. 여러 번 던져 낸 비율은 1/2 주변에 더 자주 모입니다.',
  origin: 'IE03 38~39쪽의 표본평균을 공정한 동전의 독립 시행으로 설명합니다. 막대 높이는 이항분포에서 구한 정확한 확률이며 두 그림의 세로 눈금은 같습니다.',
  controls: [field('size','한 표본의 동전 던지기 횟수',['2','4','8','16','32'])], steps: 2,
  frame({size},t) {
    const n=Number(size), y=182, h=190;
    let d=label(125,29,'한 번의 결과')+label(382,29,n+'번 결과의 평균');
    for(const left of [34,286]) {
      d+=line(left,y,left+190,y)+line(left,y,left,y-128)+label(left,y+19,'0')+
        label(left+190,y+19,'1')+label(left+95,y+42,'앞면 비율')+label(left-5,y-h*.5,'50%','end',11);
    }
    d+=rect(34,y-h/2,5,h/2,'ink',1)+rect(219,y-h/2,5,h/2,'ink',1);
    let probability=2**(-n);
    for(let k=0;k<=n;k++) {
      const height=h*probability*limit(t,0,1), width=Math.min(9,140/n);
      d+=rect(286+(190-width)*k/n,y-height,width,height,'bars',1);
      probability*= (n-k)/(k+1);
    }
    if(t>1)d+=line(381,50,381,y,'guide-b',1);
    return state(d,'모집단은 0과 1에 각각 50%입니다. '+n+'번 평균의 기댓값은 0.5, 표준오차는 0.5/√'+n+' ≈ '+number(.5/Math.sqrt(n),3)+'입니다.');
  }
};

const queueWait = {
  title: '이용률과 평균 대기시간', prompt: '평균 처리시간이 3분인 창구에서 원본의 변동계수를 적용하면 이용률 60%의 평균 대기는 약 1.09분, 90%에서는 약 6.54분입니다.',
  origin: 'IE08 표시 19~20쪽, PDF 27~28쪽. 선착순 단일 창구의 안정 상태에서 평균 대기를 근사합니다. 원본의 처리시간 표준편차 2분을 평균 3분으로 나누어 반올림 전 변동계수를 사용합니다.',
  controls: [slider('use','창구 이용률',1,99,60,'%'),slider('arrival','도착간격 변동계수',0,2,.2,'배',.01),slider('serviceSpread','처리시간 표준편차',0,6,2,'분',.01)],
  steps: 3,
  frame({use,arrival,serviceSpread,service=serviceSpread/3},t) {
    const variability=3*(arrival**2+service**2)/2;
    const wait=u=>variability*u/(1-u);
    const u=use/100, w=wait(u), active=u*t/3;
    const top=Math.max(20,Math.ceil(w/10)*10);
    const x=u=>56+421*u, y=w=>183-128*w/top;
    const until=Math.min(.99,top/(top+variability));
    const points=['M'+x(0)+' '+y(0)];
    for(let i=1;i/100<until;i++)points.push('L'+x(i/100)+' '+y(wait(i/100)));
    points.push('L'+x(until)+' '+y(wait(until)));
    let d=line(56,183,480,183)+line(56,183,56,52)+path(points.join(' '),'npv-a')+
      label(65,28,'대기 (분)')+label(44,187,'0','end')+label(44,59,String(top),'end')+
      label(56,207,'0%')+label(466,207,'100%')+label(265,225,'이용률')+
      dot(x(active),y(wait(active)),6,'mark');
    return state(d,'이용률 '+use+'%에서 평균 대기 '+w.toFixed(2)+'분, 평균 흐름시간 '+(w+3).toFixed(2)+'분입니다. 이용률 배수는 '+(u/(1-u)).toFixed(2)+'이고 처리시간 변동계수는 '+service.toFixed(3)+'입니다.');
  }
};

const orderQuantile = {
  title: '부족비용이 달라지면 주문량도 바뀔까요?', prompt: '부족 단가가 3, 초과 단가가 1이면 임계비율은 3/4입니다. 누적확률이 처음 0.75에 도달하거나 넘어서는 주문량을 선택합니다.',
  origin: 'IE08 표시 33~34쪽, PDF 45~46쪽의 단일기간 모형. 수요가 10, 20, 30개일 확률을 0.2, 0.5, 0.3으로 놓고 기대손실을 계산합니다.',
  controls: [slider('under','한계부족비용',1,10,3,'천원'),slider('over','한계초과비용',1,10,1,'천원')], steps: 3,
  frame({under,over},t) {
    const ratio=under/(under+over), q=ratio<=.2?10:ratio<=.7?20:30;
    const x=n=>60+11*n, y=p=>186-130*p, level=y(ratio);
    const d=line(60,186,474,186)+line(60,186,60,47)+label(67,24,'누적확률')+
      path('M60 186 H170 V160 H280 V95 H390 V56 H466','npv-a')+
      line(60,level,60+405*limit(t),level,'guide-b')+
      [10,20,30].map((n,i)=>label(x(n),208,String(n))+label(x(n)+5,y([.2,.7,1][i])-8,[20,70,100][i]+'%','start',12)).join('')+
      label(427,229,'수요 (개)')+(t>=2?dot(x(q),level,6,'mark'):'');
    return state(d,'임계비율 '+number(ratio*100,1)+'%. 누적확률이 이 값 이상인 첫 수량은 '+q+'개입니다. 한 개가 남을 때 '+over+'천원, 부족할 때 '+under+'천원의 손실을 비교합니다.');
  }
};
export const modelLabs={shadowPrice,sampleMeans,queueWait,orderQuantile};
