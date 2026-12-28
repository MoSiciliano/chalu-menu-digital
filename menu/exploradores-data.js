'use strict';
// Image contract: set src + alt when a verified asset arrives. presentation may be
// 'photo', 'overhead' or 'cutout'; transparent assets are never given a photo frame.
// null is an explicit missing photograph, never a substituted product photograph.
const coffeeExploration = [
 {menuName:'Espresso', image:{src:null,alt:'',presentation:'overhead'}},
 {menuName:'Flat white', image:{src:null,alt:'',presentation:'overhead'}},
 {menuName:'Capuccino', label:'Cappuccino', image:{src:'assets/cappuccino.webp',alt:'Cappuccino de Chálu en taza roja',presentation:'photo'}},
 {menuName:'Latte', image:{src:null,alt:'',presentation:'overhead'}},
 {menuName:'Mocaccino', image:{src:null,alt:'',presentation:'overhead'}}
];
const sweetExploration = [
 {name:'Cookies',description:'Gruesas, con distintos rellenos.',price:null,priceStatus:'demo',image:{src:'assets/cookies.webp',alt:'Cookies de Chálu sobre platos',presentation:'photo'}},
 {name:'Matilda',description:'Chocolate, capa sobre capa.',price:null,priceStatus:'demo',image:{src:'assets/matilda.webp',alt:'Porción de torta Matilda de chocolate',presentation:'photo'}},
 {name:'Laminados',description:'Hojaldre con distintos rellenos y terminaciones.',price:null,priceStatus:'demo',image:{src:'assets/medialunas.webp',alt:'Laminados dorados de Chálu',presentation:'photo'}}
];
