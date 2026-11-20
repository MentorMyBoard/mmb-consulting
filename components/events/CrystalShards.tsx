/**
 * Floating gem shards — purely decorative depth for the Events pages.
 * Positioned absolutely inside a `relative` parent.
 */
const SHARDS = [
  { className: 'top-[18%] right-[8%] w-28 h-36', delay: '0s', opacity: 0.55 },
  { className: 'top-[52%] right-[22%] w-14 h-20', delay: '-3s', opacity: 0.4 },
  { className: 'bottom-[18%] left-[6%] w-20 h-24', delay: '-6s', opacity: 0.35 },
  { className: 'top-[12%] left-[42%] w-10 h-14', delay: '-1.5s', opacity: 0.3 },
];

export function CrystalShards({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const fill =
    tone === 'dark'
      ? 'bg-gradient-to-br from-white/40 via-secondary/30 to-indigo-400/20'
      : 'bg-gradient-to-br from-secondary/35 via-indigo-300/30 to-sky-300/30';

  return (
    <div className="pointer-events-none absolute inset-0 -z-10 hidden sm:block" aria-hidden="true">
      {SHARDS.map((s, i) => (
        <div
          key={i}
          className={`crystal-shard animate-shard absolute ${fill} ${s.className}`}
          style={{ animationDelay: s.delay, opacity: s.opacity }}
        />
      ))}
    </div>
  );
}
