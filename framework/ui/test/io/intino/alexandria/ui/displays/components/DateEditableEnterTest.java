package io.intino.alexandria.ui.displays.components;

import io.intino.alexandria.core.Box;
import io.intino.alexandria.schemas.KeyPressEventData;
import io.intino.alexandria.ui.displays.notifiers.DateEditableNotifier;
import io.intino.alexandria.ui.services.push.UISession;
import org.junit.Test;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

public class DateEditableEnterTest {
    @Test
    public void enterFillsEmptyDateAndNotifiesItsValueOnce() {
        TestDate date = new TestDate(60);
        List<Instant> changes = new ArrayList<>();
        date.onChange(event -> changes.add(event.value()));
        Instant before = Instant.now().minus(60, ChronoUnit.MINUTES);
        date.notifyKeyPress(new KeyPressEventData().keyCode("Enter"));
        Instant after = Instant.now().minus(60, ChronoUnit.MINUTES);
        assertNotNull(date.value());
        assertFalse(date.value().isBefore(before));
        assertFalse(date.value().isAfter(after));
        assertEquals(1, changes.size());
        assertEquals(date.value(), changes.get(0));
        assertEquals(1, date.refreshes);
    }

    @Test
    public void enterValueReachesTheModelAndSurvivesSavingAndReloading() {
        TestDate date = new TestDate(0);
        AtomicReference<Instant> model = new AtomicReference<>();
        date.onChange(event -> model.set(event.value()));
        date.notifyKeyPress(new KeyPressEventData().keyCode("Enter"));
        Instant saved = model.get();
        assertNotNull("The save must see the value through onChange", saved);
        TestDate reloaded = new TestDate(0);
        reloaded.value(saved);
        assertEquals(date.value(), reloaded.value());
    }

    @Test
    public void existingValuesAreNotOverwrittenEvenWhenTheClientValueIsStale() {
        TestDate date = new TestDate(0);
        Instant original = Instant.parse("2026-01-02T03:04:05Z");
        date.value(original);
        List<Instant> changes = new ArrayList<>();
        date.onChange(event -> changes.add(event.value()));
        date.notifyKeyPress(new KeyPressEventData().keyCode("Enter").value(original.toString()));
        date.notifyKeyPress(new KeyPressEventData().keyCode("Enter"));
        assertEquals(original, date.value());
        assertTrue(changes.isEmpty());
    }

    @Test
    public void readonlyAndOtherKeysDoNotModifyTheDate() {
        TestDate date = new TestDate(0);
        List<Instant> changes = new ArrayList<>();
        date.onChange(event -> changes.add(event.value()));
        date.notifyKeyPress(new KeyPressEventData().keyCode("Tab"));
        date.readonly(true);
        date.notifyKeyPress(new KeyPressEventData().keyCode("Enter"));
        assertNull(date.value());
        assertTrue(changes.isEmpty());
    }

    @Test
    public void customEnterHandlersAndProgrammaticValuesKeepTheirBehavior() {
        TestDate date = new TestDate(0);
        List<Instant> changes = new ArrayList<>();
        int[] enters = {0};
        date.onChange(event -> changes.add(event.value()));
        date.onEnterPress(event -> enters[0]++);
        date.notifyKeyPress(new KeyPressEventData().keyCode("Enter"));
        assertEquals(1, enters[0]);
        assertNull(date.value());
        date.value(Instant.parse("2026-01-02T03:04:05Z"));
        assertTrue(changes.isEmpty());
    }

    private static class TestDate extends DateEditable<DateEditableNotifier, Box> {
        private final UISession testSession;
        int refreshes;
        TestDate(int offset) {
            super(null);
            testSession = new UISession("date-enter-test") {
                @Override public int timezoneOffset() { return offset; }
            };
            inject(new DateEditableNotifier(this, null) {
                @Override public void refresh(Instant value) { refreshes++; }
                @Override public void refreshReadonly(Boolean value) {}
            });
        }
        @Override public UISession session() { return testSession; }
    }
}
