package io.intino.alexandria.ui.pages;

import io.intino.alexandria.ui.displays.templates.WidgetTypeTemplate;

public class MicroSiteMobilePage extends AbstractMicroSiteMobilePage {
	public String page;

	public io.intino.alexandria.ui.Soul prepareSoul(io.intino.alexandria.ui.services.push.UIClient client) {
		return new io.intino.alexandria.ui.Soul(session, client) {
			@Override
			public void personify() {
				WidgetTypeTemplate component = new WidgetTypeTemplate(box);
				register(component);
				component.init();
			}
		};
	}
}