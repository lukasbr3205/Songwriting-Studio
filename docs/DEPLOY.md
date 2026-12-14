# Publishing Pocket Rehearsal

The studio is a static web app. The [GitHub Pages workflow](../.github/workflows/pages.yml) publishes only the contents of `dist/` after a clean install, typecheck, tests and production build. Pull requests and pushes never publish it. The original ChatGPT Site is independent.

## GitHub Pages

1. Once the reviewed workflow and application are on `main`, open [Settings → Pages](https://github.com/lukasbr3205/Songwriting-Studio/settings/pages). Under **Build and deployment → Source**, select **GitHub Actions**. Pages will make the app public. The public repository qualifies for GitHub Free.
2. Open [Actions → Publish studio](https://github.com/lukasbr3205/Songwriting-Studio/actions/workflows/pages.yml), click **Run workflow**, choose **main**, then **Run workflow**. Other branches are skipped. Approve the `github-pages` environment if your repository requires review. GitHub provides the deployment token automatically.
3. Open the successful deployment's URL. The expected address is `https://lukasbr3205.github.io/Songwriting-Studio/`. Press Play, edit a clip, save a test project and reload the page. Verify microphone permission only when recording.

For future releases repeat step 2. To roll back, revert the change through a reviewed pull request, then publish the corrected `main`. See [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Preview without publishing

Open a successful **Studio checks** run for the desired pull request and download the **studio-preview** artifact while signed in. Extract it into an empty `dist/` at the repository root so `dist/index.html` exists. Run `npm run preview` with Node.js 24 and visit <http://127.0.0.1:4173/>. If the artifact has expired, run `npm ci`, `npm run check` and `npm run build` locally before previewing.

Any static HTTPS host can serve the contents of `dist/`. Keep relative asset paths intact. Browser modules need an HTTP server, and microphone recording needs HTTPS or a loopback address. Projects, recordings and notes stay in the browser profile for each origin. Sites under different paths of the same origin can share storage. Export backups before clearing browser data or changing hosts. Project JSON references audio by ID, so keep audio files, mixdowns and songbook exports separately.
