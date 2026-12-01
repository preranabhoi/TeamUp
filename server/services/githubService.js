const GITHUB_API_BASE = "https://api.github.com";

/**
 * Check whether all required GitHub App OAuth + encryption env variables exist.
 */
export const isGithubAppConfigured = () => {
  return Boolean(
    process.env.GITHUB_CLIENT_ID &&
      process.env.GITHUB_CLIENT_SECRET &&
      process.env.GITHUB_CALLBACK_URL &&
      process.env.GITHUB_TOKEN_ENCRYPTION_KEY
  );
};

/**
 * Build the GitHub App user authorization URL.
 */
export const buildGithubAuthorizeUrl = (state) => {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL,
    state,
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
};

const githubHeaders = (accessToken) => ({
  Accept: "application/vnd.github+json",
  Authorization: `Bearer ${accessToken}`,
  "User-Agent": "TeamUp-Student-Collaboration",
  "X-GitHub-Api-Version": "2022-11-28",
});

/**
 * Exchange an OAuth authorization code for a GitHub user access token.
 */
export const exchangeCodeForToken = async (code) => {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: process.env.GITHUB_CALLBACK_URL,
    }),
  });

  const data = await response.json();
  if (!response.ok || data.error || !data.access_token) {
    throw new Error(
      data.error_description ||
        data.error ||
        "Failed to exchange GitHub authorization code"
    );
  }

  return data.access_token;
};

/**
 * Fetch the authenticated GitHub user's profile (login username).
 */
export const fetchAuthenticatedGithubUser = async (accessToken) => {
  const response = await fetch(`${GITHUB_API_BASE}/user`, {
    headers: githubHeaders(accessToken),
  });

  if (!response.ok) {
    const err = new Error(
      response.status === 401
        ? "GitHub authorization expired or revoked"
        : "Failed to fetch GitHub user profile"
    );
    err.statusCode = response.status;
    throw err;
  }

  const data = await response.json();
  return {
    login: data.login,
    avatarUrl: data.avatar_url,
    htmlUrl: data.html_url,
  };
};

/**
 * Fetch repository metadata (including reliable public/private visibility).
 */
export const fetchRepositoryInfo = async (accessToken, owner, repo) => {
  try {
    const response = await fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
        repo
      )}`,
      { headers: githubHeaders(accessToken) }
    );

    if (!response.ok) {
      return { ok: false, status: response.status, visibility: null };
    }

    const data = await response.json();
    return {
      ok: true,
      status: response.status,
      visibility: data.private ? "private" : "public",
      ownerType: data.owner?.type || "User",
      htmlUrl: data.html_url,
    };
  } catch {
    return { ok: false, status: 0, visibility: null };
  }
};

/**
 * Check whether a GitHub username is already a collaborator on the repository.
 */
export const checkCollaborator = async (accessToken, owner, repo, username) => {
  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
      repo
    )}/collaborators/${encodeURIComponent(username)}`,
    { headers: githubHeaders(accessToken) }
  );

  return {
    status: response.status,
    isCollaborator: response.status === 204,
  };
};

/**
 * Check open repository invitations to see if a username already has a pending invite.
 */
export const findPendingRepoInvitation = async (
  accessToken,
  owner,
  repo,
  username
) => {
  try {
    const response = await fetch(
      `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
        repo
      )}/invitations`,
      { headers: githubHeaders(accessToken) }
    );

    if (!response.ok) return null;

    const invitations = await response.json();
    if (!Array.isArray(invitations)) return null;

    return (
      invitations.find(
        (inv) =>
          inv.invitee?.login?.toLowerCase() === username.toLowerCase()
      ) || null
    );
  } catch {
    return null;
  }
};

/**
 * Invite a GitHub user as a contributor ("push" permission, never admin).
 * Endpoint: PUT /repos/{owner}/{repo}/collaborators/{username}
 */
export const inviteCollaborator = async (accessToken, owner, repo, username) => {
  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
      repo
    )}/collaborators/${encodeURIComponent(username)}`,
    {
      method: "PUT",
      headers: {
        ...githubHeaders(accessToken),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ permission: "push" }),
    }
  );

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (response.status !== 204 && contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
};
