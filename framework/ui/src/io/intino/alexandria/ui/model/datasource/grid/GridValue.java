package io.intino.alexandria.ui.model.datasource.grid;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

public class GridValue {
	private Object value;
	private List<GridOption> items;
	private String color;
	private String backgroundColor;

	public GridValue(Object value) {
		this(value, null);
	}

	public GridValue(Object value, String color) {
		this(value, color, null);
	}

	public GridValue(Object value, String color, String backgroundColor) {
		this.value = value;
		this.color = color;
		this.backgroundColor = backgroundColor;
	}

	public String asText() {
		if (value == null) return null;
		if (value instanceof String) return (String) value;
		if (isNumber()) {
			if (value instanceof Integer) return String.valueOf(value);
			return String.valueOf(asNumber());
		}
		if (isInstant()) return String.valueOf(asInstant());
		return (String) value;
	}

	public String color() {
		return color;
	}

	public String backgroundColor() {
		return backgroundColor;
	}

	public boolean isNumber() {
		return value instanceof Double || value instanceof Integer;
	}

	public boolean isInteger() {
		return value instanceof Integer;
	}

	public boolean isDouble() {
		return value instanceof Double;
	}

	public Double asNumber() {
		if (value == null) return null;
		if (value instanceof Double) return (Double)value;
		if (value instanceof Integer) return ((Integer)value).doubleValue();
		return Double.parseDouble((String) value);
	}

	public boolean isInstant() {
		return value instanceof Instant;
	}

	public Instant asInstant() {
		if (value == null) return null;
		if (value instanceof Instant) return (Instant)value;
		if (value instanceof Long) return Instant.ofEpochMilli((Long)value);
		return Instant.parse((String) value);
	}

	public GridValue value(Object value) {
		this.value = value;
		return this;
	}

	public GridValue values(List<String> values) {
		this.items = values == null ? null : values.stream()
				.filter(Objects::nonNull)
				.map(label -> new GridOption(label, null))
				.collect(Collectors.toUnmodifiableList());
		return this;
	}

	public GridValue options(List<GridOption> options) {
		this.items = options == null ? null : List.copyOf(options);
		return this;
	}

	public List<GridOption> items() {
		return items;
	}

}
