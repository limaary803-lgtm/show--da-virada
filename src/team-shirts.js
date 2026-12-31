// Original, simplified fan jerseys based on club colour palettes, without crests,
// sponsor marks or reproductions of any official uniform.
export const TEAM_SHIRTS={
 flamengo:{name:'Flamengo',colors:['d51b26','202124'],pattern:'horizontal',trim:'202124'},
 corinthians:{name:'Corinthians',colors:['f2f1e9','25262b'],pattern:'solid',trim:'25262b'},
 palmeiras:{name:'Palmeiras',colors:['16633e','f6f3e8'],pattern:'solid',trim:'f6f3e8'},
 saopaulo:{name:'São Paulo',colors:['f4f2eb','d5262e','202124'],pattern:'double-band',trim:'202124'},
 santos:{name:'Santos',colors:['f5f3ed','25262b'],pattern:'pinstripe',trim:'25262b'},
 vasco:{name:'Vasco da Gama',colors:['202124','f3f1e8'],pattern:'sash',trim:'f3f1e8'},
 botafogo:{name:'Botafogo',colors:['25262b','f2f1ea'],pattern:'vertical',trim:'25262b'},
 fluminense:{name:'Fluminense',colors:['7e2041','f3f1e8','126f46'],pattern:'vertical',trim:'126f46'},
 gremio:{name:'Grêmio',colors:['3a9eda','20252b','f3f1e8'],pattern:'vertical',trim:'20252b'},
 internacional:{name:'Internacional',colors:['d62335','f3f1e8'],pattern:'solid',trim:'f3f1e8'},
 cruzeiro:{name:'Cruzeiro',colors:['2259c9','f3f1e8'],pattern:'solid',trim:'f3f1e8'},
 atletico_mg:{name:'Atlético Mineiro',colors:['24252a','f3f1e8'],pattern:'vertical',trim:'f3f1e8'},
 bahia:{name:'Bahia',colors:['f3f1e8','264fba','d92637'],pattern:'double-band',trim:'264fba'},
 vitoria:{name:'Vitória',colors:['24252a','ce2631'],pattern:'horizontal-wide',trim:'ce2631'},
 sport:{name:'Sport Recife',colors:['c72031','24252a'],pattern:'horizontal',trim:'e7bc38'},
 fortaleza:{name:'Fortaleza',colors:['263fa9','d62b37','f3f1e8'],pattern:'horizontal-wide',trim:'f3f1e8'},
 ceara:{name:'Ceará',colors:['26282d','f3f1e8'],pattern:'vertical-wide',trim:'26282d'},
 athletico_pr:{name:'Athletico Paranaense',colors:['c32436','25262b'],pattern:'diagonal',trim:'25262b'},
 coritiba:{name:'Coritiba',colors:['f4f2ed','16794c'],pattern:'band',trim:'16794c'},
 goias:{name:'Goiás',colors:['168247','f4f2e9'],pattern:'solid',trim:'f4f2e9'},
 atletico_go:{name:'Atlético Goianiense',colors:['c62636','222329'],pattern:'vertical-wide',trim:'222329'},
 juventude:{name:'Juventude',colors:['1e8748','f3f1eb'],pattern:'vertical',trim:'1e8748'},
 avai:{name:'Avaí',colors:['2679d2','f4f1eb'],pattern:'vertical',trim:'2679d2'},
 figueirense:{name:'Figueirense',colors:['202124','f3f1e8'],pattern:'vertical-wide',trim:'202124'},
 chapecoense:{name:'Chapecoense',colors:['16954d','f3f1e8'],pattern:'band',trim:'f3f1e8'},
 criciuma:{name:'Criciúma',colors:['ebbd26','25262b','f3f1e8'],pattern:'double-band',trim:'25262b'},
 remo:{name:'Remo',colors:['202c58','f3f1e8'],pattern:'solid',trim:'f3f1e8'},
 paysandu:{name:'Paysandu',colors:['69b8e0','f3f1e8'],pattern:'vertical',trim:'69b8e0'},
 nautico:{name:'Náutico',colors:['d42b39','f3f1e8'],pattern:'vertical',trim:'d42b39'},
 santa_cruz:{name:'Santa Cruz',colors:['d22839','24252a','f3f1e8'],pattern:'horizontal',trim:'24252a'}
};
export const teamTopValues=Object.keys(TEAM_SHIRTS).map(k=>'team_'+k);
export function teamShirt(top){return typeof top==='string'&&top.startsWith('team_')?TEAM_SHIRTS[top.slice(5)]||null:null}
export function jerseyColor(j,x,y){
 const colors=j.colors,n=colors.length,idx=i=>colors[((i%n)+n)%n],base=colors[0];
 switch(j.pattern){
 case 'horizontal':return idx(Math.floor((y-.83)/.068));
 case 'horizontal-wide':return idx(Math.floor((y-.83)/.105));
 case 'vertical':return idx(Math.floor((x+.23)/.065));
 case 'vertical-wide':return idx(Math.floor((x+.21)/.105));
 case 'pinstripe':return Math.abs((Math.abs(x)*100)%9-4.5)<1.15?colors[1]:base;
 case 'band':return y>1.07&&y<1.16?colors[1]:base;
 case 'double-band':return y>1.13&&y<1.19?colors[1]:y>1.07&&y<=1.13?(colors[2]||colors[1]):base;
 case 'sash':return Math.abs(y-1.105+x*.85)<.06?colors[1]:base;
 case 'diagonal':return idx(Math.floor((y+x*.8-.77)/.13));
 default:return base;
 }
}
