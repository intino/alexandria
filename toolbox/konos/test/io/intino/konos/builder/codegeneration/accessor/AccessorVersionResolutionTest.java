package io.intino.konos.builder.codegeneration.accessor;

import com.sun.net.httpserver.HttpServer;
import io.intino.Configuration;
import io.intino.builder.CompilerConfiguration;
import io.intino.konos.builder.context.KonosException;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.File;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.junit.Assert.*;

public class AccessorVersionResolutionTest {
	@Rule public TemporaryFolder temporary = new TemporaryFolder();
	private static final String Artifact = "example.group:artifact.name";
	private static final String Metadata = "/example/group/artifact.name/maven-metadata.xml";
	private final Map<String, String> responses = new ConcurrentHashMap<>();
	private final List<String> requests = new CopyOnWriteArrayList<>();
	private HttpServer server;
	private String base;
	private Path local;

	@Before public void start() throws IOException {
		local = temporary.newFolder("repository").toPath();
		server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
		server.createContext("/", exchange -> {
			String path = exchange.getRequestURI().getPath();
			requests.add(path);
			String body = responses.get(path);
			int status = body == null ? 404 : 200;
			if (path.startsWith("/private/") && !"Basic dGVzdDp0ZXN0LXBhc3N3b3Jk".equals(exchange.getRequestHeaders().getFirst("Authorization"))) status = 401;
			byte[] bytes = Objects.toString(body, "Not found").getBytes(StandardCharsets.UTF_8);
			try (exchange) {
				exchange.sendResponseHeaders(status, bytes.length);
				exchange.getResponseBody().write(bytes);
			}
		});
		server.start();
		base = "http://127.0.0.1:" + server.getAddress().getPort();
	}

	@After public void stop() { if (server != null) server.stop(0); }

	@Test public void parsesMinifiedMetadataWithoutTruncatingTheFirstVersion() {
		responses.put("/one" + Metadata, metadata("1.0.0", "1.1.0"));
		assertEquals(List.of("1.0.0", "1.1.0"), connector("/one").versions(Artifact));
		assertEquals(List.of("/one" + Metadata), requests);
	}

	@Test public void continuesAfterMissingMalformedAndEmptyRepositoryMetadata() {
		responses.put("/bad" + Metadata, "<html>not metadata</broken>");
		responses.put("/empty" + Metadata, "<metadata><versioning><versions/></versioning></metadata>");
		responses.put("/ok" + Metadata, "<metadata>\n<versioning>\n<versions>\n<version>2.0.0</version>\n</versions>\n</versioning>\n</metadata>");
		var connector = connector("/missing", "/bad", "/empty", "/ok");
		assertEquals(List.of("2.0.0"), connector.versions(Artifact));
		assertEquals(4, requests.size());
		assertEquals(2, connector.failures().size());
	}

	@Test public void aggregatesVersionsFromAllRepositoriesAndUsesMavenOrdering() throws KonosException {
		responses.put("/one" + Metadata, metadata("1.2.0", "1.0-rc1", "1.0"));
		responses.put("/two" + Metadata, metadata("1.10.0", "9.0-SNAPSHOT", "", "${version}", "LATEST", "[2,3)"));
		assertEquals("1.10.0", resolver(connector("/one", "/two"), List.of()).resolve(Artifact));
	}

	@Test public void releaseIsNewerThanReleaseCandidate() throws KonosException {
		responses.put("/one" + Metadata, metadata("1.0-rc2", "1.0", "1.0-rc1"));
		assertEquals("1.0", resolver(connector("/one"), List.of()).resolve(Artifact));
	}

	@Test public void honoursConfiguredRepositoryCredentials() {
		responses.put("/private" + Metadata, metadata("3.0.0"));
		var connector = new ArtifactoryConnector(List.of(repository("/private", "test", "test-password")), false);
		assertEquals(List.of("3.0.0"), connector.versions(Artifact));
	}

	@Test public void prefersExplicitDependencyVersionWithoutNetworkLookup() throws KonosException {
		assertEquals("1.2.0", resolver(connector("/missing"), List.of(Artifact + ":1.2.0")).resolve(Artifact));
		assertTrue(requests.isEmpty());
	}

	@Test public void permitsExplicitSnapshotButNeverSelectsOneImplicitly() throws KonosException {
		assertEquals("1.2-SNAPSHOT", resolver(connector("/missing"), List.of(Artifact + ":1.2-SNAPSHOT")).resolve(Artifact));
		responses.put("/one" + Metadata, metadata("8.0-SNAPSHOT", "2.0"));
		assertEquals("2.0", resolver(connector("/one"), List.of()).resolve(Artifact));
	}

	@Test public void fallsBackToCompleteLocalArtifactsOnly() throws Exception {
		install("1.2.0", true);
		install("1.10.0", true);
		install("99.0.0", false);
		install("100.0-SNAPSHOT", true);
		assertEquals("1.10.0", resolver(connector("/missing"), List.of()).resolve(Artifact));
	}

	@Test public void failsClearlyInsteadOfReturningAnEmptyVersion() {
		try {
			resolver(connector("/missing"), List.of()).resolve(Artifact);
			fail("Unresolved dependency accepted");
		} catch (KonosException error) {
			assertTrue(error.getMessage(), error.getMessage().contains(Artifact));
			assertTrue(error.getMessage(), error.getMessage().contains("Local repository"));
			assertTrue(error.getMessage(), error.getMessage().contains("Repositories"));
		}
	}

