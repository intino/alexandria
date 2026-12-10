package io.intino.alexandria.ui.utils;

import io.intino.alexandria.ui.displays.Display;

import java.util.Map;
import java.util.Timer;
import java.util.TimerTask;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Consumer;

public class DelayerUtil {
	private static Map<Display, Timer> timers = new ConcurrentHashMap<>();

	public static boolean scheduled(Display display) {
		return timers.containsKey(display);
	}

	public static void execute(Display display, Consumer<Void> callback) {
		execute(display, callback, 1000);
	}

	public static synchronized void execute(Display display, Consumer<Void> callback, int delay) {
		Timer timer = new Timer("delayer util timer", true);
		Timer previous = timers.put(display, timer);
		if (previous != null) previous.cancel();
		timer.schedule(new TimerTask() {
			@Override
			public void run() {
				try {
					callback.accept(null);
				} finally {
					timers.remove(display, timer);
					timer.cancel();
				}
			}
		}, delay);
	}

}
