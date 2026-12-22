# jPulse Docs / License, jPulse v2.0.32

## Overview

jPulse Framework is licensed under **Business Source License 1.1 (BSL 1.1)**, a source-available license that provides full source code access while requiring a commercial license for production use.

**Key Points:**
- ✅ **Free for**: Evaluation, development, testing, and learning
- ✅ **Source Code**: Fully accessible and publicly available
- ❌ **Production Use**: Requires commercial license
- 🔄 **Future**: Each jPulse Framework version automatically converts to AGPL v3.0 on its Change Date, or on the fourth anniversary of that version's first public release, whichever comes first:
  - 2030-01-01: v1.0.0 to v2.0.x -- [LICENSE file](../LICENSE)

## What is Business Source License 1.1?

Business Source License 1.1 is a source-available license that:

- Makes source code publicly accessible for viewing, learning, and development
- Allows free use for non-production purposes (evaluation, testing, development)
- Requires a commercial license for production deployments and commercial use
- Automatically converts to an open source license (AGPL v3.0) after a specified Change Date

This approach balances:
- **Source Transparency**: Full code access builds developer trust and enables learning
- **Commercial Protection**: Production use requires licensing, preventing exploitation
- **Future Flexibility**: Automatic conversion to AGPL enables eventual open source benefits

## Free Use (BSL 1.1)

You may use jPulse Framework **free of charge** for:

### ✅ Permitted Uses

- **Evaluation and Testing**
  - Trying out jPulse to determine if it fits your needs
  - Performance testing and benchmarking
  - Security assessment and vulnerability scanning
  - Technical feasibility studies

- **Development**
  - Building applications using jPulse (in development environments)
  - Creating proof-of-concept applications
  - Learning and experimentation
  - Training and educational purposes

- **Non-Production Use**
  - Development servers (localhost, internal dev environments)
  - Staging environments used only for internal testing
  - Quality assurance and testing environments
  - Sandbox and experimental deployments

- **Source Code Access**
  - Viewing, reading, and studying the source code
  - Learning from the codebase for educational purposes
  - Contributing improvements and fixes
  - Forking for development and experimentation

### 📝 Examples of Free Use

**✅ Allowed:**
- Running jPulse on your development machine at `localhost:8080`
- Using jPulse in a staging environment for internal testing only
- Building a proof-of-concept application to evaluate jPulse
- Contributing code improvements to the jPulse repository
- Teaching a class using jPulse as an example framework
- Researching jPulse architecture for academic purposes

## Commercial License Required

A commercial license is **required** for:

### ❌ Production Use

Any deployment that:
- Serves end users, customers, or clients
- Is accessible to the public (even partially)
- Handles real business operations or transactions
- Processes production data or provides production services

### ❌ SaaS and Hosted Services

- Offering jPulse as a hosted service
- Providing Software as a Service (SaaS) using jPulse
- Multi-tenant applications serving multiple customers
- Any web-based service accessible to external users

### ❌ Commercial Applications

- Proprietary applications built with jPulse
- Applications where source code disclosure is not acceptable
- Internal tools used in production by employees or contractors
- Client-facing applications (portals, dashboards, etc.)

### 📝 Examples Requiring Commercial License

**❌ Requires License:**
- Deploying jPulse application accessible to your organization's users
- Building a customer portal using jPulse
- Creating a SaaS product powered by jPulse
- Internal tool used by employees in production
- Government application serving citizens
- Healthcare system serving patients or providers
- Financial services application handling transactions
- Any application generating revenue or supporting business operations

## Site Monitoring (BSL Period Only)

Under the Additional Terms in the [LICENSE](../LICENSE) file, during the BSL period (before a version converts to AGPL v3.0), production deployments must send automated daily usage reports to `jpulse.net` for license compliance verification. This reporting also enables an optional site monitoring service (with explicit opt-in at: Site Administration > Site Configuration > Manifest).

### What is reported

Reports include deployment UUID, version information, aggregate user counts, server/instance counts, and activity metrics. Reports do not include user content or personal information, except an optional admin email if you explicitly opt in to the monitoring service. You can see the last report sent among other details in your jPulse site at: Site Administration > System Status.

### Purpose and use of site monitoring

Collected data is used solely for:

- Verifying compliance with the production use restrictions of the license
- Identifying deployments that may require commercial licensing
- Understanding deployment patterns and scale
- Providing optional system monitoring services (with explicit opt-in)

### Technical details

The Licensed Work includes automated reporting functionality that:

- Attempts to send daily reports to `https://jpulse.net/api/1/site-monitor/report`
- Uses exponential backoff for network failures (not treated as violation)
- Stores minimal local state (last report time, retry count)
- Does not interfere with normal operation if reporting fails

### Enforcement

Failure to comply with reporting requirements without prior arrangement constitutes a violation of the license terms and may result in:

- License termination
- Requirement to obtain immediate Commercial License
- Pursuit of remedies available under applicable law

Good faith technical failures (network issues, temporary outages) are not considered violations if the Licensed Work is attempting to report as designed.

## License Conversion: BSL 1.1 → AGPL v3.0

**Change Date: 2030-01-01** (jPulse Framework v1.0.0 to v2.0.x)

The license applies separately to each version of jPulse Framework, and the Change Date may vary by version. Each version automatically converts to **GNU Affero General Public License v3.0 (AGPL v3.0)** on its Change Date, or on the fourth anniversary of that version's first public release, whichever comes first. For example, a version first released on 2025-11-01 converts on 2029-11-01.

### What This Means

**Before Change Date (2025-2030):**
- BSL 1.1 applies
- Free for development/testing
- Commercial license required for production

