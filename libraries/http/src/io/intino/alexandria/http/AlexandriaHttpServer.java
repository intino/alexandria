package io.intino.alexandria.http;

import io.intino.alexandria.exceptions.AlexandriaException;
import io.intino.alexandria.http.javalin.JavalinHttpRouter;
import io.intino.alexandria.http.pushservice.PushService;
import io.intino.alexandria.http.security.AlexandriaSecurityManager;
import io.intino.alexandria.http.security.NullSecurityManager;
import io.intino.alexandria.http.server.AlexandriaHttpManager;
import io.intino.alexandria.http.server.AlexandriaHttpRouter;
import io.intino.alexandria.logger.Logger;
import io.javalin.Javalin;
import io.javalin.config.JavalinConfig;
import io.javalin.config.StaticFilesConfig;
import io.javalin.http.Context;
import io.javalin.http.ExceptionHandler;
import io.javalin.http.staticfiles.Location;
import io.javalin.http.staticfiles.ResourceHandler;
import io.javalin.http.staticfiles.StaticFileConfig;
import io.javalin.security.RouteRole;
import jakarta.servlet.MultipartConfigElement;
import jakarta.servlet.ServletException;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.net.URISyntaxException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.function.Consumer;

public class AlexandriaHttpServer<R extends AlexandriaHttpRouter<?>> {
	private static final int MaxRequestHeaderSize = 32 * 1024;
	private AlexandriaSecurityManager securityManager = new NullSecurityManager();
	protected final List<String> webDirectories = new ArrayList<>();
	protected final long maxResourceSize;
	protected PushService<?, ?> pushService;
	protected Javalin service;
	protected int port;
	private boolean started = false;

	protected static final String WebDirectory = "/www";
	protected static final long MaxResourceSize = 100 * 1024 * 1024; // 100MB

	public AlexandriaHttpServer(int port) {
		this(port, WebDirectory);
	}

	public AlexandriaHttpServer(int port, String webDirectory) {
		this(port, webDirectory, MaxResourceSize);
	}

	public AlexandriaHttpServer(int port, String webDirectory, long maxResourceSize) {
		this.port = port;
		this.webDirectories.add(webDirectory);
		this.maxResourceSize = maxResourceSize;
	}

	public Javalin service() {
		return service;
	}

	public AlexandriaHttpServer<?> start() {
		if (started) return this;
		init();
		service.start(port);
		started = true;
		return this;
	}

	public int activeThreadCount() {
		return service.jettyServer().threadPool().getThreads();
	}

	public void stop() {
		try {
			if (service != null) service.stop();
		} finally {
			if (pushService != null) pushService.stopSessionCleanup();
			service = null;
		}
	}

	public String webDirectory() {
		return webDirectories.isEmpty() ? null : webDirectories.get(0);
	}

	public void add(String webDirectory) {
		this.webDirectories.add(webDirectory);
	}

	public void secure(AlexandriaSecurityManager manager) {
		this.securityManager = manager;
	}

	public R route(String path) {
		init();
		R router = createRouter(path);
		router.push(pushService);
		router.whenRegisterPushService(pushServiceConsumer());
		router.whenValidate(manager -> securityManager.check(manager.fromQuery("hash"), manager.fromQuery("signature")));
		return router;
	}

	public <T extends Exception> void handle(Class<T> exceptionClass, ExceptionHandler<? super T> handler) {
		init();
		service.unsafe.routes.exception(exceptionClass, handler);
	}

	public interface ResourceCaller<SM extends AlexandriaHttpManager<?>> {
		void call(SM manager) throws AlexandriaException, ServletException, IOException;
	}

	protected R createRouter(String path) {
		init();
		return (R) new JavalinHttpRouter<>(service, path, webDirectories);
	}

	protected void init() {
		if (service != null) return;
		service = create(webDirectories, maxResourceSize);
		ClientErrorEndpoint.register(service, ctx -> {
			if (ctx.req().getUserPrincipal() != null) return "user:" + ctx.req().getUserPrincipal().getName();
			String path = ctx.header("X-Forwarded-Path");
			String cookieName = path == null || path.replace("/", "").isEmpty() ? "federacion" : path.replace("/", "");
			String sessionId = ctx.cookie(cookieName);
			if (sessionId != null && pushService != null && pushService.existsSession(sessionId)) return "session:" + sessionId;
			jakarta.servlet.http.HttpSession session = ctx.req().getSession(false);
			return session == null ? null : "session:" + session.getId();
		});
	}

