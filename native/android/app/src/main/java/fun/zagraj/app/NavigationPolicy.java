package fun.zagraj.app;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

final class NavigationPolicy {

    static boolean isHttps(String value) {
        try {
            URI uri = new URI(value);
            return "https".equalsIgnoreCase(uri.getScheme())
                && uri.getHost() != null
                && uri.getRawUserInfo() == null
                && (uri.getPort() == -1 || uri.getPort() == 443);
        } catch (URISyntaxException | NullPointerException e) {
            return false;
        }
    }

    static boolean internal(String value) {
        if (!isHttps(value)) return false;
        String host = URI.create(value).getHost().toLowerCase(Locale.ROOT);
        return host.equals("zagraj.fun") || host.equals("www.zagraj.fun")
            || host.equals("zasieg.zagraj.fun");
    }

    static boolean isAuthNavigation(String value) {
        if (!isHttps(value)) return false;
        URI uri = URI.create(value);
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        String path = uri.getPath();
        return host.equals("accounts.google.com")
            || (path != null && path.startsWith("/auth/v1/authorize"));
    }

    static String start(boolean tv) {
        return tv ? "https://zagraj.fun/tv" : "https://zagraj.fun/";
    }
}
