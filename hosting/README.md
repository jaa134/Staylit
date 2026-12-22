# Hosting Staylit

## Automatic deployment

The [CI workflow](../.github/workflows/ci.yml) checks pull requests and pushes to source branches.
Pushes to `production` skip CI.

1. **Check and build** runs the code checks, generates the static site, and tests it in Playwright. **Deployment tests** runs alongside it using a temporary Git repository.
2. Once both pass on a push to `main`, the [publisher](publish-production.sh) checks the downloaded files and confirms the source commit is current. It publishes the static files to [`production`](https://github.com/jaa134/Staylit/tree/production).
3. Hostinger pulls the branch. CI [verifies the live site](../docs/ci.md#strict-live-verification) against the published files.

GitHub retains the browser report and the tested main build for seven days.

### Connect Hostinger

In hPanel, connect this repository to the dedicated HTTPS site root for [Staylit](https://staylit.jacob-alspaw.com/).
Select `production`, use the branch root, and enable automatic deployment.

If the domain changes, set the GitHub Actions repository variable `HOSTINGER_URL` to the new HTTPS site root.
Rebuild to update the sharing links.

## Verification and recovery

Check the deployed commit and document root in hPanel. After resolving a problem, [run `verify-only` on `main`](../docs/ci.md#run-a-workflow-manually).
To roll back, revert the source change on `main` and let CI publish the tested result.

## Local verification and other hosts

```sh
npm ci
npm run build
npm run verify:release
npm run preview
```

Serve the contents of `.output/public/` at the HTTPS site root, including `_nuxt/`, `art/` and `notices.txt`. No Node service or database is required on the host.
