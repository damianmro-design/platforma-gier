package fun.zagraj.app;

public final class NavigationPolicyTest {
    private static void check(boolean result, String message) {
        if (!result) throw new AssertionError(message);
    }
    public static void main(String[] args) {
        String[] allowed = {"https://zagraj.fun/", "https://www.zagraj.fun/tv",
            "https://zasieg.zagraj.fun/?view=screen", "HTTPS://ZAGRAJ.FUN:443/tv"};
        for (String url : allowed) check(NavigationPolicy.internal(url), "allowed: " + url);
        String[] blocked = {"http://zagraj.fun", "https://zagraj.fun.evil.test",
            "https://evil.test/zagraj.fun", "https://zagraj.fun@evil.test",
            "https://evil.test@zagraj.fun", "https://zagraj.fun:444",
            "file:///data/local", "javascript:alert(1)", "content://zagraj.fun",
            "https://other.zagraj.fun/", "https://zagraj.fun%40evil.test/", "", null};
        for (String url : blocked) check(!NavigationPolicy.internal(url), "blocked: " + url);
        check(NavigationPolicy.isHttps("https://polowanienamilionera.pl"), "external HTTPS");
        check(NavigationPolicy.isAuthNavigation("https://accounts.google.com/o/oauth2/v2/auth"), "google");
        check(NavigationPolicy.isAuthNavigation("https://example.supabase.co/auth/v1/authorize?provider=google"), "supabase");
        check(NavigationPolicy.start(true).endsWith("/tv"), "TV start");
        check(NavigationPolicy.start(false).equals("https://zagraj.fun/"), "phone start");
        System.out.println("NavigationPolicy: 22/22 PASS");
    }
}
