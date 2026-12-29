package io.intino.konos.builder.codegeneration.accessor;

import io.intino.Configuration;
import io.intino.builder.CompilerConfiguration;
import io.intino.konos.builder.context.KonosException;
import org.apache.maven.artifact.versioning.ComparableVersion;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

final class AccessorVersionResolver {
	private final ArtifactoryConnector connector;
	private final Path localRepository;
	private final List<String> dependencies;

	AccessorVersionResolver(CompilerConfiguration configuration) {
		this(new ArtifactoryConnector(repositories(configuration)),
				Path.of(System.getProperty("maven.repo.local", Path.of(System.getProperty("user.home"), ".m2", "repository").toString())),
				configuration.currentDependencies());
	}

	AccessorVersionResolver(ArtifactoryConnector connector, Path localRepository, List<String> dependencies) {
		this.connector = connector;
		this.localRepository = localRepository;
		this.dependencies = dependencies == null ? List.of() : List.copyOf(dependencies);
	}

	List<Configuration.Repository> repositories() {
		return connector.repositories();
	}

	String resolve(String artifact) throws KonosException {
		for (String dependency : dependencies) {
			if (dependency == null || !dependency.startsWith(artifact + ":")) continue;
			String[] parts = dependency.split(":", -1);
			if (parts.length < 3 || !concrete(parts[2])) throw new KonosException("Invalid configured version for " + artifact + ": " + dependency);
			return parts[2];
		}
		String remote = latestRelease(connector.versions(artifact));
		if (remote != null) return remote;
		String local = latestRelease(localVersions(artifact));
		if (local != null) return local;
		throw new KonosException("Cannot resolve a release version for " + artifact
				+ ". Repositories: " + connector.repositories().stream().map(Configuration.Repository::identifier).toList()
				+ ". Local repository: " + localRepository
				+ (connector.failures().isEmpty() ? "" : ". Repository failures: " + connector.failures()));
	}

	private List<String> localVersions(String artifact) {
		String[] parts = artifact.split(":", -1);
		if (parts.length != 2) throw new IllegalArgumentException("Expected group:artifact coordinates: " + artifact);
		Path directory = localRepository.resolve(parts[0].replace('.', '/')).resolve(parts[1]);
		if (!Files.isDirectory(directory)) return List.of();
		try (var versions = Files.list(directory)) {
			return versions.filter(Files::isDirectory).filter(path -> {
				String name = parts[1] + "-" + path.getFileName();
				return Files.isRegularFile(path.resolve(name + ".pom")) && Files.isRegularFile(path.resolve(name + ".jar"));
			}).map(path -> path.getFileName().toString()).toList();
		} catch (IOException error) {
			return List.of();
		}
	}

	private static String latestRelease(List<String> versions) {
		return versions.stream().filter(AccessorVersionResolver::concrete)
				.filter(version -> !version.toUpperCase(Locale.ROOT).endsWith("-SNAPSHOT"))
				.max(Comparator.comparing(ComparableVersion::new)).orElse(null);
	}

	private static boolean concrete(String version) {
		return version != null && version.matches("[0-9][A-Za-z0-9._+\\-]*");
	}

	private static List<Configuration.Repository> repositories(CompilerConfiguration configuration) {
		var result = new ArrayList<Configuration.Repository>();
		if (configuration.repositories() != null) result.addAll(configuration.repositories());
		if (configuration.releaseDistributionRepository() != null) result.add(configuration.releaseDistributionRepository());
		if (configuration.snapshotDistributionRepository() != null) result.add(configuration.snapshotDistributionRepository());
		return result;
	}
}
