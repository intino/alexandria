import React from "react";
import {
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    FormControlLabel,
    IconButton,
    Link,
    MenuItem,
    MenuList,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tooltip
} from '@mui/material';
import {ArrowDownward, ArrowUpward, ExpandMore, NavigateBefore, NavigateNext} from '@mui/icons-material';
import {withStyles} from 'alexandria-ui-elements/src/util/muiStylesCompat';
import AbstractGrid from "../../../gen/displays/components/AbstractGrid";
import GridNotifier from "../../../gen/displays/notifiers/GridNotifier";
import GridRequester from "../../../gen/displays/requesters/GridRequester";
import DisplayFactory from 'alexandria-ui-elements/src/displays/DisplayFactory';
import {withSnackbar} from "alexandria-ui-elements/src/util/notistackCompat";
import 'alexandria-ui-elements/res/styles/grid.css';
import 'alexandria-ui-elements/res/styles/layout.css';
import history from "alexandria-ui-elements/src/util/History";
import MaterialIcon from "./MaterialIcon";
import Icon from "./Icon";
import {dialogActionButtonStyles} from "./ButtonStyles";
import Select from "react-select";
import {RiseLoader} from "react-spinners";
import Theme from "app-elements/gen/Theme";
import classNames from "classnames";
import {selectorComboBoxStyles, SelectorComboBoxTextViewStyles} from "./SelectorComboBox";
import {collectionPalette, tabularPalette} from "./Collection";
import {linkPalette} from "./ThemeTokens";
import {GRID_LAYOUT_OPTIONS, layoutColumns, measureColumns} from "./GridColumnLayout";

const GridSelectorStyles = {
    valueContainer: (provided, state) => ({
        ...provided,
        fontSize: '9pt',
    }),
};

const styles = theme => ({
    gridSurface: {
        background: collectionPalette(theme).viewportBackground,
        border: `1px solid ${collectionPalette(theme).borderColor}`,
        borderRadius: "18px",
        boxSizing: "border-box",
        position: "absolute",
        inset: 0,
        display: "block",
        minWidth: 0,
        minHeight: 0,
        maxWidth: "100%",
        overflow: "hidden",
    },
    gridTable: {
        background: theme.palette.mode === "dark" ? "rgba(11, 18, 27, 0.92)" : "#ffffff",
        borderCollapse: "separate",
        "& .MuiTableHead-root": {
            background: theme.palette.mode === "dark" ? "rgba(18, 28, 42, 0.82)" : "rgba(239, 246, 255, 0.78)",
            position: "sticky",
            top: 0,
            zIndex: 4,
            backdropFilter: "blur(12px)",
        },
        "& .MuiTableHead-root .MuiTableRow-root": {
            background: theme.palette.mode === "dark" ? "rgba(18, 28, 42, 0.82)" : "rgba(239, 246, 255, 0.78)",
            position: "sticky",
            top: 0,
            zIndex: 4,
        },
        "& .MuiTableCell-root": {
            paddingLeft: "8px",
            paddingRight: "8px",
            fontSize: "inherit",
            borderBottomColor: collectionPalette(theme).rowBorderColor,
            background: "transparent",
            color: tabularPalette(theme).textColor,
        },
        "& .grid-cell-content": {
            display: "block",
            width: "100%",
            minWidth: 0,
            maxWidth: "100%",
            boxSizing: "border-box",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        "& .grid-cell-content > a": {
            display: "block",
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        "& .grid-header-content": {
            flex: "1 1 auto",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
        },
        "& .MuiTableHead-root .MuiTableCell-root": {
            background: theme.palette.mode === "dark" ? "rgba(18, 28, 42, 0.82)" : "rgba(239, 246, 255, 0.78)",
            color: theme.palette.mode === "dark" ? "rgba(241,245,249,0.96)" : "inherit",
            borderBottomColor: collectionPalette(theme).borderColor,
        },
        "& .MuiTableCell-stickyHeader": {
            position: "sticky",
            top: 0,
            zIndex: 3,
            background: theme.palette.mode === "dark" ? "rgba(18, 28, 42, 0.82)" : "rgba(239, 246, 255, 0.78)",
            color: theme.palette.mode === "dark" ? "rgba(241,245,249,0.96)" : "inherit",
            backdropFilter: "blur(12px)",
        },
        "& .MuiTableHead-root .MuiCheckbox-root": {
            color: theme.palette.mode === "dark" ? "rgba(226,232,240,0.84)" : undefined,
        },
        "& .MuiTableBody-root .MuiCheckbox-root": {
            color: theme.palette.mode === "dark" ? "rgba(203,213,225,0.82)" : undefined,
        },
        "& .MuiCheckbox-root.Mui-checked": {
            color: theme.palette.primary.main,
        },
        "& .MuiTableHead-root .MuiTableCell-paddingCheckbox": {
            background: theme.palette.mode === "dark" ? "rgba(18, 28, 42, 0.82)" : "rgba(239, 246, 255, 0.78)",
        },
        "& .MuiTableBody-root .MuiTableCell-paddingCheckbox": {
            background: "transparent",
        },
    },
    normalTable: {
        "& .MuiTableCell-root": {
            paddingTop: "2px",
            paddingBottom: "2px",
        },
    },
    comfortableTable: {
        "& .MuiTableBody-root .MuiTableRow-root": {
            height: "calc(2.7em + 5px)",
        },
    },
    gridRow: {
        backgroundColor: tabularPalette(theme).bodyBackground,
        "&:hover": {
            backgroundColor: `${collectionPalette(theme).rowHoverBackground} !important`,
        },
        "& td": {
            borderBottomColor: collectionPalette(theme).rowBorderColor,
        },
    },
    rowTooltip: {
        maxWidth: "calc(100vw - 32px)",
        maxHeight: "min(320px, calc(100vh - 48px))",
        padding: "10px 12px",
        boxSizing: "border-box",
        overflowX: "hidden",
        overflowY: "hidden",
        border: theme.palette.mode === "dark" ? "1px solid rgba(148,163,184,0.24)" : "1px solid rgba(15,23,42,0.14)",
        backgroundColor: theme.palette.mode === "dark" ? "rgba(15,23,42,0.98)" : "rgba(255,255,255,0.98)",
        color: theme.palette.mode === "dark" ? "#ffffff" : "#1e293b",
        boxShadow: theme.palette.mode === "dark" ? "0 12px 28px rgba(0,0,0,0.32)" : "0 12px 28px rgba(15,23,42,0.2)",
        "&::-webkit-scrollbar": {
            width: "6px",
        },
        "&::-webkit-scrollbar-thumb": {
            borderRadius: "999px",
            backgroundColor: theme.palette.mode === "dark" ? "rgba(148,163,184,0.42)" : "rgba(71,85,105,0.35)",
        },
    },
    rowTooltipArrow: {
        color: theme.palette.mode === "dark" ? "rgba(15,23,42,0.98)" : "rgba(255,255,255,0.98)",
    },
    rowTooltipEntry: {
        display: "grid",
        gridTemplateColumns: "minmax(110px, 38%) minmax(0, 1fr)",
        gap: "10px",
        alignItems: "start",
        padding: "3px 0",
        lineHeight: 1.35,
    },
    rowTooltipScrollable: {
        maxHeight: "calc(min(320px, calc(100vh - 48px)) - 70px)",
        overflowX: "hidden",
        overflowY: "auto",
        paddingRight: "4px",
        "&::-webkit-scrollbar": {
            width: "6px",
        },
        "&::-webkit-scrollbar-thumb": {
            borderRadius: "999px",
            backgroundColor: theme.palette.mode === "dark" ? "rgba(148,163,184,0.42)" : "rgba(71,85,105,0.35)",
        },
    },
    rowTooltipTitle: {
        marginBottom: "6px",
        color: theme.palette.mode === "dark" ? "#ffffff" : "#1e293b",
        fontSize: "0.84rem",
        fontWeight: 800,
    },
    rowTooltipLabel: {
        color: theme.palette.mode === "dark" ? "rgba(226,232,240,0.7)" : "rgba(51,65,85,0.68)",
        fontSize: "0.75rem",
        fontWeight: 700,
    },
    rowTooltipValue: {
        color: theme.palette.mode === "dark" ? "#ffffff" : "#1e293b",
        fontSize: "0.78rem",
        overflowWrap: "anywhere",
    },
    rowTooltipNavigation: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        marginTop: "8px",
        paddingTop: "8px",
        borderTop: theme.palette.mode === "dark" ? "1px solid rgba(148,163,184,0.2)" : "1px solid rgba(15,23,42,0.1)",
    },
    rowTooltipPosition: {
        minWidth: "76px",
        textAlign: "center",
        color: theme.palette.mode === "dark" ? "rgba(226,232,240,0.78)" : "rgba(51,65,85,0.72)",
        fontSize: "0.75rem",
        fontWeight: 700,
    },
    valuesTooltip: {
        width: "min(380px, calc(100vw - 32px))",
        maxWidth: "420px",
        padding: "8px",
        fontSize: "0.875rem",
        lineHeight: 1.45,
    },
    valuesTitle: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "8px 10px 12px",
        fontWeight: 600,
    },
    valuesCount: {
        padding: "0 7px",
        borderRadius: "999px",
        lineHeight: "18px",
        fontSize: "0.72rem",
        fontWeight: 700,
        color: theme.palette.mode === "dark" ? "rgba(226,232,240,0.8)" : "rgba(51,65,85,0.72)",
        background: theme.palette.mode === "dark" ? "rgba(148,163,184,0.18)" : "rgba(15,23,42,0.06)",
    },
    valuesList: {
        maxHeight: "320px",
        overflowY: "auto",
        overscrollBehavior: "contain",
    },
    valuesItem: {
        padding: "10px",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
        borderBottom: "1px solid rgba(128,128,128,0.2)",
    },
    valuesLink: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
        width: "100%",
        minHeight: "42px",
        padding: "10px",
        boxSizing: "border-box",
        borderRadius: "6px",
        textAlign: "left",
        whiteSpace: "normal",
        overflowWrap: "anywhere",
        fontSize: "0.875rem",
        color: theme.palette.text.primary,
        "&:hover, &:focus-visible": {
            backgroundColor: theme.palette.action.selected,
            color: theme.palette.primary.main,
            outline: "none",
        },
    },
    pill: {
        display: "block",
        width: "fit-content",
        lineHeight: 1.35,
        padding: "0px 10px",
        borderRadius: "6px",
    },
    link : {
        color: linkPalette(theme).color,
        textDecoration: 'none',
        whiteSpace: "nowrap",
        '&:hover' : { textDecoration: 'none', opacity: 0.88, color: linkPalette(theme).hoverColor },
    },
    columnSelector : {
        width: '275px',
        marginLeft: '5px',
    },
    columnsAction : {
        color: linkPalette(theme).color,
        marginRight: '15px',
        fontSize: '9pt',
        cursor: 'pointer',
        display: 'inline-block',
        textDecoration: 'none',
        fontWeight: 500,
        '&:hover': {
            color: linkPalette(theme).hoverColor,
        },
    },
    toolbarAction : {
        marginRight: "10px",
        cursor: "pointer",
        display: "inline-block",
        color: linkPalette(theme).color,
        textDecoration: "none",
        fontWeight: 500,
        '&:hover': {
            color: linkPalette(theme).hoverColor,
        },
    },
    toolbarActionDisabled : {
        cursor: "default",
        color: theme.palette.grey.primary
    },
    resizeHandle: {
        position: "absolute",
        top: 0,
        right: 0,
        width: "8px",
        height: "100%",
        cursor: "col-resize",
        zIndex: 2,
        userSelect: "none",
        touchAction: "none",
        "&::after": {
            content: "\"\"",
            position: "absolute",
            top: "20%",
            bottom: "20%",
            left: "3px",
            width: "2px",
            borderRadius: "999px",
            background: theme.palette.mode === "dark" ? "rgba(148,163,184,0.28)" : "rgba(15,23,42,0.12)",
            transition: "background-color 120ms ease",
        },
        "&:hover::after": {
            background: theme.palette.primary.main,
        }
    },
});