	private Consumer<PushService<?, ?>> pushServiceConsumer() {
		return (pushService) -> AlexandriaHttpServer.this.pushService = pushService;
	}

	private static Javalin create(List<String> webDirectories, long maxResourceSize) {
		Javalin result = Javalin.create(config -> {
			register(webDirectories, config);
			ResourceHandler defaultHandler = config.unsafe.resourceHandler;
			config.http.maxRequestSize = maxResourceSize;
			config.resourceHandler(new ResourceHandler() {
				@Override
				public boolean canHandle(Context context) {
					return defaultHandler == null || defaultHandler.canHandle(context);
				}

				@Override
				public boolean handle(Context context) {
					InputStream inputStream = locate(context, webDirectories);
					if (inputStream != null) {
						String contentType = MimeTypes.getFromFilename(context.path());
						context.result(inputStream);
						if (contentType != null) context.contentType(contentType);
						return true;
					}
					return defaultHandler != null && defaultHandler.handle(context);
				}

				@Override
				public boolean addStaticFileConfig(StaticFileConfig config) {
					return defaultHandler != null && defaultHandler.addStaticFileConfig(config);
				}

				@Override
				public java.util.Set<RouteRole> resourceRouteRoles(Context context) {
					return defaultHandler != null ? defaultHandler.resourceRouteRoles(context) : Collections.emptySet();
				}
			});
		});
		result.unsafe.routes.before(ctx -> {
			MultipartConfigElement multipartConfig = new MultipartConfigElement("", maxResourceSize, Double.valueOf(maxResourceSize*1.5).longValue(), -1);
			ctx.req().setAttribute("org.eclipse.jetty.multipartConfig", multipartConfig);
		});
		result.unsafe.routes.exception(Exception.class, (exception, context) -> Logger.error(exception));
		result.unsafe.jetty.modifyHttpConfiguration(configuration -> configuration.setRequestHeaderSize(MaxRequestHeaderSize));
		return result;
	}

	private static void register(List<String> webDirectories, JavalinConfig config) {
		webDirectories.forEach(wd -> register(wd, config));
	}

	private static void register(String webDirectory, JavalinConfig config) {
		if (isInClasspath(webDirectory)) config.staticFiles.add(webDirectory, Location.CLASSPATH);
		else config.staticFiles.add(webDirectory, Location.EXTERNAL);
	}

	private static InputStream locate(Context context, List<String> webDirectories) {
		String filePath = context.path();
		for (String webDirectory : webDirectories) {
			String dir = webDirectory.endsWith("/") ? webDirectory.substring(0, webDirectory.length() - 1) : webDirectory;
			InputStream result = AlexandriaHttpServer.class.getClassLoader().getResourceAsStream(dir + filePath);
			if (result == null) result = localFileStream(dir, filePath);
			if (result != null) return result;
		}
		return null;
	}

	private static InputStream localFileStream(String webDirectory, String filePath) {
		try {
			File file = new File(webDirectory, filePath);
			if (!file.exists()) file = new File(webDirectory, filePath.replace("/_alexandria-displays", ""));
			return file.exists() ? file.toURI().toURL().openStream() : null;
		} catch (IOException e) {
			Logger.error(e);
			return null;
		}
	}

	private static void addDevEnvironment(StaticFilesConfig staticFiles) {
		try {
			File file = new File(AlexandriaHttpServer.class.getClassLoader().getResource("").toURI().toURL().getFile(), "..");
			if (!file.exists()) return;
			staticFiles.add(file.getAbsolutePath(), Location.EXTERNAL);
		} catch (MalformedURLException | URISyntaxException ignored) {
		}
	}

	private static boolean isInClasspath(String path) {
		if (path == null) return false;
		return AlexandriaHttpServer.class.getClassLoader().getResourceAsStream(path) != null;
	}

}
