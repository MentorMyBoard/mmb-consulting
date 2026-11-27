import Link from 'next/link';

type LogoProps = {
  className?: string;
};

/** Site logo — links to this site's homepage (the MMB network is linked from Explore MMB). */
export function Logo({ className = '' }: LogoProps) {
  return (
    <Link href="/" className={`flex items-center ${className}`} aria-label="MentorMyBoard — home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="MentorMyBoard"
        width={272}
        height={120}
        className="h-10 md:h-12 w-auto object-contain"
        loading="eager"
      />
    </Link>
  );
}
