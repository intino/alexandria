package io.intino.konos.builder.codegeneration.ui.displays.components;

import io.intino.itrules.FrameBuilder;
import io.intino.konos.builder.codegeneration.ui.RendererWriter;
import io.intino.konos.builder.context.CompilationContext;
import io.intino.konos.dsl.CatalogComponents;
import io.intino.konos.dsl.CatalogComponents.Collection;
import io.intino.konos.dsl.Navigable;

import static io.intino.konos.builder.codegeneration.Formatters.firstUpperCase;
import static io.intino.konos.builder.helpers.ElementHelper.conceptOf;

public class CollectionRenderer<T extends Collection> extends SizedRenderer<T> {

	public CollectionRenderer(CompilationContext compilationContext, T component, RendererWriter provider) {
		super(compilationContext, component, provider);
	}

	@Override
	public FrameBuilder properties() {
		FrameBuilder result = super.properties();
		Integer width = itemWidth();
		result.add("collection");
		if (element.i$(conceptOf(Navigable.class)))
			result.add("navigable", element.a$(Navigable.class).position().name());
		if (element.sourceClass() != null) result.add("sourceClass", element.sourceClass());
		if (element.i$(conceptOf(CatalogComponents.Magazine.class)) ||element.i$(conceptOf(CatalogComponents.List.class)) || element.i$(conceptOf(CatalogComponents.Table.class)) || element.i$(conceptOf(CatalogComponents.Grid.class)))
			result.add("pageSize", element.pageSize());
		result.add("itemHeight", itemHeight());
		if (width != null) result.add("itemWidth", width);
		result.add("scrollingMark", element.scrollingMark());
		result.add("infiniteScrollTarget", element.infiniteScrollTarget().name());
		if (element.isSelectable()) result.add("selection", element.asSelectable().multiple() ? "multiple" : "single");
		if (element.noItemsMessage() != null) result.add("noItemsMessage", element.noItemsMessage());
		if (element.noItemsFoundMessage() != null) result.add("noItemsFoundMessage", element.noItemsFoundMessage());
		if (element.i$(CatalogComponents.Grid.class)) result.add("showToolbar", element.a$(CatalogComponents.Grid.class).showToolbar());
		if (element.i$(CatalogComponents.Table.class) && element.a$(CatalogComponents.Table.class).showTooltipForRows()) result.add("showTooltipForRows", element.a$(CatalogComponents.Table.class).showTooltipForRows());
		if (element.i$(CatalogComponents.Grid.class) && element.a$(CatalogComponents.Grid.class).showTooltipForRows()) result.add("showTooltipForRows", element.a$(CatalogComponents.Grid.class).showTooltipForRows());
		addDensity(result);
		addColumns(result);
		return result;
	}

	@Override
	protected boolean addSpecificTypes(FrameBuilder builder) {
		super.addSpecificTypes(builder);

		builder.add(Collection.class.getSimpleName(), typeOf(element));
		if (element.sourceClass() != null) builder.add("sourceClass", element.sourceClass());
		if (element.i$(conceptOf(CatalogComponents.Moldable.class)))
			builder.add("componentType", firstUpperCase(nameOf(element.a$(CatalogComponents.Moldable.class).mold(0).item())));
		builder.add("itemClass", element.itemClass() != null ? element.itemClass() : "java.lang.Void");

		addMethodsFrame(builder);

		return false;
	}

	private void addMethodsFrame(FrameBuilder builder) {
		FrameBuilder result = addOwner(buildBaseFrame()).add("method").add(Collection.class.getSimpleName()).add(className(element.getClass()));
		result.add("name", nameOf(element));
		if (!isExposed(element)) result.add("concreteBox", boxName());
		if (element.sourceClass() != null) result.add("sourceClass", element.sourceClass());
		result.add("itemClass", element.itemClass() != null ? element.itemClass() : "java.lang.Void");
		result.add("itemVariable", "item");
		addSelectionMethod(result);
		if (element.i$(CatalogComponents.Moldable.class))
			element.a$(CatalogComponents.Moldable.class).moldList().forEach(m -> addItemFrame(m.item(), result));
		builder.add("methods", result);
	}

