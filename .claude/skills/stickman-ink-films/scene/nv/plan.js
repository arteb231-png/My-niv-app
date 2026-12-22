// Серіал «Не відповідай»: межі сегментів. [id, фраза-початок, зсув у кадрах]. Кожен сегмент = окреме завантаження сторінки.
export const PLAN={
 1:[['home',null,0],['vanish','gone',-8],['rule','rule',-8],['day','day',-8],['shop','shop',-6],['chase','early',-8],['radio','radio',-20]],
 2:[['road',null,0],['station','wagon',-10],['window','nina',-8]],
 3:[['supper',null,0],['morning','plates',-26]],
 4:[['rain',null,0],['river','sleeve',-8],['hall','open',-8],['studio','dust',-8]],
 5:[['roof',null,0],['valley','lights',-14],['after','notalone',-12],['morse','morse',-6],['last','dont',-8]],
};
export function segRanges(ep,T){ const fps=T.fps||30, P=PLAN[ep], st=P.map(([id,ph,o])=>ph?Math.round(T.phrases.find(p=>p.id===ph).start*fps)+o:0);
  return P.map(([id],i)=>({id,f0:st[i],f1:i+1<P.length?st[i+1]:T.frames})); }
