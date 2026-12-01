package io.intino.alexandria.ui.model.datasource.grid;

import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

public class GridColumn<T> {
	private String name;
	private String label;
	private Type type = Type.Text;
	private String address;
	private String width;
	private boolean sortable = false;
	private boolean multiple;
	private String singularLabel;
	private String pluralLabel;
	private boolean visible;
	private boolean fixed;
	private String textColor;
	private String backgroundColor;
	private String pattern = "dd/MM/yyyy HH:mm:ss";
	private Formatter formatter = defaultFormatter();

	public enum Type { Link, Text, Number, Date, Icon, MaterialIcon }

	public String name() {
		return name;
	}

	public GridColumn<T> name(String name) {
		this.name = name;
		return this;
	}

	public String label() {
		return label;
	}

	public GridColumn<T> label(String label) {
		this.label = label;
		return this;
	}

	public Type type() {
		return type;
	}

	public GridColumn<T> type(Type type) {
		this.type = type;
		return this;
	}

	public String address() {
		return address;
	}

	public GridColumn<T> address(String address) {
		this.address = address;
		return this;
	}

	public boolean visible() {
		return visible;
	}

	public GridColumn<T> visible(boolean visible) {
		this.visible = visible;
		return this;
	}

	public String width() {
		return width;
	}

	public GridColumn width(int width) {
		this.width = width < 0 ? null : width + "px";
		return this;
	}

	public GridColumn width(String width) {
		this.width = width;
		return this;
	}

	public boolean sortable() {
		return sortable && !multiple;
	}

	public GridColumn sortable(boolean sortable) {
		this.sortable = sortable;
		return this;
	}

	public String singularLabel() {
		return singularLabel;
	}

	public GridColumn<T> singularLabel(String label) {
		this.singularLabel = label;
		return this;
	}

	public String pluralLabel() {
		return pluralLabel;
	}

	public GridColumn<T> pluralLabel(String label) {
		this.pluralLabel = label;
		return this;
	}

	public boolean multiple() {
		return multiple;
	}

	public GridColumn<T> multiple(boolean multiple) {
		this.multiple = multiple;
		return this;
	}

	public boolean fixed() {
		return fixed;
	}

	public GridColumn fixed(boolean fixed) {
		this.fixed = fixed;
		return this;
	}

	public String textColor() {
		return textColor;
	}

	public GridColumn textColor(String textColor) {
		this.textColor = textColor;
		return this;
	}

	public String backgroundColor() {
		return backgroundColor;
	}

	public GridColumn backgroundColor(String backgroundColor) {
		this.backgroundColor = backgroundColor;
		return this;
	}

	public String pattern() {
		return pattern;
	}

	public GridColumn pattern(String pattern) {
		this.pattern = pattern;
		return this;
	}

	public Formatter formatter() {
		return formatter;
	}

	public GridColumn formatter(Formatter formatter) {
		this.formatter = formatter;
		return this;
	}

	public interface Formatter {
		String apply(GridValue value);
	}

	private Formatter defaultFormatter() {
		return value -> {
			if (value.isInstant()) return formatInstant(value);
			else if (value.isInteger()) return formatInteger(value);
			else if (value.isNumber()) return formatDouble(value);
			return value.asText();
		};
	}

	private String formatInstant(GridValue value) {
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern(pattern).withZone(ZoneId.of("UTC"));
		return formatter.format(value.asInstant());
	}

	private String formatInteger(GridValue value) {
		return formatNumber(value, 0);
	}

	private String formatDouble(GridValue value) {
		return formatNumber(value, 2);
	}

	private static String formatNumber(GridValue value, int digits) {
		NumberFormat nf = NumberFormat.getNumberInstance(Locale.getDefault());
		nf.setMinimumFractionDigits(digits);
		nf.setMaximumFractionDigits(digits);
		return nf.format(value.asNumber());
	}

}
