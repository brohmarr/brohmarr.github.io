// Copies the site into _site and writes data/profile.json: a summary of your
// GitHub profile (bio, repositories, stars, the year you joined) and your pinned
// repositories. Runs inside the "Publish the site" workflow. Needs Node 20 or
// newer, no packages.

import { cp, mkdir, rm, writeFile } from "node:fs/promises";

const OUT = "_site";
const FILES = ["index.html", "404.html", "pt", "assets", "data"];

const login = process.env.PROFILE_LOGIN;
const token = process.env.GITHUB_TOKEN;

// Your public repositories (forks included, as on your profile) and the stars
// on the ones that aren't forks, 100 at a time.
const QUERY = `query ($login: String!, $after: String) {
  user(login: $login) {
    bio
    createdAt
    all: repositories(privacy: PUBLIC, ownerAffiliations: OWNER) { totalCount }
    own: repositories(privacy: PUBLIC, ownerAffiliations: OWNER, isFork: false, first: 100, after: $after) {
      nodes { stargazerCount }
      pageInfo { hasNextPage endCursor }
    }
    pinnedItems(first: 6, types: REPOSITORY) {
      nodes {
        ... on Repository {
          name
          owner { login }
          url
          description
        }
      }
    }
  }
}`;

function warn(message) {
  console.log(`::warning title=Profile summary::${message}`);
}

async function ask(after) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${login}-site`,
    },
    body: JSON.stringify({ query: QUERY, variables: { login, after } }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.errors) {
    const detail = body.errors ? body.errors.map((e) => e.message).join("; ") : `HTTP ${response.status}`;
    throw new Error(detail);
  }
  if (!body.data || !body.data.user) throw new Error(`no GitHub user named "${login}"`);
  return body.data.user;
}

async function getProfile() {
  const first = await ask(null);
  let stars = 0;
  let page = first.own;
  for (let i = 0; page && i < 50; i++) {
    for (const repo of page.nodes) stars += repo && repo.stargazerCount ? repo.stargazerCount : 0;
    if (!page.pageInfo.hasNextPage) break;
    page = (await ask(page.pageInfo.endCursor)).own;
  }
  const pinned = first.pinnedItems.nodes
    .filter((repo) => repo && repo.name && repo.owner && repo.url)
    .map((repo) => {
      const ownName = repo.owner.login.toLowerCase() === login.toLowerCase();
      return {
        name: ownName ? repo.name : `${repo.owner.login}/${repo.name}`,
        url: repo.url,
        description: repo.description || null,
      };
    });
  return {
    bio: (first.bio || "").trim() || null,
    stats: {
      repositories: first.all.totalCount,
      stars,
      since: new Date(first.createdAt).getUTCFullYear(),
    },
    pinned,
  };
}

async function main() {
  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const file of FILES) await cp(file, `${OUT}/${file}`, { recursive: true });

  let profile;
  try {
    profile = await getProfile();
  } catch (error) {
    warn(
      `Could not read your GitHub profile (${error.message}). ` +
        "The site is published without the summary. See the README, section \"If the Summary Doesn't Show Up\"."
    );
    return;
  }

  const data = { updated: new Date().toISOString(), ...profile };
  await writeFile(`${OUT}/data/profile.json`, JSON.stringify(data, null, 2) + "\n");
  const s = profile.stats;
  console.log(`Bio: ${profile.bio || "none"}`);
  console.log(
    `Summary: ${s.repositories} repositories, ${s.stars} stars, on GitHub since ${s.since}. ` +
      `Pinned: ${profile.pinned.map((p) => p.name).join(", ") || "none"}.`
  );
}

await main();