	private void addItemFrame(CatalogComponents.Moldable.Mold.Item item, FrameBuilder builder) {
		FrameBuilder result = buildBaseFrame().add("item");
		if (!isExposed(item)) result.add("concreteBox", boxName());
		result.add("methodVisibility", element.i$(conceptOf(CatalogComponents.Table.class)) || element.i$(conceptOf(CatalogComponents.DynamicTable.class)) ? "private" : "public");
		result.add("name", nameOf(item));
		result.add("methodName", element.i$(conceptOf(CatalogComponents.Table.class)) || element.i$(conceptOf(CatalogComponents.DynamicTable.class)) ? nameOf(item) : "");
		String itemClass = element.itemClass();
		result.add("itemClass", new FrameBuilder("itemClass", element.i$(conceptOf(CatalogComponents.Map.class)) ? "map" : "").add("value", itemClass != null ? itemClass : "java.lang.Void"));
		result.add("itemVariable", new FrameBuilder("itemVariable", element.i$(conceptOf(CatalogComponents.Map.class)) ? "map" : "").add("value", "item"));
		builder.add("item", result);
	}

	private void addSelectionMethod(FrameBuilder builder) {
		if (!element.isSelectable()) return;
		builder.add("selectionMethod", new FrameBuilder("selectionMethod"));
	}

	private int itemHeight() {
		if (!element.i$(conceptOf(CatalogComponents.Moldable.class))) return 100;
		return element.a$(CatalogComponents.Moldable.class).moldList().stream().mapToInt(m -> m.item().height()).max().orElse(100);
	}

	private Integer itemWidth() {
		if (!element.i$(conceptOf(CatalogComponents.Moldable.class))) return null;
		if (!element.a$(CatalogComponents.Moldable.class).moldList().stream().allMatch(m -> m.item().width() != -1)) return null;
		int width = element.a$(CatalogComponents.Moldable.class).moldList().stream().mapToInt(m -> m.item().width()).sum();
		return width > 0 ? width : null;
	}

	private void addDensity(FrameBuilder result) {
		if (!element.i$(conceptOf(CatalogComponents.Grid.class))) return;
		CatalogComponents.Grid.Density density = element.a$(CatalogComponents.Grid.class).density();
		if (density != CatalogComponents.Grid.Density.Normal) result.add("density", density.name());
	}

	private void addColumns(FrameBuilder result) {
		if (!element.i$(conceptOf(CatalogComponents.Grid.class))) return;
		CatalogComponents.Grid grid = element.a$(CatalogComponents.Grid.class);
		grid.columnList().forEach(c -> result.add("column", frameOf(c)));
	}

	private FrameBuilder frameOf(CatalogComponents.Grid.Column column) {
		FrameBuilder result = new FrameBuilder("column");
		result.add("name", column.name$());
		result.add("label", column.label());
 		if (column.width() != -1) result.add("absoluteWidth", column.width());
 		if (column.relativeWidth() != -1) result.add("relativeWidth", column.relativeWidth());
		if (column.isMultiple()) {
			if (column.type() != CatalogComponents.Grid.Column.Type.Text)
				throw new IllegalArgumentException("Grid column " + column.name$() + ": Multiple requires type=Text");
			if (column.isAddressable())
				throw new IllegalArgumentException("Grid column " + column.name$() + ": Multiple cannot be Addressable");
			result.add("multiple", true);
			var multiple = column.asMultiple();
			if (multiple.singularLabel() != null) result.add("singularLabel", multiple.singularLabel());
			if (multiple.pluralLabel() != null) result.add("pluralLabel", multiple.pluralLabel());
		} else if (column.sortable()) result.add("sortable", true);
		if (column.fixed()) result.add("fixed", column.fixed());
		if (column.pattern() != null) result.add("pattern", column.pattern());
		result.add("itemClass", element.itemClass() != null ? element.itemClass() : "java.lang.Void");
		result.add("type", column.isClickable() ? "Link" : column.type().name());
		addPill(column, result);
		addAddressableColumn(column, result);
		return result;
	}

	private void addPill(CatalogComponents.Grid.Column column, FrameBuilder builder) {
		if (!column.isHighlighted()) return;
		CatalogComponents.Grid.Column.Highlighted highlighted = column.asHighlighted();
		builder.add("textColor", highlighted.textColor());
		builder.add("backgroundColor", highlighted.backgroundColor());
	}

	private void addAddressableColumn(CatalogComponents.Grid.Column column, FrameBuilder builder) {
		if (!column.isAddressable()) return;
		CatalogComponents.Grid.Column.Addressable addressable = column.asAddressable();
		builder.add("address", addressable.addressableResource() != null ? addressable.addressableResource().path() : "");
	}

	@SuppressWarnings("rawtypes")
	@Override
	protected String className(Class clazz) {
		return super.className(clazz).replace("collection", "");
	}
}
