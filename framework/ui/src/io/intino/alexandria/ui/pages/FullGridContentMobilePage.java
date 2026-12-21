package io.intino.alexandria.ui.pages;

import io.intino.alexandria.ui.displays.templates.FullGridTemplate;

public class FullGridContentMobilePage extends AbstractFullGridContentMobilePage {

	public io.intino.alexandria.ui.Soul prepareSoul(io.intino.alexandria.ui.services.push.UIClient client) {
		return new io.intino.alexandria.ui.Soul(session, client) {
			@Override
			public void personify() {
				FullGridTemplate component = new FullGridTemplate(box);
				register(component);
				component.init();
			}
		};
	}
}