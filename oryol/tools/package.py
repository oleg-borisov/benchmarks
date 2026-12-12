"""Pack the built dist/ and tools/offline/build.mjs output, without rebuilding.

From oryol/: python -B tools/package.py --portable DIR --out DIR --revision 40_HEX
Requires Python 3.9+ with zlib. No network or third-party modules.
"""

import argparse
import base64
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import tempfile
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile, ZipInfo

from localhost import FOLDERS, MANIFEST, STARTERS, TYPES, allowed, ensure_plain

HERE = Path(__file__).absolute().parent
DIST = HERE.parent / "dist"
REQUIRED = {
    "index.html", "sources.html", "compare.html", "coverage.html", "THREE-LICENSE.txt",
    "bank-capture/check-reference.jpg", "bank-capture/check-render.jpg",
    "data/map.json", "data/coverage.json",
}
EMBEDDED = {
    "material.html", "assets/media.js", "assets/survey.js", "assets/walk.js",
    "assets/listing.js", "assets/material.js",
}

COMMON = """ОРЁЛ · ПРОГУЛКА ПО ЦЕНТРУ
Версия: {revision}
Исходный код: https://github.com/oleg-borisov/benchmarks/tree/{revision}/oryol

{instructions}

Управление
WASD — идти, Shift — ускориться, C — пригнуться.
Мышь или стрелки — обзор. Если указатель не захвачен, ведите с зажатой кнопкой.
M — карта и переход между точками, Esc — пауза и настройки.
F — фонарь, G — рассеянный свет, P — снимок, Shift + F — полный экран.
Сенсорный экран: движение слева, обзор справа.

Для прогулки нужен современный браузер с WebGL 2. Предпочтителен аппаратный
рендеринг. Начните с «Авто». Если есть рывки, нажмите Esc и выберите
«Быстро». Оба режима упрощают освещение и уменьшают детализацию в пути.
При остановке чёткость восстанавливается. Для отражений и оптики в
фоторежиме переключитесь на «Высокое» или «Ультра» перед снимком.
Сцена работает локально. Интернет понадобится, только если вы сами откроете
внешнюю ссылку на источник, лицензию или репозиторий.

Это реконструкция части города из материалов разных лет, не современный
цифровой двойник и не навигатор. Часть поверхностей, скрытых дворов, высот
и периферийных кварталов приближённая. Интерьеры недоступны.
coverage.html — карта покрытия; compare.html — контрольный вид банка.
sources.html — авторы, материалы, изменения и условия использования.
Фотокомпозиции: CC BY-SA 4.0, оригиналы — по своим лицензиям.
Карта: © OpenStreetMap contributors, ODbL 1.0; данные: data/map.json.
Three.js: MIT, см. THREE-LICENSE.txt. Сохраняйте атрибуцию при передаче.

SHA256SUMS.txt содержит SHA-256 всех файлов, кроме самого списка. Проверка
целостности из папки распаковки: sha256sum -c SHA256SUMS.txt (Linux) или
shasum -a 256 -c SHA256SUMS.txt (macOS).
"""
OFFLINE = """БЕЗ УСТАНОВКИ И БЕЗ СЕРВЕРА
1. Полностью распакуйте ZIP в новую папку. Не открывайте файлы внутри ZIP.
2. Дважды щёлкните index.html. Если нужно, выберите «Открыть с помощью» →
   Chrome, Edge или Chromium. Не меняйте настройки безопасности браузера.
3. Нажмите кнопку начала прогулки. Ресурсы находятся в подпапках рядом
   с index.html: не переносите эту страницу отдельно.

Если браузер запрещает локальные сценарии, используйте отдельное издание
Oryol-localhost.zip. Для этого издания Python, Node.js и сервер не нужны."""
LOCAL = """ЗАПУСК НА ЭТОМ КОМПЬЮТЕРЕ
Полностью распакуйте ZIP в новую папку. Нужен установленный Python 3.9
или новее; дополнительные пакеты, Node.js и права администратора не нужны.
Если Python нет, используйте другое издание, Oryol-offline.zip.

Windows: дважды щёлкните start-windows.cmd. В терминале из этой папки:
  py -3 -I -B localhost.py --open
Если команды py нет, а Python установлен:
  python -I -B localhost.py --open
Linux / macOS: в терминале из папки распаковки выполните:
  sh ./start-mac-linux.command
Или напрямую:
  python3 -I -B localhost.py --open

Оставьте терминал открытым. Скрипт проверит файлы, выберет свободный порт
и откроет страницу. Если браузер не запустился, скопируйте напечатанный
адрес http://127.0.0.1:порт/ в Chrome или Edge. Не открывайте index.html
напрямую в этом издании. Чтобы остановить сервер, нажмите Ctrl+C в терминале.
Сервер доступен только на этом компьютере и ничего не устанавливает."""

CMD = rb"""@echo off
setlocal
set "NoDefaultCurrentDirectoryInExePath=1"
"%SystemRoot%\System32\where.exe" py.exe >nul 2>nul
if errorlevel 1 (
  python.exe -I -B "%~dp0localhost.py" --open
) else (
  py.exe -3 -I -B "%~dp0localhost.py" --open
)
if errorlevel 1 pause
"""
POSIX = b"""#!/bin/sh
set -eu
exec python3 -I -B "$(dirname "$0")/localhost.py" --open
"""


