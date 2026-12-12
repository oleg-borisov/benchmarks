import { direction } from './geography.js'
const view=(name,x,z,tx,tz,pitch=.12)=>({name,x,z,yaw:direction(x,z,tx,tz),pitch})
export const places=[
  view('Дворцовая площадь',57,48,-46,-72,.132),
  view('Зимний дворец',-25,-18,-65,-87,.13),
  view('Арка Главного штаба',48,58,79,105,.225),
  view('Перед аркой',72,84,86,111,.23),
  view('Штаб гвардейского корпуса',30.0225,-89.2259,70.585,-120.14,.204),
  view('У Александровской колонны',-19,30,0,0,.46),
  view('Западная сторона площади',-189.19,54.64,-239,56,.123),
  view('Восточная сторона площади',81,-40,-22,-48,.09),
]
export function initialPlace(value){
  if(typeof value!=='string'||!/^\d+$/.test(value))return 0
  const i=Number(value)
  return places[i]?i:0
}
