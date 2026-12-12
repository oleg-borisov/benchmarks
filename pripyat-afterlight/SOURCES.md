# Что взято из открытых данных

## План и размеры

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Производная база: [pripyat-map.js](pripyat-map.js). [Описание, диапазон и генератор](tools/OSM.md). У зданий использованы наружные контуры и доступные отметки этажности. План более поздний, чем время сцены. Городские размеры в плане оценены по карте, не по обмерам. Например, основной фасад ДК занимает около 57 м, корпус гостиницы около 51 × 13,5 м, размах колеса с кабинами около 26 м. Модель открытой галереи следует поворотам на карте.

Схема районов для общей ориентации: [Map of Prypiat microdistricts](https://commons.wikimedia.org/wiki/File:Map_of_Pripyat_microdistricts.svg) (ShockD, ChNPP, 2017, CC BY-SA 2.0).

## Зрительные ориентиры

Время сцены — осень 2010 года. У Dana Sacchetti / IAEA Imagebank есть серия снимков одного дня, **10 октября 2010** (CC BY-SA 2.0): [центр и кроны](https://commons.wikimedia.org/wiki/File:An_overview_of_Pripyat_(02710149).jpg), [панельные дома](https://commons.wikimedia.org/wiki/File:Abandoned_buildings_in_Pripyat_(02710148).jpg), [колесо](https://commons.wikimedia.org/wiki/File:Ferris_wheel_in_Pripyat_(02710145).jpg), [горизонт ЧАЭС](https://commons.wikimedia.org/wiki/File:The_damaged_unit_4_reactor_and_shelter_at_Chernobyl,_as_seen_from_a_rooftop_in_Pripyat_(02710147).jpg). По ним выбраны время года, общая цветовая гамма, облик центра, цвет кабин и период старого укрытия.

Для деталей фасадов и форм использовались разные годы, а не утверждение об их состоянии в конкретный момент:

- [Гостиница «Полісся»](https://commons.wikimedia.org/wiki/File:Pripyat_Hotel_Polissya_2009.jpg) (Matti Paavonen, 2009, CC BY-SA 3.0): расположение окон, верхняя галерея и надпись.
- [ДК](https://commons.wikimedia.org/wiki/File:Pripyat_-_Palace_of_culture.jpg) (Tiia Monto, 2013, CC BY-SA 3.0): частый ритм рёбер фойе, открытый первый ярус и буквы на крыше.
- [Связующая колоннада](https://commons.wikimedia.org/wiki/File:Chernobyl_30_Years_after_%E2%80%93_Public_Domain_CC0_-_44797440412.jpg) (Wendelin Jacober, 2016, CC0): открытая галерея между ДК и гостиницей.
- [Ресторан](https://commons.wikimedia.org/wiki/File:Pripyat_-_Restaurant.jpg) и [автодром](https://commons.wikimedia.org/wiki/File:Pripyat_-_Bumper_cars.jpg) (Justin Stahlman, 2006, CC BY 2.0): угловая вывеска ТЦ и форма машинок.
- [Белый дом](https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_32,_13_WMID4704567.jpg) (mechanik, 2013, CC BY-SA 3.0): фасадный ритм жилой застройки.
- [Проспект Ленина, 22](https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_22_WMID6452665.jpg) и [дом 28](https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_28_WMID6452647.jpg) (jeepeg, 2017, CC BY-SA 3.0): выцветшие панели, герметизация швов, цвет цоколей и слои штукатурки. [Дом 1](https://commons.wikimedia.org/wiki/File:Ukraine,_Kyyivska,_Prypyat,_Prypiat,_prospekt_Lenina,_1_WMID3189094.jpg) (kalati, 2013, CC BY-SA 3.0): ограждения, обломанные кромки, сохранившиеся рамы и глубина проёмов. Эти снимки использованы только как визуальные ориентиры.
- [Часы «Лазурного»](https://commons.wikimedia.org/wiki/File:Swimming_Pool_Clock_(outdoor)_Pripyat.jpg), [фасад](https://commons.wikimedia.org/wiki/File:Swimming_Pool_Building_2_(out)-Pripyat.jpg), [трибуна «Авангарда»](https://commons.wikimedia.org/wiki/File:Avanhard_Stadium_(Pripyat)_terrace.jpg).
- [Вид станции, 2009](https://commons.wikimedia.org/wiki/File:Chernobyl_NPP_01-2009.jpg), [вид 2011 года](https://commons.wikimedia.org/wiki/File:Chernobyl_Nuclear_Power_Plant_2011.jpg), [силуэт укрытия](https://commons.wikimedia.org/wiki/File:Chernobylreactor.jpg). Станция — отдельная художественная декорация: пропорции панорамы сжаты, расположение и расстояния до берега изменены. Это не план объекта.

Фотографии из этого раздела служат ориентирами и не включены в приложение. Четыре фрагмента другой фотографии, встроенные как материалы, перечислены ниже. Дополнительные ориентиры перечислены в заголовках отдельных файлов моделей. Форму за пределами видимых ракурсов, блики, повреждения, растительность, ширины дорожек и малые формы авторы модели интерпретировали самостоятельно. Деревья и детали покрытий расставлены процедурно, а не по исторической аэрофотосъёмке.

## Ресурсы, включённые в приложение

- [Three.js 0.169.0](https://www.npmjs.com/package/three/v/0.169.0), MIT, [текст лицензии](vendor/three.LICENSE.txt). В vendor/ лежит IIFE-сборка для локального запуска.
- [Poly Haven](https://polyhaven.com/license), CC0. JPEG-текстуры упакованы локально: [concrete](https://polyhaven.com/a/concrete) (цвет, нормали OpenGL и шероховатость), [cracked concrete](https://polyhaven.com/a/cracked_concrete) (цвет, нормали), [concrete moss](https://polyhaven.com/a/concrete_moss) (цвет), [asphalt 02](https://polyhaven.com/a/asphalt_02) (цвет, нормали), [forest floor](https://polyhaven.com/a/forest_floor) (цвет, нормали) и [evening road 01 pure sky](https://polyhaven.com/a/evening_road_01_puresky) (сферическое небо). Это общие материалы и небо, не фотосканирование Припяти. Упаковка JPEG обратима: см. tools/textures.py.
- [ambientCG, LeafSet015](https://ambientcg.com/view?id=LeafSet015), CC0: цвет и прозрачность листьев сведены в RGBA-атлас WebP. Из него во время исполнения собираются маски, листовые веточки и опад. [CC0 Materials, Birch Bark](https://cc0materials.com/materials/birch-bark), CC0: цвет и нормали коры. Локальная группа [botany.js](textures/botany.js).
- [«Pripyat appartment complex exterior with balconies 2018»](https://commons.wikimedia.org/wiki/File:Pripyat_appartment_complex_exterior_with_balconies_2018.jpg), Joël van der Loo, 2018, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Четыре фрагмента с исправленной перспективой, кадрированием и сжатием в WebP: `aggregate` (светлая штукатурка), `rose` (розовая отделка), `ribs` (рифлёное ограждение), `exposed` (обнажённая кладка). **Эти четыре производные карты в [residential.js](textures/residential.js) сохраняют лицензию CC BY-SA 4.0.** В шейдере цвет и следы выветривания меняются на каждой поверхности. Из фото 2018 года заимствована фактура, а не датировка повреждений; весь фасад на дом не проецируется. Модели домов реконструированы процедурно, а не методом фотограмметрии.
- Городская база ODbL 1.0 указана выше. Текст лицензии Three.js и ссылки на атрибуцию данных также сохраняются при сборке в один HTML. Звуки синтезируются Web Audio, локальных или удалённых записей нет.



## Как извлечь материалы

Все 18 карт хранятся как локальные data URL. Для извлечения JPEG и WebP без перекодирования выполните `python tools/textures.py unpack ./materials`. Обратная команда `python tools/textures.py pack ./materials` обновляет существующие группы в `textures/` с сохранением их заголовков. При замене исходников укажите новую атрибуцию и условия распространения.
