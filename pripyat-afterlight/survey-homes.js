/*
 * Pripyat: first-person residential exteriors. All profiles here generate real
 * geometry, in metres; never a photograph on a facade. See tools/RESIDENTIAL-SURVEY.md
 * for the elevation evidence, address disputes and limits of each reconstruction.
 * Mapped outlines and level counts © OpenStreetMap contributors (ODbL).
 */
(() => {
  'use strict';
  // Curated overrides are *per way*, not per street or neighbourhood.
  // See tools/RESIDENTIAL-ENVELOPES.md. An ordinal in "runs" is an
  // *actual exterior edge* of this way, in contour() order. Unknown sides
  // are not treated as surveyed. A study map verifies a building but does
  // not identify its facade; an outline match does not assert a project.
  const secondSurvey={
    // The address covers two projects in one stepped outline, not four
    // unattached towers. Both catalogue pins fall inside the same polygon.
    w84141453:{family:'joint121',evidence:'photo',refs:[298080,298081],study:202,
      wall:0xd9d3c5,band:0xa58373,flank:0xb79884,fascia:0xb09686,pitch:2.7},
    w84141894:{family:'fold84',evidence:'photo',refs:[298410],wall:0xe0dcd2,band:0xa89b8a,
      runs:{0:'ww',2:'wSwW',4:'wWWw',6:'WwSwW',8:'GgWwGgGgWwGgWw'}},
    w84141407:{family:'fold84',evidence:'photo',refs:[298411],wall:0xccc6b5,band:0x8c857c,
      runs:{1:'wwSww',3:'wWWw',5:'wSwW',7:'wWWw',9:'WwSwW',11:'wWw',13:'wSwW',15:'ww',16:'__ww',17:'GgWwwGg'.repeat(4)}},
    w84141237:{family:'court60',evidence:'photo',refs:[303029],wall:0xe0dacd,band:0x8e8172,blue:0x485153,
      runs:{1:'wWwSwwRwwRwwSwWw',3:'wRwwSwwRRwwSwwRw'},masts:true},
    // 121: twin service recesses, unlike the offset 121-60-25 point blocks.
    // See tools/RESIDENTIAL-DISTRICT-FIVE.md. The cup-shaped fronts of
    // these two buildings are individually identifiable in the same frame.
    w84141629:{family:'double121',evidence:'photo',refs:[298407],wall:0xe4e1d7,band:0xd9d3c7,
      fifth:'pleat',archive:['M518'],seen:[10],blue:0x676863,
      runs:{0:'Ww',2:'wSw',4:'WwwW',6:'wSw',8:'wW',10:'GgwwwGggGwwwgG'}},
    w84141865:{family:'double121',evidence:'photo',refs:[298657],wall:0xdcded5,band:0xc9c9bf,
      fifth:'pleat',archive:['M518','M520'],seen:[10],blue:0x636b71,
      runs:{0:'wW',2:'wSw',4:'WwwW',6:'wSw',8:'Ww',10:'GgwwwGggGwwwgG'}},
    w84141469:{family:'double121',evidence:'series',refs:[298662],wall:0xddd8cd,band:0x71808b,
      runs:{1:'Ww',3:'wLw',5:'wwww',7:'s',8:'wLw',10:'wW',12:'GgwwwGgGgwwwGg'}},
    w84141887:{family:'tower',evidence:'series',refs:[235665],study:191,wall:0xd3cdbf,pitch:2.8,main:2.17},
    // Projects 84 and 85. Follow each change in direction, especially
    // the oblique junction between the two stair ranges on the long corner.
    w84141853:{family:'fold84',evidence:'series',refs:[335163],study:186,wall:0xd5ccbc,band:0x986955,
      runs:{1:'WwGgw',3:'wSw',5:'wgGwW',7:'GgWwGgWwGgWwGg'}},
    w84141940:{family:'fold84',evidence:'series',refs:[335174],wall:0xe0d9c9,band:0x927c6c,
      runs:{1:'wgGwW',3:'wSw',5:'WwGgw',7:'GgWwGgWwGgWwGg'}},
    w84141265:{family:'fold84',evidence:'series',refs:[307232,335213],study:189,wall:0xddd4c6,band:0x998474,
      runs:{0:'wW',2:'wwSww',4:'Ww',5:'GG',6:'ww',8:'wwSww',10:'W',12:'Ww',14:'wwSwW',16:'ggG',18:'wwSww',
        20:'Ggg',22:'wwSww',24:'ggG',26:'WwSwW',28:'GgWwwGg'.repeat(4),31:'W',32:'w',34:'GgWwWGg',35:'GgWwwGg'}},
    w84141677:{family:'fold84',evidence:'photo',refs:[307272],study:190,wall:0xd6c9bf,band:0x9a7768,
      fifth:'shield',archive:['M512','M516','M520'],seen:[11,13,1,3,5,7,9],blue:0x756a5b,
      runs:{1:'wwW',3:'wWSWw',5:'wwW',7:'wWSWw',9:'ww',11:'GgwwwwGggGwwwwGggGwwwwW',13:'wWSWw'}},
    w84141330:{family:'fold84',evidence:'series',refs:[298087],wall:0xd6cdb9,band:0x948271,
      runs:{1:'Ww',3:'wwSww',5:'wW',7:'GgWwWGg'}},
    w84141713:{family:'brick85',evidence:'series',refs:[106761],wall:0xcfbfa8,band:0x945f49,skin:'exposed',
      runs:{1:'w',3:'W',5:'WGgW',7:'WwGgwwW',9:'ww',11:'Ww',12:'W',13:'gG',14:'W',18:'wSw',20:'WWw',22:'wS',
        23:'w',28:'Ww',30:'Ww'}},
    w84141632:{family:'pair94',evidence:'series',refs:[334896],wall:0xddd7c8,band:0xad7062,
      runs:{1:'W',3:'wLww',5:'G',7:'wwLw',9:'W',11:'GgwwGgwwGg'}},
    w84141669:{family:'low84',evidence:'series',refs:[335206],wall:0xdac6a7,band:0x966d50,
      runs:{1:'wSwWwGg'.repeat(4),3:'GgWWwGg'.repeat(4)},masts:true},
    w84141370:{family:'low125',evidence:'series',refs:[335205],wall:0xd6cdb9,band:0x948677,
      runs:{0:'wWswW',2:'ww',4:'WwwSww',6:'wSw',8:'wwSwwW',10:'ww',12:'WwsWw',13:'_R__',14:'wRwwRww'.repeat(4),15:'__R_'}},
    // Two addresses can share a single footprint; the nearer address pin,
    // not the duplicated house number, assigns the long run of 121 modules.
    w84141474:{family:'pinwheel',evidence:'series',refs:[256986,256987],wall:0xe1dbcd,band:0xa87666,approach:true},
    w84141825:{family:'pinwheel',evidence:'series',refs:[298084],wall:0xe2dece,band:0xab806e,approach:true},
    w84141522:{family:'slab',evidence:'series',refs:[298664],wall:0xe3dccf,end:0xb38774,n:4,main:-2.53,air:true,canopy:true},
    // Camera/footprint matches, not a series assignment or a survey of the
    // hidden elevations. 'seen' is a list of front-facing edges at least
    // partly legible in the cited views. See tools/RESIDENTIAL-PHOTOS.md.
    w84141915:{family:'fold84',evidence:'photo',study:193,archive:['M501','M522','M523'],seen:[0,1,3,5],
      wall:0xd9d3c8,band:0x976f60,runs:{0:'GggG',1:'WwSwW',3:'wwww',5:'WwSwW',7:'GgWwGgWwGgWwGg'}},
    w245757484:{family:'fold84',evidence:'photo',study:194,archive:['M501','M522','M523'],seen:[4,8,10,12,14,15],
      wall:0xd9cdbf,band:0x936b5f,runs:{0:'GgWwwGg'.repeat(2),2:'GgWwwGg',4:'WwSwW',6:'ww',8:'Ww',10:'wSwW',12:'WwwW',14:'WwSwWw'}},
    w84141487:{family:'low125',evidence:'photo',study:210,archive:['BS06','SS01'],seen:[1,3,5,7,9,11,13,14],
      wall:0xdedacc,band:0x928576,blue:0x686b68,
      runs:{0:'_R__',1:'WwSwW',3:'Ww',5:'SwWWwS',7:'wWWw',9:'SwWWwS',11:'wW',13:'WwSwW',14:'_ww_',15:'wRwwRww'.repeat(4)}},
    w84141554:{family:'low125',evidence:'photo',study:205,archive:['BS06'],seen:[1,3,5,7,9,11,13],
      wall:0xd9d6cb,band:0x918075,blue:0x666a63,
      runs:{0:'_R__',1:'WwSwW',3:'Ww',5:'SwWWwS',7:'wWWw',9:'SwWWwS',11:'wW',13:'WwSwW',14:'__R_',15:'wRwwRww'.repeat(4)}},
    // Two EMRAS matches without reliable photographic elevations.
    w84141858:{family:'hall',evidence:'study',study:21,refs:[334939],analog:'w84141556',dorm:17,main:-.96,skin:'exposed',wall:0xc2ac94,band:0x875b46},
    w84141294:{family:'offsetDorm',evidence:'study',study:20,refs:[335026],analog:'ЭЖИП-П5-374-4',
      wall:0xdad7bf,band:0xb89c63,runs:{0:'wwwwSwGwwww',1:'___',2:'wwwwwSGwwww',3:'__s__',4:'wwwwGgwwwwww',5:'___',6:'wwwwGgwwwww',7:'__s__'}},
    // Marked as photos on the strength of the aligned elevations. Their
    // catalogue section counts still do not establish an exact subtype.
    w84141561:{family:'broken96',evidence:'photo',refs:[298462],wall:0xdcded4,band:0xc9cac2,
      fifth:'offset',archive:['M512','M520','M525','M522'],seen:[0,1,2,3],blue:0x686c6c,
      runs:{0:'GgwwwGggGwwwgG',2:'GgwwwgG',4:'Ww',6:'wSw',8:'wW',10:'Ww',12:'wSw',14:'GggG',16:'wSw',18:'ww'}},
    w84141647:{family:'broken96',evidence:'photo',refs:[298463],wall:0xdfe1d9,band:0xcccfc2,
      fifth:'offset',archive:['M512','M516','M520','M525'],seen:[17,1,3,5,7,8,9,11,13,15],
      runs:{1:'wwSw',3:'GggG',5:'wSww',7:'wW',9:'Gg',11:'wwww',13:'GggG',15:'wwwwgG',17:'Ww'}},
    w84141623:{family:'broken96',evidence:'photo',refs:[298464],wall:0xddddda,band:0xc3c4bb,
      fifth:'pleat',archive:['M512','M516','M520','M525'],seen:[11,1,3,5,7,8,9],
      runs:{1:'wSw',3:'GggG',5:'wSw',7:'wW',9:'GgwwwGggGwwwgG',11:'Ww'}},
    w84141398:{family:'courtBend',evidence:'photo',archive:['SS01','SS09','SS10','SS11','SN05','SN11'],
      seen:[24,27,30,32,34,36,38,40,42,45,47,49,51,52,53],wall:0xe6e5dd,band:0xb88276,blue:0x505054,
      runs:{2:'GgwwwgG'.repeat(2),4:'WW',6:'wSw',8:'WWWW',10:'wSw',12:'WWWW',14:'wSw',16:'WWWW',18:'wSw',20:'WWw',
        21:'wwGg',24:'WwGg',27:'wSww',30:'GgWw',32:'GgwwwgG'.repeat(4),34:'WW',36:'wSw',38:'WWWW',40:'wSw',42:'WW',
        43:'Ww',45:'wSw',47:'WWWW',49:'wSw',51:'WW',53:'GgwwwgG'.repeat(2)}},
    w84141352:{family:'pinwheel',evidence:'outline',analog:'w84141825',wall:0xd5cdbf,band:0xaf826e,approach:true},
    // Two cross-street views per court and a separate check on the avenue.
    // These are photographic *elevations*, not an identification of a
    // series or a door survey. See tools/RESIDENTIAL-AVENUE.md.
    w84141873:{family:'court60',evidence:'photo',archive:['M115','M211','M212'],seen:[1,5],
      avenue:'stepped',porch:5,balcony:1,wall:0xe1ded1,end:0xb78a76,band:0xcac2ae,blue:0x667474,
      runs:{1:'gGgGgGgGgGgGgG',3:'W',5:'WRSwwSwwwwSwwSRW',7:'W'}},
    w84141302:{family:'court60',evidence:'photo',refs:[454660,454659],archive:['M115','M202','M211'],seen:[1,3],
      avenue:'ribbon',porch:1,balcony:3,wall:0xddd8ca,end:0xb38b76,band:0xbfb8a7,blue:0x746a5d,
      runs:{1:'WRSwwSwwwwSwwSRW',3:'WgGgGgGgGgGgGgGW'}},
    w84141591:{family:'court60',evidence:'photo',refs:[298666],archive:['M115','M202'],seen:[1,3],
      avenue:'court',porch:3,balcony:1,wall:0xe3ded1,end:0xb18a74,band:0xb88170,blue:0x6d7069,
      runs:{1:'WgGgGgwWWwGgGgGgGgGgGgwWWwgGgGgW',3:'WRSwwwSRRwSwwwSwwSwwwSwRRSwwwSRW'}},
    w529047134:{family:'court60',evidence:'photo',refs:[298658],archive:['K1601','K1604','K1612'],seen:[0,3],
      wall:0xd8d3c7,band:0xd2cabb,runs:{0:'WwwwGggGwwwwRwwRwwwwGggGwwwW',2:'WwSwwwSww'.repeat(4),3:'GggG'},masts:true},
    // Only the upper strips and gable of #7 are legible above the trees.
    // Keep an explicit qualifier for the lower levels and inferred entry run.
    w84141878:{family:'court60',evidence:'photo',refs:[298997],archive:['M115','M205','M210','M212'],
      seen:[0,2,3],partial:'upper floors, south-east gable and roof',avenue:'boulevard',porch:2,balcony:0,
      wall:0xddd7c8,end:0xb37865,band:0xb38270,blue:0x726456,
      runs:{0:'WgGgGgwWWwgGgGgGgGgGgGwWWwgGgGgW',2:'WRSwwwSRRwSwwwSwwSwwwSwRRSwwwSRW'}}
  };
  // Avenue walk, 23 through 5. The reverse-facing pairs cannot be aligned
  // by "longest side". Geometry and qualification: tools/RESIDENTIAL-LENINA.md.
  const leninaWalk={
    w84141609:{family:'court60',evidence:'photo',refs:[307276],lane:'23',archive:['M115','M108','M202'],seen:[0,1,2,3],
      wall:0xdfdbcf,end:0xa97860,farEnd:0xb4ada0,band:0xa87d6e,blue:0x696c63,
      balcony:3,porch:1,sections:8,stacks:[.135,.262,.383,.502,.624,.739,.859],
      runs:{1:'WRSwwwSRRwSwwwSwwSwwwSwRRSwwwSRW',3:'WgGgGgwWWwGgGgGgGgGgGgwWWwgGgGgW'}},
    w84141513:{family:'court60',evidence:'photo',refs:[334906],lane:'21',archive:['M115','M202','M215'],seen:[1,3],
      wall:0xe1ded1,end:0xb09e89,farEnd:0xb4afa8,band:0xc2b7a3,blue:0x657173,
      mapped:{id:'w777278479',lo:5.187,hi:48.113,d0:1.630,d1:1.629},
      balcony:3,porch:1,sections:4,stacks:[.249,.493,.736],
      runs:{1:'WRSwwSwwwwSwwSRW',3:'WgGgGgGgGgGgGgGW'}},
    w84141532:{family:'court60',evidence:'photo',refs:[436558],lane:'15A',archive:['M115','M202','M215'],seen:[1,3],
      wall:0xe5dfcf,end:0xb5987e,farEnd:0xc1bcb0,band:0xb5826d,blue:0x756a5e,
      mapped:{id:'w777278480',lo:4.934,hi:47.137,d0:1.500,d1:1.240},
      balcony:1,porch:3,sections:4,stacks:[.258,.496,.729],
      runs:{1:'WGgGgGgGgGgGgGgW',3:'WRSwwSwwwwSwwSRW'}},
    w84141527:{family:'court60',evidence:'photo',refs:[307274],lane:'15',archive:['M115','M108','M212'],seen:[0,2],
      partial:'upper strips; court mostly screened by trees',wall:0xd9d3c4,end:0xa87867,farEnd:0xb28270,band:0x986955,
      blue:0x656960,balcony:0,porch:2,sections:8,stacks:[.134,.256,.374,.499,.622,.737,.854],
      runs:{0:'WGgGgGwWWwgGgGgGgGgGgGwWWwGgGgGW',2:'WRSwwwSRRwSwwwSwwSwwwSwRRSwwwSRW'}},
    // The short continuations are real end panels; these almost collinear
    // map joints are where the attached loggias end at 13 and start at 7A.
    w84141546:{family:'court60',evidence:'photo',refs:[334898],lane:'13',archive:['M115','M215'],seen:[0,2,4],
      wall:0xe4ddca,end:0xae8370,farEnd:0xb59c86,band:0xbdb6a4,blue:0x676354,
      mapped:{id:'w777278482',lo:5.637,hi:46.246,d0:1.941,d1:1.809},
      keepNodes:true,seamBefore:4,seamAfter:0,balcony:4,porch:2,sections:4,stacks:[.263,.491,.746],
      runs:{0:'W_',2:'WRSwwSwwwwSwwSRW',4:'WgGgGgGgGgGgGgG'}},
    w84141483:{family:'court60',evidence:'photo',refs:[298998],lane:'7A',archive:['M115','M210','M215'],seen:[1,2,4],
      wall:0xdedacc,end:0xb49481,farEnd:0xb7aa9e,band:0xb98773,blue:0x6a726b,
      mapped:{id:'w777278483',lo:0,hi:42.012,d0:1.667,d1:1.552},
      keepNodes:true,seamBefore:1,seamAfter:2,balcony:2,porch:4,sections:4,stacks:[.251,.497,.741],
      runs:{1:'_W',2:'gGgGgGgGgGgGgGW',4:'WRSwwSwwwwSwwSRW'}},
    w84141830:{family:'court60',evidence:'photo',refs:[298992],lane:'5',archive:['M115','M205','M210','M212'],seen:[1,3],
      partial:'upper galleries above trees',wall:0xd6d0c3,end:0xaa7c67,farEnd:0xb1937b,band:0xb5957f,blue:0x706456,
      balcony:3,porch:1,sections:4,stacks:[.254,.488,.729],
      runs:{1:'WRSwwSwwwwSwwSRW',3:'WGgGgGgGgGgGgGgW'}},
    w84141598:{family:'offset438',evidence:'photo',refs:[315601],lane:'9',archive:['M115','M205','M210','M212','M215'],seen:[0,1,2,3,6,7],
      wall:0xe3dfd3,band:0x998474,blue:0x6b746c,floors:9,pitch:2.8,skin:'exposed',porch:1,sections:1,
      runs:{0:'Gggw',1:'wSw',2:'wgGG',3:'_wGgw_',4:'wgGG',5:'wsw',6:'GgGw',7:'_wgGw_'}}
  };
  const address = {
    ...leninaWalk,
    ...secondSurvey,
    // Street survey: evidence and the project/OSM discrepancies are itemised in
    // tools/RESIDENTIAL-STREETS.md. A series match alone is *not* photo evidence.
    w84141956: {family:'ribbon', evidence:'photo', block:31, wall:0xddd8cc, end:0xccc6bc, band:0xb98473, main:-2.54},
    w84141266: {family:'ribbon', evidence:'photo', block:33, wall:0xd9d3c8, end:0xc2bdb2, band:0xb37969, main:-2.54},
    w279284201:{family:'pinwheel',evidence:'series', wall:0xe5ddd5, band:0xab746a, fascia:0xb97f6e, pitch:2.7},
    w84141257: {family:'estate18',evidence:'photo',wall:0xd9d3c4, end:0xc5c1bb, band:0x9b7364, main:1.57, chimney:true},
    w84141372: {family:'pinwheel',evidence:'photo', wall:0xe6e1d8, band:0xb98f81, flank:0xb78a78, fascia:0xa16559, slots18:true},
    w84141646: {family:'slab',evidence:'photo', wall:0xe2dfd1, end:0xa86257, blue:0x4569a2, n:6, main:-2.54, canopy:true},
    w84141388: {family:'offset438',evidence:'photo', wall:0xd4c9b3, band:0x877666, floors:9, pitch:2.8, skin:'exposed'},
    w84141888: {family:'corner96',evidence:'photo',wall:0xded6c4, band:0xa35e45, blue:0x735848},
    w84141760: {family:'panel84',evidence:'series',wall:0xc8c3b4, band:0x977662, slots:true},
    w84141480:{family:'panel84',evidence:'photo',refs:[335218],wall:0xddd6c9,band:0xa37c6c,
      fifth:'middle',archive:['M517','M518','M520'],seen:[6,7],
      runs:{0:'wwSww',2:'wwww',4:'wwSww',6:'WwwwwGggGwwwwW',7:'_Gg_'}},
    w84141430:{family:'panel84',evidence:'photo',refs:[335215],wall:0xdedacc,band:0xab8676,
      fifth:'paired',archive:['M517','M518','M520','M516'],seen:[2,4,6,7],
      runs:{0:'WwwwwGggGwwwwW',2:'WwSwW',4:'wwww',6:'WwSwW',7:'_Gg_'}},
    w84141727:{family:'panel84',evidence:'photo',refs:[317139],wall:0xdccfbd,band:0xaf7463,
      fifth:'paired',archive:['M512','M516','M520'],seen:[15,1,3,5,7,9,11,13],
      runs:{1:'WSWww',3:'www',5:'WSWww',7:'www',9:'WSWww',11:'ww',13:'GgwwwwGggGwwwwGggGwwwwgG',15:'ww'}},
    w84141850:{family:'panel84',evidence:'photo',refs:[298413],wall:0xd3cdbf,band:0x997362,
      fifth:'shield',archive:['M518','M516','M520'],seen:[0,13],
      runs:{0:'_Gg_',1:'wwSww',3:'wwW',5:'wwSww',7:'Www',9:'wwSww',11:'ww',13:'GgwwwwGggGwwwwGggGwwwwW'}},
    w84141524: {family:'panel84',evidence:'series',wall:0xd0c8b7, band:0x9e8077, slots:true},
    w173565364:{family:'panel84',evidence:'series',wall:0xcac1b2, band:0x947f6d, slots:true},
    w84141544: {family:'panel84',evidence:'series',wall:0xdcd6bc, band:0xb58a72, slots:true},
    w84141625: {family:'panel84',evidence:'series',wall:0xd7d5cd, band:0x998075, slots:true},
    w84141394: {family:'hall',evidence:'series',dorm:2,wall:0xc8b59b, band:0x9f7158, main:2.18, skin:'exposed'},
    w84141556: {family:'hall',evidence:'series',dorm:1,wall:0xd3c5a9, band:0x925c45, main:2.18, skin:'exposed'},
    w84141223: {family:'hall',evidence:'series',dorm:5,wall:0xd2c7af, band:0x997c67, main:-1.57, skin:'exposed'},
    w84141290: {family:'hall',evidence:'series',dorm:6,wall:0xb37962, band:0xd6c6a9, main:-2.54, pitch:2.8, skin:'exposed'},
    w84141708: {family:'pinwheel',evidence:'series',wall:0xe1ddce,band:0xa27567,fascia:0xaa7467, approach:true},
    w84141939: {family:'pinwheel',evidence:'series',wall:0xe3dacf,band:0xb88370,fascia:0xaf7564, approach:true},
    w84141229: {family:'pinwheel',evidence:'series',wall:0xcec8b9,band:0xab7361,fascia:0xb27969, approach:true},
    w84141281: {family:'street94',evidence:'series',wall:0xd9d4c6,band:0xb27763,main:-.97},
    w296803008:{family:'slab',evidence:'series',wall:0xe1dac8,end:0xb3ada1,band:0x9d6d57,n:6,main:-2.53,air:true,canopy:true,joined:2},
    w84141205: {family:'slab',evidence:'series',wall:0xd5d1c1,end:0xb9b5b1,band:0x986c5b,n:6,main:-2.53,air:true,canopy:true,joined:0},
    w84141390: {family:'tower', evidence:'photo', badge:'union', wall:0xcec5ad},
    w84141580: {family:'tower', evidence:'photo', badge:'republic', wall:0xc2bfb4},
    w175495067:{family:'letters',evidence:'photo', wall:0xe2e1d8},
    w84141392: {family:'brick', evidence:'diagram', dorm:3, wall:0xcabda6},
    w84141191: {family:'brick', evidence:'diagram', dorm:4, wall:0xccbfac},
    w84141273: {family:'brick', evidence:'diagram', dorm:7, wall:0xd9cdb6},
    w84141559: {family:'slab',evidence:'photo', wall:0xab6757, end:0x995748, band:0x995748, n:6, main:.60, blue:0x775f4d},
    w84141668: {family:'slab',evidence:'photo', wall:0xd9d3c4, end:0xc2b3a4, n:8, main:1.57, blue:0x656c71},
    w84141287: {family:'pinwheel',evidence:'photo', wall:0xe9e3da, band:0xa87f70, fascia:0xb97e6a},
    w84141817: {family:'pinwheel',evidence:'photo', wall:0xebdecf, band:0xddccbb, fascia:0xba7e68, flank:0xb67c71},
    w209561886:{family:'pinwheel',evidence:'photo', wall:0xded8c8, band:0xc29782, fascia:0xbc8679},
    w84141818: {family:'arcade',evidence:'photo', wall:0xe6dcc0, blue:0x69808c, n:6, main:2.53},
    w84141771: {family:'pinwheel',evidence:'photo', wall:0xf2eee6, band:0xa36153},
    w84141500: {family:'short94',evidence:'photo', wall:0xe1dfd0, band:0xa77467},
    w84141613: {family:'slab',evidence:'photo', wall:0xcec7b9, end:0x9b6456, n:8, main:-.96, blue:0x696e70},
    w84141814: {family:'slab',evidence:'photo', wall:0xddd2bb, end:0xb06e58, n:8, main:-.96, blue:0x567eb4},
    w84141539: {family:'slab',evidence:'photo', wall:0xddd8c9, end:0xd3cabb, n:8, main:1.57, blue:0x68594d},
    w84141551: {family:'slab',evidence:'photo', wall:0xd4d3bf, end:0xc8c8b7, n:8, main:1.57, pair:true},
    w84141316: {family:'slab',evidence:'photo', wall:0xe4dbcf, end:0xccb8a8, n:4, main:.61, band:0x9f625c, blue:0x668c8d, air:true},
    w84141578: {family:'slab',evidence:'photo', wall:0xe2d6c5, end:0xbfb8ab, n:8, main:1.57},
    w84141562: {family:'slab',evidence:'photo', wall:0xddd8c6, end:0xc1b8a0, n:4, main:.64, band:0xaa7c72, air:true},
    w84141224: {family:'schoolHome',evidence:'photo', wall:0xd2d3cd, main:-.97},
    w84141319: {family:'schoolHome',evidence:'pair', wall:0xdddcd4, main:.62},
    w84141439: {family:'schoolHome',evidence:'pair', wall:0xd6d6cc, main:.62}
  };
  const dark=0x201e1c, iron=0x655240, grey=0x89857a, concrete=0xaca38f, cap=0x55514b;
  const enamel=[0xbab5a8,0xcac1a9,0xc6c5b7,0x897864,0xa19888,0xb7af97];
  const pane=[0x4c575c,0x485453,0x2a343a,0x353d40,0x454947,0x3c474b];
  const directions=[-1,1];
  function profile(a) {
    if (address[a.id]) return address[a.id];
    const m=window.RESIDENTIAL_MATCHES?.[a.id];
    if(!m || m.levels!==a.levels || m.qualified || (m.match && m.match!=='address+levels+use')) return null;
    const series={evidence:'series', wall:0xd6cebf, pitch:m.pitch};
    if(m.pr==='II-60-01/16-16Т' && a.levels===16)return {...series,family:'tower'};
    if(m.pr==='84' && a.levels===9)return {...series,family:'panel84',band:0x9c8b7c};
    if(m.pr==='121-60-25' && a.levels===9)return {...series,family:'pinwheel',band:0xa97261};
    if(/^111-60-(9|11|12)$/.test(m.pr) && m.sections && a.levels===5)
      return {...series,family:'slab',n:m.sections,end:0xb5856e};
    if(m.pr==='121' && a.id==='w84141336')return {...series,family:'letters'};
    if(m.pr==='1-447С-17' && a.levels===5) return {...series,family:'brick'};
    return null;
  }
  window.residentialProfile = profile;

  // Separate window head, jambs, rebate, sill, mullions and recessed panes.
  // The unglazed openings reveal the floor, lateral wall and fourth wall
  // of the shallow room behind them. Weathering is deterministic per address.
  function sash(c,x,y,z,width,height,door=false) {
    const {b,box,R,pick}=c, frame=pick(enamel);
    const n=width>1.91 ? 3 : width>1 ? 2 : 1, start=x-width/2, step=width/n;
    const head=y+height, near=y<7;
    for(const v of [y,head])box(x,v,z-.106,width+.032,.069,.113,frame,'wood');
    for(let i=0;i<=n;i++)box(start+i*step,y+height/2,z-.109,.063,height,.126,frame,'wood');
    box(x,y-.046,z-.009,width+.142,.055,.387,grey,'metal',0,.08);
    let absent=false;
    for(let i=0;i<n;i++){
      const at=start+(i+.5)*step, h=height-.069;
      if(R()<.21) { absent=true; continue; }
      const swivel=near && R()<.07 ? -.31 : 0;
      if(near){
        b.plane(at,y+height/2,z-.127,step-.055,h,0xffffff,'vitre',swivel);
        if(swivel){
          for(const s of directions)box(at+s*step*.456,y+height/2,z-.127-s*step*.456*Math.sin(swivel),.037,h,.043,frame,'wood',swivel);
        }
      }
      else box(at,y+height/2,z-.127,step-.055,h,.014,pick(pane),'glass',swivel);
    }
    if(!door && height>1 && R()<.48)box(start+step*.5,head-.36,z-.069,step,.047,.061,frame,'wood');
    if(door){
      box(start+step*.5,y+.38,z-.077,step-.026,.689,.048,frame,'wood');
      box(start+step*.5,y+.756,z-.055,step,.069,.067,grey,'wood');
    }
    if(absent||near){
      const size=Math.max(.2,1.81+z);
      box(x,y-.098,z-.19-size/2,width+.045,.115,size,0x574e44,'concrete');
      box(start+.045,y+height/2,z-.19-size/2,.095,height,size,0x524f49,'concrete');
      if(near){
        box(x,head+.042,z-.19-size/2,width+.045,.097,size,0x353433,'concrete');
        const left=R()>.5?-1:1;
        box(x+left*(width*.5-.16),y-.142,z+.03,.045,.276,.028,0x7d7462,'metal');
        if(absent && R()<.33)box(x,y+.35,z-.032,width*.92,.101,.066,0x756451,'wood',0,0,.26);
      }
    }
  }

  function entrance(c,x,span,top,mode='door') {
    const {box,b,skin,tint}=c, width=Math.min(span-.17,mode==='wide'?2.67:1.75);
    const head=mode==='wide'?2.73:2.59, part=(span-width)/2, reach=mode==='wide'?2.16:1.36;
    const shade=mode==='wide'?0x586969:0x645344;
    for(const s of directions) {
      box(x+s*(span-part)/2,top/2,-.161,part-.01,top,.334,tint,skin);
      box(x+s*(width/2-.035),1.37,-.163,.09,2.46,.39,0x615644,'wood');
    }
    box(x,(head+top)/2,-.162,width,top-head,.335,tint,skin);
    box(x,head/2,-1.47,width+.04,head,.14,0x161715,'dark');
    for(const s of directions){
      box(x+s*width/2,head/2,-.769,.1,head,1.35,0x72695e,'concrete');
      const tilt=s===1?.4:0;
      const xx=x+s*width/4;
      box(xx,1.34,-.42,width*.49,2.109,.078,shade,'wood',tilt);
      if(!tilt) {
        box(xx,1.65,-.362,width*.36,.995,.05,0x2a2926,'dark');
        b.plane(xx,1.65,-.334,width*.36,.995,0xffffff,'vitre');
        box(xx,.718,-.362,width*.36,.563,.05,0x4d483e,'wood');
        box(xx+width*.163,1.17,-.278,.051,.323,.082,iron,'metal');
      }
    }
    box(x,head-.14,-.329,width,.258,.081,0x35312d,'dark');
    b.plane(x,head-.14,-.286,width,.258,0xffffff,'vitre');
    box(x,head-.30,-.24,width,.071,.165,shade,'wood');
    if(c.archive && c.family==='courtBend' && c.ix!==27){
      // SS09: a single tiled pier carries the projecting court roof. Its
      // outline crosses the panel joints, unlike a hood hung from stays.
      const post=x-.429;
      box(x,head+.13,.865,4.228,.266,1.966,0xbfb9aa,'aggregate');
      box(x,head+.281,.866,4.264,.043,2.01,0x645f52,'metal');
      box(post,(head+.101)/2,1.517,.449,head-.099,.412,0xcccbbe,'aggregate');
      box(post,.173,1.517,.525,.346,.498,0x837b6e,'stone');
      box(post,head-.112,1.517,.541,.204,.512,0x928d82,'concrete');
      for(const s of directions) {
        const v=x+1.153*s;
        box(v,1.379,.134,.263,2.42,.335,0x625e55,'aggregate');
        box(v+.77*s,.238,.417,1.062,.479,.883,0x90897b,'concrete');
      }
    }else if(c.archive && c.family==='courtBend'){
      // SN11: steel frame, sheet hood, no detached pier.
      box(x,head+.159,.652,2.897,.064,1.517,0x493e37,'rust',0,.073);
      for(const s of directions){
        box(x+s*1.262,head+.085,.652,.067,.088,1.433,iron,'metal',0,.073);
        b.rod(x+s*1.262,head-.205,.077,x+s*1.262,head+.056,1.173,.024,iron,'rust');
      }
    }else{
      box(x,head+.11,reach/2-.065,width+.91,.205,reach+.34,concrete,'stone');
      box(x,head+.224,reach/2-.065,width+1,.062,reach+.37,cap,'metal');
    }
    box(x,head-.066,.35,.416,.124,.218,0x837f6a,'metal');
    box(x,head-.14,.35,.336,.058,.162,0xd1cfa6,'glass');
    for(let i=0;i<3;i++){
      const h=.312-i*.096;
      box(x,h/2,.18+i*.435,width+.69+i*.109,h,i?.45:1.037,0x978d7b,'stone');
    }
    for(const s of directions) {
      const px=x+s*(width*.5+.26);
      b.rod(px,1.122,.38,px,.884,1.17,.029,iron,'rust');
      for(const z of [.38,1.17])b.rod(px,.181,z,px,z>.6?.922:1.128,z,.026,iron,'rust');
    }
    box(x-width*.5-.193,1.878,.012,.305,.412,.101,0x4b5148,'metal');
    for(let i=0;i<4;i++)box(x-width*.5-.193,1.937-i*.045,.072,.16,.017,.024,0xada890,'metal');
  }

  // One precast panel with a real hole; ground remains uninterrupted except
  // at an entrance. Stair windows are lower and shallower than the flats.
  function bay(c,left,span,j,kind='window',paint=c.tint,width=1.44,z=0) {
    const {box,base,pitch,skin,shade,R}=c;
    const x=left+span/2, y=base+j*pitch, next=y+pitch;
    const stair=kind==='stair', door=kind==='loggia', wall=kind==='blank';
    const color=shade(paint,.945+R()*.10);
    if(!j && (stair||kind==='wide'||kind==='entry')){
      entrance(c,x,span,next,kind);
      return;
    }
    if(!j){
      box(x,base/2,z-.123,span+.007,base,.286,c.plinth,'aggregate');
      box(x,base-.034,z+.011,span+.008,.075,.113,0xafa393,'stone');
      if(span>2 && R()<.26) {
        box(x,.34,z+.028,.433,.214,.032,0x272622,'dark');
        for(let i=-1;i<=1;i++)box(x+i*.106,.34,z+.056,.026,.228,.027,iron,'rust');
      }
    }
    function part(xx,v,w,h){
      if(w>.012 && h>.012) box(xx,v,z-.17,w,h,.34,color,skin);
    }
    // A three-centimetre inset in the concrete shell holds the sealant.
    if(skin!=='exposed'){
      box(left,y+pitch/2,z-.045,.044,pitch,.061,c.joint,'concrete');
      box(x,y,z-.045,span,.043,.063,c.joint,'concrete');
    }
    if(wall || span<.925){
      part(x,y+pitch/2,span-.028,pitch-.027);
      return;
    }
    const ww=Math.min(width,span-.202), side=(span-ww)/2;
    const bottom=y+(stair?.205:door?.14:.821), head=stair?bottom+.956:y+2.285;
    for(const s of directions)part(x+s*(ww+side)/2,y+pitch/2,side-.014,pitch-.028);
    part(x,(bottom+y)/2,ww,bottom-y-.02);
    part(x,(head+next)/2,ww,next-head-.016);
    sash(c,x,bottom,z,ww,head-bottom,door);
  }

  function gallery(c,x,y,z,span,reach,style,top) {
    const {box,shade,R,pitch}=c;
    const depth=reach-z, width=span-.056, edge=shade(0xc9c1b2,.902+R()*.123), open=style==='rail';
    box(x,y,(reach+z)/2,width+.083,.161,depth+.135,concrete,'concrete');
    box(x,y-.034,reach+.061,width,.081,.048,0x777166,'stone');
    if(top)box(x,y+pitch,(reach+z)/2,width+.145,.158,depth+.249,0x8e8779,'stone');
    if(open){
      for(const s of directions){
        const end=x+s*width/2;
        box(end,y+1.068,(reach+z)/2,.043,.062,depth,iron,'rust');
        for(let i=0;i<7;i++)box(end,y+.58,z+(i+.5)*depth/7,.028,.954,.03,iron,'rust');
      }
      if(R()<.128)for(let i=0;i<15;i++)box(x-width/2+(i+.5)*width/15,y+.514,reach,.032,.87,.036,iron,'rust');
      else box(x,y+.489,reach,width,.749,.072,edge,'ribs');
      box(x,y+1.06,reach,width+.037,.068,.062,iron,'rust');
      for(const s of directions)box(x+s*width*.42,y+.952,reach,.036,.223,.053,iron,'rust');
    }else{
      box(x,y+.562,reach,width,1.014,.117,edge,'aggregate');
      box(x,y+1.073,reach,width+.012,.052,.145,0xa9a193,'concrete');
      if(style==='deep'){
        for(const s of directions)box(x+s*width/2,y+pitch/2,(reach+z)/2,.124,pitch,depth,edge,'aggregate');
      }else{
        for(const s of directions){
          const end=x+s*width/2;
          box(end,y+.519,(reach+z)/2,.069,.806,depth,0xad8065,'rose');
          box(end,y+1.06,(reach+z)/2,.055,.061,depth,iron,'rust');
          box(end,y+.585,reach,.043,1.00,.073,iron,'metal');
        }
      }
    }
    if(y<8 && R()<.36){
      box(x+width*.15,y+.024,reach+.08,.28,.112,.053,0x72634d,'stone');
      box(x+width*.21,y-.012,reach+.111,.39,.032,.026,iron,'rust');
    }
  }

  function roofRoom(c,x,z,width,depth,h){
    const {H,box}=c;
    box(x,H+.12+h/2,z,width,h,depth,c.tint,'aggregate');
    box(x,H+.153+h,z,width+.232,.154,depth+.287,cap,'metal');
    box(x,H+.11+h*.562,z+depth/2,width*.45,h*.37,.08,0x262525,'dark');
    if(h>1){
      for(let j=0;j<4;j++)box(x,H+.11+h*(.398+j*.095),z+depth/2+.065,width*.469,.075,.117,0x716757,'metal');
      box(x,H+1.08,z-depth/2-.041,.92,1.91,.083,0x695747,'wood');
    }
  }

  function vent(c,x,z,h=.65,w=1.38){
    const {box,H}=c;
    box(x,H+.112+h/2,z,w,h,.86,0xaaa18b,'concrete');
    box(x,H+.123+h,z,w+.077,.091,.93,0x25231e,'dark');
    box(x,H+.234+h,z,w+.204,.104,1.074,0x786052,'rust');
  }

  function head(c){
    const {box,H,b,base,pitch,L,n,tint,skin}=c;
    const roof=base+pitch*n;
    // The global roof parcel is already present at H+.12, including holes.
    // A small stepped balcony can be narrower than its deep reveal.
    // Keep the room wall behind the glazing, not across the balcony mouth.
    const cut=c.runs?.[c.ix];
    const recessed=(c.family==='corner96' && L>2.76) || (cut && /[Gg]/.test(cut));
    const inset=recessed?1.95:Math.min(2.02,L*.13);
    box(L/2,H/2,-inset,Math.max(.05,L-.44),H,.082,0x26221f,'dark');
    box(L/2,(H+.18+roof)/2,-.157,L+.014,H+.18-roof,.322,tint,skin);
    box(L/2,H+.204,-.145,L+.12,.075,.418,cap,'metal');
    box(L/2,roof+.017,-.057,L+.027,.068,.162,grey,'concrete');
    if(L<9||c.ix===c.seamBefore)return;
    const x=L-.305;
    b.rod(x,.431,.113,x,H+.1,.113,.063,0x756e65,'metal',8);
    b.rod(x,.44,.113,x,.211,.37,.075,0x6a5844,'rust',8);
    for(let j=0;j<n;j++)box(x,base+j*pitch,.096,.194,.049,.156,0x625144,'rust');
  }

  // II-60-01/16-16Т. Seven horizontal modules read from the almost square-on
  // roof view: three pairs of flush windows and two double-width recessed runs.
  // The return of one outer bay projects farther out on alternate storeys.
  function tower(c) {
    const {box,L,n,pitch,base,b,H,tint,front,R}=c;
    if(L<20){
      const step=L/5;
      for(let j=0;j<n;j++){
        for(const i of [0,1,3,4])bay(c,i*step,step,j,'blank');
        bay(c,2*step,step,j,j===0?'entry':'window',0x777979,1.56,-.49);
        if(!j || j===n-1)continue;
        // Stepped escape, including solid diagonal cheek and steel infill.
        const x=L/2, y=base+j*pitch, d=step*.44, dir=c.nz>0?1:-1;
        box(x+dir*d*.5,y,.068,d+.16,.17,1.19,concrete,'concrete');
        box(x+dir*d*.5,y+.557,.61,d+.16,1.03,.108,tint,'aggregate');
        for(let i=0;i<9;i++){
          const t=i/9;
          box(x-dir*d*(t+.05),y+(t+.1)*pitch,.046,d/9+.015,.134,1.092,grey,'concrete');
        }
        const angle=Math.atan2(pitch,-dir*d);
        box(x-dir*d*.5,y+pitch/2+.427,.575,Math.hypot(d,pitch)+.09,.491,.132,tint,'aggregate',0,0,angle);
        for(let i=0;i<7;i++){
          const t=i/7;
          box(x-dir*d*t,y+.506+pitch*t,.554,.034,.999,.038,iron,'rust');
        }
        b.rod(x,y+1.052,.554,x-dir*d,y+1.052+pitch,.554,.034,iron,'rust');
      }
      return;
    }
    const u=L/7;
    for(let j=0;j<n;j++){
      const y=base+j*pitch;
      for(const i of [0,3,6]){
        const left=i*u, mid=left+u/2;
        if(!front && i===3 && !j){entrance(c,mid,u,y+pitch,'wide');continue;}
        // Horizontal strip: corrugated cheek, sash, opaque spandrel, sash.
        const col=R()<.33?0xb7bbb4:0xabaeac;
        if(!j)box(mid,base/2,-.124,u,base,.258,c.plinth,'aggregate');
        box(mid,y+.365,-.16,u-.025,.728,.32,tint,'aggregate');
        box(mid,y+pitch-.308,-.16,u-.025,.604,.32,tint,'aggregate');
        box(left,y+pitch*.5,-.047,.066,pitch,.083,grey,'concrete');
        box(mid,y+.006,-.047,u,.056,.055,grey,'concrete');
        box(mid,y+1.46,-.135,u*.195,1.495,.146,col,'metal');
        for(const s of directions){
          box(mid+s*u*.419,y+1.461,-.091,u*.159,1.498,.155,col,'ribs');
          sash(c,mid+s*u*.219,y+.73,-.042,u*.241,1.474);
        }
      }
      for(const k of [1,4]){
        const mid=(k+1)*u;
        // The small return to the outer flat and the two long loggias share
        // a partition; changing depth shifts the silhouette, not a texture.
        const start=mid-u;
        const widths=[.31,.69,.69,.31];
        let at=start;
        for(let i=0;i<4;i++){
          const w=widths[i]*u, short=i===0||i===3;
          const x=at+w/2;
          const deep=(i===1)===(j%2===0);
          const z=short?-.53:-.89, reach=short?.022:deep?.692:.205;
          bay(c,at,w,j,short?'window':'loggia',0xc6bda8,short?1.31:2.56,z);
          gallery(c,x,y,z,w,reach,'deep',j===n-1);
          at+=w;
        }
      }
    }
    // A continuous narrow line of attic ventilation and the railing just
    // above it are clear in both towers. The crest belongs only to two.
    for(let i=0;i<14;i++){
      const x=(i+.5)*L/14;
      box(x,H-1.11,.009,L/14-.127,.166,.043,0x35312e,'dark');
      box(x,H-1.11,.041,.093,.173,.066,grey,'metal');
      box(x,H+.423,-.207,.034,.566,.041,iron,'rust');
    }
    box(L/2,H+.706,-.207,L,.043,.041,iron,'rust');
    if(!front)return;
    for(const z of [-2.31,-5.51,-10.54]){
      for(const p of [.057,.135,.26,.368,.613,.718,.827,.931]){
        if(z===-5.51 && p>.31 && p<.658) continue;
        vent(c,L*p,z,.32+R()*.192,1.12+R()*.39);
      }
    }
    roofRoom(c,L/2,-6.7,6.11,7.625,2.77);
    const ax=L*(c.badge==='republic'?.43:.565);
    b.rod(ax,H+2.89,-7,ax,H+6.97,-7,.038,iron,'metal');
    b.rod(ax-1.03,H+6.18,-7,ax+1.03,H+6.18,-7,.021,iron,'metal');
    if(c.badge) crest(c);
  }

  function crest(c){
    const {box,b,H,L,badge}=c, cx=L/2,cy=H+3.455,z=-2.24, union=badge==='union';
    const brass=union?0xb48f53:0xa49982, oxide=0x734937;
    for(const s of directions){
      box(cx+s*1.6,H+2.74,z-.375,.096,4.987,.11,iron,'metal');
      b.rod(cx+s*1.61,H+5.23,z-.3,cx+s*1.61,H+2.91,z-4.03,.069,iron,'metal');
    }
    for(const dy of [-1.4,-.79,.11,1.17,1.75])box(cx,cy+dy,z-.3,3.98,.061,.071,iron,'metal');
    // Built-up wreath, patinated disk, curved ribs and a five-point star.
    const wire=(x1,y1,x2,y2,r,color,depth=0)=>b.rod(cx+x1,cy+y1,z+depth,cx+x2,cy+y2,z+depth,r,color,'metal',6);
    for(let i=0;i<39;i++){
      const x=(i-19)/19, radius=Math.sqrt(1-x*x);
      box(cx+1.59*x,cy,z,.092,Math.max(.058,radius*3.18),.096,union?0x668884:0x795141,'metal');
    }
    for(const s of directions) {
      for(let i=0;i<29;i++){
        const a=-1.52+i*.096, u=Math.cos(a), v=Math.sin(a);
        wire(s*1.93*u,1.93*v,s*2.39*Math.cos(a+.13),2.39*Math.sin(a+.13),.082,brass,.08);
        wire(s*1.93*u,1.93*v,s*1.67*Math.cos(a+.17),1.67*Math.sin(a+.17),.053,brass,.09);
        if(i%6===1 && i<22)wire(s*1.67*u,1.67*v,s*2.28*Math.cos(a-.135),2.28*Math.sin(a-.135),.153,oxide,.179);
      }
      wire(0,-2.16,s*1.28,-1.827,.163,oxide,.198);
      wire(0,-2.16,s*.51,-2.406,.173,oxide,.203);
    }
    for(let i=0;i<14;i++){
      const t=2.65-i*.297, q=t-.297;
      wire(Math.cos(t)*1.01,Math.sin(t)*1.01,Math.cos(q)*1.01,Math.sin(q)*1.01,.058,brass,.133);
    }
    wire(-.87,-.86,.18,-.226,.115,brass,.138);
    wire(-.589,.564,.671,-.802,.113,brass,.224);
    wire(-.846,.211,-.151,.917,.182,brass,.233);
    for(let i=0;i<5;i++){
      const t=i*Math.PI*.4, q=t+Math.PI*.8;
      wire(.401*Math.sin(t),2.276+.401*Math.cos(t),.401*Math.sin(q),2.276+.401*Math.cos(q),.062,oxide,.103);
    }
  }

  // Free-standing channel letters. Each polyline is folded into steel strokes,
  // so light passes *between* letters even when viewed from behind the roof.
  const strokes={
    Х:['00 46','06 40'], А:['00 26 40','12 32'], Й:['06 00 46 40','17 37'],
    Б:['46 06 00 30 41 42 33 03'], У:['06 23','46 10 00'],
    Д:['00 11 16 36 31 40','01 41'], Е:['46 06 00 40','03 33'],
    Т:['06 46','26 20'], О:['10 30 41 45 36 16 05 01 10'],
    М:['00 06 23 46 40'], Р:['00 06 36 45 44 33 03'],
    І:['26 20'], И:['06 00 46 40'], Н:['06 00','03 43','46 40'],
    К:['00 06','02 46','13 40'], С:['45 36 16 05 01 10 30 41'],
    Л:['00 10 26 46 40']
  };
  function lettering(c,span) {
    const {box,b,H}=c;
    const inscription='ХАЙ БУДЕ АТОМ РОБІТНИКОМ А НЕ СОЛДАТОМ';
    const unit=span/(inscription.length+.9);
    for(const y of [.29,.86])box(span/2,H+y,-.616,span,.058,.067,iron,'rust');
    for(let i=0;i<inscription.length;i++){
      const glyph=inscription[i];
      if(glyph===' ')continue;
      const x=(i+.96)*unit;
      box(x,H+.83,-.711,.06,1.42,.09,iron,'rust');
      b.rod(x,H+1.48,-.746,x,H+.147,-1.521,.037,iron,'rust');
      for(const path of strokes[glyph]) {
        const points=path.split(' ').map(p=>[(+p[0]-2)*unit*.164+x,+p[1]*.266+H+.352]);
        for(let k=1;k<points.length;k++){
          const [l,h]=points[k-1], [r,j]=points[k];
          box((l+r)/2,(h+j)/2,-.439,Math.hypot(r-l,j-h)+.082,.224,.175,0x915742,'rust',0,0,Math.atan2(j-h,r-l));
        }
      }
    }
  }

  function letters(c){
    const {L,n,base,pitch,nx,nz,f}=c;
    // The street front is the long straight NE edge. The photograph shows
    // four clusters of three narrow windows, separated by paired loggias.
    if(L>70){
      if(c.evidence==='photo')lettering(c,L);
      const group=L/4, width=group*.292, step=(group-width*2)/3;
      for(let g=0;g<4;g++){
        const start=g*group;
        for(let j=0;j<n;j++){
          for(let i=0;i<3;i++)bay(c,start+width+i*step,step,j);
          for(const pos of [start,start+group-width]){
            bay(c,pos,width*.51,j,'loggia',c.tint,2.24,-.56);
            bay(c,pos+width*.51,width*.49,j,'window',c.tint,1.968,-.56);
            gallery(c,pos+width/2,base+j*pitch,-.56,width,.91,'spotted',j===n-1);
          }
        }
      }
      return;
    }
    // On the long SW side the OSM polygon itself has the nine measured
    // setbacks. Work on the actual returns, not a rectangle over the wing.
    if(nx<-.72 && L>5 && f.p[0]>c.crossWing){
      const windows=L>8.9 && L<10.5, count=windows?3:L>10?2:1, span=L/count;
      if(windows){
        roofRoom(c,L/2,-3.26,3.813,3.46,1.49);
        for(const s of directions)vent(c,L/2+s*4.06,-6.84);
      }
      for(let j=0;j<n;j++)for(let i=0;i<count;i++){
        bay(c,i*span,span,j,windows?(i===1?'stair':'window'):'loggia',c.tint,windows?1.427:2.453,windows?0:-1.043);
        if(!windows)gallery(c,(i+.5)*span,base+j*pitch,-1.043,span,.198,'spotted',j===n-1);
      }
      return;
    }
    if(L<2.1|| (nx<-.72 && f.p[0]<c.crossWing) || (nz>.68 && L>12) || (nz<-.65 && L<16)){
      const cut=Math.max(1,Math.round(L/3.2));
      for(let j=0;j<n;j++)for(let i=0;i<cut;i++)bay(c,i*L/cut,L/cut,j,'blank');
      return;
    }
    // A further stair module sits on the cross wing.
    if(L>20){
      const groups=1, span=L/groups/7;
      for(let g=0;g<groups;g++){
        const x=(g+.5)*span*7;
        roofRoom(c,x,-3.13,3.81,3.64,1.64);
        for(const s of directions)vent(c,x+s*6.28,-5.93,.79);
        for(let j=0;j<n;j++)for(let i=0;i<7;i++){
          const balcony=i===0||i===6;
          bay(c,(7*g+i)*span,span,j,i===3?'stair':balcony?'loggia':'window',c.tint,balcony?2.16:1.482,balcony?-.916:0);
          if(balcony)gallery(c,(g*7+i+.5)*span,base+j*pitch,-.916,span,.332,'spotted',j===n-1);
        }
      }
      return;
    }
    const over=L<8, count=over?1:3, span=L/count;
    for(let j=0;j<n;j++)for(let i=0;i<count;i++){
      bay(c,i*span,span,j,over?'loggia':'window',c.tint,over?2.36:1.526,over?-1.018:0);
      if(over)gallery(c,(i+.5)*span,base+j*pitch,-1.018,span,.184,'spotted',j===n-1);
    }
  }

  // Dormitories. The IAEA line drawings depict the *bottom* of each
  // elevation. Upper windows and dimensions are reconstructions, not traced.
  function dormitory(c) {
    const {box,L,n,base,pitch,nx,nz,front,dorm,skin,tint}=c;
    const narrow=L<20, isSchool=skin!=='exposed';
    if(narrow){
      const seven=dorm===7, north=nz<0, west=nx<0;
      const one=dorm===4 && !north, closed=seven && !west;
      const pattern=closed?'_ _ _':one?'_ W _':'W _ W';
      let list=pattern.split(' ');
      if(isSchool)list=['_','W','_','W','_'];
      const size=L/list.length;
      for(let j=0;j<n;j++)for(const [i,k] of list.entries()){
        const basement=j===0 && (seven || dorm===4 && north) && i===1;
        bay(c,i*size,size,j,basement?'entry':k==='_'?'blank':'window',tint,1.81);
      }
      if(dorm===4 && north){
        // Recessed call box shown to the right of the basement entrance.
        box(L*.891,1.489,.106,.64,1.22,.301,0x476267,'metal');
        box(L*.891,1.485,.267,.515,.913,.034,0x34362f,'dark');
        box(L*.85,1.51,.313,.083,.446,.113,0x343431,'metal');
        for(let i=0;i<3;i++)box(L*.9,1.662-i*.13,.305,.141,.064,.061,grey,'metal');
      }
      if(dorm===3 && north) {
        for(const s of directions)box(2.07+s*.591,.612,.57,.135,1.19,1.586,0x887b6a,'stone');
        for(let i=0;i<5;i++)box(2.07,.712-i*.125,.22+i*.262,1.176,.154,.273,grey,'stone');
      }
      return;
    }
    const seven=dorm===7;
    // I-4,6,9,20,22,28. One door with canopy faces three smaller doors at 3
    // and 4; the eastern and western captions for 4 conflict in the report.
    const count=isSchool ? (L>78?35:17) : seven ? front?21:29 : dorm===4 ? front?19:24 : front?21:24;
    const entries=isSchool ? front?[Math.floor(count/2)]:[] :
      seven ? front?[10]:[5,22] : front?(dorm===4?[0,8]:[10]):[4,11,19];
    const d=L/count;
    for(let i=0;i<count;i++){
      const entry=entries.includes(i), x=(i+.5)*d;
      for(let j=0;j<n;j++){
        const style=entry?(j===0 && front && (i!==0||isSchool)?'wide':'stair'):'window';
        bay(c,i*d,d,j,style,tint,entry?1.25:isSchool?1.93:1.689);
      }
      if(isSchool)box(x,base+n*pitch+.382,.006,.41,.209,.054,dark,'dark');
      if(!front && !isSchool && entry) {
        for(let j=1;j<n;j++)box(x,base+j*pitch+.014,.013,d-.112,.181,.118,concrete,'concrete');
      }
    }
    if(!front)return;
    const behind=dorm===7?8.47:6.44;
    roofRoom(c,L*(seven?.696:.5),-behind,4.93,4.52,1.92);
    if(seven){
      for(const x of [.223,.399,.781])vent(c,x*L,x===.399?-10.421:-2.48,.67,3.08);
      for(let i=0;i<25;i++){
        if(i>14 && (i<20||i>23))continue;
        vent(c,(i+.701)*L/25,-6.12,.47,.86);
      }
    }else if(dorm===4){
      for(const f of [.094,.788,.896])vent(c,f*L,-3.28,.776,1.98);
    }else{
      for(const x of [.082,.169,.287,.648,.769,.893])vent(c,x*L,-9.43,.687,1.88);
      for(const x of [.112,.196,.296,.699,.862])vent(c,x*L,-2.613,.698,1.932);
    }
  }

  // Five-storey 111-60 stock. The project cards give 4 / 6 / 8 stair cores.
  // Handle stepped footprints as runs, not a row stretched across the yard.
  function slab(c) {
    const {L,n,pitch,base,front,tint,end,box,air,band,pair}=c;
    const long=Math.abs(Math.cos(c.f.angle-c.axis))>.89;
    if(!long || L<4.2) {
      const row=pair && L>8?4:Math.max(1,Math.round(L/4.55));
      for(let i=0;i<row;i++)for(let j=0;j<n;j++){
        bay(c,i*L/row,L/row,j,pair && row===4 && (i===1||i===2)?'window':'blank',end||tint,1.29);
      }
      return;
    }
    const units=c.coreCount;
    if(units===0){
      const cut=Math.max(1,Math.round(L/3.2));
      for(let i=0;i<cut;i++)for(let j=0;j<n;j++)bay(c,i*L/cut,L/cut,j);
      return;
    }
    const core=L/units;
    for(let g=0;g<units;g++){
      const start=g*core, center=start+core/2;
      if(front){
        vent(c,center-core*.229,-3.761,.426,1.26);
        vent(c,center+core*.214,-6.267,.543,1.144);
        if(g===0||g===units-1)roofRoom(c,center,-3.731,2.68,2.58,.992);
        if(c.chimney && (g===1||g===6)){
          roofRoom(c,center,-7.812,1.427,1.217,.96);
          box(center,c.H+1.285,-7.813,1.689,.133,1.56,0x915c47,'rust',0,.142);
        }
        if(c.canopy){
          box(center,base+n*pitch+.115,.505,core*.546,.068,1.272,cap,'metal');
          for(const s of directions)box(center+s*core*.268,base+n*pitch-.16,.373,.046,.069,1.145,iron,'rust',0,-.254);
        }
      }
      // Paired cantilever balconies on the public face; a separate window
      // rhythm, stair landing and entrance canopy on the courtyard face.
      const schema=front?['window','loggia','loggia','window']:['window','loggia','stair','window','window'];
      const ratios=front?[.228,.272,.272,.228]:[.228,.228,.186,.179,.179];
      let at=start;
      for(const [i,kind] of schema.entries()){
        const span=ratios[i]*core,x=at+span/2;
        for(let j=0;j<n;j++){
          const balcony=kind==='loggia' && j>0;
          const style=balcony?'loggia':kind==='stair'?'stair':'window';
          const paint=kind==='stair' && band?band:tint;
          bay(c,at,span,j,style,paint,balcony?2.36:kind==='stair'?1.355:i===0?1.87:1.39);
          if(balcony)gallery(c,x,base+j*pitch,0,span-.057,.959,'rail',j===n-1);
        }
        if(air)box(x,base+n*pitch+.359,.024,.502,.221,.053,0x29251f,'dark');
        at+=span;
      }
    }
  }

  // Four offset wings: 121-60-25. Long sides have a flush paired set of
  // openings and a deep two-bay loggia; the short exposed ends stay solid.
  function pinwheel(c) {
    const {L,n,pitch,base,box,tint,band,f,faces,ix}=c;
    if(L<8.71) {
      if(c.slots18 && L<3.99){
        for(let j=0;j<n;j++)bay(c,0,L,j,j?'stair':'blank',band,1.047);
        return;
      }
      const small=L<3.99, spans=small?1:2;
      for(let j=0;j<n;j++)for(let i=0;i<spans;i++)
        bay(c,i*L/spans,L/spans,j,small && L>1.72?'window':'blank',small?band:c.flank||tint,1.12);
      return;
    }
    const after=faces[(ix+1)%faces.length];
    const reverse=after.L<3.86;
    const group=L*.486, step=(L-group)/2;
    const start=reverse?0:L-group;
    const entranceFace=c.entries.has(f);
    for(let j=0;j<n;j++){
      const y=base+j*pitch;
      for(const i of [0,1]){
        const left=start+i*group/2;
        bay(c,left,group/2,j,i?'window':'loggia',tint,i?1.78:2.178,-.978);
        const pos=(reverse?group:0)+i*step;
        const isStair=entranceFace && i===(reverse?1:0);
        bay(c,pos,step,j,isStair?'stair':'window',band,isStair?1.16:1.449);
      }
      gallery(c,start+group/2,y,-.978,group,.291,'deep',j===n-1);
      if(c.slots18){
        // Two separate drainage slots just above each slab, not dark glazing.
        for(const s of directions){
          const x=start+group*(.5+s*.22);
          box(x,y+.195,.357,group*.285,.118,.049,0x322c25,'dark');
          box(x,y+.115,.368,group*.299,.042,.083,grey,'stone');
        }
        if(!j && entranceFace){
          const x=(reverse?group:0)+step*(reverse?1.5:.5);
          box(x,2.929,.718,3.588,.098,1.828,0x7d7466,'metal');
          for(const s of directions)box(x+s*1.542,1.368,1.332,.138,2.739,.15,0x8c867b,'concrete');
          for(const dx of [-1.322,1.461]){
            c.b.rod(x+dx,c.H+.131,-3.584,x+dx,c.H+4.37,-3.584,.031,iron,'rust');
            for(const dy of [4.23,4.016])box(x+dx,c.H+dy,-3.584,1.194,.031,.034,iron,'metal');
          }
        }
      }
    }
    if(c.fascia)box(start+group/2,base+n*pitch+.802,.023,group-.028,1.553,.057,c.fascia,'rose');
    const pos=reverse?group:0;
    for(const i of [0,1]){
      const x=pos+(i+.5)*step;
      box(x,base+n*pitch+.78,.017,step-.021,1.547,.035,band,'rose');
      box(x,base+n*pitch+.438,.051,.618,.205,.048,0x34312b,'dark');
    }
    if(entranceFace)roofRoom(c,pos+step,-3.756,4.027,3.632,2.205);
    if(c.approach && entranceFace){
      const x=pos+step*(reverse?1.5:.5);
      box(x,2.894,.759,3.37,.093,1.938,0x777262,'stone');
      for(const s of directions){
        box(x+s*1.478,1.474,1.395,.119,2.917,.119,0x715b46,'rust');
        box(x+s*1.478,.211,1.395,.283,.423,.271,0x8c8677,'stone');
      }
    }
    vent(c,start+group/2,-3.013,.628);
  }

  function short94(c){
    const {L,n,pitch,base,box,tint,band}=c;
    if(L<4){
      for(let j=0;j<n;j++)bay(c,0,L,j,'blank',band);
      return;
    }
    const middle=L>8 && L<10.5, side=L>11 && L<17;
    const cells=middle?3:side?4:L>17?7:2, step=L/cells;
    for(let i=0;i<cells;i++){
      const isCore=middle && i===1;
      const terrace=L<8 && i===0 || L>17 && (i===0||i===cells-1);
      const x=(i+.5)*step;
      if(isCore)roofRoom(c,x,-3.396,4.37,3.814,2.031);
      if(side && i===1)vent(c,x,-2.73);
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        const paint=side && i===1?band:tint;
        if(!isCore)bay(c,i*step,step,j,terrace?'loggia':'window',paint,terrace?2.215:i%2?1.451:1.91,terrace?-.753:0);
        else if(j===0)entrance(c,x,step,y+pitch,'wide');
        else{
          for(const s of directions)box(x+s*step*.398,y+pitch/2,-.134,step*.207,pitch,.284,paint,'aggregate');
          sash(c,x,y+.107,0,step*.595,pitch-.218);
          box(x,y+.017,-.101,step*.616,.19,.261,grey,'concrete');
        }
        if(terrace)gallery(c,x,y,-.753,step,.443,'deep',j===n-1);
      }
    }
  }

  // 84-series nine-storey runs. The straight gallery front has a contrasting
  // attic; the stepped return carries the stair lights. Keep every mapped
  // fold, including short offsets on multi-section wings.
  function panel84(c) {
    if(c.fifth)return surveyedRun(c);
    const {box,H,L,n,base,pitch,tint,band,faces,ix,f}=c;
    const prev=faces[(ix+faces.length-1)%faces.length];
    const next=faces[(ix+1)%faces.length];
    const hardCorner=g=>Math.abs(Math.cos(f.angle-g.angle))<.32 && g.L>4.5;
    const end=L<14.26 && hardCorner(prev) && hardCorner(next);
    const attic=base+n*pitch;
    box(L/2,(H+.18+attic)/2,.017,L+.012,H+.174-attic,.042,band,'aggregate');
    if(L<3.51 || end){
      const size=Math.max(1,Math.round(L/3.37));
      for(let j=0;j<n;j++)for(let k=0;k<size;k++)bay(c,k*L/size,L/size,j,'blank',tint);
      return;
    }
    if(c.slots){
      const divisions=Math.max(1,Math.round(L/3.95));
      for(let i=0;i<divisions;i++){
        const x=(i+.5)*L/divisions;
        box(x,attic+.391,.055,.386,.216,.083,0x342f2b,'dark');
        box(x,attic+.269,.088,.424,.058,.137,grey,'concrete');
      }
    }
    const show=L>19.5;
    const stair=c.entries.has(f);
    if(show){
      const runs=Math.max(1,Math.round(L/23.38)), span=L/runs;
      for(let r=0;r<runs;r++){
        const start=r*span, part=span/7;
        for(let i=0;i<7;i++){
          const x=start+i*part, balc=i<2||i>4;
          const core=stair && i===3;
          for(let j=0;j<n;j++){
            const floor=base+j*pitch;
            bay(c,x,part,j,core?'stair':balc?'loggia':'window',tint,core?1.31:balc?2.16:1.513,balc?-.769:0);
            if(balc)gallery(c,x+part/2,floor,-.769,part,.522,'deep',j===n-1);
          }
        }
        vent(c,start+part,-2.682,.631);
        vent(c,start+part*5.69,-6.487,.524);
        box(start+part*3.48,attic+.789,.057,.612,.208,.056,dark,'dark');
      }
      return;
    }
    const count=Math.max(1,Math.round(L/3.24)), width=L/count;
    const sideLoggia=c.oblique && ix===1;
    const mid=Math.floor(count/2);
    for(let i=0;i<count;i++){
      const core=stair && i===mid;
      const balc=sideLoggia && i<2;
      if(core){
        const x=(i+.5)*width;
        roofRoom(c,x,-3.295,3.98,3.51,1.337);
        if(c.slots){
          for(const s of directions)box(x+s*width*.431,(attic+base)/2,.068,.194,attic-base,.183,0xc0ad96,'concrete');
          for(let j=1;j<n;j++)box(x,base+j*pitch+.043,.074,width-.089,.148,.165,tint,'stone');
        }
        box(x,attic+.611,.045,.528,.168,.044,dark,'dark');
      }
      for(let j=0;j<n;j++){
        bay(c,i*width,width,j,core?'stair':balc?'loggia':'window',core?band:tint,core?1.62:i%2?1.32:1.856,balc?-.442:0);
        if(balc)gallery(c,(i+.5)*width,base+j*pitch,-.442,width,.995,'rail',j===n-1);
      }
    }
  }

  // Lesi Ukrainky 4A: long open gallery grid with fluted, off-white
  // parapets, return fins and a few surviving timber screens.
  function arcade(c){
    const {L,n,base,pitch,tint,box,front}=c;
    if(L<14){
      for(let i=0;i<3;i++)for(let j=0;j<n;j++)bay(c,i*L/3,L/3,j,'blank');
      return;
    }
    if(!front){slab(c);return;}
    const span=L/18;
    for(let i=0;i<18;i++){
      const x=(i+.5)*span;
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        bay(c,i*span,span,j,'loggia',tint,2.284,-.795);
        gallery(c,x,y,-.795,span,.594,'deep',j===n-1);
        box(x,y+.561,.665,span-.146,.972,.031,0xd7d1b4,'ribs');
        if((i===4 && j===3)||(i===2 && j===1)||(i===12 && j===2)){
          for(let k=0;k<6;k++){
            const mid=i*span+(k+.5)*span/6;
            box(mid,y+1.846,.516,span/6-.009,1.474,.031,0x40525e,'glass');
            box(mid-span/12,y+1.846,.575,.064,1.512,.062,0xac9f87,'wood');
          }
        }
      }
      if(i%3===0)vent(c,x,-4.27);
    }
  }

  // Shared visual landmark geometry on the far LOD, so the skyline does
  // not suddenly gain a crest or a roof sign when a visitor approaches.
  window.buildResidenceSkyline=function(w,a,H) {
    const p=address[a.id];
    if(!p?.badge && a.id!=='w175495067')return;
    const P=a.points;
    const edge=P.map(([x,z],i)=>{
      const [u,v]=P[(i+1)%P.length];
      return {x,z,angle:Math.atan2(z-v,u-x),L:Math.hypot(u-x,v-z)};
    }).find(f=>Math.cos(f.angle-2.174)>.98 && f.L>(p.badge?35:85));
    if(!edge)return;
    const b=w.builder(edge.x,edge.z,edge.angle);
    const c={b,box:b.box,L:edge.L,H,tint:p.wall,badge:p.badge};
    if(p.badge){
      roofRoom(c,edge.L/2,-6.7,6.11,7.625,2.77);
      crest(c);
    }else lettering(c,edge.L);
  };

  // 31 / 33 Kurchatova. The two buildings in the October 2010 roof view
  // are not alike. A full-height run of adjacent balconies on 33 contrasts
  // with four flat windows interrupting the balcony groups on 31. The open
  // ends, thin dividers, metal cap, top awning and concrete ribs are separate.
  function ribbon(c) {
    const {box,L,base,pitch,n,front,block,H,tint,band,b}=c;
    if(!front) {
      // The stair/yard face is hidden. Estimate eight bays from its length,
      // not six from the conflicting catalogue card for no.31.
      slab({...c,coreCount:8,band:null});
      return;
    }
    const last=block===33, roof=base+pitch*n, attic=H+.18-roof;
    // End-on projection to the two surveyed map edges; fractions rather than
    // absolute coordinates so both sills and parapets end at the actual gable.
    const groups=last
      ? [[.047,'W'],[.876,'G',15],[.077,'_w']]
      : [[.04,'W'],[.16,'G',3],[.121,'WwwW'],[.358,'G',6],[.121,'WwwW'],[.16,'G',3],[.04,'W']];
    let start=0;
    for(const [frac,pattern,count] of groups){
      const size=L*frac,x=start+size/2;
      if(pattern==='G'){
        const step=size/count, nose=1.148;
        for(let i=0;i<count;i++){
          const left=start+i*step, mid=left+step/2;
          for(let j=0;j<n;j++){
            const floor=base+j*pitch;
            for(let u=0;u<2;u++){
              const door=u===i%2;
              bay(c,left+u*step/2,step/2,j,door?'loggia':'window',tint,door?1.935:1.56);
            }
            box(mid,floor,nose/2,step-.015,.13,nose+.048,0xa69d89,'stone');
            box(mid,floor+.523,nose,step-.062,.876,.066,c.shade(0xd0c9bd,.928+c.R()*.112),'ribs');
            box(mid,floor+1.01,nose,step,.055,.086,0x776b5a,'metal');
            // Slender, projecting corrugations remain legible at walking distance.
            if(j<2){
              const folds=Math.round(step/.224);
              for(let k=0;k<folds;k++)box(left+(k+.5)*step/folds,floor+.534,nose+.044,.026,.851,.034,0xada695,'concrete');
            }
            if(i)box(left,floor+pitch*.493,.511,.073,pitch-.069,.939,0xbbac8f,'aggregate');
            for(const sign of directions)box(mid+sign*step*.468,floor+.536,nose-.055,.039,1,.05,iron,'rust');
            if(i===1 && j===2 && !last){
              for(let k=0;k<=4;k++)box(left+k*step/4,floor+1.829,nose-.086,.043,1.66,.067,grey,'wood');
              for(const k of [0,2])b.plane(left+(k+.5)*step/4,floor+1.83,nose-.097,step/4-.051,1.586,0xffffff,'vitre');
            }
          }
        }
        for(const s of directions)box(x+s*(size/2-.055),base+n*pitch/2,nose/2,.112,n*pitch,nose+.096,0xa7a093,'concrete');
        box(x,roof-.045,nose/2,size+.126,.159,nose+.237,0x766e5e,'concrete');
        box(x,roof+.047,nose/2,size+.149,.063,nose+.261,0x514339,'rust');
      }else{
        const step=size/pattern.length;
        for(let i=0;i<pattern.length;i++)for(let j=0;j<n;j++){
          const mark=pattern[i];
          bay(c,start+i*step,step,j,mark==='_'?'blank':'window',tint,mark==='W'?2.062:1.293);
        }
      }
      const panels=Math.max(1,Math.round(size/3.15)),unit=size/panels;
      for(let i=0;i<panels;i++){
        const at=start+(i+.5)*unit;
        box(at,roof+attic/2,.018,unit-.036,attic-.041,.051,c.shade(band,.94+c.R()*.1),'rose');
        box(at,roof+.287,.052,.408,.181,.045,0x322c27,'dark');
        box(at,roof+.188,.069,.439,.034,.113,grey,'concrete');
      }
      start+=size;
    }
    // Outer return and the raised terminal section at 33 are visible above
    // the canopy. Vent clusters are spaced separately, not repeated per stair.
    if(last){
      roofRoom(c,L*.955,-4.862,8.803,9.475,2.081);
      for(const z of [-8,-3.3])vent(c,L*.955,z,.9,1.561);
      for(let i=0;i<2;i++)b.rod(L*.942+i*.57,H+.1,-.116,L*.942+i*.57,H+2.691,-.116,.028,iron,'rust');
      for(let i=0;i<8;i++)box(L*.942+.285,H+.33+i*.331,-.12,.62,.034,.037,iron,'rust');
    }
    for(const t of last?[.081,.197,.311,.433,.562,.69,.811]:[.079,.213,.338,.454,.581,.704,.823,.916]){
      for(const s of directions)for(let k=0;k<2;k++)vent(c,L*t+k*1.35,-4.588+s*.962,.39,1.17);
    }
    const hut=last?.035:.841;
    roofRoom(c,L*hut,-6.615,1.996,1.633,1.186);
    b.rod(L*hut+1.154,H+.118,-6.659,L*hut+1.154,H+3.546,-6.659,.024,iron,'metal');
    for(let i=0;i<3;i++)box(L*hut+1.154,H+3.45-i*.234,-6.659,1.26-i*.268,.029,.028,iron,'metal');
  }

  // Staggered brick towers on Lenina. Nine residential storeys, plus the
  // largely blind technical level in the ten-level map envelope.
  function offset438(c){
    if(c.lane==='9')return laneTower(c);
    const {box,H,L,n,pitch,base,ix,tint,band}=c, roof=base+pitch*n;
    // Clockwise from the projected eastern corner, retain both offset wings.
    const kind=['GgW','sWW','WgG','BWWB_','WgG','W_s','GgW','BWWB_'][ix];
    const d=L/kind.length;
    for(let i=0;i<kind.length;i++){
      const left=i*d,x=left+d/2,ch=kind[i],rail=ch==='G'||ch==='g',shaft=ch==='s' && ix===1;
      for(let j=0;j<n;j++){
        const floor=base+j*pitch,balc=rail && j>0;
        bay(c,left,d,j,shaft?'stair':ch==='B'||ch==='_'?'blank':balc && ch==='G'?'loggia':'window',tint,shaft?1.177:ch==='G'?2.223:1.755);
        if(balc){
          const r=1.18;
          box(x,floor,.571,d+.011,.16,r+.079,grey,'concrete');
          box(x,floor+.569,r,d-.014,.929,.096,c.shade(0xc5c0b4,.91+c.R()*.126),'aggregate');
          box(x,floor+1.059,r,d,.042,.118,0x69625b,'metal');
          if(ch==='G')for(const s of directions)box(x+s*d*.342,floor+.595,r+.063,.036,.827,.048,0x96897c,'stone');
          if(j===n-1)box(x,floor+pitch,.604,d+.112,.168,r+.186,grey,'stone');
        }
      }
      if(rail && (i===0||i===kind.length-1))box(i===0?.049:L-.049,base+(n+1)*pitch/2,.611,.113,(n-1)*pitch,1.292,0xbfb8ab,'concrete');
      box(x,roof+.153,.054,d+.013,.213,.212,band,'aggregate');
      if(i%2===0)box(x,roof+.975,.017,.526,.223,.071,dark,'dark');
      if(shaft)roofRoom(c,x,-3.111,4.78,4.38,1.801);
      if(i===1 && ix%2===0)vent(c,x,-3.395,.552,1.386);
    }
    box(L/2,H-.259,.027,L-.008,.359,.099,band,'concrete');
  }

  // 32 Budivelnykiv, 58-sided bent plan. The projecting corners actually
  // belong to different runs of galleries; the yard has three recessed cores.
  function corner96(c){
    const {box,L,n,base,pitch,ix,band,tint,H}=c;
    const attic=base+pitch*n;
    const core=[3,43,51].includes(ix),side=ix===19||ix===38;
    if(L<2.77 || side){
      const count=side?4:1;
      for(let i=0;i<count;i++)for(let j=0;j<n;j++)bay(c,i*L/count,L/count,j,'blank',tint);
      return;
    }
    // Front galleries in the long return and exposed 20m wings. Vertical
    // piers / fins continue above the highest landing, up to the coping.
    const pattern=ix===20?'GGGWWGGGgGGWWGGG':ix===25||ix===31||ix===35?'GgWWgG':
      core?'WSW':ix===14?'WSW':ix===8||ix===21?'WggW':
      ix===47?'gg':[1,5,41,45,49,53].includes(ix)?'W':L<5.9?'g':L<9?'WW':'WWW';
    const span=L/pattern.length;
    for(let i=0;i<pattern.length;i++){
      const left=i*span,x=left+span/2,k=pattern[i],sta=k==='S',balc=k==='G'||k==='g',edge=k==='G';
      for(let j=0;j<n;j++){
        const floor=base+j*pitch;
        if(sta){
          // Paired terracotta cheeks with two openings per floor. The sill
          // below each pair is a different panel, not part of a painted strip.
          if(!j)entrance(c,x,span,floor+pitch,'wide');
          else{
            const w=span*.215;
            for(const s of directions){
              const slot=x+s*span*.151;
              box(x+s*span*.371,floor+pitch/2,-.103,span*.246,pitch-.051,.232,band,'rose');
              box(slot,floor+1.822,-.102,w,1.724,.245,band,'rose');
              sash(c,slot,floor+.148,0,w-.058,.817);
            }
            for(const s of [-1,0,1])box(x+s*span*.481,floor+pitch/2,-.101,s?.117:span*.101,pitch,.246,tint,'aggregate');
            box(x,floor,-.095,span,.253,.322,tint,'concrete');
          }
        }else{
          bay(c,left,span,j,balc?'loggia':'window',tint,balc?2.116:1.427,balc?-.928:0);
          if(balc){
            const r=.374, w=span-.021;
            box(x,floor,-.285,span+.031,.167,1.427,concrete,'concrete');
            box(x,floor+.545,r,w,.969,.119,c.shade(0xdcd1bb,.957+c.R()*.073),'aggregate');
            box(x,floor+1.06,r,w,.048,.158,grey,'metal');
            if(j<4)for(let v=1;v<4;v++)box(x,floor+.061+v*.241,r+.063,w,.015,.013,0x9e998c,'stone');
            if(j===n-1)box(x,floor+pitch,-.241,w+.25,.153,1.564,grey,'stone');
          }
        }
      }
      if(edge || balc && (i===0||!/[Gg]/.test(pattern[i-1])))
        box(left+.028,(attic+base)/2+.18,-.147,.128,attic-base+.36,1.812,tint,'aggregate');
      if(balc && (i===pattern.length-1||!/[Gg]/.test(pattern[i+1])))
        box(left+span-.047,(attic+base)/2+.18,-.217,.149,attic-base+.36,1.576,tint,'aggregate');
      if(sta){
        roofRoom(c,x,-3.605,span+1.454,4.763,1.736);
        for(const s of directions)box(x+s*span*.347,H+.113,.012,.143,.739,.289,tint,'concrete');
      }
      if(!sta && (i%2===0 || pattern.length===1))box(x,attic+.591,.034,.388,.284,.093,dark,'dark');
      if(i%4===1 && !sta && L>10)vent(c,x,-3.346,.567);
    }
  }

  // Worker dormitories on the Druzhby Narodiv / Entuziastiv walk. Three
  // distinct families: the three-entry brick slab, the broad single portal
  // (1-300-11) and the projecting stair shafts (1У-438А-46).
  function hall(c){
    const {box,L,base,pitch,n,dorm,front,tint,band,b}=c;
    const six=dorm===6, five=dorm===5, end=L<20, top=base+n*pitch;
    const count=end?(five?3:5):six?33:five?25:front?21:24;
    const entries=!front||end?[]:six?[5,16,27]:five?[12]:[3,10,17];
    const d=L/count;
    for(let i=0;i<count;i++){
      const left=i*d,x=left+d/2,stair=entries.includes(i);
      const blind=end && !five && (six?i!==2:!(i===1||i===3));
      const z=stair && six?.523:0;
      for(let j=0;j<n;j++){
        const kind=blind?'blank':stair?(j===0 && five?'wide':'stair'):'window';
        bay(c,left,d,j,kind,stair&&six?band:tint,stair?six?1.825:1.381:five?1.976:1.69,z);
        if(z){
          // Counter-return of the protruding shaft, continuous to the attic.
          for(const s of directions)box(x+s*(d/2-.048),base+(j+.5)*pitch,z/2,.107,pitch,z+.087,tint,'exposed');
          box(x,base+j*pitch,z+.07,d+.038,.116,.133,0xad9879,'concrete');
        }
        if(!blind && !stair)box(x,base+j*pitch+2.337,.026,five?2.16:1.866,.104,.115,c.shade(tint,.888),'stone');
      }
      if(stair){
        roofRoom(c,x,-3.884,five?5.366:3.214,3.728,five?2.054:1.28);
        if(five){
          for(const s of directions){
            box(x+s*2.495,1.451,1.959,.251,2.904,.282,0xb4a897,'stone');
            box(x+s*2.476,.198,1.96,.422,.395,.426,grey,'concrete');
          }
          box(x,2.884,1.257,6.127,.211,2.925,0xb8aa98,'concrete');
          box(x,3.034,1.276,6.189,.093,2.983,cap,'metal');
          box(x,.081,.773,5.511,.157,2.516,0x928977,'stone');
        }else{
          for(const s of directions)b.rod(x+s*1.178,2.043,.044,x+s*1.178,2.562,1.118,.038,iron,'rust');
        }
      }
      if(!front && !end && i%4===1)vent(c,x,-4.21,.581,1.624);
      if(!stair && !end && i%3===0){
        box(x,.414,.028,.71,.263,.058,0x282620,'dark');
        for(let r=-2;r<=2;r++)box(x+r*.119,.417,.093,.027,.29,.031,0x635548,'rust');
      }
    }
    for(const y of [base+.056,top-.097,top+.078])box(L/2,y,.035,L+.061,.105,.108,band,'exposed');
  }

  // Kurchatova 7A: a straight 94-057-family block, unlike the nearby
  // compact 94 corner house. Core count and balcony pairings are inferred.
  function street94(c){
    const {L,n,base,pitch,box,tint,front,band}=c;
    if(L<16){
      for(let i=0;i<4;i++)for(let j=0;j<n;j++)bay(c,i*L/4,L/4,j,'blank',i===0?band:tint);
      return;
    }
    const pattern=front?'GgWSWgGGgWSWgG':'GGWWgWWWWgWWGG',span=L/pattern.length;
    for(let i=0;i<pattern.length;i++){
      const x=(i+.5)*span,kind=pattern[i],stair=kind==='S',balc=kind==='G'||kind==='g';
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        bay(c,i*span,span,j,stair?'stair':balc?'loggia':'window',stair?band:tint,stair?1.423:balc?2.23:1.691,balc?-.892:0);
        if(balc)gallery(c,x,y,-.892,span,.392,'deep',j===n-1);
        if(stair)for(const s of directions)box(x+s*span*.414,y+pitch/2,.071,.203,pitch-.025,.178,tint,'aggregate');
      }
      if(stair)roofRoom(c,x,-3.375,4.228,4.413,1.964);
      if(!front && i%3===1)vent(c,x,-3.103,.731,1.114);
      if(i%2===0)box(x,base+n*pitch+.733,.055,.47,.216,.082,dark,'dark');
    }
  }

  // Lesi Ukrainky 18, archival photograph 355042. Two outer stacks of
  // balconies flank eight darker staircase strips in four unequal pairs.
  function estate18(c){
    const {box,L,base,pitch,n,front,b,H,tint,band}=c;
    if(!front){
      slab({...c,coreCount:8,front:L>20,band:null});
      return;
    }
    const bays=32,span=L/bays,attic=base+n*pitch;
    for(let i=0;i<bays;i++){
      const left=i*span,x=left+span/2;
      const isCore=i%8===2||i%8===5,terminal=i===1||i===30;
      for(let j=0;j<n;j++){
        const loggia=terminal && j>0;
        bay(c,left,span,j,isCore?'stair':loggia?'loggia':'window',isCore?band:tint,isCore?1.438:loggia?2.134:i%4===0?2.049:1.415);
        if(loggia)gallery(c,x,base+j*pitch,0,span,1.08,'rail',j===n-1);
        if(isCore && j)box(x,base+j*pitch,.024,span-.018,.102,.127,0xcac1ab,'concrete');
      }
      box(x,(attic+H+.174)/2,.019,span-.024,H+.164-attic,.051,0x927969,'rose');
      if(!isCore)continue;
      for(const s of directions)box(x+s*1.182,1.256,.955,.117,2.533,.139,0x827869,'concrete');
      if(i===2||i===10||i===21||i===29){
        const h=i===10?3.96:2.688;
        b.rod(x,H+.119,-2.669,x,H+h,-2.669,.024,iron,'metal');
        for(const y of [h-.42,h-.17])box(x,H+y,-2.669,1.352,.027,.039,iron,'metal');
      }
    }
  }

  // Architectural runs for surveyed changes in the building line. This
  // alphabet defines solids, recesses and entries, not texture choices:
  // W/w wide/narrow windows, S short stair pairs, L vertical stair lights,
  // s intermediate landing, G/g loggia door/window, R cantilever and _
  // solid return. Unspecified short edges keep their entire closing wall.
  function landingPair(c,left,span,j,tall) {
    const {box,base,pitch,tint,band,skin}=c,x=left+span/2,floor=base+j*pitch;
    if(j===0){
      entrance(c,x,span,floor+pitch,tall?'wide':'entry');
      // Thin steel braces under the hood, a drain channel and the steel
      // stiffener along the leading edge. Left and right cast their own shadows.
      const toe=tall?1.894:1.161;
      for(const s of directions){
        const edge=x+s*Math.min(span*.405,tall?1.449:1.043);
        c.b.rod(edge,2.073,.086,edge,tall?2.711:2.552,toe,.034,iron,'rust');
      }
      box(x,.042,1.411,Math.min(span-.113,2.64),.055,.186,0x444441,'metal');
      for(let k=-5;k<=5;k++)box(x+k*.164,.078,1.424,.026,.026,.166,0x8c7c69,'metal');
      return;
    }
    const ww=span*(tall?.242:.203),seam=.144;
    const cheek=(span-2*ww-seam)/2;
    const low=tall?.222:.265,windowH=tall?pitch-.454:.802;
    const upper=pitch-low-windowH;
    // The pair is recessed into a cut-out panel with a concrete central pier.
    for(const s of directions){
      box(x+s*(span-cheek)/2,floor+pitch*.5,-.168,cheek-.018,pitch-.027,.336,tall?band:tint,skin);
      sash(c,x+s*(ww+seam)/2,floor+low,0,ww,windowH);
    }
    box(x,floor+pitch*.5,-.17,seam,pitch-.016,.34,tint,skin);
    const opening=2*ww+seam;
    box(x,floor+low*.5,-.136,opening,low-.011,.279,tint,skin);
    box(x,floor+pitch-upper*.5,-.136,opening,upper-.011,.279,tall?band:tint,skin);
    box(x,floor+.015,.011,span-.016,.061,.159,0x999385,'concrete');
    if(tall)for(const s of directions)box(x+s*(span/2-.078),floor+pitch*.5,.038,.127,pitch-.009,.122,0xbfb7a5,'stone');
  }

  function windowWell(c,x,span) {
    const {box,b}=c,w=Math.min(1.316,span-.349);
    box(x,.303,.039,w,.353,.067,0x312f2b,'dark');
    box(x,.128,.449,w+.28,.248,.133,0x958e81,'stone');
    for(const s of directions)box(x+s*(w+.118)/2,.135,.211,.119,.265,.434,grey,'concrete');
    for(let i=0;i<8;i++){
      const u=x+w*(i/7-.5);
      b.rod(u,.513,.076,u,.269,.481,.015,0x62544a,'rust',5);
    }
    b.rod(x-w/2,.546,.087,x+w/2,.546,.087,.022,iron,'rust');
  }

  // Distinct rooftop equipment visible against the snow and tar in the
  // aerial photographs. Unit dimensions and all hidden faces are inferred.
  function archiveCrown(c) {
    const {box,H,L,ix,family,band}=c;
    if(family==='court60' && ix===0){
      // K1601: brick ventilation stacks staggered across the flat roof.
      for(let i=0;i<8;i++){
        const x=L*(i+.58)/8;
        for(const [u,z] of [[x-1.719,-4.06],[x+1.522,-8.461]]){
          const h=.729+(i%3)*.035;
          box(u,H+.11+h*.5,z,2.316,h,.839,0xa86953,'exposed');
          box(u,H+.13+h,z,2.377,.094,.915,dark,'dark');
          box(u,H+.257+h,z,2.489,.117,.966,0xbfb6a6,'stone');
          for(const s of directions)box(u+s*.876,H+.189+h,z,.124,.165,.894,0x986253,'exposed');
        }
      }
    }
    if(family==='fold84' && L>5){
      box(L/2,H+.039,.044,L+.011,.161,.155,band,'rose');
      if(c.seen.includes(ix) && ix!==15 && !(ix===0 && c.study===193)){
        for(let x=3.111;x<L-.99;x+=7.806)vent(c,x,-5.147,.567,.887);
      }
    }
    if(family!=='courtBend')return;
    if(ix>=21 && ix<=31)box(L/2,H-.628,.051,L-.013,1.412,.106,band,'rose');
    if(L<2.1)return;
    const posts=Math.ceil(L/2.917);
    for(let i=0;i<=posts;i++)box(.092+(L-.184)*i/posts,H+.498,-.107,.033,.582,.033,iron,'rust');
    for(const dy of [.427,.771])box(L/2,H+dy,-.107,L-.148,.032,.035,iron,'rust');
  }

  function archiveLanding(c,left,span,j){
    const {ix,box,pitch,base,tint,band,family}=c;
    const x=left+span/2,y=base+j*pitch;
    const white=family==='courtBend' && ix!==27, folded=family==='fold84';
    // Single horizontal sash at a half landing, not a split glass stair.
    bay(c,left,span,j,'stair',folded?0xb7ab9a:tint,white?2.206:folded?1.541:1.215);
    if(folded)for(const s of directions)box(x+s*(span*.5-.087),y+pitch*.5,.014,.135,pitch-.019,.139,band,'rose');
    if(white && j>0)box(x,y+.143,.027,2.33,.092,.183,0xd1cdc0,'stone');
    if(!j && family==='low125'){
      box(x,2.773,.121,2.268,.117,.347,0x89857b,'concrete');
      for(const s of directions)c.b.rod(x+s*.952,2.063,.107,x+s*.952,2.556,1.123,.023,iron,'rust');
    }
  }

  // The new fifth-district elevations use the same wall coordinate system
  // as facadeRun. The leading edge is a polyline, NOT a flat window texture.
  // Local +z is outward. Match corners in x/z even across a fold of the rail.
  function fifthBalcony(c,pattern,i,left,span,j,z) {
    const {box,base,pitch,n,ix,fifth,b,tint,shade,R}=c;
    let start=i, end=i+1;
    while(start>0 && /[Gg]/.test(pattern[start-1]))start--;
    while(end<pattern.length && /[Gg]/.test(pattern[end]))end++;
    const index=i-start,len=end-start,wide=pattern.length>8;
    const folded=fifth==='pleat' && wide;
    const shield=fifth==='shield' && wide;
    const x=left+span/2,y=base+j*pitch;
    // In M512 the break is confined to the front of no.17; the separate
    // stepped building at no.15 has planar rails on offset OSM wall planes.
    const tip=t=>!folded ? (shield?.473:.446) :
      len===4 ? .224+.309*Math.abs(t-2) : start===0 ? .233+.294*t : .821-.294*t;
    const a=tip(index),d=tip(index+1),mid=(a+d)*.5;
    const angle=Math.atan2(a-d,span),len3=Math.hypot(span,a-d);
    const sx=Math.sin(angle),cz=Math.cos(angle);
    const finish=shade(shield?0x65574c:0xd9d6c9,.92+.09*R());
    // Align the slab's outer edge with the rail. Leave a small overlap
    // behind it so two angled plates never reveal sky between the bays.
    function slab(h){
      const depth=(Math.max(a,d)-z+.081)/cz;
      box(x-sx*depth/2,h,mid-cz*depth/2,len3+.135,.153,depth,0xa9a397,'concrete',angle);
      box(x,h-.012,mid,len3+.017,.174,.165,0xb7b2a7,'stone',angle);
    }
    slab(y);
    if(j===n-1)slab(y+pitch-.027);
    if(!index || index%2===0)box(left+.033,y+pitch*.5,(a+z)/2,.101,pitch,a-z+.085,!index?tint:0x968b7e,'aggregate');
    if(index===len-1)box(left+span-.038,y+pitch*.5,(d+z)/2,.107,pitch,d-z+.085,tint,'aggregate');
    box(x,y+.539,mid,len3-.012,.853,.093,finish,shield?'ribs':'aggregate',angle);
    box(x,y+1.079,mid,len3+.014,.051,.098,0x645446,'rust',angle);
    for(const s of directions){
      const u=s*(len3*.5-.148);
      box(x+u*cz,y+.987,mid-u*sx,.038,.195,.054,iron,'metal',angle);
    }
    if(shield && index%2===0){
      // A pale screen spans the center of each two-bay loggia; the two
      // darker flanks remain visible through the gaps between storeys.
      const panel=span*.685,px=left+span;
      box(px,y+.595,mid+.119,panel,1.109,.108,shade(0xd1cdc0,.917+.097*R()),'aggregate');
      for(const s of directions)box(px+s*(panel/2-.039),y+.602,mid+.178,.044,1.053,.046,0x887b6a,'metal');
    }
    if(j<3) {
      // Below the sill: joint seal, exposed edge return and cap fixings.
      box(x,y-.039,mid+.097,len3-.035,.039,.037,0x776b5d,'metal',angle);
      for(const s of directions) {
        const u=s*(len3*.5-.177);
        box(x+u*cz,y+.145,mid-u*sx+.069,.081,.099,.063,iron,'rust',angle);
      }
    }
  }

  function fifthStair(c,left,span,j){
    const {box,pitch,base,b,fifth,tint}=c, x=left+span/2, y=base+j*pitch;
    // M516 / M517: short paired lights in the inset panel. The scale of
    // the lower doorstep, downstands and metal rails is an interpretation.
    if(fifth==='paired'||fifth==='middle')landingPair(c,left,span,j,false);
    else bay(c,left,span,j,'stair',fifth==='shield'?0xa59788:tint,1.294);
    if(j){
      if(fifth!=='paired')box(x,y+.144,.027,1.667,.092,.146,0xb3ada0,'stone');
      return;
    }
    for(const s of directions) {
      const px=x+s*1.231;
      box(px,.147,.791,.131,.284,1.419,0x8e8373,'stone',0,.154);
      box(px,2.573,.712,.068,.084,1.511,iron,'metal');
      box(px,2.111,.077,.131,.246,.143,0x887c6a,'concrete');
      if(fifth!=='paired' && fifth!=='middle')b.rod(px,2.074,.095,px,2.546,1.176,.031,iron,'rust');
    }
    // A channel beside the steps and an angled double strip along one side.
    for(const shift of [.711,.923])box(x-shift,.225,.811,.113,.054,1.288,0x837a69,'rust',0,.209);
    box(x+1.43,.046,.73,.208,.082,1.515,0x665c50,'concrete');
    for(let i=0;i<8;i++)box(x+1.43,.092,.129+i*.17,.163,.022,.035,0x938772,'metal');
  }

  function facadeRun(c,pattern) {
    const {L,n,base,pitch,H,tint,band,box,b,family,ix}=c;
    const attic=base+n*pitch, height=H+.18-attic,brick=family==='brick85';
    const low=family==='court60',modules=family==='offsetDorm';
    if(!pattern)pattern='_'.repeat(Math.max(1,Math.round(L/3.6)));
    const span=L/pattern.length;
    const roofPaint=c.fifth||low||family==='fold84'||family==='double121'||brick ? band : tint;
    const k18=low && c.archive, sports10=family==='courtBend' && c.archive;
    if(c.archive && !c.fifth)archiveCrown(c);
    for(let i=0;i<pattern.length;i++){
      const ch=pattern[i],left=i*span,x=left+span/2,isCore=ch==='S'||ch==='L';
      const inset=ch==='g'||ch==='G',open=ch==='R',blank=ch==='_';
      const north=sports10 && ix>=21 && ix<=31;
      const finish=north?0xcfc0ac:modules && (i%6===0 || i===pattern.length-1) ? band : tint;
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        if(isCore){
          if(c.fifth)fifthStair(c,left,span,j);
          else if(c.archive && !low)archiveLanding(c,left,span,j);
          else landingPair(c,left,span,j,ch==='L');
          continue;
        }
        const rail=open && j>0;
        const kind=blank?'blank':ch==='s' && j>0?'stair':rail||ch==='G'?'loggia':'window';
        const width=ch==='W'?2.016:rail||ch==='G'?2.307:ch==='s'?1.26:modules?1.571:1.396;
        const z=inset?(low?-.296:-.824):0;
        bay(c,left,span,j,kind,finish,width,z);
        if(rail)gallery(c,x,y,0,span-.196,1.071,'rail',j===n-1);
        if(inset && c.fifth)fifthBalcony(c,pattern,i,left,span,j,z);
        else if(inset){
          // One floor plate per bay; a true return only at the two ends of
          // a group. One internal partition every two openings.
          const reach=low?.863:brick?.497:sports10?.608:.361;
          const depth=reach-z,mid=(z+reach)/2;
          const material=low?'ribs':brick?'rose':'aggregate';
          box(x,y,mid,span-.007,.146,depth+.092,0x9b9487,'concrete');
          box(x,y+.559,reach,span-.029,.964,.102,c.shade(brick?band:sports10?0xd2d2c8:0xcac1af,.944+.093*c.R()),material);
          if(north){
            // SN05: repeated diagonal ribs on the return's opaque fronts.
            for(let k=0;k<2;k++){
              const u=x+span*(k*.5-.25),d=span*.228;
              for(const s of directions){
                b.rod(u,y+.112,reach+.069,u+d*s,y+.565,reach+.069,.024,0x847964,'concrete',5);
                b.rod(u,y+.999,reach+.069,u+d*s,y+.565,reach+.069,.024,0x847964,'concrete',5);
              }
            }
          }
          box(x,y+1.069,reach,span-.018,.064,.159,0x776b5a,'metal');
          const start=i===0||!/[Gg]/.test(pattern[i-1]);
          const end=i===pattern.length-1||!/[Gg]/.test(pattern[i+1]);
          if(start || i%2===0)box(left+.04,y+pitch/2,mid,.096,pitch,depth+.167,start?tint:0xb4a892,'aggregate');
          if(end)box(left+span-.038,y+pitch/2,mid,.13,pitch,depth+.19,tint,'aggregate');
          if(j===n-1)box(x,attic-.041,mid,span+.062,.161,depth+.235,grey,'stone');
          if(j<3 && !low)for(const s of directions){
            box(x+s*span*.42,y+.573,reach+.052,.035,.966,.06,0x8d8275,'stone');
            if((ix*31+i*11+j*7+s)%13===0)box(x+s*span*.412,y+.113,reach+.075,.204,.085,.043,iron,'rust');
          }
        }
        if(k18 && (rail || inset) && j===n-1){
          // Projecting dark rain hoods over the top windows; the two
          // isolated stacks have rods instead of full-height partitions.
          const out=rail?1.307:1.156;
          box(x,attic+.058,out*.49,span+.031,.066,out+.224,0x513f38,'rust',0,.051);
          box(x,attic-.041,out+.058,span,.213,.057,0x5e493e,'rust');
          for(const s of directions){
            const u=x+s*(span*.5-.189);
            b.rod(u,attic-.615,.012,u,attic-.019,out-.124,.027,iron,'rust');
          }
        }
        if(brick && !blank)box(x,y+2.356,.029,Math.min(width+.209,span-.061),.106,.108,0xaa9881,'stone');
        if(modules){
          box(left+.011,y+pitch/2,.005,.041,pitch-.026,.073,0x736d5b,'concrete');
          box(x,y,.031,span-.016,.066,.132,0xb4ab95,'stone');
        }
      }
      box(x,attic+height/2,.016,span-.019,height-.022,.049,roofPaint,brick?'exposed':'aggregate');
      if(blank)continue;
      if(low || isCore || (i%3===0 && !modules)){
        box(x,attic+height*.337,.048,.449,.189,.044,dark,'dark');
        box(x,attic+height*.337-.102,.077,.482,.031,.107,grey,'metal');
      }
      if(c.fifth){
        // Two taller heads on type 121, modest service boxes over the
        // stepped wings and tiny staggered vents on the flatter series 84.
        if(isCore && (family==='double121' || family==='broken96')){
          roofRoom(c,x,-3.041,Math.min(span+.443,3.876),3.347,1.317);
          box(x-.853,H+1.095,-4.994,1.137,1.931,.816,0xb6aea1,'concrete');
          box(x-.853,H+2.106,-4.994,1.274,.109,.956,cap,'metal');
        }else if(isCore)vent(c,x,-4.814,.535,1.417);
        else if(pattern.length>8 && i%4===1){
          vent(c,x,-2.682,.419,1.186);
          vent(c,x+.513,-6.216,.468,1.027);
        }
      }else if(isCore && n>5 && family!=='fold84'){
        roofRoom(c,x,-3.293,Math.min(span+.744,4.379),3.783,sports10?1.339:1.817);
        if(sports10){
          box(x-.888,H+2.202,-2.671,1.084,1.383,.917,0xb7a088,'exposed');
          box(x-.888,H+2.936,-2.671,1.247,.111,1.06,cap,'metal');
        }
      }else if(!k18 && (isCore || i%6===3)){
        vent(c,x,-3.693,.519,isCore?1.668:1.036);
      }
      if(c.masts && isCore && i<6){
        b.rod(x,H+.161,-2.083,x,H+3.475,-2.083,.022,iron,'metal');
        for(let k=0;k<3;k++)box(x,H+3.45-k*.161,-2.083,1.227-k*.218,.028,.031,iron,'metal');
      }
      if(!isCore && !inset && ch!=='s' && i%4===0 && span>2.54)windowWell(c,x,span);
    }
  }

  // Three-lane galleries and the shorter, single-ribbon blocks. Only the
  // groups, gables and roof rhythms are observable at this scale. Door
  // hardware, corrosion and all dimensions of the secondary parts are
  // reconstruction. Work on the actual polygon edge, including the step at #8.
  // A five-storey flank with white panel joints and a laterally divided
  // gable. M115 and M202 distinguish the warm/cool ends of house 23.
  // Entrance and weathering details are conjectural at all seven addresses.
  function leninaFlank(c){
    const {L,ix,n,pitch,base,box,band,H,tint}=c,paint=ix===0||ix===1?c.end:c.farEnd;
    const attic=base+n*pitch,full=H+.18;
    const axis=L*.5;
    for(let i=0;i<2;i++){
      const left=i*axis;
      for(let j=0;j<n;j++)
        bay(c,left,axis,j,'blank',paint);
    }
    for(let j=0;j<=n;j++){
      const h=base+j*pitch;
      box(axis,h,.003,L-.015,.108,.069,tint,'aggregate');
      box(axis,h-.069,.026,L-.034,.026,.053,0x897b6d,'concrete');
    }
    box(axis,(base+attic)/2,.019,.126,attic-base,.091,tint,'aggregate');
    for(const x of [.087,L-.087])box(x,(base+attic)/2,.013,.162,attic-base,.112,tint,'aggregate');
    box(axis,(attic+full)/2,.029,L-.015,full-attic-.035,.087,band,'aggregate');
    // Seat both ends of a shallow steel sill in a stone surround.
    const inset=ix<2?.189:.811;
    for(const d of [inset,1-inset]){
      const x=d*L;
      box(x,.386,.017,.823,.317,.113,0x3e3732,'dark');
      box(x,.209,.118,.954,.092,.331,grey,'concrete',0,.084);
      for(const s of directions)box(x+s*.439,.381,.081,.071,.445,.182,0x918679,'stone');
      for(let k=-2;k<=2;k++)box(x+k*.134,.386,.103,.024,.329,.038,0x675342,'rust');
    }
  }

  function lanePorch(c,x,step){
    const {box,b,blue}=c;
    for(const s of directions){
      const u=x+s*(step/2-.133);
      box(u,1.418,.06,.113,2.699,.166,0xbcb8aa,'aggregate');
      box(u,.264,.17,.242,.528,.343,0x938776,'stone');
      box(x+s*.889,1.685,-.257,.069,1.865,.223,blue,'metal');
      box(x+s*1.155,.079,1.163,.116,.16,.524,0x7d786f,'stone');
      box(x+s*1.142,1.117,.372,.088,.09,.121,iron,'rust');
    }
    box(x,2.887,.723,2.689,.04,1.53,0x716359,'metal',0,.039);
    box(x-.943,2.191,.094,.223,.118,.077,0xe5e0cb,'metal');
    // Surface conduit enters at the hood and turns down into the switch box.
    b.rod(x-1.071,2.577,.14,x-1.071,2.274,.14,.017,iron,'metal',6);
    b.rod(x-1.071,2.274,.14,x-.953,2.274,.14,.017,iron,'metal',6);
  }

  // Lenina 9: staggered wings, with a central projecting gallery flanked
  // by two distinct window axes on the long north-west and south-east ends.
  // The ten-level map shell includes a service zone above nine living floors.
  function laneTower(c) {
    const {L,ix,n,H,pitch,base,box,b,band,tint,runs}=c,pattern=runs[ix];
    const step=L/pattern.length,attic=base+n*pitch,capHeight=H+.18-attic;
    const end=ix===3||ix===7,ret=ix===1||ix===5;
    for(let i=0;i<pattern.length;i++){
      const left=i*step,x=left+step/2,ch=pattern[i];
      const core=ch==='S',slot=ch==='s',log=/[Gg]/.test(ch);
      const start=log&&(i===0||!/[Gg]/.test(pattern[i-1]));
      const stop=log&&(i===pattern.length-1||!/[Gg]/.test(pattern[i+1]));
      for(let j=0;j<n;j++){
        const y=base+j*pitch;
        if(core){
          landingPair(c,left,step,j,false);
          if(!j)lanePorch(c,x,step);
          continue;
        }
        const recessed=log && j>0, z=recessed?-.738:0;
        const kind=ch==='_'?'blank':recessed&&ch==='G'?'loggia':slot&&j?'stair':'window';
        bay(c,left,step,j,kind,ret?0xd4cdbc:tint,kind==='loggia'?2.31:slot?1.158:end?1.392:1.689,z);
        if(!recessed){
          if(!j&&ch!=='_'&&i===1&&!ret)windowWell(c,x,step);
          continue;
        }
        const face=end?.462:.382,mid=(z+face)/2,depth=face-z;
        const lip=c.shade(end?0xc7c5b7:0xd9d3c4,.945+c.R()*.115);
        box(x,y,mid,step+.003,.171,depth+.154,grey,'concrete');
        // A recess separates the horizontal rail from the thick sill.
        box(x,y+.526,face,step-.049,.792,.084,lip,'aggregate');
        box(x,y+.933,face+.015,step-.025,.052,.171,0xaaa799,'stone');
        box(x,y+1.092,face+.009,step-.011,.051,.089,0x70685b,'metal');
        for(const s of directions){
          const u=x+s*(step/2-.157);
          box(u,y+.572,face+.039,.051,1.019,.062,0x9a8f7a,'metal');
          if(j<4)box(u,y+.936,face+.098,.102,.049,.067,0x654e3a,'rust');
        }
        if(start||stop){
          const u=start?left+.057:left+step-.057;
          box(u,y+pitch/2,mid,.13,pitch-.006,depth+.231,tint,'aggregate');
          box(u,y+pitch/2,face+.132,.157,pitch-.019,.081,0xdedacc,'stone');
        }
        if(j===n-1){
          box(x,attic-.041,mid,step+.085,.171,depth+.309,0xaca899,'stone');
          box(x,attic+.039,face+.156,step+.081,.094,.058,0x735b4c,'metal');
        }
      }
      box(x,attic+capHeight/2,.017,step-.022,capHeight-.052,.094,ret?band:tint,'aggregate');
      if(core||slot||log){
        box(x,attic+.923,.076,.674,.327,.039,dark,'dark');
        for(let k=-1;k<=1;k++)box(x,attic+.923+k*.098,.115,.716,.036,.087,0x7c7163,'metal',0,-.17);
      }
    }
    box(L/2,attic+.155,.09,L-.018,.24,.218,band,'stone');
    box(L/2,H-.318,.057,L-.006,.167,.162,0x988874,'concrete');
    if(ix===1){
      // A single raised head between the two tar roofs, not two penthouses.
      roofRoom(c,2.144,-5.382,3.985,3.749,1.782);
      box(2.144,H+2.041,-5.382,4.145,.101,3.9,0x9a8a74,'metal');
      vent(c,2.144,-5.382,2.407,1.367);
    }
    if(end){
      vent(c,L*.24,-2.61,.553,1.433);
      box(L/2,H+.211,-1.341,L-.347,.127,.146,0x6a6458,'metal');
      for(const s of directions){
        const x=L*(.5+s*.434);
        b.rod(x,H+.183,-1.331,x,H+.751,-1.331,.031,iron,'rust');
      }
    }
  }

  function avenueRoof(c) {
    const {L,box,H,avenue}=c;
    const step=avenue==='stepped',z=step?-6.34:-4.88;
    // The aligned pale stacks occur in pairs either side of the centre
    // seam. The two terminal clusters are staggered, not extra stair huts.
    const stations=c.stacks||(L>80?[.141,.267,.382,.5,.619,.737,.856]:[.246,.5,.754]);
    for(const t of stations){
      const x=L*t;
      for(const side of directions){
        const back=z+side*.963;
        box(x,H+.394,back,2.573,.553,.793,0x97907f,'concrete');
        box(x,H+.716,back,2.688,.117,.946,0x453e34,'dark');
        for(const half of directions)box(x+.671*half,H+.819,back,1.235,.117,1.03,0xb0a895,'stone');
      }
    }
    for(const side of directions){
      const x=L*(.5+side*(L>80?.432:.401));
      for(const d of directions)vent(c,x+side*d*.467,z+d*2.589,.574,1.766);
      box(x-side*1.761,H+.483,z-.067,1.847,.744,1.798,0x837969,'aggregate');
      box(x-side*1.761,H+.946,z-.067,2.055,.186,1.962,0xafa790,'metal',0,-.071);
    }
  }

  function avenuePorch(c,x,span) {
    const {box,b,blue}=c;
    // Independent folded caps and stays rather than a painted entrance.
    box(x,2.701,1.491,2.691,.216,.063,blue,'metal');
    box(x,2.825,1.515,2.759,.044,.127,0x938a76,'metal');
    for(const side of directions){
      const px=x+side*Math.min(1.148,span*.412);
      b.rod(px,2.173,.063,px,2.584,1.21,.029,iron,'rust');
      box(px,2.159,.061,.16,.265,.069,0x786355,'metal');
      box(x+side*1.268,.158,.857,.119,.306,.559,0x807566,'concrete');
      box(x+side*.936,1.379,.035,.092,2.422,.089,blue,'metal');
    }
    // Drain flush with the last tread. Each slot is a shadow-casting web.
    box(x,.026,1.533,2.153,.047,.293,0x393631,'dark');
    for(let i=-5;i<=5;i++)box(x+i*.191,.061,1.533,.036,.027,.275,0x716558,'rust');
    // The right leaf is open at 0.4 rad; mount its pull in that frame.
    box(x+.698,1.169,-.465,.058,.448,.097,0x998e75,'metal',.4);
  }

  function avenueGallery(c,left,span,pattern,i,j,z) {
    const {box,b,base,pitch,n,tint,shade,R,avenue}=c;
    const x=left+span/2,y=base+j*pitch;
    // At Lesi Ukrainky 8 the projecting front is part of the footprint.
    // Do not push another full balcony out in front of this ledge.
    const part=c.mapped, fraction=part?(x-part.lo)/(part.hi-part.lo):0;
    const reach=part?part.d0+(part.d1-part.d0)*fraction-.086:avenue==='stepped'?.078:.885;
    if(part&&!j){
      // A low skirt occupies the same footprint as the retained collision
      // polygon. It is not a second four-storey opaque building.
      box(x,(base-.089)/2,reach-.075,span+.007,base-.089,.247,c.plinth,'aggregate');
      box(x,base-.155,reach+.043,span,.092,.102,0x948778,'stone');
      if(i%4===2){
        box(x,.291,reach+.063,.616,.258,.055,0x35312c,'dark');
        for(let q=-2;q<=2;q++)box(x+q*.087,.294,reach+.101,.024,.263,.041,iron,'rust');
      }
    }
    const depth=reach-z,mid=(z+reach)/2;
    const start=i===0||!/[Gg]/.test(pattern[i-1]);
    const end=i===pattern.length-1||!/[Gg]/.test(pattern[i+1]);
    const panel=shade(avenue==='boulevard'?0xbeb9ac:0xcac5b9,.924+R()*.115);
    box(x,y,mid,span-.005,.167,depth+.093,0x928e84,'stone');
    box(x,y+.051,reach+.067,span-.012,.079,.077,0xbeb7a7,'concrete');
    box(x,y+.563,reach,span-.031,.795,.112,panel,'ribs');
    box(x,y+.983,reach,span-.018,.065,.167,0x989287,'stone');
    b.rod(left,y+1.127,reach+.026,left+span,y+1.127,reach+.026,.024,0x6a5a4f,'rust');
    for(const side of directions){
      const px=x+side*(span*.5-.135);
      box(px,y+1.051,reach+.021,.047,.153,.056,iron,'metal');
      if(j<2){
        box(px,y+.538,reach+.061,.059,.76,.019,0xaaa18f,'concrete');
        if((i*3+j+side+2)%7===0)box(px+.032,y+.309,reach+.078,.049,.46,.017,0x775241,'rust');
      }
    }
    if(start||pattern[i]==='g'){
      box(left+.047,y+pitch/2,mid,.096,pitch-.006,depth+.132,start?tint:0xbcb2a0,'aggregate');
      box(left+.046,y+pitch/2,reach+.058,.13,pitch-.021,.068,0x9e988c,'stone');
    }
    if(end)box(left+span-.058,y+pitch/2,mid,.124,pitch-.006,depth+.135,tint,'aggregate');
    if(j===n-1){
      box(x,y+pitch-.059,mid,span+.022,.166,depth+.294,0x9f9a89,'concrete');
      box(x,y+pitch+.034,reach+.157,span+.021,.083,.087,0x63554a,'metal');
    }
  }

  function avenueFacade(c) {
    const {L,ix,n,pitch,base,box,band,H,tint}=c,pattern=c.runs[ix];
    const attic=base+n*pitch,high=H+.18-attic;
    if(!pattern){
      if(c.lane)return leninaFlank(c);
      const cut=Math.max(1,Math.round(L/3.2));
      for(let i=0;i<cut;i++)for(let j=0;j<n;j++)
        bay(c,i*L/cut,L/cut,j,'blank',L>7?c.end:tint);
      if(L>7){
        for(let j=0;j<n;j++)box(L/2,base+j*pitch+.016,.021,L-.021,.046,.069,0x7d695b,'concrete');
        box(L/2,attic+high/2,.016,L-.015,high-.014,.055,c.end,'aggregate');
      }
      return;
    }
    if(ix===(c.seamBefore??c.balcony)){
      if(!c.keepNodes)avenueRoof(c);
      else{
        // Collinear to visual tolerance, not identical: orient the paired
        // stacks to the end-to-end chord, not the short six-metre segment.
        const [x,z]=c.f.p,[u,v]=c.faces[c.seamAfter].q;
        const delta=Math.atan2(z-v,u-x)-c.f.angle;
        const co=Math.cos(delta),si=Math.sin(delta);
        avenueRoof({...c,L:Math.hypot(u-x,v-z),box(X,y,Z,w,h,d,color,mat,ry=0,rx=0,rz=0){
          box(X*co+Z*si,y,Z*co-X*si,w,h,d,color,mat,ry+delta,rx,rz);
        }});
      }
    }
    const part=ix===c.balcony&&c.mapped;
    const strip=part&&pattern.match(/[Gg]+/);
    const axis=k=>{
      if(!strip)return L*k/pattern.length;
      if(k===0)return 0;
      if(k===pattern.length)return L;
      return part.lo+(k-strip.index)*(part.hi-part.lo)/strip[0].length;
    };
    for(let i=0;i<pattern.length;i++){
      const step=strip?axis(i+1)-axis(i):L/pattern.length;
      const left=strip?axis(i):i*step,x=left+step/2,token=pattern[i];
      const core=token==='S',inset=/[gG]/.test(token);
      const z=inset?(part?-.098:c.avenue==='stepped'?-1.307:-.495):0;
      for(let j=0;j<n;j++){
        const y=base+j*pitch,rail=token==='R'&&j>0;
        const kind=core?'stair':token==='_'?'blank':rail||token==='G'?'loggia':'window';
        const width=core?1.194:kind==='loggia'?2.287:token==='W'?1.975:1.381;
        bay(c,left,step,j,kind,core?0xbab4a5:tint,width,z);
        if(core){
          if(!j){
            avenuePorch(c,x,step);
            if(c.lane)lanePorch(c,x,step);
          }
          else{
            box(x,y+1.207,.034,width+.195,.097,.157,0x8e8375,'stone');
            box(x,y+.136,.087,width+.247,.068,.229,0x948873,'metal',0,.112);
          }
          continue;
        }
        if(inset)avenueGallery(c,left,step,pattern,i,j,z);
        else if(rail)gallery(c,x,y,0,step-.155,1.071,'rail',j===n-1);
        else if(j===0&&token!=='_'&&i%3===0)windowWell(c,x,step);
      }
      box(x,attic+high*.5,.014,step-.027,high-.017,.059,band,'aggregate');
      if(core||(!inset&&i%3===2)){
        box(x,attic+high*.442,.054,.492,.164,.037,dark,'dark');
        box(x,attic+high*.442-.102,.069,.535,.035,.165,grey,'metal');
      }
    }
  }

  function surveyedRun(c) {
    if(c.avenue||c.lane)return avenueFacade(c);
    facadeRun(c,c.runs[c.ix]);
  }

  function joint121(c){
    const {ix,L,H,base,pitch,n,box,b,tint,band}=c;
    // One wing of series 84 and adjoining units of 121-60-25 are distinct
    // in the same archival view. In particular, the closest gable of 84
    // has a deep central group of rooms with two narrow side screens.
    if(ix===31){
      const pattern='_GwG_',width=L/pattern.length;
      for(let i=0;i<5;i++){
        const left=i*width,side=i===1||i===3,blank=i===0||i===4;
        for(let j=0;j<n;j++){
          const y=base+j*pitch;
          bay(c,left,width,j,blank?'blank':side?'loggia':'window',blank?tint:0x9a8675,side?1.697:1.321,blank?0:-.867);
          if(blank)continue;
          box(left+width/2,y,-.352,width,.132,1.168,concrete,'concrete');
          if(side){
            box(left+width/2,y+.584,.139,width-.043,.989,.142,0x988578,'ribs');
            box(left+width/2,y+1.086,.16,width-.025,.069,.156,0x60574f,'metal');
          }else{
            for(let k=0;k<9;k++)box(left+(k+.5)*width/9,y+.571,.116,.036,1.016,.031,iron,'rust');
            b.rod(left,y+1.106,.106,left+width,y+1.106,.106,.031,iron,'rust');
          }
        }
        if(side){
          for(const s of directions)box(left+width*(s+1)/2,base+n*pitch/2,-.323,.116,n*pitch,1.272,tint,'aggregate');
        }
      }
      box(L/2,base+n*pitch,-.321,3*width+.304,.184,1.412,0x837768,'stone');
      box(L/2,H-.587,.026,L,.961,.068,band,'aggregate');
      return;
    }
    if(ix===0||ix===2||ix===30||ix===3){
      const pattern=ix===30?'wWwWww':ix===2?'wLw':ix===0?'GgwwW':null;
      facadeRun(c,pattern);
      return;
    }
    pinwheel(c);
  }

  const models={
    fold84:surveyedRun, court60:surveyedRun, double121:surveyedRun,
    brick85:surveyedRun, pair94:surveyedRun, broken96:surveyedRun,
    low125:surveyedRun, low84:surveyedRun, offsetDorm:surveyedRun,
    courtBend:surveyedRun, joint121,
    estate18,ribbon,offset438,corner96,hall,street94,panel84,arcade,tower,letters,brick:dormitory,schoolHome:dormitory,slab,pinwheel,short94};
  window.buildSurveyResidence=function(w,a,contour,random,shade) {
    const p=profile(a);
    if(!p||a.holes?.length)return false;
    const faces=contour(a.points,false,p.keepNodes);
    if(faces.length<3)return false;
    const n=p.floors||a.levels, R=random(a.id), pick=list=>list[Math.floor(R()*list.length)];
    const longest=faces.reduce((l,f)=>f.L>l.L?f:l), fam=p.family;
    const pitch=p.pitch||(fam==='tower'?2.8:n===9?2.7:2.694);
    const base=n>9?.726:n===9?.801:.759;
    const H=a.levels*2.92+.46;
    const axis=p.main??(fam==='tower' && p.badge?2.174:fam==='brick'?(p.dorm===7?.603:-.965):longest.angle);
    const skin=p.skin||(fam==='brick'?'exposed':'aggregate');
    const crossWing=Math.min(...faces.map(f=>f.p[0]))+15.2;
    const entries=new Set();
    if(fam==='joint121'){
      for(const i of [20,24,28])entries.add(faces[i]);
    }
    if(fam==='pinwheel'){
      // A compound OSM polygon can join several pinwheel modules at the
      // blank gables. Allocate entries by exposed wing, not per polygon.
      const wings=faces.filter(f=>f.L>8.71);
      const target=wings.reduce((a,f)=>Math.cos(f.angle-2.16)>Math.cos(a.angle-2.16)?f:a,wings[0]);
      for(const wing of wings)if(Math.cos(wing.angle-target.angle)>.94)entries.add(wing);
    }
    if(fam==='panel84'){
      const cores=faces.filter((f,i)=>f.L>8.66 && f.L<(p.slots?14.156:12.761) && faces[(i+1)%faces.length].L<3.11 &&
        faces[(i+faces.length-1)%faces.length].L<3.11);
      for(const f of cores.length?cores:[longest])entries.add(f);
    }
    const units=new Map();
    if(fam==='slab'||fam==='arcade') {
      for(const sign of directions) {
        const run=faces.filter(f=>Math.cos(f.angle-axis)*sign>.89 && f.L>=4.2);
        // Lenina 1a consists of two staggered four-section runs.
        const total=p.n*(a.id==='w84141562'?2:1), span=run.reduce((s,f)=>s+f.L,0);
        let at=0;
        for(const f of run){
          units.set(f,Math.round((at+f.L)*total/span)-Math.round(at*total/span));
          at+=f.L;
        }
      }
    }
    const tint=p.evidence==='series'?shade(p.wall,.911+.128*R()):p.wall;
    const plinth=p.blue||pick([0x727069,0x6d6959,0x65707b,0x746e64]);
    for(const [ix,f] of faces.entries()){
      // Two slabs at Kurchatova 9 and 11 share the exact same party wall.
      // Keep that surface sealed and omit any exterior pipes or corner caps.
      if(ix===p.joined) {
        const {box}=w.builder(f.p[0],f.p[1],f.angle);
        box(f.L/2,H/2,-.073,f.L-.035,H,.142,tint,skin);
        continue;
      }
      const b=w.builder(f.p[0],f.p[1],f.angle);
      const c={...p,box:b.box,b,H,n,base,pitch,faces,ix,f,L:f.L,R,shade,pick,skin,plinth,tint,
        joint:p.end?0xc6beae:0x8c867d,axis,front:Math.cos(f.angle-axis)>.83,
        nx:Math.sin(f.angle),nz:Math.cos(f.angle),crossWing,entries,coreCount:units.get(f)??0};
      head(c);
      models[fam](c);
    }
    return true;
  };
})();