// Shows the full text after a short hover, only when the cell cuts it with an ellipsis.
const OverflowTooltip = ({ title, children }) => {
    const [overflowing, setOverflowing] = React.useState(false);
    const checkOverflow = (event) => {
        const element = event.currentTarget;
        setOverflowing(element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight);
        if (children.props.onMouseEnter != null) children.props.onMouseEnter(event);
    };
    return (
        <Tooltip title={overflowing ? title : ""} placement="bottom-start" enterDelay={500} enterNextDelay={500}>
            {React.cloneElement(children, { onMouseEnter: checkOverflow })}
        </Tooltip>
    );
};

class Grid extends AbstractGrid {

    constructor(props) {
        super(props);
        this.notifier = new GridNotifier(this);
        this.requester = new GridRequester(this);
        this.lastRow = 0;
        this.grid = null;
        this.gridCanvasRef = React.createRef();
        this.numericColumnCache = {};
        this.numericColumnCacheRows = null;
        this.numericColumnCacheRowsLength = null;
        this.pendingRows = [];
        this.handleWindowResize = this.resize.bind(this);
        this.gridViewportContainerRef = React.createRef();
        this.activeColumnResizeHandle = null;
        this.rowTooltipTimer = null;
        this.rowTooltipCloseTimer = null;
        this.measures = null;
        this.layoutWidths = {};
        this.frozenWidths = null;
        this.fillerWidth = 0;
        this.state = {
            ...this.state,
            key: 0,
            name: this.props.id,
            contentCleared: false,
            columns: [],
            modes: [],
            selectedIndexes: [],
            rows: [],
            sortColumn: null,
            sortDirection: null,
            groupBy: null,
            groupByOptions: [],
            groupByOption: null,
            groupByMode: null,
            openColumnsDialog: false,
            columnsOrdering: [],
            visibleColumns: [],
            minColumnSize: 60,
            columnWidths: {},
            relativeColumnOverrides: {},
            viewportWidth: 0,
            viewportHeight: 0,
            tooltipRowIndex: null,
            tooltipAnchorRowIndex: null,
            openValuesKey: null,
            showTooltipForRows: this.props.showTooltipForRows
        };
    };

    componentDidMount() {
        this.paginationUnmounted = false;
        super.componentDidMount();
        window.addEventListener('resize', this.handleWindowResize);
        this.observeViewportContainer();
    };

    componentDidUpdate() {
        if (this.measures != null && !this.measures.fontsFromTable && this.gridFonts().fromTable) this.forceUpdate();
        window.clearTimeout(this.restoreScrollTimer);
        this.restoreScrollTimer = window.setTimeout(() => this.restoreHorizontalScroll(), 10);
        if (!this.state.loading) this.scheduleNextPageCheck(1000);
    };

    componentWillUnmount() {
        this.paginationUnmounted = true;
        window.clearTimeout(this.nextPageCheckTimer);
        window.clearTimeout(this.nextPageRequestTimer);
        window.clearTimeout(this.restoreScrollTimer);
        if (this.rowTooltipTimer != null) {
            window.clearTimeout(this.rowTooltipTimer);
            this.rowTooltipTimer = null;
        }
        if (this.rowTooltipCloseTimer != null) window.clearTimeout(this.rowTooltipCloseTimer);
        window.removeEventListener('resize', this.handleWindowResize);
        window.removeEventListener('pointermove', this.handleColumnResizeMove);
        window.removeEventListener('pointerup', this.handleColumnResizeEnd);
        window.removeEventListener('pointercancel', this.handleColumnResizeEnd);
        window.removeEventListener('blur', this.handleColumnResizeEnd);
        if (this.viewportResizeObserver != null) this.viewportResizeObserver.disconnect();
        super.componentWillUnmount();
    };

    render() {
        const theme = Theme.get();
        if (!this.state.visible) return (<React.Fragment/>);
        const componentStyle = this.style() != null ? this.style() : {};
        const rootStyle = {
            position:'relative',
            display:'flex',
            flexDirection:'column',
            flex:'1 1 0',
            alignSelf:'stretch',
            boxSizing:'border-box',
            minHeight:0,
            minWidth:0,
            maxWidth:'100%',
            overflow:'hidden',
            width: componentStyle.width != null ? componentStyle.width : '100%',
            height: componentStyle.height != null ? componentStyle.height : '100%',
            ...componentStyle,
            ...(this.props.style != null ? this.props.style : {})
        };
        const isDark = theme != null && theme.palette != null && theme.palette.mode === "dark";
        return (
            <div className={isDark ? "alexandria-grid dark self-stretch" : "alexandria-grid self-stretch"} style={rootStyle}>
                {this.state.loading && this.renderLoading()}
                {this.renderGrid()}
                {this.renderCookieConsent()}
            </div>
        );
    };

    renderLoading = () => {
        if (this.state.rows.length > 0) this.saveHorizontalScroll(this.horizontalScroll);
        const theme = Theme.get();
        return (<div style={{position:'absolute',height:'100%',width:'100%',zIndex:'1'}} className="layout vertical flex center-center"><RiseLoader color={theme.palette.secondary.main} loading={true}/></div>);
    };

    scrollToRow(idx) {
        const gridCanvas = this.gridCanvasRef.current;
        const rowHeight = this.rowHeight();
        var top = rowHeight * idx;
        if (gridCanvas != null) gridCanvas.scrollTop = top;
    };

    saveHorizontalScroll = (defaultValue) => {
        var gridCanvas = this.gridCanvasRef.current;
        this.horizontalScroll = gridCanvas != null ? gridCanvas.scrollLeft : (defaultValue != null ? defaultValue : 0);
    };

    restoreHorizontalScroll() {
        if (this.horizontalScroll == null) return;
        var gridCanvas = this.gridCanvasRef.current;
        if (gridCanvas != null) gridCanvas.scrollLeft = this.horizontalScroll;
    };

    renderGrid = () => {
        const showCheckbox = this.props.selection != null && this.allowMultiSelection();
        const { classes } = this.props;
        const comfortable = this.props.density === "Comfortable";
        const selectorColumnsDisabled = this.selectorColumns().length <= 0;
        const columns = this.columns();
        const hasFullRelativeWidth = this.hasFullRelativeWidth(columns);
        const theme = Theme.get();
        const isDark = theme != null && theme.palette != null && theme.palette.mode === "dark";
        const palette = tabularPalette(theme);
        return (
            <div key={this.state.key} className="layout vertical flex self-stretch" style={{height:'100%',width:'100%',flex:'1 1 0',alignSelf:'stretch',boxSizing:'border-box',minHeight:0,minWidth:0,maxWidth:'100%',overflow:'hidden'}}>
                {this.props.showToolbar &&
                    <div style={{flex:'0 0 auto', width:'100%', marginTop:'4px', marginBottom:'8px'}}>
                        <div className="layout horizontal flex center">
                            {this.selectorColumns().length > 1 && <div><a className={classes.columnsAction} onClick={this.handleOpenColumnsDialog.bind(this)} disabled={selectorColumnsDisabled}>{this.translate("Show columns...")}</a></div>}
                            {this.renderGroupBySelector()}
                            {this.renderGroupByModes()}
                            {this.renderGroupByOptions()}
                            {this.renderColumnsDialog()}
                        </div>
                    </div>
                }
                <div ref={this.gridViewportContainerRef} style={{flex:'1 1 0',minHeight:0,minWidth:0,width:'100%',maxWidth:'100%',boxSizing:'border-box',position:'relative',overflow:'hidden'}}>
                    <div
                        className={classes.gridSurface}
                        ref={this.gridCanvasRef}
                        onScroll={this.handleScroll.bind(this)}
                        style={{
                            overflowX: hasFullRelativeWidth ? 'hidden' : 'auto',
                            overflowY:'auto',
                            overscrollBehavior:'contain',
                            width:'100%',
                            height:'100%',
                            minWidth:0,
                            minHeight:0,
                            maxWidth:'100%',
                            maxHeight:'100%'
                        }}
                    >
                        {this.state.contentCleared || this.state.rows.length === 0 ? this.emptyRowsView() :
                            <div style={this.gridContentStyle(columns)}>
                                <Table size="small" stickyHeader className={classNames(classes.gridTable, classes.normalTable, {[classes.comfortableTable]: comfortable})} style={{...this.tableStyle(columns, showCheckbox), tableLayout:'fixed', background:isDark ? palette.viewportBackground : undefined}}>
                                    <TableHead>
                                        <TableRow style={isDark ? { background: palette.headerBackground } : undefined}>
                                            {showCheckbox &&
                                                <TableCell padding="checkbox" style={{
                                                    width: 48,
                                                    minWidth: 48,
                                                    maxWidth: 48,
                                                    boxSizing: "border-box",
                                                    ...(isDark ? { background: palette.headerBackground, color: "rgba(241,245,249,0.96)" } : {})
                                                }}>
                                                    <Checkbox
                                                        checked={this.isAllRowsSelected()}
                                                        indeterminate={!this.isAllRowsSelected() && this.state.selectedIndexes.length > 0}
                                                        onChange={this.handleToggleAllRows.bind(this)}
                                                        sx={isDark ? {
                                                            color: "rgba(226,232,240,0.84)",
                                                            backgroundColor: "transparent",
                                                            "&.Mui-checked": { color: theme.palette.primary.main },
                                                            "&.MuiCheckbox-indeterminate": { color: theme.palette.primary.main }
                                                        } : undefined}
                                                    />
                                                </TableCell>
                                            }
                                            {columns.map((column, idx) => this.renderHeaderCell(column, idx))}
                                            {this.renderFillerCell("header", isDark ? palette.headerBackground : undefined)}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {this.state.rows.map((row, rowIndex) => this.renderGridRow(columns, row, rowIndex, showCheckbox))}
                                    </TableBody>
                                </Table>
                            </div>
                        }
                    </div>
                </div>
            </div>
        );
    };

