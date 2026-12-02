package io.intino.alexandria.ui.utils;

import io.intino.alexandria.ui.displays.Display;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

public class DelayerCleanupTest {
    public static void main(String[] args) throws Exception {
        Display view = new Display(null);
        CountDownLatch failed = new CountDownLatch(1);
        Thread.UncaughtExceptionHandler previous = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, error) -> failed.countDown());
        try {
            DelayerUtil.execute(view, ignored -> {throw new IllegalStateException("expected");}, 0);
            assert failed.await(5, TimeUnit.SECONDS);
            assert !DelayerUtil.scheduled(view);
            CountDownLatch rescheduled = new CountDownLatch(1);
            java.util.concurrent.atomic.AtomicReference<Thread> worker = new java.util.concurrent.atomic.AtomicReference<>();
            DelayerUtil.execute(view, ignored -> {
                worker.set(Thread.currentThread());
                DelayerUtil.execute(view, next -> {}, 60_000);
                rescheduled.countDown();
            }, 0);
            assert rescheduled.await(5, TimeUnit.SECONDS);
            worker.get().join(5000);
            assert !worker.get().isAlive();
            assert DelayerUtil.scheduled(view);
            java.lang.reflect.Field field = DelayerUtil.class.getDeclaredField("timers");
            field.setAccessible(true);
            java.util.Map<Display, java.util.Timer> timers = (java.util.Map) field.get(null);
            timers.remove(view).cancel();
        } finally { Thread.setDefaultUncaughtExceptionHandler(previous); }
        System.out.println("OK: failed callback releases view; rescheduling preserves the new timer");
    }
}
