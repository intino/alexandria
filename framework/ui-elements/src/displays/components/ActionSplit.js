import React from "react";
import {withStyles} from 'alexandria-ui-elements/src/util/muiStylesCompat';
import {Button, ButtonGroup, ClickAwayListener, Grow, MenuItem, MenuList, Paper, Popper} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import AbstractActionSplit from "../../../gen/displays/components/AbstractActionSplit";
import ActionSplitNotifier from "../../../gen/displays/notifiers/ActionSplitNotifier";
import ActionSplitRequester from "../../../gen/displays/requesters/ActionSplitRequester";
import DisplayFactory from 'alexandria-ui-elements/src/displays/DisplayFactory';
import {withSnackbar} from "alexandria-ui-elements/src/util/notistackCompat";
import 'alexandria-ui-elements/res/styles/components/fields.css';

const styles = theme => ({});

class ActionSplit extends AbstractActionSplit {

	constructor(props) {
		super(props);
		this.notifier = new ActionSplitNotifier(this);
		this.requester = new ActionSplitRequester(this);
		this.state = {
			...this.state,
			options: this.props.options != null ? this.props.options : [],
			option : this.traceValue() != null ? this.traceValue() : this.props.option,
			readonly : this.props.readonly,
			selectedIndex : this.props.defaultOption != null ? this._indexOf(this.props.defaultOption) : 0,
			open: false,
		};
		this.anchorRef = React.createRef(null);
	};

	renderTrigger = () => {
		if (!this.state.visible) return (<React.Fragment/>);
		const mode = this.props.mode.toLowerCase();
		let trigger = (<React.Fragment/>);
		if (mode === "splitbutton") trigger = this.renderSplitButton();
		else if (mode === "iconsplitbutton") trigger = this.renderIconButton(this.anchorRef);
		else if (mode === "materialiconsplitbutton") trigger = this.renderMaterialIconButton(this.anchorRef);
		return (
		    <div>
		        {trigger}
                {this.renderDialog()}
            </div>
		);
	};

	renderSplitButton = () => {
	    const selectedOption = this.state.options[this.state.selectedIndex];
	    // Non-sticky actions keep their operation label stable; selected options only belong to their menu.
	    const label = this.props.sticky !== false ? selectedOption : this._title() || selectedOption;
	    return (
            <ButtonGroup variant={this._highlightVariant()} style={this.style()} size={this._size()}
                         color="primary" ref={this.anchorRef} aria-label={label}>
              <Button onClick={this.handleClick.bind(this)} style={{flex:1,minWidth:0}}><div style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{label}</div></Button>
              <Button className="action-split-menu-button" color="primary" size="small" aria-controls={this.state.open ? 'split-button-menu' : undefined}
                      aria-expanded={this.state.open ? 'true' : undefined} aria-label="select merge strategy" aria-haspopup="menu"
                      onClick={this.handleToggle.bind(this)}>
                <ArrowDropDownIcon />
              </Button>
            </ButtonGroup>
        );
	};

	clickEvent = () => {
	    return this.handleOpen.bind(this);
	};

	renderDialog = () => {
	    return (
            <Popper open={this.state.open} anchorEl={this.anchorRef.current} role={undefined} transition style={{zIndex:16000,marginRight:'20px',...this.style()}}>
              {({ TransitionProps, placement }) => (
                <Grow {...TransitionProps} style={{transformOrigin: placement === 'bottom' ? 'center top' : 'center bottom'}}>
                  <Paper>
                    <ClickAwayListener onClickAway={this.handleClose.bind(this)}>
                      <MenuList id="split-button-menu" style={{maxHeight:'50vh',overflow:'auto'}}>
                        {this.state.options.map((option, index) => (
                          <MenuItem key={option} selected={index === this.state.selectedIndex}
                                    onClick={this.handleMenuItemClick.bind(this, index)}>
                            <div style={{whiteSpace:'wrap'}}>{option}</div>
                          </MenuItem>
                        ))}
                      </MenuList>
                    </ClickAwayListener>
                  </Paper>
                </Grow>
              )}
            </Popper>
        );
	};

	refreshOptions = (options) => {
	    this.setState({options});
	};

	refreshOption = (value) => {
		this.setState({ selectedIndex: this._indexOf(value) });
	};

    stopPropagation = (event) => {
        event?.stopPropagation();
    };

    handleClick = (event) => {
        this.stopPropagation(event);
        this.executeOption(this.state.selectedIndex);
    };

    handleMenuItemClick = (index, event) => {
        this.stopPropagation(event);
        this.setState({selectedIndex : index, open: false});
        this.executeOption(index);
    };

    handleToggle = (event) => {
        this.stopPropagation(event);
        this.setState({ open: !this.state.open});
    };

    handleOpen = (event) => {
        this.stopPropagation(event);
        this.setState({open: true});
    };

    handleClose = (event) => {
        if (this.anchorRef.current && this.anchorRef.current.contains(event.target)) return;
        this.setState({open: false});
    };

    executeOption = (index) => {
        if (!this.canExecute()) return;
        if (index < 0) return;
        const option = this.state.options[index];
        this.requester.execute(option);
        this.trace(option);
    };

    _indexOf = (option) => {
        const options = this.state.options != null ? this.state.options : this.props.options;
        for (var i=0; i<options.length; i++) {
            if (options[i] === option) return i;
        }
        return -1;
    };
}

export default withStyles(styles, { withTheme: true })(withSnackbar(ActionSplit));
DisplayFactory.register("ActionSplit", withStyles(styles, { withTheme: true })(withSnackbar(ActionSplit)));
