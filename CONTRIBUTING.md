# Contributing to Groundwork

Groundwork is built from the [UX standards](skills/groundwork/references/ux-standards.md). Every change must keep meeting them, and every deliberate choice goes in [decisions.md](skills/groundwork/references/decisions.md).

## Where things live

- **`dist/` is the source.** `groundwork.css` and the ES modules are hand-written; there is no build step.
- **`design-system/`** holds the guide, the tokens and each component's guide and preview. `design-system/components/bundle.css` and `bundle.js` are **generated** from `dist/` by `node scripts/sync-design-system.mjs`; never edit them.
- **`skills/groundwork/`** is what agents read. When a rule changes in the CSS, JavaScript or a component guide, update `SKILL.md` and `decisions.md` too.
- **`site/`** holds the public site's icons. `favicon.svg` is hand-written; the PNGs are **rendered** from it by `python scripts/render-site-icons.py`, so re-run that after changing it. If the canvas, accent, accent-subtle or ink tokens change, update the favicon's colours too.
- **Tokens** are in `design-system/tokens.json` *and* in the `gw.tokens` layer of `dist/groundwork.css`. Change both together.

## Before you open a pull request

```sh
node scripts/sync-design-system.mjs            # regenerate the preview files
node scripts/check.mjs examples design-system/components
node scripts/contrast.mjs                      # every colour pair, light and dark
node scripts/build-site.mjs --out _site        # the public site, to preview locally
pip install -r tests/requirements.txt
python -m playwright install --with-deps chromium firefox webkit
python tests/run.py --screenshots              # screenshots land in tests/output/
```

CI runs the same checks on every push.

