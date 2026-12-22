// Серіал «Не відповідай»: межі сегментів. [id, фраза-початок, зсув у кадрах]. Кожен сегмент = окреме завантаження сторінки.
export const PLAN={
 1:[['home',null,0],['vanish','gone',-8],['rule','rule',-8],['day','day',-8],['shop','shop',-6],['chase','early',-8],['radio','radio',-20]],
 2:[['road',null,0],['station','wagon',-10],['window','nina',-8]],
 3:[['supper',null,0],['morning','plates',-26]],
 4:[['rain',null,0],['river','sleeve',-8],['hall','open',-8],['studio','dust',-8]],
 5:[['roof',null,0],['valley','lights',-14],['after','notalone',-12],['morse','morse',-6],['last','dont',-8]],
 6:[['hut',null,0],['shout','took',-8],['vista','lights',-8],['gate','go',-8]],
 7:[['yard',null,0],['house','baby',-14],['morning','sign',-10]],
 8:[['cellar',null,0],['sky','sky',-8],['flood','came',-8],['off','scared',-8],['waits','waits',-8],['walkout','first',-8],['hold','hold',-8]],
 9:[['two',null,0],['answer','tymko',-8]],
 10:[['siege',null,0],['mic','mic',-8],['dawn','people',-14],['porch','silent',-10]],
};
export function segRanges(ep,T){ const fps=T.fps||30, P=PLAN[ep], st=P.map(([id,ph,o])=>ph?Math.round(T.phrases.find(p=>p.id===ph).start*fps)+o:0);
  return P.map(([id],i)=>({id,f0:st[i],f1:i+1<P.length?st[i+1]:T.frames})); }
