package io.intino.alexandria.http;

/** Standalone regression test; exercises the production validator and log formatter. */
public class ClientErrorEndpointTest {
    private static void check(boolean value) { if (!value) throw new AssertionError(); }
    public static void main(String[] args) {
        String metadata = "RangeError\t2\t1800000000000\troomTemplate.js:2:7130019";
        check(ClientErrorEndpoint.validRecord(metadata)); // old client
        check(ClientErrorEndpoint.validRecord(metadata + "\t"));
        String message = "Maximum call stack size exceeded";
        check(ClientErrorEndpoint.validRecord(metadata + "\t" + message));
        check(ClientErrorEndpoint.logRecord(metadata + "\t" + message).endsWith("message=\"" + message + "\""));
        check(!ClientErrorEndpoint.logRecord(metadata).contains("message="));
        check(ClientErrorEndpoint.validRecord(metadata + "\t" + "x".repeat(256)));
        check(!ClientErrorEndpoint.validRecord(metadata + "\t" + "x".repeat(257)));
        check(ClientErrorEndpoint.validRecord(metadata + "\t" + "界".repeat(85)));
        check(!ClientErrorEndpoint.validRecord(metadata + "\t" + "界".repeat(86)));
        for (String invalid : new String[]{"\nFAKE ERROR", "\rFAKE ERROR", "\tnewfield", "\u0000", "\u001b[31m", "\u2028", "\u202e"})
            check(!ClientErrorEndpoint.validRecord(metadata + "\t" + invalid));
        check(!ClientErrorEndpoint.validRecord("WrongType\t1\t1800000000000\t\tmessage"));
        check(!ClientErrorEndpoint.validRecord("Error\t0\t1800000000000\t\tmessage"));
        String secrets = "Failed https://example.test/a?token=URLSECRET email@mail.test password=SECRET access_token=TOKEN Authorization: Bearer abc.xyz cookie=COOKIE";
        check(ClientErrorEndpoint.validRecord(metadata + "\t" + secrets));
        String log = ClientErrorEndpoint.logRecord(metadata + "\t" + secrets);
        for (String secret : new String[]{"example.test", "URLSECRET", "mail.test", "SECRET", "TOKEN", "abc.xyz", "COOKIE"}) check(!log.contains(secret));
        check(ClientErrorEndpoint.logRecord(metadata + "\tCan't read \"length\" in C:\\test").contains("\\\"length\\\""));
        System.out.println("PASS: RangeError message, old clients, UTF-8 bounds, log injection rejection and server-side redaction");
    }
}