    observeViewportContainer = () => {
        const container = this.gridViewportContainerRef.current;
        if (container == null) return;
        if (this.viewportResizeObserver == null && typeof ResizeObserver !== "undefined") {
            this.viewportResizeObserver = new ResizeObserver(() => this.updateViewportSize());
            this.viewportResizeObserver.observe(container);
        }
        this.updateViewportSize();
    };

    updateViewportSize = () => {
        const container = this.gridViewportContainerRef.current;
        if (container == null) return;
        const viewportWidth = container.clientWidth;
        const viewportHeight = container.clientHeight;
        if (viewportWidth === this.state.viewportWidth && viewportHeight === this.state.viewportHeight) return;
        this.setState({ viewportWidth, viewportHeight });
    };

    renderHeaderCell = (column, idx) => {
        const { classes } = this.props;
        const active = this.state.sortColumn === column.key;
        const isIconColumn = this.isIconColumn(column);
        const direction = this.state.sortDirection;
        const theme = Theme.get();
        const isDark = theme != null && theme.palette != null && theme.palette.mode === "dark";
        const palette = tabularPalette(theme);
        const numericColumnInfo = this._getNumericColumnInfo(column.key);
        const rightAligned = this._isRightAlignedColumn(column, numericColumnInfo) || column.type === "Integer";
        return (
            <TableCell
                key={column.key}
                className={isIconColumn ? "column-type-" + column.type : undefined}
                onClick={column.sortable ? this.handleHeaderSortClick.bind(this, column) : undefined}
                style={{
                    cursor: column.sortable ? 'pointer' : 'default',
                    minWidth: column.relativeWidth != null ? 0 : column.cssWidth,
                    width: column.cssWidth,
                    boxSizing: column.relativeWidth != null ? "border-box" : undefined,
                    whiteSpace: 'nowrap',
                    textAlign: rightAligned ? 'right' : undefined,
                    position: 'relative',
                    ...(isDark ? { background: palette.headerBackground, color: "rgba(241,245,249,0.96)" } : {})
                }}
            >
                <div className={classNames("layout horizontal center", rightAligned ? "end-justified" : undefined)} style={{width: "100%", minWidth: 0}}>
                    <div className="grid-header-content" style={{textAlign: rightAligned ? "right" : undefined}}>{column.headerRenderer != null ? column.headerRenderer : column.name}</div>
                    {active && direction === 'ASC' && <ArrowUpward fontSize="inherit" style={{marginLeft:'4px'}}/>}
                    {active && direction === 'DESC' && <ArrowDownward fontSize="inherit" style={{marginLeft:'4px'}}/>}
                </div>
                {!isIconColumn &&
                    <div
                        className={classes.resizeHandle}
                        onPointerDown={this.handleColumnResizeStart.bind(this, column)}
                        onPointerMove={this.handleColumnResizeMove}
                        onPointerUp={this.handleColumnResizeEnd}
                        onPointerCancel={this.handleColumnResizeEnd}
                        onDoubleClick={this.handleColumnResizeReset.bind(this, column)}
                        onClick={(event) => event.stopPropagation()}
                    />
                }
            </TableCell>
        );
    };

    renderGridRow = (columns, row, rowIndex, showCheckbox) => {
        const { classes } = this.props;
        const theme = Theme.get();
        const isDark = theme != null && theme.palette != null && theme.palette.mode === "dark";
        const showTooltipForRows = this.showTooltipForRows();
        const tooltipColumns = this.rowTooltipColumns(columns);
        const tooltipOpen = this.state.tooltipAnchorRowIndex === rowIndex;
        const gridRow = (
            <TableRow key={rowIndex}
                hover
                className={classes.gridRow}
                onMouseEnter={showTooltipForRows ? this.showRowTooltip.bind(this, rowIndex) : undefined}
                onMouseOver={showTooltipForRows ? this.showRowTooltip.bind(this, rowIndex) : undefined}
                onMouseLeave={showTooltipForRows ? this.hideRowTooltip.bind(this, rowIndex) : undefined}
            >
                {showCheckbox &&
                    <TableCell padding="checkbox" style={{
                        width: 48,
                        minWidth: 48,
                        maxWidth: 48,
                        boxSizing: "border-box",
                        background: "transparent",
                    }}>
                        <Checkbox
                            checked={this.state.selectedIndexes.indexOf(rowIndex) !== -1}
                            onChange={this.handleToggleRowSelection.bind(this, rowIndex)}
                            sx={isDark ? {
                                color: "rgba(203,213,225,0.82)",
                                backgroundColor: "transparent",
                                "&.Mui-checked": { color: theme.palette.primary.main }
                            } : undefined}
                        />
                    </TableCell>
                }
                {columns.map((column) => this.renderGridBodyCell(column, row, rowIndex))}
                {this.renderFillerCell(rowIndex)}
            </TableRow>
        );
        if (!showTooltipForRows) return gridRow;
        return (
            <Tooltip
                key={rowIndex}
                title={this.renderRowTooltip(tooltipColumns, row, rowIndex)}
                placement="bottom-start"
                arrow
                enterDelay={0}
                leaveDelay={0}
                open={tooltipOpen}
                classes={{ tooltip: classes.rowTooltip, arrow: classes.rowTooltipArrow }}
                slotProps={{ tooltip: { style: this.rowTooltipStyle(), onMouseEnter: this.keepRowTooltipOpen, onMouseLeave: this.hideRowTooltip.bind(this, rowIndex) } }}
            >
                {gridRow}
            </Tooltip>
        );
    };

    renderGridBodyCell = (column, row, rowIndex) => {
        const isIconColumn = this.isIconColumn(column);
        const value = row[column.key];
        return (
            <TableCell
                key={`${rowIndex}-${column.key}`}
                className={isIconColumn ? "column-type-" + column.type : undefined}
                onClick={this.handleRowClick.bind(this, rowIndex, row, column)}
                style={{
                    minWidth: column.relativeWidth != null ? 0 : column.cssWidth,
                    width: column.cssWidth,
                    boxSizing: column.relativeWidth != null ? "border-box" : undefined,
                    overflow: "hidden",
                    backgroundColor: "transparent"
                }}
            >
                {isIconColumn ? column.formatter({ row, value }) :
                    <div className="grid-cell-content">{column.formatter({ row, value })}</div>}
            </TableCell>
        );
    };

    renderFillerCell = (key, background) => {
        if (this.fillerWidth <= 0) return null;
        return (<TableCell key={"filler-" + key} style={{ width: this.fillerWidth, minWidth: this.fillerWidth, padding: 0, background }}/>);
    };

    showRowTooltip = (rowIndex) => {
        this.keepRowTooltipOpen();
        if (this.state.tooltipRowIndex === rowIndex && this.state.tooltipAnchorRowIndex === rowIndex) return;
        if (this.rowTooltipTimer != null) {
            window.clearTimeout(this.rowTooltipTimer);
            this.rowTooltipTimer = null;
        }
        this.rowTooltipTimer = window.setTimeout(() => {
            this.rowTooltipTimer = null;
            this.setState({tooltipRowIndex: rowIndex, tooltipAnchorRowIndex: rowIndex});
        }, 350);
    };

    hideRowTooltip = (rowIndex) => {
        if (this.rowTooltipTimer != null) {
            window.clearTimeout(this.rowTooltipTimer);
            this.rowTooltipTimer = null;
        }
        const anchorIndex = this.state.tooltipAnchorRowIndex;
        if (anchorIndex == null) return;
        if (this.rowTooltipCloseTimer != null) window.clearTimeout(this.rowTooltipCloseTimer);
        this.rowTooltipCloseTimer = window.setTimeout(() => {
            this.rowTooltipCloseTimer = null;
            this.closeRowTooltip(anchorIndex);
        }, 150);
    };

    keepRowTooltipOpen = () => {
        if (this.rowTooltipCloseTimer != null) {
            window.clearTimeout(this.rowTooltipCloseTimer);
            this.rowTooltipCloseTimer = null;
        }
    };

    closeRowTooltip = (rowIndex) => {
        if (rowIndex != null && this.state.tooltipAnchorRowIndex !== rowIndex) return;
        if (this.rowTooltipTimer != null) {
            window.clearTimeout(this.rowTooltipTimer);
            this.rowTooltipTimer = null;
        }
        if (this.state.tooltipRowIndex != null) this.setState({tooltipRowIndex: null, tooltipAnchorRowIndex: null});
    };

    moveRowTooltip = (direction) => {
        const currentIndex = this.state.tooltipRowIndex;
        const nextIndex = currentIndex != null ? currentIndex + direction : null;
        if (nextIndex == null || nextIndex < 0 || nextIndex >= this.state.rows.length) return;
        this.keepRowTooltipOpen();
        this.setState({tooltipRowIndex: nextIndex});
    };

