/**
 * LifeOS integrations — fetches the player's real-world data from connected
 * accounts: GitHub (live via the public REST API), Gmail and Instagram
 * (snapshots taken from the connected accounts in the development session).
 *
 * GitHub works live on both dev and production because the public API needs
 * no credentials for public repositories (60 requests/hour, plenty).
 * Gmail/Instagram are served from the cached snapshot (see cached-data.ts).
 */
import { cachedData } from "./cached-data";

export type GitHubRepo = {
  name: string;
  fullName: string;
  description: string | null;
  pushedAt: string;
  stars: number;
};

export type GitHubCommit = {
  sha: string;
  message: string;
  date: string;
  repo: string;
};

type GithubApiResponse =
  | { kind: "ok"; repos: GitHubRepo[]; commits: GitHubCommit[] }
  | { kind: "error"; message: string };

const GITHUB_USER = "rathnavelkarthi";

/**
 * Org repos the player has pushed to (they are team members). These appear in
 * their repo list only via affiliation, so we list them explicitly.
 */
const ORG_REPOS = [
  "monkeymindpixelmedia-ctrl/Meenamma",
  "LAMSAutomation/onlypage",
  "thev110/primestrike",
];

async function ghApi<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "lifeos-app",
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`GitHub API error ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

export async function fetchGithubActivity(): Promise<GithubApiResponse> {
  try {
    // 1. Public repos: unauthenticated endpoints (`/user/repos` requires auth,
    //    so we query the public org endpoints directly instead).
    const publicRepos: {
      full_name: string;
      name: string;
      description: string | null;
      pushed_at: string;
      stargazers_count: number;
    }[] = [];

    // Org repositories the player is a team member of (public org API).
    for (const orgRepo of ORG_REPOS) {
      try {
        const meta = await ghApi<{
          name: string;
          full_name: string;
          description: string | null;
          pushed_at: string;
          stargazers_count: number;
        }>(`/repos/${orgRepo}`);
        publicRepos.push(meta);
      } catch {
        // Repo not reachable without auth — skip silently.
      }
    }

    // Personal repos via the public events feed (most recent repo activity).
    try {
      const events = await ghApi<
        {
          type: string;
          repo: { name: string };
          created_at: string;
          payload?: {
            ref?: string;
            commits?: { sha: string; message: string; author?: { date: string; name: string } }[];
            size?: number;
          };
        }[]
      >(`/users/${GITHUB_USER}/events/public?per_page=60`);
      for (const ev of events) {
        if (ev.type === "PushEvent" && ev.repo && ev.payload?.size) {
          const dup = publicRepos.find((r) => r.full_name === ev.repo.name);
          if (dup) {
            dup.pushed_at = ev.created_at;
          } else {
            publicRepos.push({
              full_name: ev.repo.name,
              name: ev.repo.name.split("/")[1] ?? ev.repo.name,
              description: null,
              pushed_at: ev.created_at,
              stargazers_count: 0,
            });
          }
        }
      }
    } catch {
      // Events feed unavailable — continue with org repos only.
    }
    const all = publicRepos;
    const repos: GitHubRepo[] = (all as typeof all)
      .filter((r) => r.pushed_at)
      .map((r) => ({
        name: r.name,
        fullName: r.full_name,
        description: r.description,
        pushedAt: r.pushed_at,
        stars: r.stargazers_count,
      }));

    // 2. Recent commits: public `/commits` endpoints work without auth for
    //    public repos (both personal and org).
    const commits: GitHubCommit[] = [];
    const allFullNames = [...new Set(repos.map((r) => r.fullName))];
    for (const repoName of allFullNames) {
      try {
        const raw = await ghApi<
          {
            sha: string;
            commit: { message: string; author: { date: string } };
            author: { login: string } | null;
          }[]
        >(`/repos/${repoName}/commits?per_page=6`);
        for (const c of raw) {
          // Prefer commits authored by the player (or Co-authored ones).
          const login = c.author?.login ?? "";
          const msg = c.commit.message;
          const coAuthored = msg.includes(`Co-authored-by: ${GITHUB_USER}`);
          if (login !== GITHUB_USER && !coAuthored) continue;
          commits.push({
            sha: c.sha.slice(0, 7),
            message: msg.split("\n")[0] || "(untitled)",
            date: c.commit.author.date,
            repo: repoName.split("/")[1],
          });
        }
      } catch {
        // Repo not reachable without auth — skip silently.
      }
    }

    // Deduplicate commits and sort newest first.
    const seen = new Set<string>();
    const deduped = commits.filter((c) => {
      if (seen.has(c.sha)) return false;
      seen.add(c.sha);
      return true;
    });
    deduped.sort((a, b) => (a.date < b.date ? 1 : -1));

    return { kind: "ok", repos, commits: deduped.slice(0, 20) };
  } catch (err) {
    return {
      kind: "error",
      message: err instanceof Error ? err.message : "GitHub fetch failed",
    };
  }
}

export function getCachedGmail() {
  return cachedData.gmail;
}

export function getCachedInstagram() {
  return cachedData.instagram;
}

/** Summary strings for the AI Director prompt (kept short to save tokens). */
export function integrationSummary() {
  const ig = cachedData.instagram;
  const lines: string[] = [];
  lines.push(`GitHub: owner of repos like press-co-printing, Meenamma, Onlypage, Ganesh-resedence; recently pushed to Meenamma (Aug 14), press-co-printing (Aug 15). Builder pattern: many client websites for Tamil Nadu businesses (printing, seafood restaurant, salon, biryani brands).`);
  lines.push(`Instagram: @rathna.ai (personal creator brand), bio "The operating system for modern hospitality", ${ig.followers} followers, ${ig.postCount} posts. Posts are AI/news and business-marketing videos aimed at Tamil Nadu business owners.`);
  lines.push(`Gmail (${cachedData.gmail.accountEmail}): recent inbox includes NeevCloud cloud onboarding, ByteByteGo engineering newsletter, Hack2skill AI pitch fest, Parallel AI welcome.`);
  return lines.join("\n");
}
