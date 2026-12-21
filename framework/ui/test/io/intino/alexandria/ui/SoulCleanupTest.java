package io.intino.alexandria.ui;

import io.intino.alexandria.ui.displays.Display;
import io.intino.alexandria.ui.displays.components.Layer;

/** Standalone regression test; run with -ea. */
public class SoulCleanupTest {
    public static void main(String[] args) throws Exception {
        for (int cycle = 0; cycle < 20; cycle++) {
            Soul soul = new Soul(null, null) { public void personify() {} };
            int[] registrations = {0}, redirects = {0};
            soul.addRegisterDisplayListener(view -> registrations[0]++);
            soul.onRedirect(url -> redirects[0]++);
            TestView broken = new TestView(true);
            TestView healthy = new TestView(false);
            soul.register(broken);
            soul.register(healthy);
            Layer layer = new Layer(null) { @Override public void remove() {} };
            soul.register(layer);
            soul.pushLayer(layer);
            soul.destroy();
            assert broken.removals == 1;
            assert healthy.removals == 1;
            assert soul.getAll().isEmpty();
            assert soul.layers().isEmpty();
            for (String name : new String[]{"displays", "displayLookup", "registerListeners", "layers"}) {
                java.lang.reflect.Field field = Soul.class.getDeclaredField(name);
                field.setAccessible(true);
                Object value = field.get(soul);
                assert value instanceof java.util.Map ? ((java.util.Map)value).isEmpty() : ((java.util.Collection)value).isEmpty();
            }
            soul.redirect("test");
            assert redirects[0] == 0;
            int before = registrations[0];
            soul.register(new TestView(false));
            assert registrations[0] == before;
            soul.destroy();
            soul.destroy();
            assert healthy.removals == 1;
        }
        System.out.println("OK: Soul cleanup survives failed views, clears indexes/layers/callbacks and supports repeated destroy");
    }

    private static class TestView extends Display {
        private final boolean fail;
        int removals;
        TestView(boolean fail) { super(null); this.fail = fail; }
        @Override public void remove() {
            removals++;
            if (fail) throw new IllegalStateException("Expected removal failure");
        }
    }
}
