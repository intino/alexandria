package io.intino.konos.builder.codegeneration.accessor;

import io.intino.Configuration;
import org.xml.sax.helpers.DefaultHandler;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URLConnection;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class ArtifactoryConnector {
	private final List<Configuration.Repository> repositories;
	private final List<String> failures = new ArrayList<>();

	public ArtifactoryConnector(Configuration.Repository repository) {
		this(repository == null ? List.of() : List.of(repository));
	}

	public ArtifactoryConnector(List<Configuration.Repository> repositories) {
		this(repositories, true);
	}

	ArtifactoryConnector(List<Configuration.Repository> repositories, boolean defaults) {
		var unique = new LinkedHashMap<String, Configuration.Repository>();
		for (var repository : repositories)
			if (repository != null && repository.url() != null && !repository.url().isBlank())
				unique.putIfAbsent(repository.url().replaceAll("/+$", ""), repository);
		if (defaults) {
			for (var repository : List.of(
					repository("intino-maven", "https://artifactory.intino.io/artifactory/releases"),
					repository("intino-libraries", "https://artifactory.intino.io/artifactory/release-libraries"),
					repository("maven-central", "https://repo.maven.apache.org/maven2")))
				unique.putIfAbsent(repository.url(), repository);
		}
		this.repositories = List.copyOf(unique.values());
	}

	public List<Configuration.Repository> repositories() {
		return repositories;
	}

	public List<String> failures() {
		return List.copyOf(failures);
	}

	public List<String> versions(String artifact) {
		String[] coordinates = artifact.split(":", -1);
		if (coordinates.length != 2 || !coordinates[0].matches("[A-Za-z0-9_.-]+") || !coordinates[1].matches("[A-Za-z0-9_.-]+"))
			throw new IllegalArgumentException("Expected group:artifact coordinates: " + artifact);
		String path = coordinates[0].replace('.', '/') + "/" + coordinates[1] + "/maven-metadata.xml";
		Set<String> result = new LinkedHashSet<>();
		failures.clear();
		for (Configuration.Repository repository : repositories) {
			try {
				result.addAll(versions(repository, path));
			} catch (Exception error) {
				failures.add(repository.identifier() + ": " + error.getClass().getSimpleName());
			}
		}
		return List.copyOf(result);
	}

	private List<String> versions(Configuration.Repository repository, String path) throws Exception {
		URLConnection connection = URI.create(repository.url().replaceAll("/+$", "") + "/" + path).toURL().openConnection();
		connection.setConnectTimeout(2000);
		connection.setReadTimeout(2000);
		connection.setUseCaches(false);
		if (repository.user() != null && !repository.user().isBlank()) {
			String credentials = repository.user() + ":" + Objects.toString(repository.password(), "");
			connection.setRequestProperty("Authorization", "Basic " + Base64.getEncoder().encodeToString(credentials.getBytes(StandardCharsets.UTF_8)));
		}
		try (InputStream stream = connection.getInputStream()) {
			return extractVersions(stream);
		} finally {
			if (connection instanceof HttpURLConnection http) http.disconnect();
		}
	}

	private List<String> extractVersions(InputStream stream) throws Exception {
		var factory = DocumentBuilderFactory.newInstance();
		factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
		factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
		factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
		factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
		var parser = factory.newDocumentBuilder();
		parser.setErrorHandler(new DefaultHandler());
		var document = parser.parse(stream);
		var groups = document.getElementsByTagName("versions");
		List<String> result = new ArrayList<>();
		for (int index = 0; index < groups.getLength(); index++) {
			var children = groups.item(index).getChildNodes();
			for (int child = 0; child < children.getLength(); child++) {
				var node = children.item(child);
				if (!"version".equals(node.getNodeName())) continue;
				String value = node.getTextContent().strip();
				if (!value.isEmpty()) result.add(value);
			}
		}
		return result;
	}

	public static Configuration.Repository.Release repository(String identifier, String url) {
		return new Configuration.Repository.Release() {
			@Override public Configuration root() { return null; }
			@Override public Configuration.ConfigurationNode owner() { return null; }
			@Override public String identifier() { return identifier; }
			@Override public String url() { return url; }
			@Override public String user() { return null; }
			@Override public String password() { return null; }
			@Override public UpdatePolicy updatePolicy() { return UpdatePolicy.Daily; }
		};
	}
}