    handleRowTooltipControlMouseDown = (event) => {
        event.preventDefault();
        event.stopPropagation();
        this.keepRowTooltipOpen();
    };

    showTooltipForRows = () => {
        return this.state.showTooltipForRows === true || this.state.showTooltipForRows === "true";
    };

    rowTooltipStyle = () => {
        const width = this.gridViewportContainerRef.current != null ? this.gridViewportContainerRef.current.clientWidth : 0;
        return {
            width: width > 0 ? `min(${width}px, calc(100vw - 32px))` : "min(720px, calc(100vw - 32px))",
            maxWidth: "calc(100vw - 32px)",
        };
    };

    rowTooltipColumns = (columns) => {
        return columns
            .filter((column) => !this.isIconColumn(column))
            .map((column) => ({key: column.key, label: column.name, column}));
    };

    rowTooltipValues = (columns, row) => {
        return columns
            .map(({key, label, column}) => {
                const cellValues = this.cellValues(row, key);
                const value = cellValues != null ? cellValues.map(item => item.label).join(", ") : this.rowValue(row[key]);
                const numericColumnInfo = this._getNumericColumnInfo(key);
                const formattedValue = this._formatNumericValue(value, column, numericColumnInfo);
                return {label, value: formattedValue != null ? formattedValue : ""};
            });
    };

    renderRowTooltip = (columns, row, rowIndex) => {
        const { classes } = this.props;
        const rowCount = this.state.rows.length;
        const tooltipRowIndex = this.state.tooltipRowIndex != null ? this.state.tooltipRowIndex : rowIndex;
        const tooltipRow = this.state.rows[tooltipRowIndex] != null ? this.state.rows[tooltipRowIndex] : row;
        return (
            <div>
                <div className={classes.rowTooltipScrollable}>
                    <div className={classes.rowTooltipTitle}>{`${this.translate("Row")} ${tooltipRowIndex + 1}`}</div>
                    {this.rowTooltipValues(columns, tooltipRow).map((entry) =>
                        <div className={classes.rowTooltipEntry} key={entry.label}>
                            <span className={classes.rowTooltipLabel}>{entry.label}</span>
                            <span className={classes.rowTooltipValue}>{entry.value}</span>
                        </div>
                    )}
                </div>
                <div className={classes.rowTooltipNavigation} onMouseEnter={this.keepRowTooltipOpen} onMouseDown={this.handleRowTooltipControlMouseDown}>
                    <IconButton
                        size="small"
                        aria-label={this.translate("Previous row")}
                        disabled={tooltipRowIndex <= 0}
                        onClick={() => this.moveRowTooltip(-1)}
                    >
                        <NavigateBefore fontSize="small" />
                    </IconButton>
                    <span className={classes.rowTooltipPosition}>{`${tooltipRowIndex + 1} / ${rowCount}`}</span>
                    <IconButton
                        size="small"
                        aria-label={this.translate("Next row")}
                        disabled={tooltipRowIndex >= rowCount - 1}
                        onClick={() => this.moveRowTooltip(1)}
                    >
                        <NavigateNext fontSize="small" />
                    </IconButton>
                </div>
            </div>
        );
    };

    sortColumns = (sortColumn, sortDirection) => {
        const sort = {column: sortColumn, mode: sortDirection};
        this.saveHorizontalScroll();
        this.setState({ sortColumn : sortColumn, sortDirection: sortDirection });
        this.saveState("sort", sort);
        this.requester.sort(sort);
    };

    refreshAllowMultiSelection = (value) => {
        const index = this.lastRow > 0 ? this.lastRow - 1 : 0;
        this.setState({ multiSelection: value });
        window.dispatchEvent(new Event('resize'));
        this.scrollToRow(index);
    };

    emptyRowsView = () => {
        if (this.state.loading) return (<React.Fragment/>);
        return (<div className="layout vertical flex center-center" style={{marginTop:'20px',fontSize:'12pt'}}>{this.translate(this.props.noItemsMessage)}</div>);
    };

    renderGroupBySelector = () => {
        if (this.state.modes.length == 0) return (<React.Fragment/>);
        const { classes } = this.props;
        const styles = { ...selectorComboBoxStyles(Theme.get()), ...SelectorComboBoxTextViewStyles, ...GridSelectorStyles };
        return (
            <Select className={classes.columnSelector} isClearable={true}
                    placeholder={this.translate("Group by")} options={this.selectorColumns().filter(c => !c.multiple && c.label != "" && c.type != "Icon" && c.type != "MaterialIcon")}
                    value={this.state.groupBy} onChange={this.handleSelectGroupBy.bind(this)} styles={styles}/>
        );
    };

    renderGroupByModes = () => {
        if (this.state.groupBy == null || this.state.groupByOptions.length == 0 || this.state.modes.length == 0) return (<React.Fragment/>);
        const acceptedType = this.selectorColumns()[this.findColumn(this.state.groupBy.name)].type;
        const modes = this.state.modes.filter(m => m.acceptedTypes.indexOf(acceptedType) != -1).map((mode, idx) => { return { value: mode.name, label: mode.name, index: idx }});
        const styles = { ...selectorComboBoxStyles(Theme.get()), ...SelectorComboBoxTextViewStyles, ...GridSelectorStyles };
        const { classes } = this.props;
        return (
            <Select className={classes.columnSelector} isClearable={false}
                    placeholder={this.translate("Group by criteria")} options={modes}
                    value={this.state.groupByMode} onChange={this.handleSelectGroupByMode.bind(this)}
                    styles={styles}/>
        );
    };

    renderGroupByOptions = () => {
        if (this.state.groupByMode == null) return (<React.Fragment/>);
        const options = this.state.groupByOptions.map((option, idx) => { return { value: option, label: option, index: idx }});
        const styles = { ...selectorComboBoxStyles(Theme.get()), ...SelectorComboBoxTextViewStyles, ...GridSelectorStyles };
        const { classes } = this.props;
        return (
            <div>
                {options.length == 0 && <div style={{marginLeft:'10px'}}>{this.translate("No groups available")}</div>}
                {options.length > 0 &&
                    <Select className={classes.columnSelector} isClearable={true}
                            placeholder={this.translate("Group")} options={options}
                            value={this.state.groupByOption} onChange={this.handleSelectGroupByOption.bind(this)}
                            styles={styles}/>
                }
            </div>
        );
    };

    renderColumnsDialog = () => {
        const { classes } = this.props;
        const allSelected = this.isAllColumnsSelected();
        const noneSelected = this.isAllColumnsUnselected();
        const noConfiguration = this.state.visibleColumns.length === 0 && this.state.columnsOrdering.length === 0;
        return (
            <Dialog open={this.state.openColumnsDialog} onClose={this.handleCloseColumnsDialog.bind(this)}>
                <DialogTitle id="alert-dialog-title">{this.translate("Show columns")}</DialogTitle>
                <DialogContent style={{minWidth:"450px"}}>
                    <div className="layout horizontal">
                        <div className="layout horizontal flex">
                            <a className={classNames(classes.toolbarAction, allSelected ? classes.toolbarActionDisabled : "")} onClick={this.handleSelectAllColumns.bind(this)} disabled={allSelected}>{this.translate("All")}</a>
                            <a className={classNames(classes.toolbarAction, noneSelected ? classes.toolbarActionDisabled : "")} onClick={this.handleUnselectAllColumns.bind(this)} disabled={noneSelected}>{this.translate("None")}</a>
                            <a className={classes.toolbarAction} onClick={this.handleInvertColumnsSelection.bind(this)} disabled={false}>{this.translate("Invert")}</a>
                        </div>
                        <div className="layout horizontal end-justified">
                            <a className={classNames(classes.toolbarAction, noConfiguration ? classes.toolbarActionDisabled : "")} onClick={this.handleResetColumns.bind(this)} disabled={allSelected}>{this.translate("Reset")}</a>
                        </div>
                    </div>
                    <div style={{overflow:'auto',height:'350px'}}>
                        <DialogContentText id="alert-dialog-description">{this.renderColumnsCheckboxes()}</DialogContentText>
                    </div>
                </DialogContent>
                <DialogActions>
                    <Button sx={dialogActionButtonStyles} onClick={this.handleCloseColumnsDialog.bind(this)} color="primary" autoFocus>{this.translate("Close")}</Button>
                </DialogActions>
            </Dialog>
        );
    };

    isAllColumnsSelected = () => {
        const columns = this.selectorColumns();
        for (var i=0; i<columns.length; i++) {
            if (!this.state.visibleColumns[columns[i].index]) return false;
        }
        return true;
    };

    isAllColumnsUnselected = () => {
        const columns = this.selectorColumns();
        for (var i=0; i<columns.length; i++) {
            if (this.state.visibleColumns[columns[i].index]) return false;
        }
        return true;
    };

    renderColumnsCheckboxes = () => {
        const result = [];
        const columns = this.selectorColumns();
        for (let i=0; i<columns.length; i++) {
            if (columns[i].label === "") continue;
            result.push(this.renderColumnCheckbox(columns[i]));
        }
        return result;
    };

    renderColumnCheckbox = (column) => {
        return (
            <div className="layout horizontal center" onMouseOver={this.handleShowColumnToolbar.bind(this, column)} onMouseLeave={this.handleHideColumnToolbar.bind(this, column)}>
                <div className="layout horizontal flex">
                    <FormControlLabel control={<Checkbox checked={this.isColumnVisible(column.originalIndex)} onChange={this.handleToggleColumn.bind(this, column.originalIndex)} color="primary" name={column.index}/>} label={this.translate(column.label)}/>
                </div>
                <div className="layout horizontal center end-justified" id={this.props.id + column.index + "_toolbar"} style={{display:'none',marginRight:'10px'}}>
                    <IconButton onClick={this.handleMoveUpColumn.bind(this, column)} size="small"><ArrowUpward/></IconButton>
                    <IconButton onClick={this.handleMoveDownColumn.bind(this, column)} size="small"><ArrowDownward/></IconButton>
                </div>
            </div>
        );
    };

    handleShowColumnToolbar = (column) => {
        const element = document.getElementById(this.props.id + column.index + "_toolbar");
        if (element == null) return;
        element.style.display = "block";
    };

