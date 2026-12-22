package io.intino.alexandria.http.server;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;

/** Standalone regression test; run with assertions enabled (-ea). */
public class SessionCookiePathTest {
	public static void main(String[] args) {
		Cookie created = cookie(null, null, null);
		assert created.getName().equals("federacion");
		assert created.getValue().equals("servlet-session");
		assert created.isHttpOnly() && created.getSecure();
		assert cookie(null, null, "existing") == null;
		assert cookie("other=value", null, "existing") == null;
		assert cookie("federacion=url-session", null, "existing").getValue().equals("url-session");
		assert cookie("fed%65racion=a%2Bb%20c&federacion=second", null, null).getValue().equals("a+b c");
		assert cookie("federacion=", null, null).getValue().isEmpty();
		assert cookie("federacion", null, null).getValue().isEmpty();
		assert cookie("app=url-session", "/app", null).getValue().equals("url-session");
		Cookie forwarded = cookie(null, "/app", null);
		assert forwarded.getName().equals("app") && forwarded.getPath().equals("/app");
		assert cookie("federacion=url-session", "/", null).getValue().equals("url-session");
		System.out.println("OK: URL session override, cookie reuse, new sessions and forwarded paths; no body access");
	}

	private static Cookie cookie(String query, String forwardedPath, String existingCookie) {
		List<Cookie> cookies = new ArrayList<>();
		HttpSession session = proxy(HttpSession.class, (method, args) -> {
			if (method.equals("getId")) return "servlet-session";
			throw new AssertionError(method);
		});
		HttpServletRequest raw = proxy(HttpServletRequest.class, (method, args) -> {
			switch (method) {
				case "getSession": return session;
				case "getQueryString": return query;
				case "getHeader": return "X-Forwarded-Path".equals(args[0]) ? forwardedPath : null;
				case "isSecure": return true;
				case "getParameter":
				case "getParameterMap":
				case "getInputStream":
				case "getReader":
				case "getParts": throw new AssertionError("Session cookie must not parse the body: " + method);
				default: throw new AssertionError(method);
			}
		});
		AlexandriaHttpRequest request = proxy(AlexandriaHttpRequest.class, (method, args) -> {
			if (method.equals("raw")) return raw;
			if (method.equals("cookie")) return existingCookie;
			throw new AssertionError(method);
		});
		HttpServletResponse rawResponse = proxy(HttpServletResponse.class, (method, args) -> {
			if (!method.equals("addCookie")) throw new AssertionError(method);
			cookies.add((Cookie) args[0]);
			return null;
		});
		AlexandriaHttpResponse response = proxy(AlexandriaHttpResponse.class, (method, args) -> {
			if (method.equals("raw")) return rawResponse;
			throw new AssertionError(method);
		});
		new AlexandriaHttpManager<>(null, request, response, null);
		assert cookies.size() <= 1;
		return cookies.isEmpty() ? null : cookies.get(0);
	}

	private interface Call {
		Object invoke(String method, Object[] args);
	}

	private static <T> T proxy(Class<T> type, Call call) {
		return type.cast(Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[]{type},
				(proxy, method, args) -> call.invoke(method.getName(), args)));
	}
}
