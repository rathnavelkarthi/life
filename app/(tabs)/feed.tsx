import React, { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import type { ReactElement } from "react";

import { ScreenContainer } from "@/components/screen-container";
import {
  lightHaptic,
  successHaptic,
  XpToast,
  type XpGainEvent,
} from "@/components/game/ui";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { ExternalLink } from "@/components/external-link";
import { useColors } from "@/hooks/use-colors";
import { trpc } from "@/lib/trpc";
import { useGame, todayString } from "@/lib/game/store";

type SectionId = "github" | "gmail" | "instagram";

type SectionState = {
  id: SectionId;
  claimed: boolean;
  xp: number;
  title: string;
  subtitle: string;
};

export default function FeedScreen() {
  const colors = useColors();
  const game = useGame();
  const [toast, setToast] = useState<XpGainEvent | null>(null);

  const ghQuery = trpc.integrations.github.useQuery(undefined, { retry: 1 });
  const gmailQuery = trpc.integrations.gmail.useQuery(undefined, { retry: 1 });
  const igQuery = trpc.integrations.instagram.useQuery(undefined, { retry: 1 });

  const [sections, setSections] = useState<SectionState[]>([
    { id: "github", claimed: false, xp: 75, title: "Builder Activity", subtitle: "Pushed code from your repos" },
    { id: "gmail", claimed: false, xp: 25, title: "Inbox Signal", subtitle: "New emails in your account" },
    { id: "instagram", claimed: false, xp: 25, title: "Creator Signal", subtitle: "Posts and growth on your account" },
  ]);

  const twinEventSources = useMemo(
    () =>
      new Set(
        game.state.events
          .filter((e) => e.date === todayString())
          .map((e) => e.title),
      ),
    [game.state],
  );

  // Unique-key prefix used to dedupe auto-logged timeline events on re-claim.
  const AUTO_PREFIX = "[Twin] ";

  const claimSection = (id: SectionId) => {
    const idx = sections.findIndex((s) => s.id === id);
    if (idx < 0 || sections[idx].claimed || twinEventSources.has(sections[idx].subtitle)) return;
    const xp = sections[idx].xp;

    const addTimelineEvents = () => {
      // Auto-log real-world activity to the Life Timeline.
      if (id === "github" && ghQuery.data?.kind === "ok") {
        ghQuery.data.commits.slice(0, 3).forEach((c) => {
          const key = `${AUTO_PREFIX}Commit: ${c.message}`;
          if (!twinEventSources.has(key)) {
            game.addEvent({
              category: "project",
              date: todayString(),
              title: key,
              note: `Pushed to ${c.repo} · ${new Date(c.date).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`,
              stat: "builder",
            });
          }
        });
      }
      if (id === "gmail" && gmailQuery.data && gmailQuery.data.messages.length > 0) {
        // Key emails: prefer direct human senders over bulk/newsletter domains, then most recent.
        const NOT_BULK = (from: string) =>
          !/newsletter|digest|noreply|no-reply|hello@|news@mail|marketing|promo/i.test(from);
        const personal = gmailQuery.data.messages.filter((m) => NOT_BULK(m.from));
        const keyEmails = personal.length > 0 ? personal.slice(0, 2) : gmailQuery.data.messages.slice(0, 1);
        keyEmails.forEach((m) => {
          const key = `${AUTO_PREFIX}Email: ${m.subject}`;
          if (!twinEventSources.has(key)) {
            game.addEvent({
              category: "decision",
              date: todayString(),
              title: key,
              note: `From ${m.from} · ${m.date}`,
              stat: "knowledge",
            });
          }
        });
      }
    };

    const result = game.addEvent({
      category: "achievement",
      date: todayString(),
      title: sections[idx].subtitle,
      note: `[${sections[idx].title} signal synced]`,
      stat: "builder",
    });
    addTimelineEvents();
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, claimed: true } : s)));
    if (result) {
      successHaptic();
      setToast(result);
    } else {
      lightHaptic();
    }
  };

  const refreshing = ghQuery.isFetching && gmailQuery.isFetching && igQuery.isFetching;

  const today = new Date();
  const dateLabel = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  // Flatten into feed items
  const items: ReactElement[] = [];

  // GitHub live feed
  items.push(
    <SectionCard
      key="gh-head"
      colors={colors}
      claimed={sections.find((s) => s.id === "github")?.claimed ?? false}
      xp={sections.find((s) => s.id === "github")?.xp ?? 0}
      onClaim={() => claimSection("github")}
      claimable={Boolean(ghQuery.data?.kind === "ok" && ghQuery.data.commits.length > 0)}
      loading={ghQuery.isLoading}
      error={ghQuery.error ? "Could not reach GitHub" : undefined}
      header={
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <IconSymbol name="bolt.fill" size={18} color={colors.success} />
            <Text className="text-base font-bold text-foreground">Builder Activity</Text>
          </View>
          <Text className="text-[10px] font-bold tracking-widest text-success">LIVE</Text>
        </View>
      }
    >
      {ghQuery.data?.kind === "ok" && (
        <View className="gap-3">
          <Text className="text-sm text-muted">
            {ghQuery.data.repos.length} repos connected · {ghQuery.data.commits.length} recent commits
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {ghQuery.data.repos.slice(0, 12).map((r) => (
              <View
                key={r.fullName}
                className="flex-row items-center gap-1 px-2 py-1 rounded-full"
                style={{ backgroundColor: colors.primary + "18", borderWidth: 1, borderColor: colors.primary + "44" }}
              >
                <Text style={{ fontSize: 10, fontWeight: "700", color: colors.primary }}>
                  {r.name.length > 18 ? r.name.slice(0, 18) + "…" : r.name}
                </Text>
              </View>
            ))}
          </View>
          <View className="gap-2">
            {ghQuery.data.commits.slice(0, 5).map((c) => (
              <View key={c.sha} className="flex-row items-start gap-2">
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success, marginTop: 6 }} />
                <View className="flex-1">
                  <Text className="text-sm text-foreground" numberOfLines={2}>
                    {c.message.length > 90 ? c.message.slice(0, 90) + "…" : c.message}
                  </Text>
                  <Text className="text-[11px] text-muted mt-0.5">
                    {c.repo} · {new Date(c.date).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </SectionCard>
  );

  // Gmail inbox
  items.push(
    <SectionCard
      key="gm-head"
      colors={colors}
      claimed={sections.find((s) => s.id === "gmail")?.claimed ?? false}
      xp={sections.find((s) => s.id === "gmail")?.xp ?? 0}
      onClaim={() => claimSection("gmail")}
      claimable={Boolean(gmailQuery.data)}
      loading={gmailQuery.isLoading}
      error={gmailQuery.error ? "Could not load inbox" : undefined}
      header={
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <IconSymbol name="envelope.fill" size={18} color={colors.warning} />
            <Text className="text-base font-bold text-foreground">Inbox Signal</Text>
          </View>
          <Text className="text-[10px] font-bold tracking-widest text-muted">SNAPSHOT</Text>
        </View>
      }
    >
      {gmailQuery.data && (
        <View className="gap-3">
          <Text className="text-sm text-muted">
            {gmailQuery.data.messages.length} recent emails · key emails log to your Timeline when claimed
          </Text>
          {gmailQuery.data.messages.map((m, i) => (
            <View
              key={`${m.subject}-${i}`}
              className="rounded-xl p-3 gap-0.5"
              style={{ backgroundColor: colors.background + "99", borderWidth: 1, borderColor: colors.border }}
            >
              <Text className="text-sm font-semibold text-foreground" numberOfLines={1}>
                {m.subject}
              </Text>
              <Text className="text-[11px] text-muted" numberOfLines={1}>
                {m.from} · {m.date}
              </Text>
              <Text className="text-xs text-muted" numberOfLines={2} style={{ lineHeight: 16 }}>
                {m.snippet}
              </Text>
            </View>
          ))}
        </View>
      )}
    </SectionCard>
  );

  // Instagram profile
  items.push(
    <SectionCard
      key="ig-head"
      colors={colors}
      claimed={sections.find((s) => s.id === "instagram")?.claimed ?? false}
      xp={sections.find((s) => s.id === "instagram")?.xp ?? 0}
      onClaim={() => claimSection("instagram")}
      claimable={Boolean(igQuery.data)}
      loading={igQuery.isLoading}
      error={igQuery.error ? "Could not load profile" : undefined}
      header={
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <IconSymbol name="camera.fill" size={18} color="#E8695B" />
            <Text className="text-base font-bold text-foreground">Creator Signal</Text>
          </View>
          <Text className="text-[10px] font-bold tracking-widest text-muted">SNAPSHOT</Text>
        </View>
      }
    >
      {igQuery.data && (
        <View className="gap-3">
          <View className="flex-row items-center gap-3">
            <View
              className="w-14 h-14 rounded-full items-center justify-center"
              style={{ backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.primary }}
            >
              <Text className="text-xl font-extrabold" style={{ color: "#061016" }}>R</Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-foreground">{igQuery.data.username}</Text>
              <Text className="text-xs text-muted" numberOfLines={1}>
                {igQuery.data.bio}
              </Text>
            </View>
          </View>
          <View className="flex-row justify-around rounded-xl py-3" style={{ backgroundColor: colors.background + "99", borderWidth: 1, borderColor: colors.border }}>
            {[
              { v: igQuery.data.postCount, label: "Posts" },
              { v: igQuery.data.followers, label: "Followers" },
              { v: igQuery.data.following, label: "Following" },
            ].map((s) => (
              <View key={s.label} className="items-center gap-0.5">
                <Text className="text-lg font-extrabold text-foreground">{s.v}</Text>
                <Text className="text-[10px] text-muted uppercase tracking-wider">{s.label}</Text>
              </View>
            ))}
          </View>
          <View className="gap-2">
            {igQuery.data.posts.map((p, i) => (
              <ExternalLink key={`${p.url}-${i}`} href={p.url as `https://${string}`} className="rounded-xl p-3 gap-0.5" style={{ backgroundColor: colors.background + "99", borderWidth: 1, borderColor: colors.border }}>
                <View className="flex-row items-center gap-1.5">
                  <IconSymbol name={p.type === "VIDEO" ? "film.fill" : "photo.fill"} size={12} color={colors.muted} />
                  <Text className="text-[11px] text-muted">
                    {p.type} · {new Date(p.postedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {p.likes} likes
                  </Text>
                </View>
                <Text className="text-xs text-foreground" numberOfLines={2} style={{ lineHeight: 16 }}>
                  {p.caption ?? "(no caption)"}
                </Text>
              </ExternalLink>
            ))}
          </View>
        </View>
      )}
    </SectionCard>
  );

  return (
    <ScreenContainer>
      <View className="px-5 pt-2 pb-3">
        <Text className="text-[11px] font-bold tracking-[2px] text-muted">LIFE FEED</Text>
        <Text className="text-2xl font-extrabold text-foreground">{dateLabel}</Text>
        <Text className="text-sm text-muted mt-1">
          Your connected accounts, synced into the game world.
        </Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.primary}
            colors={[colors.primary]}
            onRefresh={() => {
              lightHaptic();
              ghQuery.refetch();
              gmailQuery.refetch();
              igQuery.refetch();
            }}
          />
        }
        renderItem={({ item }) => item}
      />

      {toast && (
        <XpToast xp={toast.xp} leveledUp={toast.leveledUp} levelAfter={toast.levelAfter} visible />
      )}
    </ScreenContainer>
  );
}

/** A self-contained feed section: loading / error / header + children + claim XP button. */
function SectionCard(props: {
  colors: ReturnType<typeof useColors>;
  claimed: boolean;
  xp: number;
  onClaim: () => void;
  claimable: boolean;
  loading: boolean;
  error?: string;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const { colors, claimed, xp, onClaim, claimable, loading, error, header, children } = props;
  return (
    <View
      className="rounded-2xl p-4 gap-3 bg-surface"
      style={{ borderWidth: 1, borderColor: colors.border }}
    >
      {header}
      {loading ? (
        <Text className="text-sm text-muted">Syncing from your account…</Text>
      ) : error ? (
        <Text className="text-sm" style={{ color: colors.error }}>{error}</Text>
      ) : (
        children
      )}
      <View className="flex-row items-center justify-between pt-1">
        <Text className="text-[11px] font-bold" style={{ color: colors.primary }}>
          {claimed ? "CLAIMED TODAY" : `CLAIM ${xp} XP`}
        </Text>
        {claimable && !claimed ? (
          <Pressable
            onPress={onClaim}
            style={({ pressed }) => ({
              backgroundColor: colors.primary,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 14,
              transform: [{ scale: pressed ? 0.97 : 1 }],
              shadowColor: colors.primary,
              shadowOpacity: 0.3,
              shadowRadius: 6,
              elevation: 4,
            })}
          >
            <Text className="text-[11px] font-bold" style={{ color: "#061016" }}>COLLECT XP</Text>
          </Pressable>
        ) : claimed ? (
          <View className="flex-row items-center gap-1 px-2 py-1 rounded-full" style={{ backgroundColor: colors.success + "22" }}>
            <IconSymbol name="checkmark" size={12} color={colors.success} />
            <Text className="text-[10px] font-bold" style={{ color: colors.success }}>COLLECTED</Text>
          </View>
        ) : (
          <Text className="text-[11px] text-muted">No activity yet</Text>
        )}
      </View>
    </View>
  );
}
