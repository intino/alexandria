package io.intino.alexandria.ui.model.datasource.grid;

import java.util.Objects;

public final class GridOption {
	private final String label;
	private final String key;

	public GridOption(String label, String key) {
		this.label = Objects.requireNonNull(label);
		this.key = key;
	}

	public String label() {
		return label;
	}

	public String key() {
		return key;
	}

	@Override
	public boolean equals(Object object) {
		if (this == object) return true;
		if (!(object instanceof GridOption)) return false;
		GridOption option = (GridOption) object;
		return label.equals(option.label) && Objects.equals(key, option.key);
	}

	@Override
	public int hashCode() {
		return 31 * label.hashCode() + Objects.hashCode(key);
	}

	@Override
	public String toString() {
		return "GridOption[label=" + label + ", key=" + key + "]";
	}
}
