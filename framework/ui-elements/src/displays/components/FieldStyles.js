import {syncThemeCssVariables} from "./ThemeTokens";

export const fieldControlStyles = {
	boxSizing: "border-box",
	height: "32px",
	minHeight: "32px",
	borderRadius: "8px",
	padding: "5px 8px",
	lineHeight: "20px",
};

export const outlinedFieldHighlightStyles = (highlight) => {
	if (highlight == null) return {};
	const result = {};
	if (highlight.accent != null) {
		result["&&& .MuiOutlinedInput-root, &&& .MuiPickersOutlinedInput-root"] = {
			background: `color-mix(in srgb, ${highlight.accent} 14%, var(--alex-field-bg)) !important`,
			boxShadow: "none",
		};
		result["&&& .MuiOutlinedInput-notchedOutline, &&& .MuiPickersOutlinedInput-notchedOutline"] = {
			borderColor: `color-mix(in srgb, ${highlight.accent} 72%, var(--alex-field-border)) !important`,
		};
	}
	if (highlight.text != null) {
		result["&&& .MuiInputBase-input, &&& .MuiPickersSectionList-sectionContent"] = {
			color: `${highlight.text} !important`,
		};
	}
	return result;
};

export const fieldPalette = (theme) => {
	const dark = theme.palette.mode === "dark";
	syncThemeCssVariables(theme);
	const borderRadius = "8px";
	return {
		dark,
		background: "var(--alex-field-bg)",
		hoverBackground: "var(--alex-field-bg-hover)",
		focusBackground: "var(--alex-field-bg-focus)",
		borderColor: "var(--alex-field-border)",
		hoverBorderColor: "var(--alex-field-border-hover)",
		focusColor: dark ? theme.palette.primary.light : theme.palette.primary.main,
		textColor: dark ? "rgba(255,255,255,0.92)" : "rgba(15,23,42,0.92)",
		placeholderColor: dark ? "rgba(226,232,240,0.5)" : "rgba(15,23,42,0.46)",
		disabledBackground: dark ? "rgba(15,23,42,0.52)" : "rgba(15,23,42,0.03)",
		disabledText: dark ? "rgba(255,255,255,0.92)" : "rgba(15,23,42,0.92)",
		focusRing: dark ? "rgba(96,165,250,0.22)" : "rgba(25,118,210,0.14)",
		shadow: "none",
		borderRadius,
	};
};

export const outlinedFieldStyles = (theme) => {
	const {
		dark,
		background,
		hoverBackground,
		focusBackground,
		borderColor,
		hoverBorderColor,
		focusColor,
		textColor,
		placeholderColor,
		disabledBackground,
		disabledText,
		focusRing,
		shadow,
		borderRadius
	} = fieldPalette(theme);

	return {
		width: "100%",
		"& .MuiInputLabel-root": {
			color: dark ? "rgba(255,255,255,0.72)" : "rgba(15,23,42,0.62)",
			fontWeight: 500,
			letterSpacing: "0.01em",
		},
		"& .MuiInputLabel-root.Mui-focused": {
			color: focusColor,
		},
		"& .MuiInputBase-root": {
			borderRadius,
			backgroundColor: background,
			color: textColor,
			minHeight: "32px",
			boxShadow: shadow,
			transition: "background-color 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
		},
		"& .MuiInputBase-root:not(.Mui-disabled)": {
			cursor: "text",
		},
		"& .MuiInputBase-root:hover": {
			backgroundColor: hoverBackground,
		},
		"& .MuiInputBase-root.Mui-disabled:hover": {
			backgroundColor: disabledBackground,
		},
		"& .MuiInputBase-root.Mui-focused": {
			backgroundColor: focusBackground,
			boxShadow: "none",
		},
		"& .MuiInputBase-root.Mui-disabled": {
			backgroundColor: disabledBackground,
			boxShadow: "none",
		},
		"& .MuiOutlinedInput-notchedOutline": {
			borderColor: borderColor,
			borderWidth: "1px",
			borderRadius,
		},
		"& .MuiInputBase-root:hover .MuiOutlinedInput-notchedOutline": {
			borderColor: hoverBorderColor,
		},
		"& .MuiInputBase-root.Mui-disabled:hover .MuiOutlinedInput-notchedOutline": {
			borderColor: "var(--alex-field-border-disabled)",
		},
		"& .MuiInputBase-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
			borderColor: focusColor,
			borderWidth: "1px",
		},
		"& .MuiInputBase-root.Mui-disabled .MuiOutlinedInput-notchedOutline": {
			borderColor: "var(--alex-field-border-disabled)",
		},
		"& .MuiOutlinedInput-input": {
			boxSizing: "border-box",
			height: "32px",
			minHeight: "0",
			padding: "5px 8px",
			color: textColor,
		},
		"& .MuiOutlinedInput-input::placeholder": {
			color: placeholderColor,
			opacity: 1,
		},
		"& .MuiInputBase-input.Mui-disabled": {
			WebkitTextFillColor: disabledText,
		},
		"& .MuiInputAdornment-root": {
			color: dark ? "rgba(255,255,255,0.7)" : "rgba(15,23,42,0.62)",
		},
		"& .MuiFormHelperText-root": {
			marginLeft: "4px",
			marginRight: "4px",
			marginTop: "6px",
		},
		"& .MuiOutlinedInput-multiline": {
			padding: "5px 8px",
			minHeight: "32px",
		},
		"& .MuiInputBase-inputMultiline": {
			height: "auto",
			padding: 0,
		},
	};
};

