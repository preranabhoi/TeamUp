const GITHUB_SEGMENT_REGEX = /^[A-Za-z0-9_.-]+$/;
export const GITHUB_USERNAME_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

/**
 * Validate a GitHub repository URL and extract owner and repo name.
 * Accepts empty string / undefined to represent "no repository linked".
 */
export const parseGithubRepoUrl = (rawUrl) => {
  if (rawUrl === undefined || rawUrl === null || String(rawUrl).trim() === "") {
    return {
      githubRepoUrl: "",
      githubRepoOwner: "",
      githubRepoName: "",
    };
  }

  let parsed;
  try {
    parsed = new URL(String(rawUrl).trim());
  } catch {
    throw new Error(
      "GitHub repository URL must be a valid URL (e.g. https://github.com/owner/repo)"
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("GitHub repository URL must start with https:// or http://");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname !== "github.com" && hostname !== "www.github.com") {
    throw new Error("Repository URL must belong to github.com");
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) {
    throw new Error(
      "GitHub repository URL must include both owner and repository name (e.g. https://github.com/owner/repo)"
    );
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, "");

  if (
    !GITHUB_SEGMENT_REGEX.test(owner) ||
    !GITHUB_SEGMENT_REGEX.test(repo) ||
    owner === "." ||
    owner === ".." ||
    repo === "." ||
    repo === ".."
  ) {
    throw new Error("Invalid GitHub repository owner or repository name");
  }

  return {
    githubRepoUrl: `https://github.com/${owner}/${repo}`,
    githubRepoOwner: owner,
    githubRepoName: repo,
  };
};
