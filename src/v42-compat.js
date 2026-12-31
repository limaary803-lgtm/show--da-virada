import {visualNprModel,eventNprModel} from './npr-original.js';
// Presentation-only fallback for a participant who joined during V43.
// Never alters reservations, saved preferences, leader identities or the database.
const models={cf450mt:'cf400',cb500xreal:'cb500x',xt660r:'lander',moto197:'s1000',moto58:'hayabusa'};
const helmets={racinghelmet:'norisk',helmetred:'sl2',helmetcustom:'uvex',helmetsenna:'integral3d'};
export const compatibleModel=id=>models[id]||id;
export const compatibleHelmet=id=>helmets[id]||id;
export function compatibleLook(o={}){
 const result={...o};
 if(o.model)result.model=eventNprModel(compatibleModel(visualNprModel(o)));
 if(o.helmet)result.helmet=compatibleHelmet(o.helmet);
 if(o.passenger_helmet)result.passenger_helmet=compatibleHelmet(o.passenger_helmet);
 return result;
}