	@Test public void rejectsEmptyOrDynamicExplicitDependencyVersion() {
		for (String version : List.of("", "${version}", "[1,2)", "LATEST")) {
			try {
				resolver(connector("/missing"), List.of(Artifact + ":" + version)).resolve(Artifact);
				fail(version);
			} catch (KonosException error) { assertTrue(error.getMessage().contains("Invalid configured version")); }
		}
		assertTrue(requests.isEmpty());
	}

	@Test public void usesProjectRepositoriesAndAddsLibraryRepositoryAsFallback() {
		var configuration = new CompilerConfiguration();
		configuration.addRepository(repository("/project", null, null));
		configuration.releaseDistributionRepository(repository("/distribution", null, null));
		configuration.snapshotDistributionRepository(repository("/snapshot-distribution", null, null));
		var repositories = new AccessorVersionResolver(configuration).repositories();
		assertEquals(base + "/project", repositories.getFirst().url());
		assertEquals(base + "/distribution", repositories.get(1).url());
		assertEquals(base + "/snapshot-distribution", repositories.get(2).url());
		assertTrue(repositories.stream().anyMatch(repository -> repository.url().endsWith("/release-libraries")));
	}

	@Test public void generatedPomContainsResolvedVersionAndItsResolutionRepository() throws Exception {
		String artifact = "io.intino.alexandria:rest-accessor";
		responses.put("/one/io/intino/alexandria/rest-accessor/maven-metadata.xml", metadata("3.1.8"));
		var generator = new PomGenerator(configuration(), resolver(connector("/one"), List.of()));
		File pom = generator.generate("rest", temporary.newFolder("rest#client"));
		assertDependencyVersion(pom, "rest-accessor", "3.1.8");
		assertTrue(Files.readString(pom.toPath()).contains(base + "/one"));
	}

	@Test public void neverWritesAnUnresolvedPom() throws Exception {
		File root = temporary.newFolder("rest#unresolved");
		try {
			new PomGenerator(configuration(), resolver(connector("/missing"), List.of())).generate("rest", root);
			fail("Invalid POM written");
		} catch (KonosException error) { assertTrue(error.getMessage().contains("rest-accessor")); }
		assertFalse(new File(root, "pom.xml").exists());
	}

	@Test public void resolvesDependenciesForEveryDynamicAccessorType() throws Exception {
		for (var type : Map.of("rest", "rest-accessor", "ui", "ui-framework", "messaging", "terminal-jms", "analytic", "led").entrySet()) {
			var versions = resolver(connector("/missing"), List.of("io.intino.alexandria:" + type.getValue() + ":2.3.4"));
			File pom = new PomGenerator(configuration(), versions).generate(type.getKey(), temporary.newFolder(type.getKey() + "#client"));
			assertDependencyVersion(pom, type.getValue(), "2.3.4");
		}
		assertTrue(requests.isEmpty());
	}

	@Test public void reportsPomWriteFailures() throws Exception {
		File parent = temporary.newFile("blocking-file");
		try {
			var versions = resolver(connector("/missing"), List.of("io.intino.alexandria:rest-accessor:3.1.8"));
			new PomGenerator(configuration(), versions).generate("rest", new File(parent, "rest#client"));
			fail("POM write failure ignored");
		} catch (KonosException error) { assertTrue(error.getMessage().contains("Could not generate rest accessor POM")); }
	}

	private ArtifactoryConnector connector(String... paths) {
		return new ArtifactoryConnector(Arrays.stream(paths).map(path -> (Configuration.Repository) repository(path, null, null)).toList(), false);
	}

	private AccessorVersionResolver resolver(ArtifactoryConnector connector, List<String> dependencies) {
		return new AccessorVersionResolver(connector, local, dependencies);
	}

	private void install(String version, boolean jar) throws IOException {
		Path path = local.resolve("example/group/artifact.name").resolve(version);
		Files.createDirectories(path);
		Files.writeString(path.resolve("artifact.name-" + version + ".pom"), "<project/>");
		if (jar) Files.write(path.resolve("artifact.name-" + version + ".jar"), new byte[0]);
	}

	private CompilerConfiguration configuration() {
		var configuration = new CompilerConfiguration();
		configuration.groupId("example");
		configuration.version("1.0.0");
		return configuration;
	}

	private Configuration.Repository.Release repository(String path, String user, String password) {
		return new Configuration.Repository.Release() {
			@Override public Configuration root() { return null; }
			@Override public Configuration.ConfigurationNode owner() { return null; }
			@Override public String identifier() { return path.substring(1); }
			@Override public String url() { return base + path; }
			@Override public String user() { return user; }
			@Override public String password() { return password; }
			@Override public UpdatePolicy updatePolicy() { return UpdatePolicy.Daily; }
		};
	}

	private static String metadata(String... versions) {
		return "<metadata><versioning><versions>" + Arrays.stream(versions).map(version -> "<version>" + version + "</version>").reduce("", String::concat) + "</versions></versioning></metadata>";
	}

	private static void assertDependencyVersion(File pom, String artifact, String expected) throws Exception {
		var document = DocumentBuilderFactory.newDefaultInstance().newDocumentBuilder().parse(pom);
		var dependencies = document.getElementsByTagName("dependency");
		for (int index = 0; index < dependencies.getLength(); index++) {
			var dependency = (org.w3c.dom.Element) dependencies.item(index);
			if (dependency.getElementsByTagName("artifactId").item(0).getTextContent().equals(artifact)) {
				assertEquals(expected, dependency.getElementsByTagName("version").item(0).getTextContent());
				return;
			}
		}
		fail("Dependency not found: " + artifact);
	}
}
