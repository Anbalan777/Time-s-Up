package com.locktimer;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.file.*;
import java.util.LinkedHashMap;
import java.util.Map;

@SpringBootApplication
public class TimerApplication {
    public static void main(String[] args) {
        SpringApplication.run(TimerApplication.class, args);
    }
}

/**
 * The timer lives here, on the backend. There is no stop/pause/reset endpoint,
 * so the UI cannot stop a running timer. The end time is an absolute epoch-ms
 * value saved to disk, so it keeps "running" while the app or laptop is off.
 */
@RestController
@RequestMapping("/api/timer")
class TimerController {

    record State(long endAt, long total) {}

    private static final long MAX_HOURS = 9999;
    private final Path file = Path.of("data", "timer.json");
    private final ObjectMapper mapper = new ObjectMapper();

    private synchronized State load() {
        try {
            if (Files.exists(file)) return mapper.readValue(file.toFile(), State.class);
        } catch (Exception ignored) { }
        return null;
    }

    private synchronized void save(State s) throws Exception {
        Files.createDirectories(file.getParent());
        mapper.writeValue(file.toFile(), s);
    }

    private Map<String, Object> view(State s) {
        long now = System.currentTimeMillis();
        Map<String, Object> m = new LinkedHashMap<>();
        boolean has = s != null;
        m.put("now", now);
        m.put("hasTimer", has);
        m.put("active", has && s.endAt() > now);
        m.put("finished", has && s.endAt() <= now);
        m.put("endAt", has ? s.endAt() : 0);
        m.put("total", has ? s.total() : 0);
        m.put("remainingMs", has ? Math.max(0, s.endAt() - now) : 0);
        return m;
    }

    @GetMapping
    public Map<String, Object> get() {
        return view(load());
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> start(@RequestBody Map<String, Number> body) throws Exception {
        State cur = load();
        if (cur != null && cur.endAt() > System.currentTimeMillis()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(view(cur)); // locked
        }
        long h = body.getOrDefault("hours", 0).longValue();
        long m = body.getOrDefault("minutes", 0).longValue();
        long s = body.getOrDefault("seconds", 0).longValue();
        if (h < 0 || m < 0 || s < 0 || h > MAX_HOURS) return ResponseEntity.badRequest().build();
        long total = ((h * 60 + m) * 60 + s) * 1000;
        if (total <= 0) return ResponseEntity.badRequest().build();
        State next = new State(System.currentTimeMillis() + total, total);
        save(next);
        return ResponseEntity.ok(view(next));
    }
}