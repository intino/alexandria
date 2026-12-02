package io.intino.alexandria.ui.displays.components.collection.behaviors;

import io.intino.alexandria.ui.displays.components.collection.Collection;
import io.intino.alexandria.ui.displays.components.collection.loaders.PageItemLoader;
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;

public class GridPaginationTest {
    public static void main(String[] args) {
        List<Integer> attempts = new ArrayList<>();
        boolean[] failLoad = {true}, failInsert = {false};
        Collection collection = (Collection) Proxy.newProxyInstance(Collection.class.getClassLoader(), new Class[]{Collection.class}, (proxy, method, values) -> {
            if (method.getName().equals("insert") && failInsert[0]) throw new IllegalStateException("insert failed");
            return null;
        });
        PageCollectionBehavior behavior = new PageCollectionBehavior(collection);
        behavior.itemLoader = new PageItemLoader(null, 20) {
            @Override public int pageCount() { return 3; }
            @Override public List page(int page) {
                attempts.add(page);
                if (failLoad[0]) throw new IllegalStateException("load failed");
                return java.util.Collections.emptyList();
            }
        };
        try { behavior.nextPage(); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        failLoad[0] = false;
        behavior.nextPage();
        assert attempts.equals(java.util.Arrays.asList(1, 1));
        failInsert[0] = true;
        try { behavior.nextPage(); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        failInsert[0] = false;
        behavior.nextPage();
        behavior.nextPage(); // End of results must not load a nonexistent page.
        assert attempts.equals(java.util.Arrays.asList(1, 1, 2, 2));
        System.out.println("OK: failed loading/insertion retries the same page; end of results is respected");
    }
}