export const errorFieldStyles = (theme) => ({
	"& .MuiInputLabel-root": {
		color: theme.palette.mode === "dark" ? "#ffb4ab" : "#c62828",
	},
	"& .MuiInputLabel-root.Mui-focused": {
		color: theme.palette.mode === "dark" ? "#ffb4ab" : "#c62828",
	},
	"& .MuiOutlinedInput-notchedOutline": {
		borderColor: theme.palette.mode === "dark" ? "#ff8a80" : "#e57373",
		borderWidth: "1px",
	},
	"& .MuiInputBase-root:hover .MuiOutlinedInput-notchedOutline": {
		borderColor: theme.palette.mode === "dark" ? "#ff8a80" : "#d32f2f",
	},
	"& .MuiInputBase-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
		borderColor: theme.palette.mode === "dark" ? "#ff8a80" : "#d32f2f",
		borderWidth: "1px",
	},
	"& .MuiInputBase-root:not(.Mui-focused) .MuiInputBase-input": {
		color: "transparent",
		WebkitTextFillColor: "transparent",
	},
	"& .MuiInputBase-root:not(.Mui-focused) .MuiInputBase-input::placeholder": {
		color: "transparent",
	},
	"& .MuiInputBase-root:not(.Mui-focused) .MuiInputAdornment-root": {
		opacity: 0,
	},
	"& .MuiInputBase-root:not(.Mui-focused) .MuiPickersSectionList-section": {
		color: "transparent",
	},
	"& .MuiInputBase-root:not(.Mui-focused) .MuiPickersInputBase-sectionsContainer": {
		color: "transparent",
	},
});

export const outlinedSurfaceStyles = (theme) => {
	const { dark, background, hoverBackground, borderColor, hoverBorderColor, focusColor, focusRing, shadow, borderRadius } = fieldPalette(theme);
	return {
		borderRadius,
		border: `1px solid ${borderColor}`,
		background: background,
		boxShadow: shadow,
		transition: "background-color 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
		cursor: "pointer",
		"&:hover": {
			background: hoverBackground,
			borderColor: hoverBorderColor,
		},
		"&.readonly:hover": {
			background: background,
			borderColor: borderColor,
			boxShadow: shadow,
		},
		"&:focus-within": {
			background: dark ? "rgba(144,202,249,0.12)" : "#e3f2fd",
			borderColor: focusColor,
			boxShadow: "none",
		},
	};
};

export const fieldErrorStyles = (theme, overrides = {}) => ({
	top: "50%",
	left: "8px",
	right: "8px",
	bottom: "auto",
	color: theme.palette.mode === "dark" ? "white" : "#c62828",
	position: "absolute",
	transform: "translateY(-50%)",
	background: "transparent",
	border: "none",
	padding: "0",
	borderRadius: "0",
	fontSize: "11pt",
	fontWeight: 400,
	minHeight: "auto",
	display: "flex",
	alignItems: "center",
	lineHeight: 1.2,
	zIndex: 1,
	overflow: "hidden",
	whiteSpace: "nowrap",
	textOverflow: "ellipsis",
	pointerEvents: "none",
	...overrides,
});
