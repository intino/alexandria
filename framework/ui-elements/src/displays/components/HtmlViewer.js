import React, {useEffect, useRef} from "react";
import {withStyles} from 'alexandria-ui-elements/src/util/muiStylesCompat';
import AbstractHtmlViewer from "../../../gen/displays/components/AbstractHtmlViewer";
import HtmlViewerNotifier from "../../../gen/displays/notifiers/HtmlViewerNotifier";
import HtmlViewerRequester from "../../../gen/displays/requesters/HtmlViewerRequester";
import DisplayFactory from 'alexandria-ui-elements/src/displays/DisplayFactory';
import {withSnackbar} from "alexandria-ui-elements/src/util/notistackCompat";
import Theme from 'app-elements/gen/Theme';

const styles = theme => ({});

// Keep only live owners when multiple viewers expose the same operation.
const operationCallbacks = new Map();

function HtmlViewerInnerHTML(props) {
  const { id, html } = props
  const divRef = useRef(null)

  useEffect(() => {
    const node = divRef.current;
    const parsedHTML = document.createRange().createContextualFragment(html);
    node.innerHTML = "";
    node.appendChild(parsedHTML);
    return () => { node.innerHTML = ""; };
  }, [html]);

  return (
    <div id={id} ref={divRef}></div>
  )
}

class HtmlViewer extends AbstractHtmlViewer {

	constructor(props) {
		super(props);
		this.operationHandlers = new Map();
		this.notifier = new HtmlViewerNotifier(this);
		this.requester = new HtmlViewerRequester(this);
		this.state = {
		    ...this.state,
		    content: this.props.content != null ? this.props.content : '',
		    operations: [],
		}
	};

	componentDidMount() {
		super.componentDidMount();
		this.refreshEvents();
	}

	componentDidUpdate() {
		this.refreshEvents();
	}

	componentWillUnmount() {
		try { this.clearEvents(); }
		finally { super.componentWillUnmount(); }
	}

	render() {
	    if (this.state.content === "") return (<React.Fragment/>);
	    return (<HtmlViewerInnerHTML id={this.props.id + "-html"} html={this.content()} />);
	};

	refresh = (content) => {
	    this.setState({content});
	};

	refreshOperations = (operations) => {
	    this.setState({operations});
	};

	refreshEvents = () => {
	    const operations = new Set(this.state.visible === false ? [] : this.state.operations);
	    for (const operation of this.operationHandlers.keys()) {
	        if (!operations.has(operation)) this.removeEvent(operation);
	    }
	    for (const operation of operations) {
	        if (this.operationHandlers.has(operation)) continue;
	        if (!operationCallbacks.has(operation)) operationCallbacks.set(operation, {
	            previous: window[operation], own: Object.prototype.hasOwnProperty.call(window, operation), owners: new Map()
	        });
	        const handler = this.execute.bind(this, operation);
	        this.operationHandlers.set(operation, handler);
	        operationCallbacks.get(operation).owners.set(this, handler);
	        window[operation] = handler;
	    }
    };

    removeEvent = (operation) => {
        const entry = operationCallbacks.get(operation);
        const handler = this.operationHandlers.get(operation);
        this.operationHandlers.delete(operation);
        if (entry == null) return;
        entry.owners.delete(this);
        if (window[operation] === handler) {
            if (entry.owners.size > 0) window[operation] = Array.from(entry.owners.values()).pop();
            else if (entry.own) window[operation] = entry.previous;
            else delete window[operation];
        }
        if (entry.owners.size === 0) operationCallbacks.delete(operation);
    };

    clearEvents = () => {
        for (const operation of this.operationHandlers.keys()) this.removeEvent(operation);
    };

    execute = (operation, parameters, ...remaining) => {
        const params = remaining.length > 0 ? [parameters, ...remaining] :
            parameters != null ? (Array.isArray(parameters) ? parameters : [ parameters ]) : [];
        this.requester.execute({ name: operation, params: params });
    };

    print = (title) => {
        var w = window.open();
        var html = '<html><head><title>' + document.title + '</title>';
        html += '</head><body class="print-mode">';
        html += '<h1>' + (title != null ? title : document.title) + '</h1>';
        html += document.getElementById(this.props.id + "-html").innerHTML;
        html += '</body></html>';
        w.document.write(html);
        w.document.close(); // necessary for IE >= 10
        w.focus(); // necessary for IE >= 10*/
        w.print();
        w.close();
        return true;
    };

    content = () => {
        const result = this.state.content;
        const theme = Theme.get();
        const isDark = theme != null && theme.palette != null && theme.palette.mode === "dark";
        return isDark ? this.addDark(result) : result;
    };

    addDark = (content) => {
        return "<div class='dark'>" + content + "</div>";
    }

}

export default withStyles(styles, { withTheme: true })(withSnackbar(HtmlViewer));
DisplayFactory.register("HtmlViewer", withStyles(styles, { withTheme: true })(withSnackbar(HtmlViewer)));
