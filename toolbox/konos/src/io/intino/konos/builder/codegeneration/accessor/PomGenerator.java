package io.intino.konos.builder.codegeneration.accessor;

import io.intino.Configuration;
import io.intino.builder.CompilerConfiguration;
import io.intino.itrules.Frame;
import io.intino.itrules.FrameBuilder;
import io.intino.konos.builder.context.CompilationContext;
import io.intino.konos.builder.context.KonosException;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.Locale;
import java.util.UUID;

public class PomGenerator {
	private final CompilerConfiguration conf;
	private final AccessorVersionResolver versions;

	public PomGenerator(CompilationContext context) {
		this(context.configuration());
	}

	PomGenerator(CompilerConfiguration configuration) {
		this(configuration, new AccessorVersionResolver(configuration));
	}

	PomGenerator(CompilerConfiguration configuration, AccessorVersionResolver versions) {
		this.conf = configuration;
		this.versions = versions;
	}

	public File generate(String serviceType, File dir) throws KonosException {
		return createPom(dir, serviceType, conf.groupId().toLowerCase(Locale.ROOT), dir.getName().split("#")[1], conf.version());
	}

	private File createPom(File root, String serviceType, String group, String artifact, String version) throws KonosException {
		try {
			String dependencyVersion = versionOf(serviceType);
			final FrameBuilder builder = new FrameBuilder("pom")
					.add("group", group)
					.add("artifact", artifact)
					.add("version", version);
			for (var repository : versions.repositories())
				buildRepoFrame(builder, repository, false, repository instanceof Configuration.Repository.Snapshot);
			if (conf.releaseDistributionRepository() != null)
				buildRepoFrame(builder, conf.releaseDistributionRepository(), true, false);
			if (conf.snapshotDistributionRepository() != null)
				buildRepoFrame(builder, conf.snapshotDistributionRepository(), true, true);
			builder.add("dependency", new FrameBuilder(serviceType).add("value", "").add("version", dependencyVersion).toFrame());
			final File pomFile = new File(root, "pom.xml");
			write(builder, pomFile);
			return pomFile;
		} catch (Exception e) {
			throw new KonosException("Could not generate " + serviceType + " accessor POM: " + e.getMessage(), e);
		}
	}

	public String coors(File dir) {
		return String.join(":", conf.groupId().toLowerCase(Locale.ROOT), dir.getName().split("#")[1].toLowerCase(Locale.ROOT), conf.version());
	}

	private String versionOf(String serviceType) throws KonosException {
		String artifact = switch (serviceType) {
			case "rest" -> "io.intino.alexandria:rest-accessor";
			case "ui" -> "io.intino.alexandria:ui-framework";
			case "messaging" -> "io.intino.alexandria:terminal-jms";
			case "analytic" -> "io.intino.alexandria:led";
			default -> throw new KonosException("Unsupported accessor service type: " + serviceType);
		};
		return versions.resolve(artifact);
	}

	private void write(FrameBuilder builder, File pomFile) throws IOException {
		Files.createDirectories(pomFile.toPath().getParent());
		Files.writeString(pomFile.toPath(), new AccessorPomTemplate().render(builder.toFrame()));
	}

	private void buildRepoFrame(FrameBuilder builder, Configuration.Repository r, boolean isDistribution, boolean snapshot) {
		builder.add("repository", createRepositoryFrame(r, isDistribution, snapshot));
	}

	private Frame createRepositoryFrame(Configuration.Repository repository, boolean isDistribution, boolean snapshot) {
		FrameBuilder builder = new FrameBuilder("repository")
				.add("name", repository.identifier())
				.add("random", UUID.randomUUID().toString())
				.add("url", repository.url());
		if (isDistribution) builder.add("distribution");
		else builder.add("resolution");
		if (snapshot) builder.add("snapshot");
		return builder.toFrame();
	}
}
