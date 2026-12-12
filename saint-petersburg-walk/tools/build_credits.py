"""Rebuild the standalone credits from the checked-in source notes (Pandoc)."""
from html import escape
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


intro = """# Петербург после дождя

Прогулка по трёхмерной реконструкции центра Санкт-Петербурга. Виды в галерее
сняты в этой сцене. Это не фотографии улиц. Окна, декор, профили зданий и
оттенки кварталов частично восстановлены по архитектурной типологии.

## Карта и геометрия

© [Участники OpenStreetMap](https://www.openstreetmap.org/copyright).
Производная база картографических данных распространяется по
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Скачать таблицы в JSON: [здания](./data/buildings.json),
[улицы](./data/roads.json), [покрытия и вода](./data/areas.json),
[городские объекты](./data/props.json). Единицы в плане: метры от
Александровской колонны. X направлен на восток, Z на юг.

Покрытие реконструкции: [реестр каждого контура](./data/building-inventory.json)
и [проверенные карточки кандидатов в источники](./data/building-sources.json).
Реестр отдельно помечает типовые объёмы, индивидуальные участки фасадов
и специальные модели. Наличие ссылок на снимки не означает готовую 3D-модель.

## Как используются фотографии

В сцене изменены ракурс, кадрирование и освещение. Часть снимков служит
только ориентиром для построения формы и подбора цвета. Снимки и их
производные сопровождаются лицензиями, указанными ниже. Авторы исходных
снимков не связаны с проектом. При публикации своих кадров из прогулки
сохраняйте ссылки на авторов, источники и применимые лицензии.
"""
materials = read("MATERIALS.md").split("## Воспроизведение")[0]
facades = read("FRONTAGES.md").split("Для проверки и воспроизведения см.")[0]
facades = facades.replace(" Другие материалы описаны в [MATERIALS.md](./MATERIALS.md).", "")
kazan = read("KAZAN.md").replace("public/kazan/credits.html", "./kazan/credits.html")
arch = read("ARCH-RELIEF.md").split("## Как восстановлен объём")[0]
arch = arch.replace('public/assets/arch/inner-relief.glb', './assets/arch/inner-relief.glb')
chariot = "# Колесница Славы над аркой Главного штаба\n\n" + read("STAFF-CHARIOT.md").split("## Снимки")[1].split("## Сборка")[0]
casts = read("CASTS.md").split("## Проверка")[0]
city = read("CITY-MODELS.md").split("## Проверка")[0]
column = read("COLUMN-STEREO.md").split("## Метод")[0]
video = """## Переход через Зимнюю канавку

Референс видеосъёмки: [ролик с Невы, 2018, Pierre André Leclercq](https://commons.wikimedia.org/wiki/File:Saint_Petersburg_Winter_Palace_Embankment_facade_en_2018.ogv), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Фрагменты использованы для анализа нескольких положений камеры. В прогулке нет кадров и звука этого видео: переход построен в геометрии и сверён по фото.
"""
square = """## Дворцовая площадь

[Пешеходная граница и критерии реконструкции](PALACE-SQUARE.md).
[Фонари и покрытие](PAVING.md) · [ограды и фонари у Александровской колонны](COLUMN-DETAIL.md)
· [Южные крыльца Зимнего дворца](WINTER-PALACE.md) · [Штаб гвардейского корпуса](GUARDS.md).
"""
content = subprocess.run(
    ["pandoc", "-f", "gfm", "-t", "html5", "--wrap=none"],
    input="\n\n".join([intro, materials, facades, kazan, arch, chariot, casts, city, column, video, square]),
    check=True, text=True, capture_output=True,
).stdout
# Static deployment includes the geodata and in-app credits, but not source files.
for target in ("CITY-MODELS.md", "ADMIRALTY.md", "KAZAN.md", "src/cast-profiles.js",
               "MATERIALS.md", "FRONTAGES.md", "src/cast-relief.js", "GEODATA.md",
               "PALACE-SQUARE.md", "PAVING.md", "COLUMN-DETAIL.md", "WINTER-PALACE.md", "GUARDS.md"):
    source_url = "https://github.com/oleg-borisov/benchmarks/blob/feat/saint-petersburg-walk/saint-petersburg-walk/" + target
    content = content.replace(f'href="{target}"', f'href="{source_url}"')
    content = content.replace(f'href="./{target}"', f'href="{source_url}"')
content = content.replace('href="public/kazan/credits.html"', 'href="./kazan/credits.html"')
license_text = escape(read("node_modules/three/LICENSE"))
page = """<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Петербург · Источники и лицензии</title>
<style>
:root{color-scheme:dark;background:#15222b;color:#e2e8e9;font:16px/1.65 system-ui,sans-serif}
body{max-width:970px;margin:0 auto;padding:clamp(16px,5vw,65px);overflow-wrap:anywhere}
h1,h2{line-height:1.16;font-weight:510;margin-top:1.6em;color:white}
a{color:#f5d6a5;text-underline-offset:.2em}
table{display:block;overflow-x:auto;border-collapse:collapse;font-size:.94rem}
td,th{padding:.68rem;border-bottom:1px solid #536069;text-align:left;min-width:110px}
pre{white-space:pre-wrap;font-size:13px}li{margin-bottom:1em}
</style></head><body>
<nav><a href="./">← К прогулке</a></nav>
<main>""" + content + "<h2>Three.js</h2><pre>" + license_text + "</pre></main></body></html>\n"
(ROOT / "public/credits.html").write_text(page, encoding="utf-8")