    handleHideColumnToolbar = (column) => {
        const element = document.getElementById(this.props.id + column.index + "_toolbar");
        if (element == null) return;
        element.style.display = "none";
    };

    handleMoveUpColumn = (column) => {
        const current = this.state.columnsOrdering.length !== 0 ? this.state.columnsOrdering : this.state.columns;
        const newOrdering = current.map((c, idx) => {
            const index = c.index != null ? c.index : idx;
            if (index === column.index) return {name: c.name, index: index - 1};
            if (index === column.index - 1) return {name: c.name, index: index + 1};
            return {name: c.name, index: index};
        });
        this.saveState("columnsOrdering", newOrdering);
        this.requester.updateColumnsOrdering(newOrdering);
    };

    handleMoveDownColumn = (column) => {
        const current = this.state.columnsOrdering.length !== 0 ? this.state.columnsOrdering : this.state.columns;
        const newOrdering = current.map((c, idx) => {
            const index = c.index != null ? c.index : idx;
            if (index === column.index) return {name: c.name, index: index + 1};
            if (index === column.index + 1) return {name: c.name, index: index - 1};
            return {name: c.name, index: index};
        });
        this.saveState("columnsOrdering", newOrdering);
        this.requester.updateColumnsOrdering(newOrdering);
    };

    isColumnVisible = (index) => {
        return this.state.visibleColumns[index] == null || this.state.visibleColumns[index] === true;
    };

    handleResetColumns = () => {
        this.saveState("visibleColumns", []);
        this.saveState("columnsOrdering", []);
        this.requester.updateVisibleColumns([]);
        this.requester.updateColumnsOrdering([]);
    };

    handleSelectAllColumns = () => {
        const columns = this.selectorColumns();
        const visibleColumns = this.state.visibleColumns;
        for (var i=0; i<columns.length; i++) visibleColumns[columns[i].index] = true;
        this.saveState("visibleColumns", this._visibleColumns(visibleColumns));
        this.requester.updateVisibleColumns(this._visibleColumns(visibleColumns));
    };

    handleUnselectAllColumns = () => {
        const columns = this.selectorColumns();
        const visibleColumns = this.state.visibleColumns;
        for (var i=0; i<columns.length; i++) visibleColumns[columns[i].index] = false;
        this.saveState("visibleColumns", this._visibleColumns(visibleColumns));
        this.requester.updateVisibleColumns(this._visibleColumns(visibleColumns));
    };

    handleInvertColumnsSelection = () => {
        const columns = this.selectorColumns();
        const visibleColumns = this.state.visibleColumns;
        for (var i=0; i<columns.length; i++) visibleColumns[columns[i].index] = !visibleColumns[columns[i].index];
        this.saveState("visibleColumns", this._visibleColumns(visibleColumns));
        this.requester.updateVisibleColumns(this._visibleColumns(visibleColumns));
    };

    handleToggleColumn = (index) => {
        if (this.state.visibleColumns[index] == null) this.state.visibleColumns[index] = true;
        this.state.visibleColumns[index] = !this.state.visibleColumns[index];
        const visibleColumns = this._visibleColumns(this.state.visibleColumns);
        this.saveState("visibleColumns", visibleColumns);
        this.requester.updateVisibleColumns(visibleColumns);
    };

    handleSelectGroupBy = (groupBy) => {
        const acceptedType = groupBy != null ? this.selectorColumns()[this.findColumn(groupBy.value)].type : null;
        const modes = this.state.modes.filter(m => m.acceptedTypes.indexOf(acceptedType) != -1).map((mode, idx) => { return { value: mode.name, label: mode.name, index: idx }});
        const modeNames = [];
        modes.forEach((mode, idx) => modeNames[mode.value] = mode.value);
        const mode = this.state.groupByMode != null && modeNames[this.state.groupByMode.name] != null ? this.state.groupByMode : null;
        this.saveState("groupBy", null);
        this.setState({ groupBy : groupBy != null ? { name: groupBy.value, label: groupBy.label } : null, groupByMode: mode, groupByOption: null });
        this.requester.updateGroupByOptions({ column: groupBy != null ? groupBy.value : null, mode: mode != null ? mode.name : null });
    };

    handleSelectGroupByMode = (mode) => {
        this.setState({groupByMode: mode != null ? { name: mode.value, label: mode.label } : null, groupByOption: null});
        let modeName = mode != null ? mode.value : null;
        this.saveState("groupBy", { column: this.state.groupBy.name, mode: modeName, group: null, groupIndex: null });
        this.requester.updateGroupByOptions({ column: this.state.groupBy != null ? this.state.groupBy.name : null, mode: modeName });
    };

    handleSelectGroupByOption = (option) => {
        this.setState({groupByOption: option != null ? { name: option.value, label: option.label, index: option.index } : null});
        let group = option != null ? option.value : null;
        let groupIndex = option != null ? option.index : null;
        let mode = this.state.groupByMode != null ? this.state.groupByMode.name : null;
        const groupBy = { column: this.state.groupBy.name, group: group, groupIndex: groupIndex, mode: mode };
        this.saveState("groupBy", groupBy);
        this.requester.groupBy(groupBy);
    };

    columnsWidths = () => {
        const columns = this.state.columns.filter((column, idx) => this.isColumnVisible(idx));
        const viewportWidth = this.columnsViewportWidth();
        if (this.frozenViewportWidth !== viewportWidth || this.frozenColumns !== this.state.columns) this.frozenWidths = null;
        const options = { ...GRID_LAYOUT_OPTIONS, minColumnWidth: this.state.minColumnSize };
        const userWidths = { ...this.frozenWidths, ...this.state.columnWidths };
        const layout = layoutColumns(columns, this.columnMeasures(columns, options), viewportWidth, userWidths, options);
        const hasRelativeColumns = columns.some(column => this.relativeColumnWidth(column) != null);
        this.layoutWidths = layout.widths;
        this.fillerWidth = hasRelativeColumns ? 0 : Math.floor(layout.fillerWidth);
        return layout.widths;
    };

    columnsViewportWidth = () => {
        const gridCanvas = this.gridCanvasRef.current;
        const viewportWidth = gridCanvas != null && gridCanvas.clientWidth > 0 ? gridCanvas.clientWidth : this.state.viewportWidth;
        const checkboxWidth = this.props.selection != null && this.allowMultiSelection() ? 48 : 0;
        return Math.max(0, viewportWidth - checkboxWidth);
    };

    columnMeasures = (columns, options) => {
        const key = columns.map(column => column.name).join("|");
        const measures = this.measures;
        if (measures != null && measures.fontsFromTable && measures.key === key && measures.rows === this.state.rows && measures.columns === this.state.columns) return measures;
        const fonts = this.gridFonts();
        const labelledColumns = columns.map(column => ({ ...column, label: this.translate(column.label || "") }));
        const rows = this.state.rows.map(row => Object.fromEntries(columns.map(column => [column.name, this.measurableCell(column, row)])));
        this.measures = { key, rows: this.state.rows, columns: this.state.columns, fontsFromTable: fonts.fromTable, ...measureColumns(labelledColumns, rows, this.textMeasure(fonts), options) };
        return this.measures;
    };

    measurableCell = (column, row) => {
        const value = row[column.name];
        const cellValues = this.cellValues(row, column.name);
        const background = this.hasCellBackground(column, value) ? 20 : 0;
        if (cellValues == null) return { text: this.rowValue(value), padding: background };
        // Sized by the collapsed summary ("2 tipos ⌄"), not by the values shown when it opens.
        const chevron = cellValues.length > 0 ? GRID_LAYOUT_OPTIONS.valuesChevronWidth : 0;
        return { text: this.valuesSummary(column, cellValues.length), padding: background + chevron };
    };

    textMeasure = (fonts) => {
        if (this.measureContext == null) this.measureContext = document.createElement("canvas").getContext("2d");
        const context = this.measureContext;
        return (text, kind) => {
            if (context == null) return this.getWidth(text, kind === "header" ? 10 : 9);
            context.font = kind === "header" ? fonts.header : fonts.cell;
            return context.measureText(text != null ? String(text) : "").width;
        };
    };

    gridFonts = () => {
        const surface = this.gridCanvasRef.current;
        const header = surface != null ? surface.querySelector("thead th") : null;
        const cell = surface != null ? surface.querySelector("tbody td .grid-cell-content") : null;
        if (header != null && cell != null) return { header: getComputedStyle(header).font, cell: getComputedStyle(cell).font, fromTable: true };
        const font = getComputedStyle(surface != null ? surface : document.body).font;
        return { header: font, cell: font, fromTable: false };
    };

    columns = () => {
        const widths = this.columnsWidths();
        const relativeColumnOverrides = this.state.relativeColumnOverrides || {};
        return this._sortColumns(this.state.columns.filter((column, idx) => this.isColumnVisible(idx))).map((column, idx) => ({
            key: column.name,
            name: column.label,
            type : column.type,
            filterable: true, editable: false,
            sortable: column.sortable, draggable: false,
            resizable: true, frozen: column.fixed, width: widths[column.name],
            cssWidth: relativeColumnOverrides[column.name] ? widths[column.name] : this.cssColumnWidth(column, widths[column.name]),
            relativeWidth: relativeColumnOverrides[column.name] ? null : this.relativeColumnWidth(column),
            declaredRelativeWidth: this.relativeColumnWidth(column),
            headerRenderer : this.columnRenderer(column, idx),
            formatter : this.rowFormatter.bind(this, column),
            cellClass: "column-type-" + column.type
        }));
    };

    tableWidth = (columns, showCheckbox) => columns.reduce((total, column) => total + (Number(column.width) || 0), (showCheckbox ? 48 : 0) + this.fillerWidth);

    gridContentStyle = (columns) => this.hasDeclaredFullRelativeWidth(columns)
        ? { display: "block", minWidth: "100%", width: "100%", maxWidth: "none", verticalAlign: "top" }
        : { display: "inline-block", minWidth: "100%", width: "max-content", maxWidth: "none", verticalAlign: "top" };

    tableStyle = (columns, showCheckbox) => {
        const width = this.tableWidth(columns, showCheckbox);
        if (!this.hasDeclaredFullRelativeWidth(columns)) return { width };
        return this.hasFullRelativeWidth(columns) ? { width: "100%", boxSizing: "border-box" } : { width: "100%", minWidth: width, boxSizing: "border-box" };
    };

