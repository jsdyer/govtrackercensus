# Gov Tracker Census

Compare Adobe, Google, other domains and cookies across saved Canadian government homepage visits. Open individual requests and see how missing scans affect the comparison.

Open https://coolcode.ca/govtrackercensus/

<!-- coolcode:guide -->
Search the expanded sample by institution, service or cookie. Choose Municipal for city and regional homepages including Halifax, Vancouver and the Township of Langley. Provincial and Territorial include each main government portal. A blocked visit stays visible. Open Compare dates to follow Google Analytics, Adobe, a domain or a cookie across saved visits. Check how many homepages were available both times. Choose an institution to compare what appeared on each date, or open a chart cell for the recorded requests. A request alone cannot establish tracking.
Try Visitor performance and select Information Commissioner. Compare third-party domains on two visits, then check how many days the phone reporting windows share. The phone times cover the full site.
<!-- /coolcode:guide -->

## [Visitor performance](https://coolcode.ca/govtrackercensus/performance/)

Select any homepage with two successful visits. Compare distinct third-party domains, recognized service names or cookie names and inspect the underlying evidence. The archive preserves visit times in UTC. A star marks visits without a covering phone window.

The build generates history/visits.json from the same verified captures used for Compare dates. The browser reads [GovGrade’s saved CrUX series](https://coolcode.ca/govgrade/performance/captures/crux.json) on entry. Each successful visit matches the exact final HTTPS origin and earliest-ending 28-day interval containing the visit date. The configured homepage URL and origin must both remain consistent. The phone metric is the 75th percentile of Largest Contentful Paint across all eligible pages on that origin. Identical windows have no independent change, and overlapping windows share observations. A desktop homepage visit cannot explain a change in phone performance. The page preserves visit comparisons when the phone archive is unavailable.

No new key, visitor lookup or schedule is involved. New eligible sites and dates appear from the existing collectors. Edit the optional shortcut IDs in web/performance/compare.mjs. The selected comparison lives in the URL fragment.

## Sources and interpretation

The December 8 expansion draws distinct federal hosts from the [Government of Canada directory](https://www.canada.ca/en/government/dept.html) and adds municipal sites identified on their own public homepages. The [reviewed list](config/sites.json) fixes the exact pages between visits. It includes Crown corporations, museums and tribunals. Compare the same institutions across dates because changes in coverage can move the totals. Earlier snapshots have no observation for newly added pages.

Up to four independent browser workers share the list. Pages on the same configured hostname stay on one worker. Each visit still checks robots rules and opens a fresh context.

The earlier expansion added the remaining provincial and territorial portals and 18 selected municipalities to the original 15 federal, BC and Nova Scotia pages. [Explore municipal visits](https://coolcode.ca/govtrackercensus/#level=Municipal) or [compare provincial visits](https://coolcode.ca/govtrackercensus/history/#kind=provider&value=Google&level=Provincial). Older snapshots retain their original coverage. An institution outside the earlier sample has no earlier result. Each configured URL is visited in a fresh Chromium context, with no consent choices, login or other interaction. Robots restrictions and navigation failures remain explicit. This is a homepage sample, not a census of every government website.

The first expanded capture on 6 December 2026 completed 38 of 44 visits, including 17 of 18 municipal pages. Vancouver, Yukon and Nunavut had unavailable robots rules. BC Laws disallowed the visit. Prince Edward Island returned a verification page and the Northwest Territories visit timed out. Later runs check these URLs again.

Third-party means a different registrable domain, including private suffixes. It does not establish different ownership. The documented service signatures identify contact with analytics or tag-delivery domains; they do not prove personal-data collection, unlawful tracking or consent compliance.

Cookie values, request bodies and URL query values are not retained. The archive contains destination hosts, paths, parameter names, resource types, response statuses and cookie metadata. Geography, browser version, timing and consent defaults can affect results.

The diary compares subsequent captures. Initial capture is a baseline. A failed scan cannot demonstrate that a technology was removed.

Add official HTTPS homepages in `config/sites.json` with a unique stable ID, institution name and jurisdiction. Use a `municipal-` ID prefix for municipalities, Federal for federal sites and the full province or territory name otherwise. Keep prior IDs stable and check redirects and verification screens after collection. A push changing this list triggers a new GitHub-hosted scan, tests and publication. Recheck both level filters and archive comparisons.

Edit the starter search terms in `web/config.mjs`. The browser recounts matching institutions in each snapshot and hides empty examples. Searches also cover saved request paths, parameter names and cookie names. The domain and service filters match exact recorded labels. Examples matching a complete service label use that filter. Other examples run a text search. Destination counts retain attempted requests, including failed or malformed hosts.

## Compare visits

The [comparison chart](https://coolcode.ca/govtrackercensus/history/) follows one recognized service, provider group, other domain or cookie name. A provider group uses the leading brand in the saved service labels. Review that grouping and the quick examples in `web/history/history.mjs` when adding signatures. Multiple matches on one page count once. A question mark means the visit could not establish presence or absence. A dash means the homepage was outside the selected sample on that date.

[Compare Google Analytics on December 1 and 2](https://coolcode.ca/govtrackercensus/history/#kind=service&value=Google+Analytics&from=2026-12-01T11%3A32%3A41Z&to=2026-12-02T07%3A02%3A36Z&site=ns-legislature). The number of matches fell from three to two. The Nova Scotia Legislature scan became unavailable. Among the twelve homepages successfully checked at the same URL both times, the same two matched. The archive cannot establish that the Legislature removed anything.

Each build checks the saved archive checksums, embeds a small comparison index in the history page and lists the two canonical pages in the sitemap. A cell opens the corresponding compressed visit from this site. The view and selected comparison travel in the URL fragment. Date comparisons use successful observations at both endpoints with the same institution ID and configured URL. Review method and signature changes, redirects and failed requests in the underlying captures. Changes in the snapshot diary include timestamp differences and do not measure changes in technology.

## Collection and archive

Schedule: **Weekly** (`17 9 * * 2`, UTC). GitHub schedules are best effort. Scheduled and manual runs collect, validate, commit dated snapshots and deploy. A first code push also collects if no saved dataset exists; pushes changing the collector, source configuration or source dependencies collect again to verify the change. Other code pushes rebuild the saved dataset offline. Every build checks the syntax of all Python entry points, including collector code that an offline build would otherwise skip.

`data/current.json` contains the latest normalized source records and metadata. `archive/YYYY-MM/*.json.gz` retains distinct captured versions; `data/history.json` lists them. Identical data checks update the check time without manufacturing a change. An initial capture is labelled baseline. Archive data is tracked in Git and does not expire with Actions artifacts. The site has snapshot selection, filtering, source detail, CSV export and an RSS change feed.

The default build needs no network. Failed source validation does not replace the published dataset. Optional `HEALTHCHECKS_PING_URL` sends start/success/failure pings for collection runs; no accuracy email is implied.

```sh
python3 -m pip install -r requirements.txt
python3 scripts/collect.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
```

## Privacy

Search and filters are local to the browser; no upstream request is made by filtering. Public data collection runs in GitHub Actions. The shared CoolCode counter records aggregate page opens, without searches or filter values. The explorer and collector do not require a separate Worker. Shared visitor counts and private issue reports follow the [central tool lifecycle procedure](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md). Registration is generated from catalogue IDs: regenerate and deploy affected Worker changes, then verify the live registry. Do not maintain a manual tool list here.

## Software and attribution

Application code is MIT licensed; upstream data retains its original licence and attribution. Follow the source links for original records and terms.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

The separate schedule guard remains a mitigation, not a scheduling guarantee. The independent [CoolCode refresh watchdog](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/README.md) is maintained in GitHub and uses the generated workflow and freshness registry; do not maintain another target list here. Using it requires installation on a Linux server and GitHub credentials with access to this repository. A generated target does not prove that a private server has adopted it; verify the installed service's report. The guard does not collect data, create dummy commits or change source/check timestamps. Successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->
