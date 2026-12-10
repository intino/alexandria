import io.intino.alexandria.jmx.JMXServer;

public class JMXServerTest {

	public static void main(String[] args) {
		JMXServer server = new JMXServer("");
		server.registerMBean("SimpleStandard", null);
	}
}