    hasFullRelativeWidth = (columns) => Math.abs(columns.reduce((total, column) => total + (column.relativeWidth || 0), 0) - 100) < 0.01;

    hasDeclaredFullRelativeWidth = (columns) => Math.abs(columns.reduce((total, column) => total + (column.declaredRelativeWidth || 0), 0) - 100) < 0.01;

    getWidth = (value, factor) => {
        if (value == null) return 0;
        return String(value).length * (factor != null ? factor : 6);
    }

    isIconColumn = (column) => column.type === "Icon" || column.type === "MaterialIcon";

    cssColumnWidth = (column, calculatedWidth) => this.relativeColumnWidth(column) != null ? String(column.width).trim() : calculatedWidth;

    relativeColumnWidth = (column) => {
        if (column.width == null) return null;
        const match = String(column.width).trim().match(/^(\d+(?:\.\d+)?)%$/);
        return match != null ? Number(match[1]) : null;
    };

    isRelativeColumn = (name) => {
        const column = this.state.columns.find((candidate) => candidate.name === name);
        return column != null && this.relativeColumnWidth(column) != null;
    };

    selectorColumns = () => {
        const originalIndexes = {};
        for (let i=0; i<this.state.columns.length; i++) originalIndexes[this.state.columns[i].name] = i;
        return this._sortColumns(this.state.columns).map((column, idx) => ({
            value: column.name,
            label: this.translate(column.label),
            type: column.type,
            width: column.width,
            multiple: column.multiple,
            index: idx,
            originalIndex: originalIndexes[column.name]
        }));
    };

    _sortColumns = (columns) => {
        if (this.state.columnsOrdering.length === 0) return columns;
        const columnsMap = Object.fromEntries(columns.map(col => [col.name, col]));
        return this.state.columnsOrdering
            .slice()
            .sort((a, b) => a.index - b.index)
            .map(o => columnsMap[o.name])
            .filter(Boolean);
    }

    columnRenderer = (column, idx) => {
        const type = column.type;
        const style = { display: 'inline-block' };
        const numericColumnInfo = this._getNumericColumnInfo(column.name);
        if (this._isRightAlignedColumn(column, numericColumnInfo)) style.float = 'right';
        return (<div style={style}>{this.translate(column.label)}</div>);
    };

    _toNumber = (value) => {
        if (value == null || value === '') return null;
        const normalized = String(value).replace(/\./g, '').replace(',', '.');
        const number = Number(normalized);
        return Number.isNaN(number) ? null : number;
    };

    _isRightAlignedColumn = (column, numericColumnInfo) => {
        return column.type !== "Date" && (numericColumnInfo.isNumericColumn || column.type === "Number");
    };

    _getNumericColumnInfo = (columnName) => {
        const rows = this.state.rows;
        if (this.numericColumnCacheRows !== rows || this.numericColumnCacheRowsLength !== rows.length) {
            this.numericColumnCache = {};
            this.numericColumnCacheRows = rows;
            this.numericColumnCacheRowsLength = rows.length;
        }
        if (this.numericColumnCache[columnName] != null) return this.numericColumnCache[columnName];
        if (rows.length === 0) {
            const info = {
                hasNumericValues: false,
                isNumericColumn: false,
                isIntegerColumn: false,
            };
            this.numericColumnCache[columnName] = info;
            return info;
        }

        const sample = rows.slice(0, 50);
        const sampledValues = sample
            .map(row => this.rowValue(row[columnName]))
            .filter(value => value != null && value !== '');
        const numericValues = sampledValues
            .map(value => this._toNumber(value))
            .filter(value => value != null);

        const info = {
            hasNumericValues: numericValues.length > 0,
            isNumericColumn: sampledValues.length > 0 && numericValues.length === sampledValues.length,
            isIntegerColumn: numericValues.length > 0 && numericValues.length === sampledValues.length && numericValues.every(Number.isInteger),
        };

        this.numericColumnCache[columnName] = info;
        return info;
    };

    _numberLocale = () => {
        if (typeof Application !== "undefined" && Application.configuration != null && Application.configuration.language != null) {
            return Application.configuration.language;
        }
        if (typeof document !== "undefined" && document.configuration != null && document.configuration.language != null) {
            return document.configuration.language;
        }
        if (typeof navigator !== "undefined" && navigator.language != null) return navigator.language;
        return undefined;
    };

