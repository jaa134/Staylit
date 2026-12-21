# Hosting Staylit

## Automatic deployment

The [CI workflow](../.github/workflows/ci.yml) runs checks on pull requests and on pushes to source branches. It tests the publisher in an isolated local Git repository, then checks linting, formatting, types, unit tests, the static build and browser behavior. GitHub retains the browser report and the verified main branch build for seven days.

After both jobs pass on a push to `main`, the [publisher](publish-production.sh) checks the downloaded artifact and confirms the tested commit is still current. It publishes only the static files to the separate [production branch](https://github.com/jaa134/Staylit/tree/production). Pushes to that branch skip CI.

### First release

1. Wait for the first [CI run](https://github.com/jaa134/Staylit/actions/workflows/ci.yml) on `main` to create `production`. This first publication skips live verification.
2. In Hostinger hPanel, connect the Git repository `https://github.com/jaa134/Staylit.git` to the empty document root of the intended HTTPS site. Choose `production` and enable automatic deployment. Configure the webhook shown by hPanel if required.
3. To enable live verification, set the GitHub Actions repository variable `HOSTINGER_URL` to the HTTPS site root, for example `https://staylit.jacob-alspaw.com/`. CI uses this value for the canonical URL, sharing links and live checks. When it is unset, CI uses `https://staylit.jacob-alspaw.com/` for link metadata and publishes to `production` without a live check. Rebuild after changing the address.
4. Once Hostinger serves the site, confirm that a timer starts and stops. Subsequent releases wait up to three minutes for the live Nuxt build ID and compare the script, stylesheet, icon and artwork with the tested files.

If a live check fails, compare the deployed Hostinger revision with the latest commit on `production` and check the webhook, site root and cache. To roll back, revert the source change on `main` and let CI publish the tested result.

## Local verification and other hosts

```sh
npm ci
npm run build
npm run verify:release
npm run preview
```

Serve the contents of `.output/public/` at the HTTPS site root, including `_nuxt/`, `art/` and `notices.txt`. No Node service or database is required on the host.