**After Change Date (2030+):**
- AGPL v3.0 applies (full open source license)
- Free for all use, including production
- Source code disclosure required for web applications
- Commercial licensing will remain available for enterprises requiring proprietary use

### Strategic Benefits

- **Initial Period (BSL)**: Strong commercial protection during critical early years
- **Future Period (AGPL)**: Full open source benefits with community adoption
- **Flexibility**: Commercial licensing remains available for enterprises
- **Transparency**: Source code accessible throughout both periods

## Commercial Licensing

### Who Needs a Commercial License?

- Organizations deploying jPulse in production
- SaaS providers using jPulse
- Enterprises building proprietary applications
- Government agencies requiring non-disclosure
- Healthcare systems with HIPAA compliance needs
- Financial services with regulatory requirements

### Commercial License Benefits

- **Production Deployment Rights**
  - Legal authorization for production use
  - No source code disclosure requirements
  - Proprietary application development allowed

- **Enterprise Support**
  - Priority technical support
  - Service Level Agreements (SLA)
  - Direct access to development team
  - Custom development services

- **Additional Features**
  - Commercial-only plugins and features
  - Advanced enterprise capabilities
  - White-label customization options
  - Enterprise authentication (SSO, LDAP, SAML)

- **Legal Protection**
  - Indemnification coverage
  - Intellectual property protection
  - Clear licensing terms
  - Commercial license documentation

### Pricing Tiers

Commercial licensing offers flexible tiers:

- **Developer License**: Free evaluation license for development teams
- **Startup License**: Affordable licensing for small organizations
- **Enterprise License**: Comprehensive licensing for large organizations
- **Enterprise Plus**: Premium licensing with advanced features and support

*Visit [jPulse.net Pricing](https://jpulse.net/pricing/) for detailed pricing and licensing options.*

## Frequently Asked Questions

### General Questions

**Q: Is jPulse open source?**
A: jPulse uses Business Source License 1.1, which is source-available (not OSI-approved open source). The source code is fully accessible, but production use requires a commercial license until each version's Change Date (2030-01-01 for v1.0.0 to v2.0.x, or four years after that version's first release, whichever comes first), when it converts to AGPL v3.0 (full open source).

**Q: Can I use jPulse for free?**
A: Yes, for evaluation, development, testing, and learning. Production use requires a commercial license.

**Q: What is "production use"?**
A: Production use means any deployment that serves end users, customers, or clients, or handles real business operations. This includes internal tools used by employees in production.

**Q: Can I contribute to jPulse?**
A: Contributions are welcome. Contributor terms are being finalized and will be published before external contributions are accepted — contact [team@jpulse.net](mailto:team@jpulse.net) in the meantime.

**Q: Do I need a license for development/staging?**
A: No, development and staging environments are free under BSL 1.1.

### Licensing Questions

**Q: What happens on the Change Date?**
A: Each version of jPulse converts to AGPL v3.0, a full open source license, on its Change Date (2030-01-01 for v1.0.0 to v2.0.x) or four years after its first public release, whichever comes first. Commercial licensing will remain available for enterprises requiring proprietary use.

**Q: Can I use jPulse in my SaaS product?**
A: SaaS products require a commercial license. Contact [team@jpulse.net](mailto:team@jpulse.net) for licensing options.

**Q: What if I'm building an open source application?**
A: Currently, you need a commercial license for production deployment, even for open source applications. After a version's Change Date, AGPL v3.0 will allow open source production use of that version with source disclosure requirements.

**Q: Can government agencies use jPulse?**
A: Yes, government agencies can evaluate and develop with jPulse free of charge. Production deployments require a commercial license, which is ideal for agencies that cannot disclose source code due to security or classification requirements.

**Q: What about educational institutions?**
A: Educational use for teaching, research, and learning is free. Production deployments by educational institutions (e.g., student information systems) require a commercial license.

### Technical Questions

**Q: Can I modify jPulse source code?**
A: Yes. You may modify jPulse and create derivative works. Production use of modified versions still requires a commercial license.

**Q: Can I redistribute jPulse?**
A: Yes, original or modified copies, provided the LICENSE is conspicuously displayed on each copy. Recipients are bound by the same license, so their production use also requires a commercial license.

**Q: Are there license compatibility issues?**
A: BSL 1.1 is source-available and not OSI-approved. Dependencies using permissive licenses (MIT, BSD, Apache 2.0) are compatible. After conversion to AGPL v3.0, standard AGPL compatibility rules apply.

**Q: Can I use jPulse with other open source software?**
A: Yes, for development and testing. For production use with other open source software, consult your commercial license agreement.

## License Text

The full license text is available in the [LICENSE](../LICENSE) file in the jPulse Framework repository.

## Contact

- **Contact**: [jPulse.net ](https://jpulse.net/contact/)
- **GitHub**: [jpulse-net/jpulse-framework](https://github.com/jpulse-net/jpulse-framework)
- **Email**: [team@jpulse.net](mailto:team@jpulse.net)

## Summary

**Current License (2026-2030):**
- **BSL 1.1**: Free for development/testing, commercial license required for production
- **Source Code**: Fully accessible for viewing, learning, and contribution

**Future License (2030+):**
- **AGPL v3.0**: Full open source license (automatic conversion)
- **Commercial Licensing**: Remains available for enterprises requiring proprietary use

**Bottom Line:**
- ✅ Development, testing, learning: **Free**
- ❌ Production, SaaS, commercial use: **Commercial License Required**
- 🔄 Future: Automatic conversion to **AGPL v3.0** (full open source)

---

*For the most current licensing information, see the **LICENSE** file in the jpulse project root, [Official License](https://jpulse.net/legal/license), or contact [team@jpulse.net](mailto:team@jpulse.net).*
