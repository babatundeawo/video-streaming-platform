# Security

Please report a vulnerability privately through the repository's **Security** tab (**Report a vulnerability**) rather than a public issue.

Access control lives in `firestore.rules` and is covered by `tests/rules`. The Firebase web settings and the Cloudinary upload preset name are visible in the published site by design; they are identifiers, not passwords.