class LocalResources(HTMLParser):
    """External hyperlinks are credits. Active subresources must be local."""

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ("src", "href", "poster", "srcset") or (tag == "a" and key == "href"):
                continue
            if value and not value.startswith(("./", "data:", "#")):
                raise ValueError(f"Unexpected resource: {tag} {key}={value[:100]}")


def check_content(path, data):
    # Fail closed if an image was renamed or a source video slipped in.
    ext = path.suffix
    if ext == ".jpg":
        valid = data.startswith(bytes.fromhex("ffd8ff"))
    elif ext == ".png":
        valid = data.startswith(bytes.fromhex("89504e470d0a1a0a"))
    elif ext == ".webp":
        valid = data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    elif ext == ".bin":
        valid = data[4:8] != b"ftyp" and data[:4] not in (
            bytes.fromhex("1a45dfa3"), b"RIFF", b"OggS",
        )
    else:
        valid = b"\0" not in data and bool(data.decode("utf-8"))
    if not valid:
        raise ValueError(f"Unexpected content: {path}")
    if ext == ".html":
        parser = LocalResources()
        parser.feed(data.decode("utf-8"))
        parser.close()


def collect(directory):
    ensure_plain(directory, True)
    files = {}
    seen = set()
    for top in directory.iterdir():
        if top.name in FOLDERS:
            ensure_plain(top, True)
            entries = top.iterdir()
        else:
            entries = (top,)
        for path in entries:
            ensure_plain(path)
            name = path.relative_to(directory).as_posix()
            if not allowed(name) or name.casefold() in seen:
                raise ValueError(f"Unexpected file in {directory}: {name}")
            seen.add(name.casefold())
            data = path.read_bytes()
            check_content(path, data)
            files[name] = data
    missing = REQUIRED - files.keys()
    if missing:
        raise ValueError(f"Missing files in {directory}: {sorted(missing)}")
    return files


def check_editions(dist, offline):
    """Reject mixed builds, prohibited inputs and a second copy of textures."""
    if EMBEDDED & dist.keys() or "coverage.js" not in dist:
        raise ValueError("dist/ is not a clean Vite build")
    embedded = {
        key for key in dist
        if key.endswith((".webp", ".png", ".jpg", ".bin"))
        and not key.startswith(("views/", "bank-capture/check-"))
    }
    carried = {
        key for key in dist if key not in embedded and key != "coverage.js"
        and not (key.startswith("assets/") and key.endswith(".js"))
    }
    expected = carried | EMBEDDED
    if offline.keys() != expected:
        raise ValueError(f"Offline file mismatch: {sorted(offline.keys() ^ expected)}")
    for name in carried:
        if not name.endswith(".html") and offline[name] != dist[name]:
            raise ValueError(f"Different content in the two builds: {name}")
    controls = {key for key in dist if key.endswith("-capture/control.json")}
    bundles = {
        "assets/media.js": embedded | controls,
        "assets/survey.js": {"data/map.json", "data/coverage.json"},
    }
    for file, names in bundles.items():
        raw = offline[file]
        prefix = b"globalThis.oryolFiles="
        if not (raw.startswith(prefix) and raw.endswith(b";\n")):
            raise ValueError(f"Unrecognised portable bundle: {file}")
        items = json.loads(raw[len(prefix):-2])
        if items.keys() != names:
            raise ValueError(f"Unexpected embedded files: {sorted(items.keys() ^ names)}")
        for key, (mime, content) in items.items():
            if mime != TYPES[Path(key).suffix] or base64.b64decode(content, validate=True) != dist[key]:
                raise ValueError(f"Different embedded material: {key}")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_zip(path, tree, revision, offline):
    files = dict(tree)
    if not offline:
        files["localhost.py"] = (HERE / "localhost.py").read_bytes()
        files["start-windows.cmd"] = CMD
        files["start-mac-linux.command"] = POSIX
        assert STARTERS <= files.keys()
    files["README.txt"] = COMMON.format(
        revision=revision, instructions=OFFLINE if offline else LOCAL
    ).encode("utf-8")
    files[MANIFEST] = "".join(
        f"{digest(files[name])}  {name}\n" for name in sorted(files)
    ).encode("utf-8")
    with ZipFile(path, "w") as archive:
        for name in sorted(files):
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (0o100755 if name.endswith(".command") else 0o100644) << 16
            method = ZIP_STORED if name.endswith((".jpg", ".png", ".webp")) else ZIP_DEFLATED
            archive.writestr(info, files[name], compress_type=method, compresslevel=9)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--portable", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--revision", required=True)
    args = parser.parse_args()
    if not re.fullmatch("[0-9a-fA-F]{40}", args.revision):
        parser.error("--revision must be a full 40-digit Git SHA")
    out = args.out.resolve()
    for directory in (DIST, args.portable):
        if directory.resolve() == out or directory.resolve() in out.parents:
            parser.error("--out must be outside both input directories")
    dist = collect(DIST)
    portable = collect(args.portable)
    check_editions(dist, portable)
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        jobs = [("Oryol-localhost.zip", dist, False), ("Oryol-offline.zip", portable, True)]
        for name, tree, offline in jobs:
            write_zip(Path(tmp) / name, tree, args.revision.lower(), offline)
        for name, _, _ in jobs:
            target = Path(tmp, name).replace(out / name)
            print(f"{digest(target.read_bytes())}  {name}  ({target.stat().st_size} bytes)")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(f"Packaging failed: {error}")
