'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const {stops,clamp,dist}=Zone;
 // Inspect the 3D meshes from street level. These are live camera positions,
 // never the fixed photographic mode. The same links also work offline.
 const details=[
  {id:'sunshine',name:'Детский сад № 3',view:[320.896,186.619,329.511,3.54,163.444],text:'«Солнышко», проспект Ленина, 16-А. Над окнами тёмные зубцы, вдоль дорожки металлические веера. Форма ограды и горки видна на снимке 1975 года. Проём в ограде показан условно.'},
  {id:'sunshine-piano',name:'Пианино за окном',view:[325.062,167.332,324.316,1.301,166.117],text:'У красного игрушечного пианино остались не все клавиши. Оно снято в «Солнышке» в январе 2019 года. В какой именно комнате, неизвестно. Входа внутрь нет.'},
  {id:'sunshine-court',name:'Двор «Солнышка»',view:[333.928,124.064,337.379,3.161,135.046],text:'Между двумя крыльями лежит ствол. За ним два встречных марша ведут на наружные площадки второго этажа. Привязка снимка к этому двору предположительная.'},
  {id:'svitliachok',name:'Магазин «Світлячок»',view:[605.226,498.345,605.517,2.44,471.669],text:'Дружби Народів, 2-А. Угловой витраж и простенки сверены с цветным разворотом 1974–1975 годов. Наружный проход связывает магазин с улицей и автостанцией.'},
  {id:'catering',name:'МСЧ-126 · пищеблок',view:[701.34,-90.629,703.421,2.38,-98.70],text:'Дворовой корпус по отдельной серии снимков: навес над входом, открытые ступени и плитка. Соседняя молочная кухня не подменена; помещения закрыты.'},
  {id:'neurology',name:'МСЧ-126 · неврология',view:[612,-133.5,623.92,4.528,-120.97],text:'По наружной лестнице можно подняться под открытый второй этаж и спуститься с другой стороны. На снимках видны мозаичные опоры и ограждение. Палаты не восстановлены.'},
  {id:'ivushka',name:'Детский сад № 2',view:[479.427,269.075,462.001,3.411,264.961],text:'«Ивушка». Голубые рамы и ромбы над окнами видны на снимке 1976 года. Здесь показан уже заброшенный сад. На наружную площадку второго этажа можно подняться по лестнице.'},
  {id:'ivushka-shade',name:'Навес «Ивушки»',view:[455.705,288.673,449.926,2.751,289.967],text:'Под волнистой кровлей можно пройти насквозь. Навес и плакучая ива видны на архивных снимках. Точные места и сохранность после эвакуации неизвестны.'},
  {id:'ivushka-breach',name:'Пролом в «Ивушке»',view:[406.689,259.424,410.156,2.733,264.151],text:'На снимке, опубликованном в 2021 году, под плитой зажаты металлические спинки. Точное крыло и дата обрушения неизвестны. Внутрь прохода нет.'},
  {id:'music',name:'Музыкальная школа',view:[234.405,-158.054,236.714,3.98,-173.452],text:'Курчатова, 4А. Пройдите вдоль рельефа «Музыка», чтобы увидеть выступы и ниши. Под ним четыре каменные опоры. Между открытыми створками можно подойти к внутренней двери. Зал и классы закрыты.'},
  {id:'friendship',name:'Детский сад № 6',view:[240.45,685.852,252.275,3.98,685.04],text:'«Дружба». Под переходом между крыльями можно пройти во двор. Низкая перемычка в его торце стоит на земле и закрыта.'},
  {id:'friendship-window',name:'Круглое окно лоджии',view:[291.357,697.591,288.922,1.299,693.997],text:'Светлая кайма, голубой откос и деревянные двери по фотографиям ноября 2020 года. На лоджию можно выйти со стороны фасада. Выбор крыла условный.'},
  {id:'friendship-yard',name:'Кирпичная крепость',view:[315.106,673.284,319.889,1.311,674.069],text:'Площадка «Дружбы». Розовая крепость и голубой домик воссозданы по одному снимку. Их положение во дворе приблизительное. Арка детская, взрослый не проходит.'},
  {id:'golden-key',name:'Детский сад № 7',view:[-236.26,166.839,-260.292,3.456,173.837],text:'«Золотой ключик». За низким парапетом верхняя стена отступает вглубь. Терраса и розовая плитка видны на снимке 2010 года. Точные размеры неизвестны.'},
  {id:'golden-key-window',name:'Окно спальни',view:[-242.174,193.575,-244.066,1.325,195.581],text:'За разбитым окном видны металлические кроватки. Их форму подсказали фотографии «Золотого ключика», а расположение комнаты в этом крыле условное. Внутрь прохода нет.'},
  {id:'school4',name:'Школа № 4',view:[-829.678,-238.016,-820.822,2.106,-244.843],text:'Спортивная, 5А. Под залом проходит открытая галерея. По ней можно пройти насквозь или выйти на площадку между опорами. К двум закрытым дверям ведут ступени. Их высота и число восстановлены приблизительно.'},
  {id:'childrens-clinic',name:'Детская поликлиника',view:[-304.606,68.885,-311.126,3.546,61.001],text:'Лазарева, 5. Высокое крыло с семью пролётами и низкая пристройка восстановлены по проекту и фото. Есть наружный обход; внутри помещения не воссозданы.'},
  {id:'housewares',name:'Магазин «Товары для дома»',view:[-570.1696776500482, -475.16540556579776, -575.3385564193659, 5.119, -448.42968428755097],text:'На архивном фасаде магазина в квартале «Культтовары» читается «Товары для дома». Вход, остекление и технадстройка воссозданы отдельно. Столовая и аптека к этой модели не относятся.'},
  {id:'olympia',name:'Кафе «Олимпия»',view:[-200.46571,-322.94882,-189.94616,2.4,-317.27795],text:'Набережная, 6. На снимках 2013 года у низкого крыла остались три буквы вывески. Пройдите вдоль открытого фасада к кирпичному тамбуру. Служебные помещения не воссозданы.'},
  {id:'goldfish-path',name:'Тропа к детсаду № 13',view:[-1174.04,-253.66,-1212.76,1.77,-266.83],text:'От проспекта Строителей идите по колеям. На первой развилке держитесь правее, а за поворотом налево увидите сад. До конца тропы 240 м.'},
  {id:'goldfish',name:'«Золотая рыбка»',view:[-1323.654,-356.227,-1317.885,1.61,-351.076],text:'Белые стены и голубой навес детсада № 13 по фотографиям разных лет. Можно пройти под навес. Его положение и рисунок на стене приблизительны.'},
  {id:'goldfish-toy',name:'Сломанный велосипед',view:[-1320.346,-351.811,-1318.936,.499,-350.871],text:'Под гнутой рамой ещё видна пружина. На фотографиях велосипед менял место. Здесь он на дощатом настиле, как на снимке Андре Йоссе.'},
  {id:'school1',name:'Школа № 1',view:[407.002,7.734,416.474,6.901,24.464],text:'Дружбы Народов, 15А. Во дворе виден обвал 2005 года. В стене слева уцелела батарея, справа лестничная клетка со стеклоблоками. Ещё два обвала произошли только в 2013 году. Осмотр снаружи.'},
  {id:'birch',name:'Магазин «Берёзка»',view:[580.685172624417, 148.50214901896896, 569.6892920859353, 3.54, 133.55840078823914],text:'Дружбы Народов, 18. Фасад с ромбовидными панелями показан по архивному снимку до позднего обрушения. Можно подняться на крыльцо; зал закрыт.'},
  {id:'books',name:'Магазин «Книги»',view:[538.8123731852605, 533.4874130725003, 512.4540666405899, 3.39, 529.3475005013009],text:'Дружбы Народов, 1А. На архивных снимках это самостоятельный одноэтажный магазин, а не пятиэтажка. Рядом другой контур библиотеки.'},
  {id:'yablonka',name:'Детский сад № 15',view:[-115.201,-850.125,-96.651,3.311,-845.02],text:'«Яблонька», позднее лаборатория «Радэк». Узкая площадка держится на двух трубах. Под ней можно пройти. Сторона здания выбрана приблизительно.'},
  {id:'yablonka-canopy',name:'Обрушенный козырёк',view:[-81.207,-850.1,-87.873,1.92,-850.631],text:'Стойки остались на месте, волнистый лист сорвался и лёг на раму. Реконструкция по виду от 1 ноября 2017 года. Проход внутрь закрыт.'},
  {id:'solnechny',name:'Профилакторий «Солнечный»',view:[1075,-127,1069,6.42,-159],text:'Наружный вид восстановлен по фотографиям. Можно обойти корпуса и подойти к навесу. Планировка помещений не воссоздана.'},
  {id:'solnechny-canopy',name:'Навес «Солнечного»',view:[1075,-146,1080,3.54,-158],text:'Стойки, козырёк, проёмы и ступени смоделированы отдельно, а не перенесены с общего шаблона.'},
  {id:'lastivka',name:'Гостиница «Ласточка»',view:[988,-154,988,4.17,-175],text:'Фасад и боковые балконы сверены с архивным снимком. Позднее состояние обратной стороны известно хуже.'},
  {id:'bus-station',name:'Автовокзал',view:[593.7897,543.0525,610.8015,2.52,547.8192],text:'Улица Энтузиастов, 2. Под низким навесом видна надпись на стекле. Наклонный фасад из двадцати секций восстановлен по архивным снимкам. Задняя часть здания показана условно.'},
  {id:'kindergarten',name:'ДС № 4 · панно',view:[20.292, 527.637, 13.186, 3.349, 520.959],text:'Воссозданный объёмный мотив петушка на стене. Узоры и утраты плитки опираются на фото 2015 года, но раскладка условная.'},
  {id:'kindergarten-door',name:'Вход в детсад № 4',view:[20.0, 513.315, 16.837, 3.254, 503.433],text:'Можно подняться по наружной лестнице к дверям. Вестибюль не реконструировался.'},
  {id:'playground',name:'Площадка детсада № 4',view:[12.083, 545.479, 11.016, 1.254, 539.184],text:'Горки, навес, качели и дуга воссозданы по фотографиям. Их расположение внутри площадки приблизительное.'},
  {id:'maternity',name:'МСЧ-126 · роддом',view:[759, -60.4, 765, 3.83, -46.5],text:'Отдельный длинный корпус: козырьки, остекление и ступени сверены по старым и новым кадрам. Осмотр снаружи.'},
  {id:'infectious',name:'МСЧ-126 · кирпичный корпус',view:[680.8, -49, 668, 3.7, -58],text:'Подход к рампе, кирпичные стены и отдельные оконные переплёты. Интерьеры не моделировались.'},
  {id:'market',name:'Центральный универмаг',view:[-64.883, 56.535, -74.327, 2.78, 65.855],text:'Проёмы витрины открыты, за ними видны стойки, ограда и синие указатели. Вход и наружный угол ресторана восстановлены по старым и новым снимкам.'},
  {id:'market-porch',name:'Под навесом универмага',view:[-70.043,64.153,-83.437,1.83,69.085],text:'Свет сквозь открытые витрины, ограда и вид на первый зал. Глубокие служебные помещения не моделировались.'},
  {id:'market-restaurant',name:'Угол ресторана',view:[-59.443, 29.138, -88.188, 5.63, 21.712],text:'Часть общего здания универмага: отдельные проёмы, мощение и надстройка. Точные отметки и служебные помещения не установлены.'},
  {id:'yubileyny',name:'Дом быта «Юбилейный»',view:[-382.85,-229.38,-405.4,9.3,-213.88],text:'Ленточные окна, два узких вертикальных ряда и входной навес воссозданы по архивной фотографии. У южного угла видны открытые опоры по снимку 2016 года. Осмотр снаружи.'},
  {id:'cityhall',name:'Горисполком',view:[126.771,-103.738,128.546,5.1,-118.874],text:'Главный вход и обшивка разрушенного козырька восстановлены по старым и новым снимкам. Осмотр снаружи.'},
  {id:'communications',name:'Городской узел связи',view:[-159.312,72.961,-166.227,6,53.539],text:'Цвета панно восстановлены по снимку МАГАТЭ 10 октября 2010 года. У панно отдельные объёмные грани, а не плоская фотография. Осмотр снаружи.'},
  {id:'shore-walk',name:'Проход у набережной',view:[515.02083,-229.71688,490.05768,1.52,-235.6895],text:'Каменная стенка огибает площадь у речного вокзала. Справа за ней залив, слева под навесом проход к Набережной. Высота стенки взята с карты, отдельные камни и плиты показаны приблизительно.'},
  {id:'pier',name:'Пассажирская пристань',view:[521.66219,-257.32337,506.46279,1.42,-265.1397],text:'Длинную часть причала можно пройти до самого конца. На снимках 2019 года видны откинутая над водой секция и просвет в перилах. Вернуться к кафе можно по лестнице.'},
  {id:'terminal',name:'Речной вокзал',view:[488.56,-215.47,484.84,3.98,-230.12],text:'За залом ожидания поднимается застеклённая диспетчерская. На площади уцелела будка «Квас». Формы сверены со снимками 2008 и 2014 годов, положение будки примерное.'},
  {id:'mayak',name:'Скамьи и «Маяк»',view:[-39.24,-16.84,-44.74,1.3,-16.97],text:'Цветные опоры фонарей и скамьи у клумбы перед ДК «Энергетик» восстановлены по старым снимкам. Точное положение и сохранность каждого предмета неизвестны.'},
  {id:'colonnade',name:'Колоннада у ДК',view:[6.684,-60.156,7.83,2.77,-82.714],text:'Двенадцать опор между «Энергетиком» и рестораном. Обойдите среднюю колонну с любой стороны, чтобы выйти в парк. Форма навеса восстановлена по снимкам 2007–2016 годов. Облик торцевого окна и сплошной потолок под рёбрами кровли предположительны.'},
  {id:'fountains',name:'Фонтаны у ДК',view:[-39.22,-14.2,-36.67,1.58,-24.19],text:'Две чаши повторяют контуры на карте. Наклонную плиту и просвет под ней видно и на архивных кадрах, и на фотографиях 2018 года. Глубина чаш условная.'},
  {id:'cobra',name:'Уличная «Кобра»',view:[78.25,45.78,74.82,7.65,44.45],text:'Светильники этой серии видны у «Белого дома» до аварии и спустя годы. Точка опоры взята с карты, но отождествить её со столбом на фотографии один к одному нельзя.'},
  {id:'hospitalwing',name:'МСЧ-126 · уличное крыло',view:[531,-10,560,8.5,1],text:'На крыше четырёхэтажного крыла восстановлены объёмные буквы украинской надписи. Какие из них ещё держались в 2010 году, неизвестно.'},
  {id:'hospital126',name:'МСЧ-126 · главный корпус',view:[572,-57,593,6,-59],text:'Пятиэтажный корпус с выступающей входной галереей. Фасады восстановлены по фотографиям разных лет. Осмотр снаружи.'},
  {id:'cinema',name:'Кинотеатр «Прометей»',view:[313.849,-187.89,300.172,3.8,-195.501],text:'Вывеска, вход и объёмный барельеф воссозданы по историческим снимкам и фотографиям разных лет. Зал внутри не моделировался.'},
  {id:'boats',name:'Качели-лодочки',view:[-126.871,-204.976,-135.296,2.699,-203.858],text:'На снимках 2013 года под стальными цветками видны пустые крепления. Жёлтые корпуса лежат среди сломанных досок. Подойти можно со стороны торца.'},
  {id:'crest',name:'Дом с гербом',view:[-254,-37,-302,19,3],text:'Одна из шестнадцатиэтажных башен: характерный рельеф, сдвоенные лоджии, наружные пролёты. Фасадная геометрия сверена с фотографией этого адреса.'},
  {id:'lazareva',name:'Дом с буквами',view:[-167,66,-211,16,96],text:'Улица Лазарева. На кровле видны отдельные металлические буквы на раме, внизу — выступы и лоджии из снимков конкретного дома.'},
  {id:'cafe',name:'Кафе «Припять»',view:[517.33,-195.36,529.46,3.43,-205.05],text:'Наклонные окна и вывеска восстановлены по фотографиям. Изгиб террасы взят с карты. Рисунок витражей условный.'},
  {id:'chamomile',name:'Карусель «Ромашка»',view:[-133.2,-215.36,-133.2,2.44,-224.5],text:'По фотографиям 2013 и 2016 годов. Можно подняться на настил и рассмотреть изогнутые подвесы и парные сиденья. Размеры оценочные.'},
  {id:'dodgems',name:'Внутри автодрома',view:[-152.44,-163.182,-157.268,.183,-171.516],text:'Профили машинок и фермы павильона восстановлены по фотографиям 2006–2018 годов. Эмаль и мох взяты со снимков Hnapel, расстановка машин условная.'},
  {id:'school2',name:'Школа № 2',view:[-112.638,394.68,-120.932,4.377,383.298],text:'Курчатова, 29. Под козырьком открыта правая дверь. Пройдите в вестибюль, поверните направо вдоль двора. Вход в кабинет у голубой перегородки. Размещение помещений приблизительное.'},
  {id:'lab2',name:'Кабинет химии · школа № 2',view:[-114.888,374.685,-116.039,1.825,374.773],text:'На столе учебные модели кристаллических решёток. Предметы и занавески восстановлены по фотографиям chernobylzone, а место кабинета в здании выбрано условно.'},
  {id:'school3',name:'Школа № 3',view:[-498.104,-122.689,-492.129,3.825,-104.989],text:'Спортивная, 14. Прямо через вестибюль во двор. Справа в застеклённом коридоре первая открытая дверь ведёт в класс. Расположение комнат приблизительное.'},
  {id:'classroom',name:'Класс школы № 3',view:[-502.67,-84.452,-500.093,1.305,-77.007],text:'Парты, скамьи и открытые шкафы воссозданы по фотографии Shanomag 2011 года. Из класса можно выйти в коридор, к вестибюлю и во двор.'},
  {id:'school5',name:'Школа № 5',view:[-247.71,-672.4,-232.5,4.78,-680.18],text:'Школа 1985 года: дворовый корпус, открытый первый ярус и ажурный фасад по проекту 222-1-278 и фото 2021 года. Можно пройти под галереей.'},
  {id:'wheel-booth',name:'Будка у колеса',view:[-102.65,-248.35,-106.14,1.24,-249.69],text:'Конструкция и детали будки восстановлены по наземной фотографии Hnapel 2018 года. Это модель, не точный фотоскан.'},
  {id:'booth',name:'Таксофон',view:[66.21,75.38,67.43,1.21,73.02],text:'Детали и краска будки восстановлены по фото 2016 года. Телефон внутри показан условно.'},
  {id:'bench',name:'Скамейка',view:[66.87,79.48,64.7,.58,80.8],text:'Фотоскан похожей скамьи по 35 снимкам. Это пример уличной мебели, не обмер конкретного места.'},
  {id:'whitehouse',name:'Балконы',view:[76.85,97.47,97.75,20.5,85.5],text:'Стены и ограждения юго-западного фасада «Белого дома» частично восстановлены по фотографии 2018 года.'}
 ];
 const canvas=$('frame'),map=$('map'),ctx=map.getContext('2d'),data=window.PRIPYAT_MAP;
 const evidenceGroups={documentedLandmark:'individual',photo:'individual',diagram:'individual',pair:'series',seriesModel:'series',studyModel:'series'};
 const evidenceColors={individual:'#9cd8c7',series:'#e9be78',uncertain:'#757d87'};
 const evidenceGroup=b=>evidenceGroups[window.siteEvidence(b)]||'uncertain';
 const evidenceCounts={individual:0,series:0,uncertain:0};
 for(const b of data.buildings)evidenceCounts[evidenceGroup(b)]++;
 const coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
 const audio=new Zone.Soundscape();
 const photos=window.createPhotoSphere(), photoMark=[6.9,26.2];
 let walkZoom=1;
 const viewPointers=new Map();
 let renderer,player,mode='loading',previous='intro',current=stops[0],last=0,dirt=true,ready=false,still=false;
 let noticeTimeout,stickId,drag,lockHint=false;
 const mapState={x:-72,z:-150,width:1240};
 const walkArea=Zone.cityArea(data),mapMax=Math.max(walkArea.maxX-walkArea.minX,walkArea.maxZ-walkArea.minZ)+130;
 const show=(id,on)=>$(id).hidden=!on;
 const pauseFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 function stage(label,n){$('stage').textContent=label;$('bar').style.width=n+'%'}
 function toast(text,ms=2300){
   clearTimeout(noticeTimeout);$('notice').textContent=text;show('notice',true);
   noticeTimeout=setTimeout(()=>show('notice',false),ms);
 }
 function nearStop(){
   let best=stops[0],d=Infinity;
   for(const s of stops){
    if(!!s.shore!==!!player.shore)continue;
    const value=dist(player.x,player.z,s.view[0],s.view[1]);if(value<d){best=s;d=value}
   }
   return best;
 }
 function openSphere(forced) {
   if(!['atlas','walk','intro'].includes(mode))return;
   const target=ready?(mode==='atlas'?previous:mode):'atlas';
   const label=target==='atlas'?'К карте':target==='walk'?'К прогулке':'В начало';
   const scene=forced || (player.shore?'shore':'square');
   const oldFocus=document.activeElement;
   panel('panorama');
   photos.open(scene,label,()=>{
     panel(target);
     if(ready)resize();
     if(!oldFocus?.closest('[hidden]') && oldFocus?.tagName==='BUTTON')oldFocus.focus({preventScroll:true});
   });
 }
 function panel(next){
   if(next==='atlas'||next==='panel')previous=mode==='intro'?'intro':'walk';
   mode=next;
   show('loading',false);show('intro',mode==='intro');show('atlas',mode==='atlas');show('panel',mode==='panel');
   show('controls',ready&&(mode==='intro'||mode==='walk'&&!still));show('touchPad',coarse&&mode==='walk'&&!still);
   show('veil',mode==='panel'||mode==='atlas');show('notice',false);
   if(mode!=='walk'){
     if(document.pointerLockElement)document.exitPointerLock();
     if(player.clear)player.clear();
     clearStick();drag=null;viewPointers.clear();
   }
   if(mode==='atlas'){
     current=nearStop();$('description').textContent=current.text;
     for(const btn of $('locations').children)btn.classList.toggle('current',btn.dataset.stop===current.id);
     resetMap();$('atlas').scrollTop=0;
   }
   if(mode==='atlas'||mode==='panel'){
     const dialog=$(mode);dialog.querySelector('.close').focus({preventScroll:true});
   }else if(mode==='intro')document.activeElement?.blur();
   else document.activeElement?.blur();
   audio.volume(mode==='walk');
   last=performance.now();dirt=true;
 }
 function lock(){
   if(coarse||document.pointerLockElement||!canvas.requestPointerLock)return;
   try{const p=canvas.requestPointerLock();if(p?.catch)p.catch(()=>{})}catch{}
 }
 function enter(grab=false){
   if(!ready)return;
   audio.unlock().then(()=>audio.volume(mode==='walk'));
   still=false;panel('walk');
   if(grab)lock();
 }
 function close(){
   if(!ready)return;
   if(previous==='intro')panel('intro');else enter(false);
 }
 function relocate(stop,play=true){
   if(!player.go(stop))return toast('Место занято. Выберите точку рядом.');
   current=stop;walkZoom=1;
   renderer.place(player.shore);
   resize();dirt=true;
   if(play){enter(false);toast(stop.name)}
 }
 function resize(){
   if(!renderer||!player||mode==='panorama')return;
   if(mode==='atlas')drawMap();
   $('resolution').textContent=renderer.resize($('quality').value);
   setWalkZoom(walkZoom);
 }
 // The perspective lens can be adjusted without opening the photosphere or
 // stopping the walker. Only the field of view changes, not speed or position.
 function setWalkZoom(value){
   const portrait=innerWidth<innerHeight;
   const base=portrait?(player.shore?75:82):(player.shore?49:61);
   walkZoom=clamp(value,1,3.8);
   renderer.cam.fov=Math.atan(Math.tan(base*Math.PI/360)/walkZoom)*360/Math.PI;
   renderer.cam.updateProjectionMatrix();dirt=true;
   canvas.dataset.zoom=walkZoom.toFixed(2);
 }
 function resetMap(){
   mapState.x=-70;mapState.z=-160;mapState.width=1280;
   if(!player.shore&&(Math.abs(player.x)>535||Math.abs(player.z)>570)){
     mapState.width=mapMax-60;
     if(walkArea.box.length>1){mapState.x=(walkArea.minX+walkArea.maxX)*.5;mapState.z=(walkArea.minZ+walkArea.maxZ)*.5}
   }
   drawMap();
 }
 function landmark(s){
   if(s.id==='hotel')return [66.8,-106.9];
   if(s.id==='square')return [-41,-45];
   return [s.view[0],s.view[1]];
 }
 function drawMap(){
   const w=map.width,k=w/mapState.width;
   const X=x=>w*.5+(x-mapState.x)*k,Z=z=>w*.5+(z-mapState.z)*k;
   function path(points){
    ctx.beginPath();
    for(let i=0;i<points.length;i++){
     const x=X(points[i][0]),y=Z(points[i][1]);
     if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
   }
   function dot(x,y,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle='#212824';ctx.fillRect(0,0,w,w);
   ctx.strokeStyle='#495147';ctx.lineWidth=2;ctx.beginPath();
   for(const [[a,b],[c,d]] of walkArea.segments){ctx.moveTo(X(a),Z(b));ctx.lineTo(X(c),Z(d))}ctx.stroke();
   for(const parcel of data.areas){
     path(parcel.points);ctx.fillStyle={water:'#344b53',wood:'#2a362a',park:'#364336',pedestrian:'#46453c',stadium:'#394530'}[parcel.type]||'#303831';ctx.fill();
   }
   if(renderer?.city.riverPier){
     const {deck,apron}=renderer.city.riverPier;
     for(const points of [apron,deck]){path(points);ctx.fillStyle='#867863';ctx.fill()}
   }
   ctx.lineCap=ctx.lineJoin='round';
   for(const r of data.roads){
    path(r.points);ctx.lineWidth=Math.max(1,(Zone.streetWidth[r.type]||3)*k);
    ctx.strokeStyle=ctx.lineWidth>=4?'#686860':'#414c45';ctx.stroke();
   }
   if(renderer?.city.shoreWalk&&(mapState.width<=900||current?.id==='shore-walk')){
     const {wall,approach}=renderer.city.shoreWalk;
     path(approach);ctx.lineWidth=Math.max(1.6,1.55*k);ctx.strokeStyle='#928775';ctx.stroke();
     path(wall);ctx.lineWidth=Math.max(1.7,.42*k);ctx.strokeStyle='#c2ab8b';ctx.stroke();
   }
   const evidence=$('evidenceToggle').checked;
   for(const house of data.buildings){
    path(house.points);ctx.fillStyle=evidence?evidenceColors[evidenceGroup(house)]:house.landmark?'#c5b99d':'#898c80';ctx.fill();
    for(const hole of house.holes||[]){path(hole);ctx.fillStyle='#212824';ctx.fill()}
   }
   map.dataset.layer=evidence?'evidence':'street';
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 27px Arial';
   for(let i=0;i<stops.length;i++){
    const s=stops[i];if(s.shore)continue;
    const [a,b]=landmark(s),x=X(a),y=Z(b);
    dot(x,y,25,'#232823');dot(x,y,21,current===s?'#ffe9b8':'#ddac67');
    ctx.fillStyle='#282615';ctx.fillText(String(i+1),x,y+1);
   }
   // Only the city photograph is georeferenced. The station panorama
   // remains separate from both the fictional river bank and the city plan.
   ctx.save();ctx.translate(X(photoMark[0]),Z(photoMark[1]));
   dot(0,0,22,'#1c2824');dot(0,0,18,'#c7e9dd');
   ctx.fillStyle='#182421';ctx.fillRect(-12,-7,24,16);ctx.fillRect(-5,-10,10,5);
   dot(0,1,6,'#c7e9dd');dot(0,1,3,'#182421');ctx.restore();
   if(!player.shore){
     const x=X(player.x),y=Z(player.z);
     ctx.save();ctx.translate(x,y);ctx.rotate(-player.yaw);
     ctx.fillStyle='#ffffffac';ctx.beginPath();ctx.moveTo(-10,-25);ctx.lineTo(0,-48);ctx.lineTo(10,-25);ctx.closePath();ctx.fill();ctx.restore();
     dot(x+16,y+16,11,'#172223');dot(x+16,y+16,7,'#b3fff5');
   }
   ctx.fillStyle='#e2e4d9';ctx.font='28px monospace';ctx.fillText('С ↑',w-59,51);
   const m=mapState.width>1600?250:mapState.width>650?100:50;
   ctx.fillRect(28,w-38,k*m,3);ctx.textAlign='left';ctx.fillText(m+' м',28,w-65);
   map.dataset.location=player.shore?'bank':player.x.toFixed(2)+','+player.z.toFixed(2);
 }
 function changeZoom(factor){
   mapState.width=clamp(mapState.width*factor,210,mapMax);drawMap();
 }
 function jump(px,pz){
   const x=(px-.5)*mapState.width+mapState.x,z=(pz-.5)*mapState.width+mapState.z;
   const hit=stops.filter(s=>!s.shore&&dist(x,z,...landmark(s))<mapState.width*.030).sort((a,b)=>dist(x,z,...landmark(a))-dist(x,z,...landmark(b)))[0];
   const toPhoto=dist(x,z,...photoMark);
   if(toPhoto<mapState.width*.027&&(!hit||toPhoto<dist(x,z,...landmark(hit))))return openSphere('square');
   if(hit)return selectStop(hit);
   if(!ready)return toast('Трёхмерная прогулка требует WebGL 2.');
   if(!walkArea.contains(x,z))return toast('Это за краем модели. Выберите точку ближе к центру.');
   relocate({name:'На улицах Припяти',view:[x,z,x-40*Math.sin(player.yaw),2,z-40*Math.cos(player.yaw)]});
 }
 function selectStop(stop){
   if(!ready){
     current=stop;$('description').textContent=stop.text;
     for(const btn of $('locations').children)btn.classList.toggle('current',btn.dataset.stop===current.id);
     if(!stop.shore){mapState.x=stop.view[0];mapState.z=stop.view[1];mapState.width=680}
     drawMap();return;
   }
   relocate(stop);
 }
 function setAtlas(){
  for(const id of ['openPanorama','atlasPanorama','panoButton'])$(id).onclick=()=>openSphere();
  addEventListener('keydown',e=>{
    if(e.code==='KeyV'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&mode!=='panorama'){
      e.preventDefault();openSphere();
    }
  });
  for(const [i,s] of stops.entries()){
   const button=document.createElement('button');button.dataset.stop=s.id;
   const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');
   button.append(num,s.name);button.onclick=()=>selectStop(s);
   button.onmouseenter=button.onfocus=()=>{$('description').textContent=s.text};
   $('locations').append(button);
  }
  for(const s of details){
   const b=document.createElement('button');b.textContent=s.name;b.dataset.inspect=s.id;
   b.onclick=()=>selectStop(s);
   b.onmouseenter=b.onfocus=()=>{$('description').textContent=s.text};
   $('studies').append(b);
  }
  for(const item of $('evidenceLegend').children)item.append(' · '+evidenceCounts[item.dataset.tier]);
  $('evidenceToggle').onchange=()=>{show('evidenceLegend',$('evidenceToggle').checked);drawMap()};
  $('more').onclick=()=>changeZoom(.64);$('less').onclick=()=>changeZoom(1/.64);
  $('center').onclick=()=>{
   if(player.shore)return resetMap();
   mapState.x=player.x;mapState.z=player.z;mapState.width=680;drawMap();
  };
  map.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY>0?1.19:.84)},{passive:false});
  let grab;
  map.onpointerdown=e=>{
    map.setPointerCapture(e.pointerId);
    grab={x:e.clientX,z:e.clientY,a:mapState.x,b:mapState.z,moved:false};
  };
  map.onpointermove=e=>{
    if(!grab)return;
    const dx=e.clientX-grab.x,dz=e.clientY-grab.z;
    if(Math.hypot(dx,dz)>4)grab.moved=true;
    if(!grab.moved)return;
    const k=mapState.width/map.getBoundingClientRect().width;
    mapState.x=clamp(grab.a-dx*k,walkArea.minX+60,walkArea.maxX-60);mapState.z=clamp(grab.b-dz*k,walkArea.minZ+60,walkArea.maxZ-60);drawMap();
  };
  map.onpointerup=e=>{
   if(grab&&!grab.moved){const r=map.getBoundingClientRect();jump((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
   grab=null;
  };
  map.onpointercancel=()=>{grab=null};
 }
 function apply(){
   if(!renderer)return;
   const u=renderer.finish.uniforms,ev=+$('exposure').value;
   $('ev').textContent=(ev>0?'+':'')+ev.toFixed(1)+' EV';
   u.ev.value=2**ev;u.lens.value=+$('lens').value;u.sharp.value=+$('sharp').value;
   u.shafts.value=$('shafts').checked;
   renderer.hemi.intensity=$('bounce').checked?1.26:.34;
   renderer.reflections=$('reflections').checked;
   renderer.torch.intensity=$('torch').checked?118:0;
   $('torchButton').setAttribute('aria-pressed',String($('torch').checked));
   player.motion=+$('motion').value;
   const enabled=$('sound').checked;
   const begin=!audio.enabled&&enabled;
   audio.enabled=enabled;
   if(begin)audio.unlock();
   audio.volume(mode==='walk');dirt=true;
 }
 function toggle(id){$(id).checked=!$(id).checked;apply()}
 async function full(){
   try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    else throw Error();
   }catch{toast('Полный экран недоступен в этом браузере.')}
 }
 function photo(){
   if(!ready)return;
   renderer.lastMirror=-Infinity;
   renderer.draw(player,performance.now()/1000);
   canvas.toBlob(blob=>{
    if(!blob)return toast('Не удалось создать кадр.');
    const a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.download='Pripyat-'+nearStop().id+'-'+Date.now()+'.jpg';
    a.href=url;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),20000);
    toast('Кадр без интерфейса · '+$('resolution').textContent);
   },'image/jpeg',.95);
 }
 function clearStick(){
   $('stick').firstElementChild.style.transform='';stickId=null;$('duck').setAttribute('aria-pressed','false');
   if(player){player.jx=player.jy=0}
 }
 function controls(){
  $('start').onclick=()=>enter(true);
  $('settingsButton').onclick=()=>panel('panel');
  $('openAtlas').onclick=$('atlasButton').onclick=()=>panel('atlas');
  $('resume').onclick=()=>enter(false);
  $('veil').onclick=close;
  document.querySelectorAll('.close').forEach(b=>b.onclick=close);
  $('reset').onclick=()=>{relocate(stops[0],false);panel('intro')};
  $('torchButton').onclick=()=>toggle('torch');
  $('fullscreen').onclick=full;$('capture').onclick=$('photo').onclick=photo;
  if(!document.fullscreenEnabled)$('fullscreen').hidden=true;
  $('panel').querySelectorAll('input').forEach(input=>input.oninput=apply);
  $('quality').onchange=resize;
  const relief=$('surveyTerrain');
  relief.checked=new URLSearchParams(location.search).get('terrain')==='survey';
  relief.onchange=()=>{
   const uri=new URL(location.href);
   if(relief.checked)uri.searchParams.set('terrain','survey');else uri.searchParams.delete('terrain');
   if(current?.id)uri.hash=current.id;
   location.assign(uri);
  };
  addEventListener('resize',resize);
  addEventListener('keydown',e=>{
    if(!ready||mode==='panorama'||e.metaKey||e.altKey||e.ctrlKey)return;
    const k=e.code;
    if(mode==='panel'||mode==='atlas'){
      if(k==='Escape'||k==='KeyM'&&mode==='atlas'){e.preventDefault();close()}
      return;
    }
    if(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyW','KeyS','KeyA','KeyD','KeyC','ShiftLeft','ShiftRight'].includes(k)){
      e.preventDefault();if(mode==='intro')enter(false);player.held.add(k);return;
    }
    if(mode==='walk'&&['Equal','NumpadAdd','Minus','NumpadSubtract','Digit0','Numpad0'].includes(k)){
      e.preventDefault();
      setWalkZoom(k.endsWith('0')?1:walkZoom*(k==='Equal'||k==='NumpadAdd'?1.2:1/1.2));return;
    }
    if(e.repeat)return;
    if(k==='Escape'&&mode==='walk')panel('panel');
    if(k==='KeyM')panel('atlas');
    if(k==='KeyF')e.shiftKey?full():toggle('torch');
    if(k==='KeyG')toggle('bounce');
    if(k==='KeyP')photo();
    if(k==='KeyH'&&mode==='walk'){still=!still;show('controls',!still);show('touchPad',coarse&&!still)}
  });
  addEventListener('keyup',e=>player.held.delete(e.code));
  addEventListener('blur',()=>{player.clear();clearStick();drag=null;viewPointers.clear()});
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&mode==='walk')panel('panel');
  });
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement&&mode==='walk')panel('panel');
  });
  document.addEventListener('pointerlockerror',()=>{
    if(!lockHint){lockHint=true;toast('Удерживайте мышь и тяните для обзора.')}
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas&&mode==='walk')player.look(e.movementX*.00235/walkZoom,e.movementY*.00235/walkZoom);
  });
  canvas.addEventListener('wheel',e=>{
    if(mode!=='walk')return;
    e.preventDefault();
    const dy=e.deltaY*(e.deltaMode===1?15:e.deltaMode===2?250:1);
    setWalkZoom(walkZoom*Math.exp(-clamp(dy,-300,300)*.0019));
  },{passive:false});
  canvas.onpointerdown=e=>{
    if(mode!=='walk'||document.pointerLockElement||viewPointers.size>=2)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
    viewPointers.set(e.pointerId,drag);
  };
  canvas.onpointermove=e=>{
    const point=viewPointers.get(e.pointerId);
    if(!point||mode!=='walk')return;
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    point.travel+=Math.hypot(dx,dy);
    if(viewPointers.size===2){
      const other=Array.from(viewPointers.values()).find(p=>p!==point);
      const old=Math.max(9,Math.hypot(point.x-other.x,point.y-other.y));
      const now=Math.max(9,Math.hypot(e.clientX-other.x,e.clientY-other.y));
      setWalkZoom(walkZoom*now/old);
    }else{
      const factor=(e.pointerType==='touch'?.0045:.0035)/walkZoom;
      player.look(dx*factor,dy*factor);
    }
    point.x=e.clientX;point.y=e.clientY;
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    const point=viewPointers.get(e.pointerId);
    viewPointers.delete(e.pointerId);drag=null;
    if(point&&point.travel<4&&e.pointerType==='mouse'&&e.type==='pointerup'&&mode==='walk')lock();
  };
  const stick=$('stick');
  function joystick(e){
    if(e.pointerId!==stickId||mode!=='walk')return;
    const r=stick.getBoundingClientRect(),rx=e.clientX-r.left-r.width/2,ry=e.clientY-r.top-r.height/2;
    const scale=Math.max(r.width*.37,Math.hypot(rx,ry));
    player.jx=rx/scale;player.jy=ry/scale;
    stick.firstElementChild.style.transform='translate('+player.jx*r.width*.29+'px,'+player.jy*r.height*.29+'px)';
  }
  stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e)};
  stick.onpointermove=joystick;
  stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===stickId)clearStick()};
  $('duck').onclick=()=>{player.crouch=!player.crouch;$('duck').setAttribute('aria-pressed',String(player.crouch))};
 }
 let lastPaint=-Infinity,previousFrame=-Infinity,wasMoving=false;
 const painted=[Infinity,Infinity,Infinity,Infinity,Infinity,Infinity];
 function animate(now){
   const dt=clamp((now-last)/1000,0,.36);last=now;
   if(mode==='walk'&&!document.hidden){
     if(player.walk(dt))audio.step(player.shore?'paving':player.field.ground(player.x,player.z));
     const moving=Math.abs(painted[0]-player.x)+Math.abs(painted[1]-player.z)+Math.abs(painted[2]-player.y)>.001||
       Math.abs(painted[3]-player.yaw)+Math.abs(painted[4]-player.pitch)+Math.abs(painted[5]-player.roll)>.0001;
     if(moving&&wasMoving){
       const resolution=renderer.adapt(now-previousFrame,now);
       if(resolution)$('resolution').textContent=resolution;
     }else if(!moving)renderer.slowFrames=renderer.quickFrames=0;
     wasMoving=moving;
     dirt=dirt||moving||(!still&&now-lastPaint>95);
   }else{
     wasMoving=false;
   }
   previousFrame=now;
   if(dirt&&mode!=='panorama'&&!document.hidden){
     renderer.draw(player,now/1000);dirt=false;lastPaint=now;
     painted[0]=player.x;painted[1]=player.z;painted[2]=player.y;
     painted[3]=player.yaw;painted[4]=player.pitch;painted[5]=player.roll;
   }
   requestAnimationFrame(animate);
 }
 async function start(){
  setAtlas();
  try{
   renderer=new Zone.Painter(canvas);
   stage('Свет и поверхности',19);await pauseFrame();
   renderer.load(await Zone.materials());
   stage('Улицы и дворы',43);await pauseFrame();
   Zone.cityGround(renderer.city,data);Zone.town(renderer.city,data);
   stage('Парк и деревья',67);await pauseFrame();
   Zone.furniture(renderer.city,data);Zone.vegetation(renderer.city,data);
   window.buildShoreWalk?.(renderer.city,data);
   Zone.river(renderer.coast);
   stage('Проявляем первый кадр',88);await pauseFrame();
   if(coarse&&innerWidth*innerHeight>1000000)$('quality').value='low';
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('motion').value=0;
   player=new Zone.Walker(renderer.city.field,renderer.coast.field);
   const stop=[...stops,...details].find(s=>s.id===location.hash.slice(1))||stops[0];
   relocate(stop,false);
   controls();apply();
   renderer.draw(player,0);
   stage('Готово',100);await pauseFrame();
   ready=true;panel('intro');requestAnimationFrame(animate);
   canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();panel('panel');toast('Потерян 3D-контекст. Подождите восстановления или обновите страницу.',16000);
   });
   canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowAt.x=1e6;dirt=true});
  }catch(e){
   console.error('Scene unavailable',e);
   player={x:0,z:0,yaw:0,shore:false};
   $('studies').hidden=true;
   $('atlasTitle').textContent='Карта Припяти';
   $('atlas').querySelector('.close').hidden=true;
   $('mapHelp').textContent=(e.message==='WebGL 2'?'Для прогулки нужен WebGL 2. Проверьте аппаратное ускорение браузера.':'Сцена не загрузилась. Проверьте комплект файлов и обновите страницу.')+' Пока можно изучить карту.';
   panel('atlas');
  }
 }
 start();
})();
