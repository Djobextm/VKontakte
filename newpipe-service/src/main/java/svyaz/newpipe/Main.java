package svyaz.newpipe;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.schabi.newpipe.extractor.InfoItem;
import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;
import org.schabi.newpipe.extractor.kiosk.KioskInfo;
import org.schabi.newpipe.extractor.linkhandler.SearchQueryHandler;
import org.schabi.newpipe.extractor.search.SearchInfo;
import org.schabi.newpipe.extractor.services.soundcloud.SoundcloudService;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.stream.StreamInfoItem;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Небольшой HTTP-сервис вокруг NewPipeExtractor: поиск треков SoundCloud
 * и извлечение аудиопотоков. Используется сервером «Связи» как музыкальный источник.
 *
 * Эндпоинты:
 *   GET /health
 *   GET /sc/search?q=запрос&limit=20
 *   GET /sc/stream?url=https://soundcloud.com/исполнитель/трек
 */
public final class Main {

    private static final String VERSION = "0.27.1";
    private static final HttpClient CLIENT = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NORMAL)
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    private Main() {
    }

    /** Реализация Downloader для NewPipeExtractor на java.net.http.HttpClient. */
    static final class HttpDownloader extends Downloader {

        @Override
        public Response execute(final Request request) throws IOException, ReCaptchaException {
            final HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(request.url()))
                    .timeout(Duration.ofSeconds(30));
            for (final Map.Entry<String, List<String>> header : request.headers().entrySet()) {
                for (final String value : header.getValue()) {
                    builder.header(header.getKey(), value);
                }
            }
            final String method = request.httpMethod().toUpperCase();
            if (request.dataToSend() != null && !"GET".equals(method) && !"HEAD".equals(method)) {
                builder.method(method, HttpRequest.BodyPublishers.ofByteArray(request.dataToSend()));
            } else {
                builder.method(method, HttpRequest.BodyPublishers.noBody());
            }

            final HttpResponse<byte[]> response;
            try {
                response = CLIENT.send(builder.build(), HttpResponse.BodyHandlers.ofByteArray());
            } catch (final InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("Запрос прерван", e);
            }

            if (response.statusCode() == 429) {
                throw new ReCaptchaException("Превышен лимит запросов к SoundCloud", request.url());
            }
            if (response.statusCode() >= 500) {
                throw new IOException("HTTP " + response.statusCode() + " от " + request.url());
            }

            final String body = new String(response.body(), StandardCharsets.UTF_8);
            return new Response(
                    response.statusCode(),
                    String.valueOf(response.uri()),
                    response.headers().map(),
                    body,
                    response.uri().toString());
        }
    }

    public static void main(final String[] args) throws IOException {
        final int port = Integer.parseInt(System.getenv().getOrDefault("NP_PORT", "8081"));
        NewPipe.init(new HttpDownloader());

        final HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.setExecutor(Executors.newCachedThreadPool());
        server.createContext("/health", Main::handleHealth);
        server.createContext("/sc/search", Main::handleSearch);
        server.createContext("/sc/charts", Main::handleCharts);
        server.createContext("/sc/stream", Main::handleStream);
        server.start();
        System.out.println("newpipe-service: NewPipeExtractor " + VERSION + ", порт " + port);
    }

    private static void handleHealth(final HttpExchange exchange) throws IOException {
        respond(exchange, 200, "{\"ok\":true,\"service\":\"NewPipeExtractor\",\"version\":\"" + VERSION + "\"}");
    }

    private static void handleSearch(final HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            respond(exchange, 405, "{\"error\":\"Метод не поддерживается\"}");
            return;
        }
        final Map<String, String> params = queryParams(exchange);
        final String query = params.getOrDefault("q", "").trim();
        final int limit = clamp(parseInt(params.get("limit"), 20), 1, 50);
        if (query.isEmpty()) {
            respond(exchange, 400, "{\"error\":\"Не указан поисковый запрос\"}");
            return;
        }
        try {
            final SearchQueryHandler searchQuery = ServiceHolder.SERVICE.getSearchQHFactory()
                    .fromQuery(query, Collections.singletonList("tracks"), "");
            final SearchInfo info = SearchInfo.getInfo(ServiceHolder.SERVICE, searchQuery);
            respondTracks(exchange, info.getRelatedItems(), limit);
        } catch (final Exception e) {
            respond(exchange, 502, "{\"error\":" + str(rootMessage(e)) + "}");
        }
    }

    /** Главный каталог музыки — популярные треки (чарты) через NewPipeExtractor. */
    private static void handleCharts(final HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            respond(exchange, 405, "{\"error\":\"Метод не поддерживается\"}");
            return;
        }
        final int limit = clamp(parseInt(queryParams(exchange).get("limit"), 30), 1, 50);
        try {
            final KioskInfo info = KioskInfo.getInfo("https://soundcloud.com/charts/top");
            respondTracks(exchange, info.getRelatedItems(), limit);
        } catch (final Exception e) {
            respond(exchange, 502, "{\"error\":" + str(rootMessage(e)) + "}");
        }
    }

    private static void respondTracks(final HttpExchange exchange, final List<? extends InfoItem> related, final int limit)
            throws IOException {
        final List<String> items = new ArrayList<>();
        for (final InfoItem item : related) {
            if (!(item instanceof StreamInfoItem) || items.size() >= limit) {
                continue;
            }
            final StreamInfoItem track = (StreamInfoItem) item;
            items.add("{\"title\":" + str(track.getName())
                    + ",\"artist\":" + str(track.getUploaderName())
                    + ",\"duration\":" + track.getDuration()
                    + ",\"cover\":" + str(firstThumbnail(track))
                    + ",\"url\":" + str(track.getUrl())
                    + "}");
        }
        respond(exchange, 200, "{\"items\":[" + String.join(",", items) + "]}");
    }

    private static void handleStream(final HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            respond(exchange, 405, "{\"error\":\"Метод не поддерживается\"}");
            return;
        }
        final String url = queryParams(exchange).getOrDefault("url", "").trim();
        if (!url.startsWith("https://soundcloud.com/") && !url.startsWith("http://soundcloud.com/")) {
            respond(exchange, 400, "{\"error\":\"Ожидается ссылка на трек SoundCloud\"}");
            return;
        }
        try {
            final StreamInfo info = StreamInfo.getInfo(ServiceHolder.SERVICE, url);

            final List<String> streams = new ArrayList<>();
            for (final AudioStream audio : info.getAudioStreams()) {
                final String streamUrl = streamUrl(audio);
                if (streamUrl == null || streamUrl.isEmpty()) {
                    continue;
                }
                final String format = audio.getFormat() == null ? "" : audio.getFormat().name();
                streams.add("{\"delivery\":" + str(audio.getDeliveryMethod() == null ? "" : audio.getDeliveryMethod().name())
                        + ",\"format\":" + str(format)
                        + ",\"bitrate\":" + audio.getAverageBitrate()
                        + ",\"url\":" + str(streamUrl)
                        + "}");
            }
            respond(exchange, 200, "{\"title\":" + str(info.getName())
                    + ",\"artist\":" + str(info.getUploaderName())
                    + ",\"duration\":" + info.getDuration()
                    + ",\"cover\":" + str(firstThumbnail(info))
                    + ",\"url\":" + str(url)
                    + ",\"streams\":[" + String.join(",", streams) + "]}");
        } catch (final Exception e) {
            respond(exchange, 502, "{\"error\":" + str(rootMessage(e)) + "}");
        }
    }

    /** Прямая ссылка на поток: либо сам контент, либо манифест HLS/DASH. */
    private static String streamUrl(final AudioStream audio) {
        if (audio.isUrl()) {
            final String content = audio.getContent();
            if (content != null && !content.isEmpty()) {
                return content;
            }
        }
        return audio.getManifestUrl();
    }

    private static String firstThumbnail(final InfoItem item) {
        return item.getThumbnails().stream()
                .findFirst()
                .map(image -> image.getUrl())
                .orElse("");
    }

    private static String firstThumbnail(final StreamInfo info) {
        return info.getThumbnails().stream()
                .findFirst()
                .map(image -> image.getUrl())
                .orElse("");
    }

    private static final class ServiceHolder {
        static final org.schabi.newpipe.extractor.StreamingService SERVICE = new SoundcloudService(0);
    }

    // ---------- HTTP-утилиты ----------

    private static Map<String, String> queryParams(final HttpExchange exchange) {
        final Map<String, String> params = new java.util.LinkedHashMap<>();
        final String raw = exchange.getRequestURI().getRawQuery();
        if (raw == null) {
            return params;
        }
        for (final String pair : raw.split("&")) {
            final int eq = pair.indexOf('=');
            if (eq < 0) {
                params.put(urlDecode(pair), "");
            } else {
                params.put(urlDecode(pair.substring(0, eq)), urlDecode(pair.substring(eq + 1)));
            }
        }
        return params;
    }

    private static String urlDecode(final String value) {
        return java.net.URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    private static void respond(final HttpExchange exchange, final int status, final String json) throws IOException {
        final byte[] body = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(status, body.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(body);
        }
    }

    private static String str(final String value) {
        final StringBuilder sb = new StringBuilder("\"");
        if (value != null) {
            for (int i = 0; i < value.length(); i++) {
                final char c = value.charAt(i);
                switch (c) {
                    case '"' -> sb.append("\\\"");
                    case '\\' -> sb.append("\\\\");
                    case '\n' -> sb.append("\\n");
                    case '\r' -> sb.append("\\r");
                    case '\t' -> sb.append("\\t");
                    default -> {
                        if (c < 0x20) sb.append(String.format("\\u%04x", (int) c));
                        else sb.append(c);
                    }
                }
            }
        }
        return sb.append('"').toString();
    }

    private static int parseInt(final String value, final int fallback) {
        if (value == null) {
            return fallback;
        }
        try {
            return Integer.parseInt(value);
        } catch (final NumberFormatException e) {
            return fallback;
        }
    }

    private static int clamp(final int value, final int min, final int max) {
        return Math.max(min, Math.min(max, value));
    }

    private static String rootMessage(final Throwable error) {
        Throwable current = error;
        while (current.getCause() != null && current.getCause() != current) {
            current = current.getCause();
        }
        final String message = current.getMessage();
        return message == null || message.isBlank() ? current.getClass().getSimpleName() : message;
    }
}
