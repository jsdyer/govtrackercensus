export default {
  "title": "Gov Tracker Census",
  "intro": "Which government homepages request Adobe or Google services? Choose federal, provincial, territorial or municipal sites. See what appeared on one visit or compare dates. We open public homepages without signing in or choosing a consent option. A request alone cannot establish tracking.",
  "examples": ["Adobe", "Google Analytics", "Cloudflare", "Canada.ca", "omtrdc.net", "Privacy Commissioner", "robots-disallowed"],
  "eyebrow": "GOVERNMENT WEBSITES / NETWORK OBSERVATIONS",
  "accent": "#765039",
  "tint": "#f1e7df",
  "method": [
    "Each selected government homepage is visited in a fresh Chromium context, with no consent choices, login or other interaction. Robots restrictions and navigation failures remain explicit. The expanded sample includes all provincial and territorial government portals and selected municipalities. Older captures cover fewer sites. Visits can land on a redirect or language selector.",
    "Third-party means a different registrable domain, including private suffixes. It does not establish different ownership. The documented service signatures identify contact with analytics or tag-delivery domains; they do not prove personal-data collection, unlawful tracking or consent compliance.",
    "Cookie values, request bodies and URL query values are not retained. The archive contains destination hosts, paths, parameter names, resource types, response statuses and cookie metadata. Geography, browser version, timing and consent defaults can affect results.",
    "The diary compares subsequent captures. Initial capture is a baseline. A failed scan cannot demonstrate that a technology was removed."
  ],
  "id": "govtrackercensus",
  "explorer-title": "Explore homepage visits",
  "cadence": "Weekly automated collection. Source dates and capture dates are shown separately.",
  "facets": [
    {"key":"level","label":"Government level"},
    {"key":"services","label":"Recognized service"},
    {"key":"third_party_domains","label":"Other domain"},
    {
      "key": "jurisdiction",
      "label": "Region or federal"
    },
    {
      "key": "status",
      "label": "Scan result"
    }
  ],
  "columns": [
    {
      "key": "title",
      "label": "Institution"
    },
    {"key":"level","label":"Level"},
    {
      "key": "jurisdiction",
      "label": "Region or federal"
    },
    {
      "key": "status",
      "label": "Scan result"
    },
    {
      "key": "third_party_count",
      "label": "Other domains"
    },
    {
      "key": "services",
      "label": "Known service signatures"
    },
    {
      "key": "cookie_count",
      "label": "Cookies"
    }
  ],
  "related": [
    {
      "label": "Tracker X-Ray",
      "url": "https://coolcode.ca/trackerxray/"
    },
    {
      "label": "GC Subdomain Watch",
      "url": "https://coolcode.ca/gc-subdomain-watch/"
    }
  ]
};
