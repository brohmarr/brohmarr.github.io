# brohmarr.github.io

My personal page, in English and Brazilian Portuguese: https://brohmarr.github.io

## How It Works

- **Pages:** `index.html` is the English page and `pt/index.html` the Portuguese one. Visitors whose browser is set to Portuguese go to the Portuguese page the first time; the language, theme and animation choices they make are remembered.
- **Photo:** it comes straight from my GitHub profile, so there's no photo file here.
- **Summary:** the card shows a summary of my GitHub profile: my bio, how many public repositories I have, the stars on them, the year I joined and my pinned repositories. The "Publish the site" workflow reads them and publishes the site each time something changes here, once a day and whenever it's started by hand.
- **Animation:** a small pixel art room with a view of a mountain lake: rainy at night in the dark theme, and a clear morning with cherry blossom petals drifting by in the light theme. From 1 November to 1 January it's decorated for Christmas, with snow outside; it goes back to the regular room on 2 January. It can be paused with the button at the top, and it stays still when the system's reduce motion setting is on.
- **Look:** dark and light themes, following the system setting, with a switch at the top.

## Update the Summary

1. Change your bio ("Your profile" > "Edit profile") or pin up to 6 repositories ("Your profile" > "Customize your pins").
2. Wait for the daily run, or start it now: "Actions" > "Publish the site" > "Run workflow".

The counts come from your profile:

- **Repositories:** every public repository you own, forks included, as on your profile;
- **Stars:** the stars on your public repositories, forks left out;
- **Since:** the year you created your GitHub account.

## Portuguese Bio

GitHub keeps a single bio, so its Portuguese version lives in `data/bio-pt.json`:

```json
{
  "github": "Cozy themes, tools and small games.",
  "pt": "Temas aconchegantes, ferramentas e pequenos jogos."
}
```

- **`github`:** the bio exactly as it is on GitHub;
- **`pt`:** the same bio in Portuguese.

When you change the bio on GitHub, change both lines here. Until then, the Portuguese page shows the new bio as it is on GitHub.

## Portuguese Descriptions

GitHub keeps one description per repository, so the Portuguese page uses `data/descriptions-pt.json` when it has a description for that repository, and the GitHub description when it doesn't:

```json
{
  "bebop-es-de": "Um tema em pixel art para o ES-DE: o cantinho aconchegante para jogar, dentro do seu dispositivo.",
  "another-repo": "Outra descrição."
}
```

- **Key:** the repository name, exactly as on GitHub;
- **Value:** the description in Portuguese;
- **Order:** any; names that aren't pinned are ignored.

Edit the file on GitHub and commit: the site updates in about a minute.

## Change the Photo and Contact Links

- **Photo:** change it on your GitHub profile. The page always loads the current one.
- **Contact Links:** the list under "Open My GitHub Profile" in `index.html` and `pt/index.html` (email and Itch.io). Change the address and link, or delete the whole `<li>...</li>` line of one you don't want.

## If the Summary Doesn't Show Up

Open "Actions" > "Publish the site", pick the latest run and look for a warning under "Annotations".

- **"Could not read your GitHub profile":** create a read-only token and add it as a secret. In your account's "Settings" > "Developer settings" > "Personal access tokens" > "Fine-grained tokens" > "Generate new token", give it a name, pick an expiration, set "Repository access" to "Public repositories" and select "Generate token". Then, in this repository, go to "Settings" > "Secrets and variables" > "Actions" > "New repository secret", name it `PINNED_TOKEN`, paste the token and run the workflow again.
- **No Runs for a While:** GitHub pauses daily runs in repositories with no activity for 60 days. Open "Actions" > "Publish the site" and select "Enable workflow".

Until the workflow runs, the card shows everything except the summary.

## License

The code is under the [MIT license](LICENSE). The Bebop logo and the room art are all rights reserved: unmodified copies may keep them, but modified versions must remove them. My photo, which the page loads from my GitHub profile, is all rights reserved too. Fonts and icons keep their own licenses, in `licenses/`.
