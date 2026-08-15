/**
 * Cached snapshots of the player's connected Gmail and Instagram accounts.
 *
 * Fetched Aug 15, 2026 from the user's connected accounts (rathnavelkarthi1@gmail.com,
 * @rathna.ai) in the development session. The deployed server cannot call the
 * connector APIs directly, so these snapshots serve as the "live" integration
 * view until a server-side refresh is performed.
 */

export type GmailMessage = {
  subject: string;
  from: string;
  date: string;
  snippet: string;
};

export type InstagramPost = {
  type: "IMAGE" | "VIDEO";
  caption: string | null;
  likes: number;
  comments: number;
  postedAt: string;
  url: string;
};

export const cachedData = {
  gmail: {
    accountEmail: "rathnavelkarthi1@gmail.com",
    syncedAt: "2026-08-15T16:10:00Z",
    messages: [
      {
        subject: "Welcome to NeevCloud! Complete KYC & Get ₹15,000 Credit",
        from: "akanksha.parihar@neevcloud.com",
        date: "Aug 15, 2026, 15:49 UTC",
        snippet:
          "Thank you for choosing NeevCloud as your cloud infrastructure partner. Your account has been successfully created…",
      },
      {
        subject: "What is Google's TPU?",
        from: "hi@digest.bytebytego.com",
        date: "Aug 15, 2026, 15:31 UTC",
        snippet:
          "ByteByteGo — Architect the Future at AWS re:Invent…",
      },
      {
        subject: "Founders: Pitch Your AI Startup to BITSoM Vertex",
        from: "hello@noreply.hack2skill.com",
        date: "Aug 15, 2026, 15:14 UTC",
        snippet:
          "Enterprise pilots, SV mentorship, BITS network, $40000 in AI credits, and MBA venture crews.",
      },
      {
        subject: "You shared some Google Account data with Kreyato",
        from: "noreply-accounts@google.com",
        date: "Aug 15, 2026, 15:04 UTC",
        snippet:
          "You used Sign in with Google to sign in to Kreyato on August 15…",
      },
      {
        subject: "Welcome to Parallel",
        from: "welcome@notifications.parallel.ai",
        date: "Aug 15, 2026, 14:35 UTC",
        snippet: "Welcome to Parallel Web Systems…",
      },
      {
        subject: "Your secure Lazyweb link",
        from: "accounts@lazyweb.com",
        date: "Aug 15, 2026, 14:08 UTC",
        snippet: "Continue to your Lazyweb workspace — verify your email…",
      },
      {
        subject: "You shared some Google Account data with Mobbin",
        from: "noreply-accounts@google.com",
        date: "Aug 15, 2026, 14:01 UTC",
        snippet:
          "You used Sign in with Google to sign in to Mobbin on August 15 at 7:31 PM…",
      },
    ] as GmailMessage[],
  },
  instagram: {
    username: "@rathna.ai",
    name: "Rathna.ai",
    bio: "The operating system for modern hospitality",
    followers: 17,
    following: 10,
    postCount: 8,
    syncedAt: "2026-08-15T16:12:00Z",
    posts: [
      {
        type: "VIDEO",
        caption:
          "Reddit is where people tell the truth. While everyone else is chasing trends... I'm reading what customers are actually complaining about.",
        likes: 2,
        comments: 1,
        postedAt: "2026-08-05",
        url: "https://www.instagram.com/reel/DbqNzqOji0Q/",
      },
      {
        type: "VIDEO",
        caption:
          "I wasted almost 6 months using AI the wrong way. Sharing a mistake I made when using ChatGPT, Gemini, and other AI tools.",
        likes: 9,
        comments: 8,
        postedAt: "2026-08-04",
        url: "https://www.instagram.com/reel/Dbm7IF9Fdxj/",
      },
      {
        type: "VIDEO",
        caption:
          "Are you still spending ₹50,000 or more on a single marketing video? Talking to Tamil Nadu business owners about how video production is changing.",
        likes: 7,
        comments: 0,
        postedAt: "2026-08-01",
        url: "https://www.instagram.com/reel/Dbfyw_8kjcf/",
      },
      {
        type: "VIDEO",
        caption: "Today's Top 5 AI Updates in just 50 seconds!",
        likes: 7,
        comments: 0,
        postedAt: "2026-07-31",
        url: "https://www.instagram.com/reel/DbcoqvTAn59/",
      },
    ] as InstagramPost[],
  },
} as const;