With [mise](https://mise.jdx.dev), `mise install` provides the Node and Python versions CI uses and creates `.venv/`. `mise run setup` installs the test dependencies and browsers (`mise run browser-deps` adds their system libraries, using sudo). `mise run check` runs the sync, checks, contrast and browser tests, and `mise run site` builds and serves the site. For releases, there are `mise run device-check`, `mise run release <version>` and `mise run tag`.

## Release checklist

1. **Modern Web Guidance pass.** For anything new or changed, search and read the relevant guides (`npx -y modern-web-guidance@latest search "…"`). Apply what fits the standards; record anything you decide against in `decisions.md`.
2. **Accessibility.** New colours pass `scripts/contrast.mjs`. Check keyboard use, a screen reader, 200% zoom, 320px width, dark mode, increased contrast, forced colours and reduced motion.
3. **Browsers.** `python tests/run.py` passes in all three engines. Build the device-check page (`node scripts/build-device-check.mjs`, or `mise run device-check`) and open `tests/output/device-check.html` on a real iPhone and in desktop Safari. (After a release, the same page is on the site at `v/<version>/device-check.html`.)
4. **Changelog.** Describe the release in `CHANGELOG.md`, either as a `## <version>` section or under `## Unreleased`, which the next step renames. List breaking changes under **Breaking** with what projects must change.
5. **Version.** `node scripts/release.mjs <version>` (or `mise run release <version>`) sets the version in `plugin.json`, `dist/index.js`, the docs and the example, and regenerates the previews. `<version>` is `major`, `minor` or `patch` to bump that level of the current version, or the new version in full, such as `2.1.0`. Use a major version for anything under **Breaking**.
6. **Tag.** Commit, then `claude plugin tag --push`, or `mise run tag` (creates `groundwork--v<version>`; it checks `plugin.json` and the marketplace agree). Or `git tag groundwork--v<version> && git push --tags`. When the tag's checks pass, CI creates the GitHub release, titled "Groundwork <version>", with the matching `CHANGELOG.md` section as its notes. You can also publish the release yourself on GitHub with that tag; CI then runs the checks and leaves your release as it is.
7. **Site.** Nothing to do: once the tag's checks pass, the Pages workflow rebuilds the public site with every release under `v/<version>/` and the new one on the home page. To preview it locally, run `node scripts/build-site.mjs --out _site` and serve `_site/` (for example `python -m http.server -d _site`). To republish without a release, run the Pages workflow from the Actions tab.

## Modern Web Guidance reviews

The **Modern Web Guidance review** workflow runs every Monday:
1. `scripts/mwg-snapshot.mjs` records a hash of every guide and compares it with `.github/mwg/snapshot.json`. It also runs MWG's `legacy-scan`, over `dist/` too, and counts each finding by guide, rule, file and line text.
2. If a guide was added, changed or removed, or the scan has more of a finding than the snapshot records, Claude reviews Groundwork against it, following `.github/mwg/review-prompt.md`.
   - **Already reviewed:** a finding a merged review has dealt with doesn't trigger again.
   - **Fixed:** when a review is published, the tree is re-scanned and only findings that are still present are recorded, so a fixed finding that comes back counts as new. When findings are fixed some other way and nothing else changed, a small pull request drops them from the record, with no review and no cost.
3. The workflow opens a `mwg-review/…` pull request. It holds any fixes, the new snapshot and a report (`.github/mwg/last-review.md`) that sorts each guide into *follows*, *gap*, *conflict* or *revisit*. The report lists what's for you to decide. Fixes are noted in the changelog under `## Unreleased`.

Most weeks nothing changes and the workflow stops after the snapshot, at no cost.

- **Setup.** The review authenticates with workload identity federation: GitHub's OIDC token for the run is exchanged for a short-lived Claude API token, so no API key is stored anywhere.
  1. In the Claude Console, under Settings → Workload identity, register the issuer `https://token.actions.githubusercontent.com` (JWKS source: discovery).
  2. Under Settings → Service accounts, create a service account and add it to the workspace that should be billed.
  3. Create a federation rule for that service account. Set the audience to `https://api.anthropic.com`, and match:
     - **The subject, exactly:** `repo:t-bowersox@11789189/groundwork@1484964829:ref:refs/heads/main`. GitHub's subject includes the owner's and repository's numeric IDs. The `job_workflow_ref` and `repository_id` claims in a failed exchange's authentication log show the exact values. This way only runs on `main` get a token, never a pull request or another branch.
     - **The claim `job_workflow_ref`:** `t-bowersox/groundwork/.github/workflows/mwg-review.yml@refs/heads/main`, so only this workflow can use the rule.
  4. In the repository, under Settings → Secrets and variables → Actions → **Variables**, add `ANTHROPIC_ORGANIZATION_ID`, `ANTHROPIC_FEDERATION_RULE_ID` (`fdrl_…`) and `ANTHROPIC_SERVICE_ACCOUNT_ID` (`svac_…`). Add `ANTHROPIC_WORKSPACE_ID` (`wrkspc_…`) too if the rule covers more than one workspace. These are identifiers, not secrets.
  5. Turn on *Allow GitHub Actions to create and approve pull requests* in Settings → Actions → General.
- **One review at a time.** While a review pull request is open, later runs skip the review. When you merge or close it, the next run picks up everything since the last merged snapshot. Closing without merging means those changes are reviewed again next time.
- **Full review.** From the Actions tab, run the workflow with *full* checked to review all of Groundwork, not just what changed. Use it after a big change here, or occasionally to catch drift. You can also pick the model; Sonnet is the default and costs less.
- **Limits.** The review job has a read-only GitHub token and no stored git credentials. Claude runs in `default` permission mode, so anything outside its allow list is denied rather than judged. It can only:
  - read files
  - edit the design system, its docs and the report
  - run the MWG CLI and the static checks

  Claude may not read `.git/` or the runner's temp folder, where the sign-in token file lives. It also gets no way to request new tokens. Its work leaves the job as a patch. A separate job vets the patch against a fresh checkout of `main` before applying it, and rejects it if it:
  - touches other paths, moves included
  - creates a symlink or submodule
  - contains a GitHub token

  Only then does it run the checks and open the pull request. The pull request's CI runs the browser tests.

  Treat the review like any contributor's: it can misjudge a trade-off.
- **Billing probe.** Run the workflow with *probe* checked to test which kinds of request the organization's credit pays for: a plain Messages API call, and Claude Code run directly with `claude -p`. Each is limited to a one-word reply. Results appear in the run summary. The probe showed that the Max plan's monthly API credits pay for `claude -p` run directly, but not for `claude-code-action`, which failed with "Credit balance is too low". That's why the review runs `claude -p` itself.
- **Only on `main`.** The workflow runs only on `main`, and the federation rule only issues Claude API tokens there.

## Licence

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
