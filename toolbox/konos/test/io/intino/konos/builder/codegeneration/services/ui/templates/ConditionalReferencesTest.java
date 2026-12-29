package io.intino.konos.builder.codegeneration.services.ui.templates;

import io.intino.itrules.FrameBuilder;
import io.intino.itrules.template.Template;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import javax.tools.ToolProvider;
import java.net.URLClassLoader;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;

import static io.intino.itrules.template.condition.predicates.Predicates.allTypes;
import static io.intino.itrules.template.outputs.Outputs.placeholder;
import static org.junit.Assert.assertEquals;

public class ConditionalReferencesTest {
	@Rule public TemporaryFolder temporary = new TemporaryFolder();

	@Test public void initializedConditionalBindsNestedBlocksAndControls() throws Exception {
		var panel = component("panel", true, false, "body")
				.add("component", component("errorBlock", true, false, "body", "panel").toFrame())
				.add("component", component("label", false, false, "body", "panel").toFrame());
		run(render(panel), "errorBlock.hide(); if (panel != body.panel || errorBlock != body.panel.errorBlock || label != body.panel.label) throw new AssertionError();");
	}

	@Test public void nestedConditionalBindsItsContainerWithoutBindingDeferredChildren() throws Exception {
		var conditional = component("panel", true, true, "body")
				.add("component", component("errorBlock", true, false, "body", "panel").toFrame());
		run(render(conditional), "if (panel != body.panel || errorBlock != null) throw new AssertionError();");
	}

	@Test public void ordinaryControlReferencesContinueToBind() throws Exception {
		run(render(component("label", false, false, "body", "panel")), "if (label != body.panel.label) throw new AssertionError();");
	}

	private static FrameBuilder component(String name, boolean block, boolean conditional, String... ancestors) {
		var result = new FrameBuilder("component", "child").add("name", name).add("owner", "Root");
		if (block) result.add("block");
		if (conditional) result.add("conditional");
		for (String ancestor : ancestors) result.add("ancestorsNotMe", ancestor);
		return result;
	}

	private static String render(FrameBuilder component) {
		var template = new Template() {
			@Override public List<io.intino.itrules.template.Rule> ruleSet() {
				var rules = new ArrayList<io.intino.itrules.template.Rule>();
				rules.add(rule().condition(allTypes("fixture")).output(placeholder("component", "conditionalReferences")));
				rules.addAll(new ComponentTemplate().ruleSet());
				return rules;
			}
		};
		return new io.intino.itrules.Engine(template).render(new FrameBuilder("fixture").add("component", component.toFrame()).toFrame());
	}

	private void run(String bindings, String checks) throws Exception {
		String code = "public class Root { static class Block { void hide() {} } static class Panel extends Block { Block errorBlock = new Block(); Block label = new Block(); } static class Body { Panel panel = new Panel(); } Body body; Panel panel; Block errorBlock; Block label; class Initializer { void init() { "
				+ bindings + " } } public void open() { body = new Body(); new Initializer().init(); " + checks + " } }";
		var directory = temporary.newFolder().toPath();
		var source = directory.resolve("Root.java");
		Files.writeString(source, code);
		assertEquals(code, 0, ToolProvider.getSystemJavaCompiler().run(null, null, null, "-d", directory.toString(), source.toString()));
		try (var loader = new URLClassLoader(new java.net.URL[]{directory.toUri().toURL()})) {
			Class<?> root = loader.loadClass("Root");
			root.getMethod("open").invoke(root.getConstructor().newInstance());
		}
	}
}
