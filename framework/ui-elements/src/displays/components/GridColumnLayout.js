export const GRID_LAYOUT_OPTIONS = {
    minColumnWidth: 60,
    maxAutomaticWidth: 400,
    iconColumnWidth: 32,
    headerPadding: 44,
    cellPadding: 24,
    valuesChevronWidth: 20,
};

const isIconColumn = column => column.type === "Icon" || column.type === "MaterialIcon";
const isTextColumn = column => column.type === "Text" || column.type === "Link";

const declaredWidth = (column, availableWidth) => {
    const width = column.width;
    if (width == null || width === -1 || width === "-1" || width === "") return null;
    if (typeof width === "number") return width;
    const value = String(width).trim();
    if (/^\d+(?:\.\d+)?(?:px)?$/i.test(value)) return parseFloat(value);
    return /^\d+(?:\.\d+)?%$/.test(value) ? availableWidth * parseFloat(value) / 100 : null;
};

const columnWidths = (columns, rows, measure, options, maxWidth) => {
    const result = {};
    for (const column of columns) {
        if (isIconColumn(column)) {
            result[column.name] = options.iconColumnWidth;
            continue;
        }
        let width = measure(column.label, "header") + options.headerPadding;
        for (const row of rows) {
            const cell = row[column.name];
            width = Math.max(width, measure(cell.text, "cell") + options.cellPadding + cell.padding);
        }
        result[column.name] = Math.ceil(Math.min(maxWidth, Math.max(options.minColumnWidth, width)));
    }
    return result;
};

export const measureColumns = (columns, rows, measure, options) => ({
    natural: columnWidths(columns, rows, measure, options, options.maxAutomaticWidth),
    content: columnWidths(columns, rows, measure, options, Infinity),
});

const shareSpareWidth = (spareWidth, columns, widths, contentWidths) => {
    const needs = columns.map(column => Math.max(0, contentWidths[column.name] - widths[column.name]));
    const needed = needs.reduce((sum, need) => sum + need, 0);
    const extra = Math.min(spareWidth, needed);
    if (needed > 0) columns.forEach((column, i) => widths[column.name] += extra * needs[i] / needed);
    const rest = spareWidth - extra;
    const weight = columns.reduce((sum, column) => sum + widths[column.name], 0);
    if (weight > 0) columns.forEach(column => widths[column.name] += rest * widths[column.name] / weight);
};

export const layoutColumns = (columns, measures, viewportWidth, userWidths, options) => {
    const widths = {};
    const automaticColumns = [];
    for (const column of columns) {
        const declared = declaredWidth(column, viewportWidth);
        const user = userWidths[column.name];
        // Keep room for a 24px icon and cell padding even when the declared width is narrower.
        if (isIconColumn(column)) widths[column.name] = Math.max(options.iconColumnWidth, declared != null ? declared : 0);
        else if (user != null) widths[column.name] = user;
        else if (declared != null) widths[column.name] = declared;
        else {
            widths[column.name] = measures.natural[column.name];
            if (isTextColumn(column)) automaticColumns.push(column);
        }
    }
    const totalWidth = () => Object.values(widths).reduce((sum, width) => sum + width, 0);
    if (totalWidth() < viewportWidth && automaticColumns.length > 0) shareSpareWidth(viewportWidth - totalWidth(), automaticColumns, widths, measures.content);
    return { widths, fillerWidth: Math.max(0, viewportWidth - totalWidth()) };
};
