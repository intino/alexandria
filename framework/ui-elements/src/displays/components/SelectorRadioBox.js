import React from "react";
import {withStyles} from 'alexandria-ui-elements/src/util/muiStylesCompat';
import {FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Typography} from '@mui/material';
import AbstractSelectorRadioBox from "../../../gen/displays/components/AbstractSelectorRadioBox";
import SelectorRadioBoxNotifier from "../../../gen/displays/notifiers/SelectorRadioBoxNotifier";
import SelectorRadioBoxRequester from "../../../gen/displays/requesters/SelectorRadioBoxRequester";
import DisplayFactory from "alexandria-ui-elements/src/displays/DisplayFactory";
import {fieldControlStyles, fieldPalette} from "./FieldStyles";

const styles = theme => ({
	field: {
		...fieldControlStyles,
		height: "auto",
		border: `1px solid ${fieldPalette(theme).borderColor}`,
	},
	option: {
		minHeight: "20px",
		margin: 0,
	},
	options: {
		columnGap: "24px",
		rowGap: "8px",
	},
	label: {
		transform: "translate(0px, -2px) scale(0.8) !important"
	}
});

class SelectorRadioBox extends AbstractSelectorRadioBox {

	constructor(props) {
		super(props);
		this.notifier = new SelectorRadioBoxNotifier(this);
		this.requester = new SelectorRadioBoxRequester(this);
		this.state = {
			selected : "",
			...this.state
		};
	};

	render() {
		if (!this.state.visible) return (<React.Fragment/>);
		const { classes } = this.props;
		const children = this.children();
		const label = this.props.label;
		const selected = this.state.selected != null ? this.state.selected : this.props.selected;
		const layout = this.props.layout != null ? "layout " + this.props.layout.toLowerCase() + " wrap" : "layout vertical";
		this._index = -1;
		return (
			<FormControl className={classes.field} component="fieldset" variant="outlined" style={{...this.style(), ...this.highlightBackgroundStyle(), ...this.highlightStyle()}}>
				{label != null && label !== "" ? <FormLabel component="legend" className={classes.label}><Typography variant={this.variant("subtitle1")} style={{color:this.props.color}}>{this.translate(label)}</Typography></FormLabel> : undefined }
				<RadioGroup className={`${layout} ${classes.options}`} value={selected} onChange={this.handleSelect.bind(this)}>
					{React.Children.map(children, (child, i) => { return this.renderItem(child); })}
				</RadioGroup>
			</FormControl>
		);
	};

	renderItem = (item) => {
		return (<FormControlLabel className={this.props.classes.option} value={this._name(item)} control={<Radio style={{marginRight:'5px',padding:'0'}}>{item}</Radio>} label={this._label(item)} />);
	};

	_name = (item) => {
		return item.props.name;
	};

	_label = (item) => {
		const label = item.props.label != null && item.props.label !== "" ? item.props.label : item.props.value;
		return this.translate(label != null ? label : "no label");
	};

	handleSelect = (event) => {
		this.requester.select(event.target.value);
	};

	refreshSelected = (selected) => {
		this.setState({selected});
	};
}

export default withStyles(styles, { withTheme: true })(SelectorRadioBox);
DisplayFactory.register("SelectorRadioBox", withStyles(styles, { withTheme: true })(SelectorRadioBox));
