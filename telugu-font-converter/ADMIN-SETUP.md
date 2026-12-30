# Admin authentication setup

Login is disabled until these Production variables/secrets are configured in Cloudflare Pages project telugu-font-converter:

- ADMIN_EMAIL — administrator email address.
- ADMIN_PASSWORD_HASH — lowercase hexadecimal SHA-256 hash of a strong password (secret).
- SESSION_SECRET — cryptographically random secret of at least 32 bytes (secret).

Generate a password hash locally without sharing the password:

    printf %s 'YOUR-STRONG-ADMIN-PASSWORD' | sha256sum

Generate a session secret:

    openssl rand -hex 32

Add these under Cloudflare Dashboard → Workers & Pages → telugu-font-converter → Settings → Variables and Secrets, then redeploy.

Admin URL: https://fonts.kmediatelugu.com/admin/

The current panel provides authentication and a basic landing page only. Visitor analytics, font mapping management, ad settings, and SEO controls are not connected yet. Never commit credentials or secrets to GitHub.