    _formatIntegerValue = (value, number) => {
        return value != null ? value.replace(",00", "") : value;
        const integerNumber = Math.trunc(number);
        const locale = this._numberLocale();
        return new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: "always" }).format(integerNumber);
    };

    _formatNumericValue = (value, column, numericColumnInfo) => {
        const number = this._toNumber(value);
        if (number == null) return value;
        if (numericColumnInfo.isIntegerColumn) return this._formatIntegerValue(value, number);
        return value;
    };

    rowFormatter = (column, data) => {
        const { classes } = this.props;
        const type = column.type;
        const color = this.rowColor(data.value);
        const value = this.rowValue(data.value);
        const style = this.cellStyle(column, data);
        const pill = this.hasCellBackground(column, data.value) ? classes.pill : undefined;
        const truncationStyle = {
            maxWidth: "100%",
            boxSizing: "border-box",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap"
        };
        const cellValues = this.cellValues(data.row, column.name);
        if (cellValues != null) return this.renderValues(column, data, cellValues, style, pill);
        const multiline = this.props.density === "Comfortable" && pill == null && (type === "Text" || type === "Link");
        if (multiline) {
            Object.assign(truncationStyle, {
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                whiteSpace: "normal",
                overflowWrap: "anywhere",
                lineHeight: 1.35,
            });
        }
        const numericColumnInfo = this._getNumericColumnInfo(column.name);
        const formattedValue = this._formatNumericValue(value, column, numericColumnInfo);
        if (type === "Icon") return (<Icon icon={value} color={color}/>);
        else if (type === "MaterialIcon") return (<MaterialIcon icon={value} color={color}/>);
        else if (type === "Link" && data.row.selectable) return (<OverflowTooltip title={value}><Link className={classNames(classes.link, pill)} style={{display: "block", textAlign: multiline ? "left" : undefined, ...style, ...truncationStyle}} component="button" onClick={this.handleCellClick.bind(this, column, data)}>{value}</Link></OverflowTooltip>);
        else if (this._isRightAlignedColumn(column, numericColumnInfo)) return (<OverflowTooltip title={formattedValue}><div className={pill} style={{textAlign:'right',marginLeft:'auto',...style,...truncationStyle}}>{formattedValue}</div></OverflowTooltip>);
        return (<OverflowTooltip title={value}><div className={pill} style={{...style,...truncationStyle}}>{value}</div></OverflowTooltip>);
    };

    cellValues = (row, columnName) => row.cellValues != null ? row.cellValues[columnName] : undefined;

    renderValues = (column, data, cellValues, style, className) => {
        const { classes } = this.props;
        if (cellValues.length === 0) return this.renderNoValues(column, data, style, className);
        const key = column.name + ":" + this.rowIndex(data.value);
        const open = this.state.openValuesKey === key;
        const menuId = this.props.id + "-values-" + key;
        const isLink = column.type === "Link" && data.row.selectable && cellValues.some(item => item.key != null);
        return (
            <Tooltip title={this.renderValuesList(column, data, cellValues, isLink, menuId)} placement="bottom-start" arrow disableFocusListener enterDelay={150} leaveDelay={250}
                     open={open} onOpen={this.openValues.bind(this, key)} onClose={this.closeValues}
                     classes={{ tooltip: classNames(classes.rowTooltip, classes.valuesTooltip), arrow: classes.rowTooltipArrow }}>
                <Link component="button" underline="none" id={menuId + "-trigger"} className={className} color={isLink ? "primary" : "inherit"} aria-haspopup={isLink ? "menu" : undefined} aria-expanded={open} aria-controls={open ? menuId : undefined}
                      style={{ ...style, display: "inline-flex", alignItems: "center", gap: "4px", maxWidth: "100%", boxSizing: "border-box" }}
                      onClick={this.handleValuesClick.bind(this, key, isLink ? menuId : null)}
                      onKeyDown={this.handleValuesKeyDown.bind(this, key, isLink ? menuId : null)}>
                    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{this.valuesSummary(column, cellValues.length)}</span>
                    <ExpandMore fontSize="inherit" style={{ flexShrink: 0, opacity: 0.6, transform: open ? "rotate(180deg)" : undefined }}/>
                </Link>
            </Tooltip>
        );
    };

    renderValuesList = (column, data, cellValues, isLink, menuId) => {
        const { classes } = this.props;
        const entries = cellValues
            .map((option, index) => ({...option, index}))
            .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base", numeric: true }));
        return (
            <div onClick={(e) => e.stopPropagation()}>
                <div className={classes.valuesTitle}>
                    <span style={{ flex: 1 }}>{this.translate(column.label || "")}</span>
                    <span className={classes.valuesCount}>{entries.length}</span>
                </div>
                {isLink ? (
                    <MenuList id={menuId} ref={this.focusPendingValuesMenu} aria-labelledby={menuId + "-trigger"} className={classes.valuesList} disablePadding
                              onKeyDown={this.handleValuesMenuKeyDown.bind(this, menuId)}>
                        {entries.map(entry => entry.key != null
                            ? this.renderValueLink(column, data, entry, menuId)
                            : <div key={entry.index} className={classes.valuesItem}>{entry.label}</div>)}
                    </MenuList>
                ) : (
                    <div id={menuId} className={classes.valuesList} role="list">
                        {entries.map(entry => <div key={entry.index} role="listitem" className={classes.valuesItem}>{entry.label}</div>)}
                    </div>
                )}
            </div>
        );
    };

    renderValueLink = (column, data, entry, menuId) => (
        <MenuItem key={entry.index} className={this.props.classes.valuesLink}
                  onClick={this.handleValueClick.bind(this, column, data, entry.key, menuId)}>
            <span style={{ flex: 1, minWidth: 0 }}>{entry.label}</span>
            <NavigateNext fontSize="small" style={{ opacity: 0.5 }}/>
        </MenuItem>
    );

    // Same colour as the column's counters so the column reads evenly, but not interactive: there is nothing to open.
    renderNoValues = (column, data, style, className) => {
        const isLink = column.type === "Link" && data.row.selectable;
        return (<Link component="span" underline="none" className={className} color={isLink ? "primary" : "inherit"} style={{ ...style, display: "block", maxWidth: "100%", boxSizing: "border-box", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "default" }}>{this.valuesSummary(column, 0)}</Link>);
    };

    valuesSummary = (column, count) => {
        if (count > 0) return count + " " + this.valuesLabel(column, count);
        const plural = column.pluralLabel;
        return plural != null && plural !== "" ? this.translate("No {1}", [this.translate(plural)]) : "-";
    };

    valuesLabel = (column, count) => {
        const single = count === 1;
        const label = single ? column.singularLabel : column.pluralLabel;
        return this.translate(label || (single ? "item" : "items"));
    };

    openValues = (key) => {
        this.setState({ openValuesKey: key });
    };

    closeValues = () => {
        this.pendingValuesFocus = null;
        this.setState({ openValuesKey: null });
    };

    handleValuesClick = (key, menuId, e) => {
        e.stopPropagation();
        if (menuId && e.detail === 0) this.focusValuesMenu(key, menuId);
        else this.openValues(key);
    };

    handleValuesKeyDown = (key, menuId, e) => {
        if (e.key === "Escape" && this.state.openValuesKey === key) {
            e.stopPropagation();
            this.closeValues();
        } else if (menuId && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            e.stopPropagation();
            this.focusValuesMenu(key, menuId, e.key === "ArrowUp");
        }
    };

    focusValuesMenu = (key, menuId, last = false) => {
        this.pendingValuesFocus = {menuId, last};
        this.openValues(key);
        this.focusPendingValuesMenu(document.getElementById(menuId));
    };

    focusPendingValuesMenu = (menu) => {
        const focus = this.pendingValuesFocus;
        if (!focus || menu?.id !== focus.menuId) return;
        const options = menu.querySelectorAll('[role="menuitem"]');
        this.pendingValuesFocus = null;
        (focus.last ? options[options.length - 1] : options[0])?.focus();
    };

    handleValuesMenuKeyDown = (menuId, e) => {
        if (e.key !== "Escape" && e.key !== "Tab") return;
        e.stopPropagation();
        this.closeValuesMenu(menuId);
    };

    closeValuesMenu = (menuId) => {
        this.closeValues();
        document.getElementById(menuId + "-trigger")?.focus();
    };

    handleValueClick = (column, data, optionKey, menuId, e) => {
        e.stopPropagation();
        this.closeValuesMenu(menuId);
        this.requester.cellClick({ column: column.name, columnIndex: this.columnIndex(column.name), row: this.rowValue(data.value), rowIndex: Number(this.rowIndex(data.value)), optionKey });
    };

    cellStyle = (column, data) => {
        const style = { zIndex: 1 };
        const color = this.rowColor(data.value);
        const backgroundColor = this.rowBackgroundColor(data.value);
        if (column.textColor !== undefined || color !== undefined) style.color = color !== undefined ? color : column.textColor;
        if (this.hasCellBackground(column, data.value)) style.backgroundColor = backgroundColor !== undefined ? backgroundColor : column.backgroundColor;
        return style;
    };

    hasCellBackground = (column, value) => column.backgroundColor !== undefined || this.rowBackgroundColor(value) !== undefined;

    handleRowClick = (rowIndex, data, gridColumn, e) => {
        if (!data.selectable) return;
        if (e != null && e.nativeEvent != null && e.nativeEvent.isTrusted === false) return;
        if (e != null && e.target != null) {
            const tagName = e.target.tagName != null ? e.target.tagName.toLowerCase() : "";
            if (tagName === "input" || tagName === "button" || tagName === "a") return;
        }
        const columnIndex = this.state.columns.findIndex(column => column.name === gridColumn.key);
        const sourceColumn = this.state.columns[columnIndex];
        if (sourceColumn == null) return;
        const dataValue = data[sourceColumn.name];
        if (gridColumn.type === "Link") {
            const values = this.cellValues(data, sourceColumn.name);
            if (values != null) {
                e.stopPropagation();
                if (values.length > 0) this.openValues(sourceColumn.name + ":" + this.rowIndex(dataValue));
                return;
            }
            this.handleCellClick(sourceColumn, {row: data, value: dataValue}, e);
            return;
        }
        const value = this.rowValue(dataValue);
        const address = this.rowAddress(dataValue);
        if (address != null) history.push(address, {});
        this.requester.cellClick({ column: sourceColumn.name, columnIndex: columnIndex, row: value, rowIndex: rowIndex });
    };

    linkColumns = () => {
        return this.state.columns.filter(c => c.type === "Link");
    };

    handleCellClick = (column, data, e) => {
        if (e != null && e.nativeEvent != null && e.nativeEvent.isTrusted === false) return;
        e.stopPropagation();
        const index = this.rowIndex(data.value);
        const value = this.rowValue(data.value);
        const address = this.rowAddress(data.value);
        const columnIndex = this.columnIndex(column.name);
        if (address != null) history.push(address, {});
        this.requester.cellClick({ column: column.name, columnIndex: columnIndex, row: value, rowIndex: index });
    };

    handleScroll = (event) => {
        this.saveHorizontalScroll();
        this.loadNextPageIfRequired(true);
    };

    scheduleNextPageCheck = (delay = 0) => {
        window.clearTimeout(this.nextPageCheckTimer);
        if (this.paginationUnmounted) return;
        this.nextPageCheckTimer = window.setTimeout(() => this.loadNextPageIfRequired(), delay);
    };

    loadNextPageIfRequired = (retryEmpty = false) => {
        if (this.paginationUnmounted || this.loadingNextPage || this.state.loading) return;
        if (this.paginationEmpty && !retryEmpty) return;
        if (this.state.rows.length === 0) return;
        const hasMore = this.state.rows.length < this.state.itemCount;
        if (!hasMore) return;
        const scrollableTarget = this.gridCanvasRef.current;
        if (scrollableTarget == null || scrollableTarget.clientHeight === 0) {
            this.scheduleNextPageCheck(100);
            return;
        }
        const nearBottom = scrollableTarget.scrollTop + scrollableTarget.clientHeight >= scrollableTarget.scrollHeight - 100;
        if (!nearBottom) return;
        this.loadingNextPage = true;
        this.nextPageRequestTimer = window.setTimeout(() => {
            this.loadingNextPage = false;
            // Reload before retrying: loadNextPage may have advanced on the server.
            this.paginationNeedsReload = true;
        }, 30000);
        try {
            if (this.paginationNeedsReload) this.requester.changePage(0);
            else this.requester.loadNextPage();
        } catch (error) {
            window.clearTimeout(this.nextPageRequestTimer);
            this.loadingNextPage = false;
            this.paginationNeedsReload = true;
            this.showError(error.message);
        }
    };

    rowInfo = (index, value, address, color, backgroundColor) => {
        return index + "##" + (value != null ? value : "") + "##" + (address != null ? address : "") + "##" + (color != null ? color : "") + "##" + (backgroundColor != null ? backgroundColor : "");
    };

    rowParts = (value) => {
        if (value == null) return [];
        if (Array.isArray(value)) return value;
        if (typeof value === "string") return value.split("##");
        return [undefined, value];
    };

    rowIndex = (value) => {
        const info = this.rowParts(value);
        return info.length > 0 ? info[0] : undefined;
    };

    rowValue = (value) => {
        const info = this.rowParts(value);
        if (info.length > 1) return info[1] !== "" ? info[1] : undefined;
        return value;
    };

    rowAddress = (value) => {
        const info = this.rowParts(value);
        return info.length > 2 && info[2] !== "" ? info[2] : undefined;
    };

    rowColor = (value) => {
        const info = this.rowParts(value);
        return info.length > 3 && info[3] !== "" ? info[3] : undefined;
    };

    rowBackgroundColor = (value) => {
        const info = this.rowParts(value);
        return info.length > 4 && info[4] !== "" ? info[4] : undefined;
    };

    columnIndex = (columnName) => {
        const columns = this.columns();
        for (let i=0; i<columns.length; i++) {
            if (columns[i].key == columnName) return i;
        }
        return -1;
    };

    handleRowGetter = (i) => {
        const rows = this.state.rows;
        this.lastRow = i;
        return rows[i] || {};
    };

    addRow = (row) => {
        this.addRows([row]);
    };

    addRows = (newRows) => {
        window.clearTimeout(this.nextPageRequestTimer);
        this.loadingNextPage = false;
        this.paginationEmpty = newRows.length === 0;
        if (this.state.columns.length === 0) {
            this.pendingRows = this.pendingRows.concat(newRows);
            return;
        }
        const columns = this.state.columns;
        this.setState((prevState) => {
            const rows = [...prevState.rows];
            let offset = rows.length;
            for (let i=0; i<newRows.length; i++) {
                let row = { selectable: newRows[i].selectable, cellValues: {} };
                for (let j=0; j<columns.length; j++) {
                    const cell = newRows[i].cells[j];
                    const address = cell.address != null ? cell.address : null;
                    const color = cell.color != null ? cell.color : null;
                    const backgroundColor = cell.backgroundColor != null ? cell.backgroundColor : null;
                    row[columns[j].name] = this.rowInfo(i+offset, cell.value, address, color, backgroundColor);
                    if (columns[j].multiple) row.cellValues[columns[j].name] = cell.items ?? [];
                }
                rows.push(row);
            }
            return { rows: rows, loading: false, contentCleared: false };
        }, () => { if (newRows.length > 0) this.scheduleNextPageCheck(); });
    };

    pageOf = (index) => {
        if (index == null || index < 0) return 0;
        return Math.floor(index / this.state.pageSize);
    };

    renderColumn(column, index) {
        return (<div>{this.translate(column.label)}</div>);
    };

    refreshSelection = (indexes) => {
        const newIndexes = indexes.map(r => parseInt(r));
        this.setState({selectedIndexes: newIndexes});
    };

    handleRowsSelected = rows => {
        if (rows == null || rows.length === 0) return;
        const indexes = this.state.selectedIndexes.concat(rows.map(r => r.rowIdx));
        this.setState({selectedIndexes: indexes});
        this.requester.selection(indexes);
    };

    handleRowsDeselected = rows => {
        if (rows == null || rows.length === 0) return;
        let rowIndexes = rows.map(r => r.rowIdx);
        const indexes = this.state.selectedIndexes.filter(i => rowIndexes.indexOf(i) === -1);
        this.setState({selectedIndexes: indexes});
        this.requester.selection(indexes);
    };

    refreshInfo = (info) => {
        const cookieState = this.getCookie(this.cookieName(info.name));
        const columnWidths = cookieState != null && cookieState.columnWidths != null ? cookieState.columnWidths : this.state.columnWidths;
        const relativeColumnOverrides = cookieState != null && cookieState.relativeColumnOverrides != null ? cookieState.relativeColumnOverrides : this.state.relativeColumnOverrides;
        this.setState({
            columns: info.columns,
            modes: info.modes,
            name: info.name,
            columnWidths: columnWidths != null ? columnWidths : {},
            relativeColumnOverrides: relativeColumnOverrides != null ? relativeColumnOverrides : {},
        }, () => {
            if (this.pendingRows.length === 0) return;
            const pendingRows = this.pendingRows;
            this.pendingRows = [];
            this.addRows(pendingRows);
        });
    };

    loadState = (stateName) => {
        const state = this.getCookie(this.cookieName(stateName));
        if (state == null) return;
        this.requester.updateState(state);
    };

    saveState = (property, value) => {
        const cookieName = this.cookieName(this.state.name);
        let state = this.getCookie(cookieName);
        if (state == null) state = {};
        state[property] = value;
        this.updateCookie(state, cookieName);
    };

    cookieName = (key) => {
        return key + "_grid";
    };

    refreshItemCount = (itemCount) => {
        this.setState({ itemCount: itemCount });
    };

    handleOpenColumnsDialog = () => {
        this.setState({openColumnsDialog:true});
    };

    handleCloseColumnsDialog = () => {
        this.setState({openColumnsDialog:false});
    };

    refreshSort = (value) => {
        if (value != null && this.state.sortColumn != null && this.state.sortColumn == value.column) return;
        this.setState({ sortColumn: value.column, sortDirection: value.mode });
    };

    refreshGroupBy = (value) => {
        const groupBy = this.selectorColumns()[this.findColumn(value.column)];
        if (groupBy != null && this.state.groupBy != null && this.state.groupBy.name == groupBy.name) return;
        const groupByMode = value.mode != null && value.mode !== "" ? { name: value.mode, label: value.mode } : null;
        const groupByOption = value.group != null && value.group !== "" ? { name: value.group, label: value.group } : null;
        this.setState({ groupBy: { name: groupBy.value, label: groupBy.label }, groupByMode: groupByMode, groupByOption: groupByOption });
    };

    refreshGroupByOptions = (options) => {
        this.setState({groupByOptions: options});
    };

    refreshShowTooltipForRows = (value) => {
        this.setState({showTooltipForRows: value});
    };

    refreshColumnsOrdering = (value) => {
        const index = this.lastRow > 0 ? this.lastRow - 1 : 0;
        this.setState({columnsOrdering: value}, () => {
            window.dispatchEvent(new Event('resize'));
            this.scrollToRow(index);
            this.scheduleNextPageCheck();
        });
    };

    refreshVisibleColumns = (value) => {
        const index = this.lastRow > 0 ? this.lastRow - 1 : 0;
        this.setState({visibleColumns: this.visibleColumnsArrayOf(value)}, () => {
            window.dispatchEvent(new Event('resize'));
            this.scrollToRow(index);
            this.scheduleNextPageCheck();
        });
    };

    visibleColumnsArrayOf = (value) => {
        const result = [];
        for (let i=0; i<value.length; i++) result.push(value[i].visible);
        return result;
    };

    findColumn = (name) => {
        const columns = this.selectorColumns();
        for (let i=0; i<columns.length; i++) {
            if (columns[i].value === name) return columns[i].index;
        }
        return -1;
    };

    _visibleColumns = (visibleList) => {
        const columns = this.selectorColumns();
        const result = [];
        for (let i=0; i<columns.length; i++) {
            const visible = visibleList[columns[i].index];
            result.push({name: columns[i].value, visible: visible != null ? visible : true});
        }
        return result;
    };

    clearContainer = (params) => {
        window.clearTimeout(this.nextPageCheckTimer);
        window.clearTimeout(this.nextPageRequestTimer);
        this.paginationNeedsReload = false;
        this.paginationEmpty = false;
        if (super.clearContainer) super.clearContainer(params);
        this.lastRow = 0;
        this.loadingNextPage = false;
        this.pendingRows = [];
        this.horizontalScroll = 0;
        this.numericColumnCache = {};
        this.numericColumnCacheRows = null;
        this.numericColumnCacheRowsLength = null;
        this.measures = null;
        this.frozenWidths = null;
        this.setState((prevState) => ({
            rows: [],
            selectedIndexes: [],
            itemCount: 0,
            loading: false,
            openValuesKey: null,
            contentCleared: true,
            key: prevState.key + 1,
        }));
    };

    resize = () => {
        this.updateViewportSize();
        this.setState({key: this.state.key+1});
    };

    handleColumnResizeStart = (column, event) => {
        event.preventDefault();
        event.stopPropagation();
        this.freezeColumnWidths();
        this.activeColumnResizeHandle = event.currentTarget;
        if (event.currentTarget != null && event.currentTarget.setPointerCapture != null && event.pointerId != null) {
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        this.saveHorizontalScroll(this.horizontalScroll);
        this.resizingColumn = {
            name: column.key,
            startX: event.clientX,
            startWidth: column.width,
            pointerId: event.pointerId,
        };
        window.addEventListener('pointermove', this.handleColumnResizeMove);
        window.addEventListener('pointerup', this.handleColumnResizeEnd);
        window.addEventListener('pointercancel', this.handleColumnResizeEnd);
        window.addEventListener('blur', this.handleColumnResizeEnd);
    };

    freezeColumnWidths = () => {
        this.frozenWidths = { ...this.layoutWidths };
        this.frozenViewportWidth = this.columnsViewportWidth();
        this.frozenColumns = this.state.columns;
    };

    handleColumnResizeMove = (event) => {
        if (this.resizingColumn == null) return;
        const { name, startX, startWidth } = this.resizingColumn;
        const delta = event.clientX - startX;
        const width = Math.max(this.state.minColumnSize, startWidth + delta);
        this.setState((prevState) => ({
            columnWidths: {
                ...prevState.columnWidths,
                [name]: width,
            },
            relativeColumnOverrides: this.isRelativeColumn(name) ? {
                ...prevState.relativeColumnOverrides,
                [name]: true,
            } : prevState.relativeColumnOverrides,
        }));
    };

    handleColumnResizeEnd = () => {
        if (this.resizingColumn == null) return;
        if (this.activeColumnResizeHandle != null && this.activeColumnResizeHandle.hasPointerCapture != null) {
            try {
                const pointerId = this.resizingColumn.pointerId;
                if (pointerId != null && this.activeColumnResizeHandle.hasPointerCapture(pointerId)) this.activeColumnResizeHandle.releasePointerCapture(pointerId);
            } catch (e) {
            }
        }
        window.removeEventListener('pointermove', this.handleColumnResizeMove);
        window.removeEventListener('pointerup', this.handleColumnResizeEnd);
        window.removeEventListener('pointercancel', this.handleColumnResizeEnd);
        window.removeEventListener('blur', this.handleColumnResizeEnd);
        const { name } = this.resizingColumn;
        this.resizingColumn = null;
        this.activeColumnResizeHandle = null;
        if (this.state.columnWidths[name] != null) this.saveState("columnWidths", this.state.columnWidths);
        if (this.state.relativeColumnOverrides[name]) this.saveState("relativeColumnOverrides", this.state.relativeColumnOverrides);
    };

    handleColumnResizeReset = (column, event) => {
        event.preventDefault();
        event.stopPropagation();
        const key = column.key;
        this.frozenWidths = null;
        this.setState((prevState) => {
            const columnWidths = { ...(prevState.columnWidths || {}) };
            const relativeColumnOverrides = { ...(prevState.relativeColumnOverrides || {}) };
            delete columnWidths[key];
            delete relativeColumnOverrides[key];
            return { columnWidths, relativeColumnOverrides };
        }, () => {
            this.saveState("columnWidths", this.state.columnWidths);
            this.saveState("relativeColumnOverrides", this.state.relativeColumnOverrides);
        });
    };

    rowHeight = () => {
        const firstRow = this.gridCanvasRef.current != null ? this.gridCanvasRef.current.querySelector('tbody tr') : null;
        return firstRow != null ? firstRow.offsetHeight : 35;
    };

    handleHeaderSortClick = (column) => {
        const currentDirection = this.state.sortColumn === column.key ? this.state.sortDirection : null;
        let nextDirection = 'ASC';
        if (currentDirection === 'ASC') nextDirection = 'DESC';
        else if (currentDirection === 'DESC') nextDirection = 'NONE';
        if (nextDirection === 'NONE') {
            this.sortColumns(column.key, null);
            return;
        }
        this.sortColumns(column.key, nextDirection);
    };

    handleToggleRowSelection = (rowIndex, event) => {
        if (event != null && event.nativeEvent != null && event.nativeEvent.isTrusted === false) return;
        const checked = event.target.checked;
        const indexes = checked
            ? this.state.selectedIndexes.concat(rowIndex).filter((value, index, self) => self.indexOf(value) === index)
            : this.state.selectedIndexes.filter(i => i !== rowIndex);
        this.setState({selectedIndexes: indexes});
        this.requester.selection(indexes);
    };

    handleToggleAllRows = (event) => {
        if (event != null && event.nativeEvent != null && event.nativeEvent.isTrusted === false) return;
        const checked = event.target.checked;
        const indexes = checked ? this.state.rows.map((row, index) => index) : [];
        this.setState({selectedIndexes: indexes});
        this.requester.selection(indexes);
    };

    isAllRowsSelected = () => {
        return this.state.rows.length > 0 && this.state.selectedIndexes.length === this.state.rows.length;
    };

}

export {Grid, styles as gridStyles};

export default withStyles(styles, { withTheme: true })(withSnackbar(Grid));
DisplayFactory.register("Grid", withStyles(styles, { withTheme: true })(withSnackbar(Grid)));
