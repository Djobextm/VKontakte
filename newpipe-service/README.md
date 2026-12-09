# newpipe-service — музыка SoundCloud через NewPipeExtractor

HTTP-сервис-обёртка над библиотекой [NewPipeExtractor](https://github.com/TeamNewPipe/NewPipeExtractor):
ищет треки SoundCloud и извлекает аудиопотоки. Используется сервером «Связи»
как музыкальный источник (раздел «Музыка» → вкладка «SoundCloud»).

## Эндпоинты

- `GET /health` — проверка доступности
- `GET /sc/search?q=запрос&limit=20` — поиск треков (возвращает `title`, `artist`, `duration`, `cover`, `url`)
- `GET /sc/stream?url=https://soundcloud.com/…` — извлечение потока трека (список аудиопотоков: `delivery`, `format`, `bitrate`, `url`)

## Сборка и запуск

Требуются JDK 17+ и Maven.

```bash
npm run newpipe:build     # mvn -q -B package -f newpipe-service/pom.xml
npm run newpipe           # java -jar newpipe-service/target/newpipe-service.jar
```

Сервис слушает `127.0.0.1:8081` (порт меняется переменной `NP_PORT`).
Node-сервер сам запустит собранный jar, если найдёт его в
`newpipe-service/target/`; адрес переопределяется переменной
`NEWPIPE_SERVICE_URL` сервера.
