# Дорожные мосты Зимней канавки: источники и проверка профиля

У Невы **Эрмитажный мост** несёт Дворцовую набережную. За ним находится [фойе Эрмитажного театра](VIDEO-SOURCES.md). Камера с катера видит две отдельные арки. Размеры одной нельзя переносить на другую.

## Что удалось проверить по видео

Взяты уже проверенные [кадры 150, 325 и 475](VIDEO-SOURCES.md) из [съёмки Pierre André Leclercq, май 2018 года](https://commons.wikimedia.org/wiki/File:Saint_Petersburg_Winter_Palace_Embankment_facade_en_2018.ogv) и независимое [фото GAlexandrova, 3662 × 2425](https://commons.wikimedia.org/wiki/File:2496._St._Petersburg._Hermitage_Bridge.jpg). Оба источника доступны по [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Координаты и расчёт](tools/hermitage_bridge_profile.py) — ручная разметка внутренней кромки ближней арки, не дальнего проёма. Медиа не входят в сборку. Для разметки сохраняются авторство и CC BY-SA 4.0.

В каждом ракурсе отдельно задал приближённые левую и правую пяты свода. Там, где их скрывают теплоходы или вода, положение пришлось продолжить по очертанию. Привёл ширину к 9,73 м по данным Мостотреста. Метод наименьших квадратов подбирает три коэффициента: положение вершины, линейный наклон и стрелу эллипса. Сопоставление вертикальных и горизонтальных размеров предполагает близкий к фронтальному вид. Это **не** калибровка камеры, метрический стереоскан или подтверждение строительного допуска.

| Источник | Отметки на своде | Невязка Y, пиксели | Стрела, м | От вершины проёма до верха валика, м | Парапет над валиком, м |
|---|---:|---:|---:|---:|---:|
| Фото с Невы | 20 | 1,53 | 2,79 | 0,95 | 0,85 |
| Кадр 150 | 17 | 2,17 | 3,00 | 1,01 | 0,85 |
| Кадр 325 | 15 | 0,55 | 2,98 | 1,02 | 0,86 |
| Кадр 475 | 13 | 0,57 | 3,06 | 0,98 | 0,80 |

Воспроизведение: `python tools/hermitage_bridge_profile.py` (только NumPy, без сети). Пиксельные остатки вычислены по точкам аппроксимации, а не по независимому измерению. Расхождение в оценке стрелы на 27 см намного важнее для достоверности результата, чем округление в таблице. Расстояние от проёма до валика **не** равно толщине железобетона.

## План, конструкция и контроль с других сторон

- [Эрмитажный мост, Мостотрест](https://mostotrest-spb.ru/bridges/ermitazhnyj): эллиптический свод, 9,73 м в свету; по карнизам 16,5 м, между тыльными гранями устоев 24,8 м. Не подменяем пролёт длиной переправы 12,2 м или общей шириной 28,1 м. Опорный план: [r3289868](https://www.openstreetmap.org/relation/3289868). Вид из канала: [Yair Haklai](https://commons.wikimedia.org/wiki/File:Hermitage_Bridge-2.jpg), [Pierre André](https://commons.wikimedia.org/wiki/File:Saint-Petersburg_Le_Pont_de_l'Ermitage_sur_le_Canal_d'Hiver_(1).JPG) (CC BY-SA 4.0) и [Надежда Пивоварова](https://commons.wikimedia.org/wiki/File:Эрмитажный_мост_5.JPG) (CC BY-SA 3.0). На снимках видны сегментированные гранитные ограждения, закруглённый пояс, замковый камень, клинчатые блоки и разный декор с двух сторон.
- [1-й Зимний, Мостотрест](https://mostotrest-spb.ru/bridges/1-j-zimnij): параболический каменный свод; сооружение 19,4 × 21,6 м, лестницы вниз к набережным и два спуска к воде со стороны Невы. План: [r3289877](https://www.openstreetmap.org/relation/3289877). [GAlexandrova, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:2495._St_Petersburg._1st_Winter_bridge.jpg), [Obakeneko, CC BY 3.0](https://commons.wikimedia.org/wiki/File:First_Zimny_bridge_in_December_2012.jpg), [Надежда Пивоварова, CC BY-SA 3.0](https://commons.wikimedia.org/wiki/File:Зимний_мост_1.JPG) и [Андрей!, общественное достояние](https://commons.wikimedia.org/wiki/File:Zimny_1_brige_-_Full.jpg) показывают подходы, стенку канала и оба фасада.
- [2-й Зимний, Мостотрест](https://mostotrest-spb.ru/bridges/2-j-zimnij): косой в плане железобетонный мост, 23,6 × 11,3 м, асфальт в том числе на тротуарах. План: [r3289866](https://www.openstreetmap.org/relation/3289866). Ракурсы со стороны канала, Мойки и тротуара: [GAlexandrova](https://commons.wikimedia.org/wiki/File:2494._St._Petersburg._2nd_Zimny_bridge.jpg), [Stefano Vigorelli](https://commons.wikimedia.org/wiki/File:2nd_Zimny_Bridge,_St.Petersburg_RUS.jpg), [Yair Haklai](https://commons.wikimedia.org/wiki/File:Second_Zimny_bridge.jpg) (CC BY-SA 4.0), [Андрей!, общественное достояние](https://commons.wikimedia.org/wiki/File:Zimny_2_brige_and_Moyka_embakment.jpg).
- Опорная геометрия: © [участники OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, [локальные координаты и срез](GEODATA.md). Права на изображения и тексты сторонних сайтов не переносятся на код.

## Свежие указатели, не исходное видео для модели

На RUTUBE нашлись [водный маршрут 2026 года, 06:59 / 07:10](https://rutube.ru/video/44170db12eaa04898017659a008ffddb/) с отдельными отметками перехода и моста и [пеший маршрут, 19:33](https://rutube.ru/video/6e044979a44c997e5f06c3e78298cde4/). На YouTube отмечена [зимняя прогулка, 02:05:10](https://www.youtube.com/watch?v=SA1N2BQIrgk&t=7510s). Здесь проверены авторские описания и метки, **не сами кадры**. Свободную лицензию на эти записи не подтвердил. Ролики не скачивал, их содержимое не включал в модель.
