import React, {useRef} from "react";
import {withStyles} from 'alexandria-ui-elements/src/util/muiStylesCompat';
import AbstractHtmlViewer from "../../../gen/displays/components/AbstractHtmlViewer";
import HtmlViewerNotifier from "../../../gen/displays/notifiers/HtmlViewerNotifier";
import HtmlViewerRequester from "../../../gen/displays/requesters/HtmlViewerRequester";
import DisplayFactory from 'alexandria-ui-elements/src/displays/DisplayFactory';
import {withSnackbar} from "alexandria-ui-elements/src/util/notistackCompat";
import Theme from 'app-elements/gen/Theme';

const styles = theme => ({});

function HtmlViewerInnerHTML(props) {
  const { id, html } = props
  const divRef = useRef(null)

  const refreshContent = () => {
    const parsedHTML = document.createRange().createContextualFragment(html);
    divRef.current.innerHTML = "";
    divRef.current.appendChild(parsedHTML);
  }
  window.setTimeout(() => refreshContent(), 100);

  return (
    <div id={id} ref={divRef}></div>
  )
}

class HtmlViewer extends AbstractHtmlViewer {

	constructor(props) {
		super(props);
		this.notifier = new HtmlViewerNotifier(this);
		this.requester = new HtmlViewerRequester(this);
		this.state = {
		    ...this.state,
		    content: this.props.content != null ? this.props.content : '',
		    operations: [],
		}
	};

	render() {
	    this.refreshEvents();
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
	    const operations = this.state.operations;
	    for (var i=0; i<operations.length; i++) window[operations[i]] = this.execute.bind(this, operations[i]);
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
