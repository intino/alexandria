package io.intino.alexandria.ui.displays.components;

import io.intino.alexandria.schemas.Selected;
import io.intino.alexandria.schemas.ToolbarState;
import io.intino.alexandria.ui.displays.notifiers.BaseSliderNotifier;
import java.util.Timer;
import java.util.TimerTask;

public class SliderCleanupTest {
    public static void main(String[] args) throws Exception {
        for (int i = 0; i < 20; i++) {
            TestSlider slider = new TestSlider();
            slider.play();
            assert slider.steps == 1;
            slider.play();
            assert slider.steps == 1;
            java.lang.reflect.Field field = BaseSlider.class.getDeclaredField("playerStepTimer");
            field.setAccessible(true);
            Timer timer = (Timer) field.get(slider);
            try {slider.remove();} catch (NullPointerException expected) { /* No carrier in this test. */ }
            assert field.get(slider) == null;
            try {timer.schedule(new TimerTask() {public void run() {}}, 0); throw new AssertionError("Timer still active");}
            catch (IllegalStateException expected) {}
            java.lang.reflect.Method tick = BaseSlider.class.getDeclaredMethod("playerStep");
            tick.setAccessible(true);
            tick.invoke(slider);
            slider.play();
            assert slider.steps == 1;
        }
        System.out.println("OK: closing looping sliders cancels timer and blocks stale ticks/restarts, even if removal notification fails");
    }
    static class TestSlider extends BaseSlider {
        int steps;
        TestSlider() {
            super(null);
            _animation(60_000, true);
            inject(new BaseSliderNotifier(this, null) {
                @Override public void refreshToolbar(ToolbarState value) {}
            });
        }
        public void reset() {}
        boolean checkRange(Object value) {return true;}
        public void previous() {}
        public void next() {}
        boolean canPrevious() {return true;}
        boolean canNext() {return true;}
        void nextValue() {steps++;}
        void _value(Object value) {}
        void _range(long min, long max) {}
        String format(long value) {return "";}
        void updateRange() {}
        void refreshSelected(Selected value) {}
        Selected schemaOf(Object value) {return new Selected();}
    }
}
